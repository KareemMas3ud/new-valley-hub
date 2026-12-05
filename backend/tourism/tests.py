from django.test import TestCase
from rest_framework.test import APIClient
from .models import Attraction, SiteConfiguration
from hospitality.models import Hotel
from marketplace.models import Product
from services.models import Service, ServiceCategory


class SiteConfigurationTests(TestCase):
    """Test the SiteConfiguration singleton model"""

    def test_site_configuration_singleton_pattern(self):
        config1 = SiteConfiguration.objects.create(gemini_api_key="TEST_KEY_123")
        self.assertEqual(config1.pk, 1)
        self.assertEqual(config1.gemini_api_key, "TEST_KEY_123")

        config1.gemini_api_key = "NEW_KEY_456"
        config1.save()

        self.assertEqual(SiteConfiguration.objects.count(), 1)
        self.assertEqual(SiteConfiguration.objects.get(pk=1).gemini_api_key, "NEW_KEY_456")

    def test_site_configuration_load_method(self):
        config = SiteConfiguration.load()
        self.assertIsNotNone(config)
        self.assertEqual(config.pk, 1)

        config.gemini_api_key = "UPDATED_KEY"
        config.save()
        self.assertEqual(SiteConfiguration.load().gemini_api_key, "UPDATED_KEY")

    def test_site_configuration_blank_key(self):
        config = SiteConfiguration.objects.create()
        self.assertIsNone(config.gemini_api_key)

    def test_site_configuration_string_representation(self):
        config = SiteConfiguration.load()
        self.assertEqual(str(config), "Site Configuration")


class AttractionModelTests(TestCase):
    """Test Attraction model creation and validation"""

    def test_create_attraction(self):
        attraction = Attraction.objects.create(
            name="White Desert",
            description="A surreal landscape of chalk formations",
            attraction_type="natural",
            visit_duration_minutes=180,
            opening_time="08:00:00",
            closing_time="17:00:00",
            ticket_price=50.00,
            latitude=27.0524,
            longitude=27.9679,
            address="Farafra Oasis, New Valley Governorate",
        )
        self.assertEqual(attraction.name, "White Desert")
        self.assertEqual(attraction.attraction_type, "natural")
        self.assertEqual(str(attraction), "White Desert")

    def test_attraction_default_price(self):
        attraction = Attraction.objects.create(
            name="Free Site",
            description="Free to visit",
            attraction_type="cultural",
            visit_duration_minutes=30,
            opening_time="00:00:00",
            closing_time="23:59:59",
            latitude=26.0,
            longitude=29.0,
            address="Free Site Address",
        )
        self.assertEqual(attraction.ticket_price, 0.00)


class SecurityAndAPITests(TestCase):
    """Verify read-only public permissions, search, planner resilience, auth, services, and contact."""

    def setUp(self):
        self.client = APIClient()
        self.attraction = Attraction.objects.create(
            name="White Desert National Park",
            description="Surreal chalk formations",
            attraction_type="natural",
            visit_duration_minutes=180,
            opening_time="08:00:00",
            closing_time="18:00:00",
            ticket_price=50.00,
            latitude=27.3292,
            longitude=28.1362,
            address="Farafra Oasis, New Valley",
            image="/media/locations/white_desert.jpg",
        )
        self.hotel = Hotel.objects.create(
            name="Desert Lodge Dakhla",
            description="Eco lodge",
            stars=4,
            price_range="$$$",
            booking_url="https://www.booking.com",
            latitude=25.495,
            longitude=28.97,
            address="Dakhla Oasis",
        )
        self.product = Product.objects.create(
            name="Organic Medjool Dates (1kg)",
            description="Fresh Kharga dates",
            price=220.00,
            seller_name="Kharga Co-op",
            seller_contact="+20 100 111 2222",
        )

    def test_public_read_allowed_and_anonymous_write_blocked(self):
        self.assertEqual(self.client.get("/api/tourism/attractions/").status_code, 200)
        self.assertEqual(self.client.get("/api/hospitality/hotels/").status_code, 200)
        self.assertEqual(self.client.get("/api/marketplace/products/").status_code, 200)

        # Anonymous POST/DELETE must be rejected with 401
        self.assertEqual(
            self.client.delete(f"/api/tourism/attractions/{self.attraction.id}/").status_code, 401
        )
        self.assertEqual(
            self.client.delete(f"/api/hospitality/hotels/{self.hotel.id}/").status_code, 401
        )
        self.assertEqual(
            self.client.delete(f"/api/marketplace/products/{self.product.id}/").status_code, 401
        )

    def test_generate_plan_handles_invalid_days_without_500(self):
        from unittest.mock import patch
        with patch("tourism.ai_planner._build_gemini_itinerary", return_value=None):
            for bad_days in [None, "", "abc", -3, 0, 99]:
                res = self.client.post(
                    "/api/tourism/attractions/generate_plan/",
                    {"days": bad_days, "budget": "medium", "interests": ["natural"]},
                    format="json",
                )
                self.assertEqual(res.status_code, 200)
                self.assertIn("itinerary", res.data)

    def test_search_api_finds_attraction(self):
        res = self.client.get("/api/tourism/search/?q=White%20Desert")
        self.assertEqual(res.status_code, 200)
        self.assertGreaterEqual(res.data["count"], 1)

    def test_register_validation(self):
        bad_email = self.client.post("/api/auth/register/", {"email": "not-an-email", "password": "StrongPassword!99"}, format="json")
        self.assertEqual(bad_email.status_code, 400)

        weak_pw = self.client.post("/api/auth/register/", {"email": "newuser@example.com", "password": "123"}, format="json")
        self.assertEqual(weak_pw.status_code, 400)

        ok = self.client.post("/api/auth/register/", {"email": "  KareemMas3ud@Example.com  ", "password": "OasisTrip#2026"}, format="json")
        self.assertEqual(ok.status_code, 201)
        self.assertIn("access", ok.data)
        self.assertEqual(ok.data["email"], "kareemmas3ud@example.com")

        # Duplicate differing only by case must be blocked
        dup = self.client.post("/api/auth/register/", {"email": "KAREEMMAS3UD@example.com", "password": "OasisTrip#2026"}, format="json")
        self.assertEqual(dup.status_code, 400)

    def test_case_insensitive_login(self):
        from django.contrib.auth.models import User

        # 1. User registered via normalized endpoint logs in with mixed/upper case
        reg = self.client.post("/api/auth/register/", {"email": "Kareemmas3ud@gmail.com", "password": "OasisTrip#2026"}, format="json")
        self.assertEqual(reg.status_code, 201)
        uid = reg.data["user_id"]

        for variant in ["kareemmas3ud@gmail.com", "Kareemmas3ud@gmail.com", "  KAREEMMAS3UD@GMAIL.COM  "]:
            login_res = self.client.post("/api/auth/token/", {"username": variant, "password": "OasisTrip#2026"}, format="json")
            self.assertEqual(login_res.status_code, 200, f"Login failed for {variant}")
            self.assertEqual(login_res.data["user_id"], uid)
            self.assertEqual(login_res.data["email"], "kareemmas3ud@gmail.com")
            self.assertIn("access", login_res.data)

        # 2. Legacy mixed-case User record also logs in with lowercase identifier
        legacy = User.objects.create_user(
            username="LegacyOasis@Example.COM",
            email="LegacyOasis@Example.COM",
            password="OasisTrip#2026",
        )
        legacy_login = self.client.post("/api/auth/token/", {"username": "legacyoasis@example.com", "password": "OasisTrip#2026"}, format="json")
        self.assertEqual(legacy_login.status_code, 200)
        self.assertEqual(legacy_login.data["user_id"], legacy.id)

    def test_services_emergency_sorted_first(self):
        cat = ServiceCategory.objects.create(name="General", slug="general")
        Service.objects.create(
            name="Alpha Cafe", description="Cafe", category=cat,
            address="Kharga", latitude=25.44, longitude=30.55, is_emergency=False,
        )
        Service.objects.create(
            name="Zeta Hospital", description="Hospital", category=cat,
            address="Kharga", latitude=25.44, longitude=30.55, is_emergency=True,
        )
        res = self.client.get("/api/services/items/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data[0]["name"], "Zeta Hospital")

    def test_contact_endpoint_validation(self):
        bad = self.client.post("/api/tourism/contact/", {"name": "Test", "email": "bad", "message": "hi"}, format="json")
        self.assertEqual(bad.status_code, 400)

        ok = self.client.post(
            "/api/tourism/contact/",
            {"name": "Traveler", "email": "traveler@example.com", "subject": "Tour", "message": "Hello, I want to visit Kharga Oasis!"},
            format="json",
        )
        self.assertEqual(ok.status_code, 200)

    def test_health_endpoint_returns_200(self):
        res = self.client.get("/api/health/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data, {"status": "ok"})

    def test_media_serve_sets_cache_control_header(self):
        import os
        import tempfile
        from django.test import RequestFactory
        from django.urls import resolve

        match = resolve("/media/sample.txt")
        with tempfile.TemporaryDirectory() as tmpdir:
            sample_path = os.path.join(tmpdir, "sample.txt")
            with open(sample_path, "w", encoding="utf-8") as fh:
                fh.write("ok")
            req = RequestFactory().get("/media/sample.txt")
            res = match.func(req, path="sample.txt", document_root=tmpdir)
            self.assertEqual(res.status_code, 200)
            self.assertIn("max-age=86400", res.headers.get("Cache-Control", ""))
            res.close()

    def test_attractions_ordered_by_featured_and_popularity_rank(self):
        # Update setUp attraction so ordering assertions are deterministic
        self.attraction.is_featured = False
        self.attraction.popularity_rank = 40
        self.attraction.oasis_center = "farafra"
        self.attraction.save()

        hibis = Attraction.objects.create(
            name="Temple of Hibis",
            description="Iconic Persian-era temple in Kharga",
            attraction_type="historical",
            visit_duration_minutes=90,
            opening_time="08:00:00",
            closing_time="17:00:00",
            ticket_price=100.00,
            latitude=25.4764,
            longitude=30.5558,
            address="Kharga Oasis, New Valley",
            popularity_rank=1,
            is_featured=True,
            oasis_center="kharga",
        )
        bagawat = Attraction.objects.create(
            name="Necropolis of Al-Bagawat",
            description="Ancient Christian cemetery in Kharga",
            attraction_type="historical",
            visit_duration_minutes=90,
            opening_time="08:00:00",
            closing_time="17:00:00",
            ticket_price=80.00,
            latitude=25.4850,
            longitude=30.5560,
            address="Kharga Oasis, New Valley",
            popularity_rank=3,
            is_featured=True,
            oasis_center="kharga",
        )
        minor = Attraction.objects.create(
            name="Local Oasis Garden",
            description="Quiet palm garden",
            attraction_type="natural",
            visit_duration_minutes=45,
            opening_time="08:00:00",
            closing_time="18:00:00",
            ticket_price=0.00,
            latitude=25.4500,
            longitude=30.5400,
            address="Kharga Oasis, New Valley",
            popularity_rank=15,
            is_featured=False,
            oasis_center="kharga",
        )

        res = self.client.get("/api/tourism/attractions/")
        self.assertEqual(res.status_code, 200)
        names = [item["name"] for item in res.data]
        self.assertEqual(
            names,
            [
                hibis.name,
                bagawat.name,
                minor.name,
                self.attraction.name,
            ],
        )
        # Verify serializer exposes new fields
        self.assertEqual(res.data[0]["popularity_rank"], 1)
        self.assertTrue(res.data[0]["is_featured"])
        self.assertEqual(res.data[0]["oasis_center"], "kharga")

    def test_service_serializer_exposes_category_and_parent_slugs(self):
        parent = ServiceCategory.objects.create(name="Medical Infrastructure", slug="medical")
        child = ServiceCategory.objects.create(name="Hospitals", slug="hospitals", parent=parent)
        root_only = ServiceCategory.objects.create(name="Banks", slug="banks")

        Service.objects.create(
            name="Kharga General Hospital",
            description="24/7 emergency hospital",
            category=child,
            address="Kharga Center",
            latitude=25.4400,
            longitude=30.5500,
            is_emergency=True,
            is_24_hours=True,
        )
        Service.objects.create(
            name="National Bank Kharga",
            description="Main bank branch",
            category=root_only,
            address="Kharga Center",
            latitude=25.4410,
            longitude=30.5510,
            is_emergency=False,
        )

        res = self.client.get("/api/services/items/")
        self.assertEqual(res.status_code, 200)
        by_name = {item["name"]: item for item in res.data}

        self.assertEqual(by_name["Kharga General Hospital"]["category_slug"], "hospitals")
        self.assertEqual(by_name["Kharga General Hospital"]["parent_category_slug"], "medical")
        self.assertEqual(by_name["National Bank Kharga"]["category_slug"], "banks")
        self.assertIsNone(by_name["National Bank Kharga"]["parent_category_slug"])

    def test_hotel_supports_ultra_luxury_price_range(self):
        from decimal import Decimal

        luxury = Hotel.objects.create(
            name="Al Tarfa Desert Sanctuary",
            description="Eco-luxury desert lodge",
            stars=5,
            price_range="$$$$",
            booking_url="https://www.altarfa.net",
            latitude=Decimal("25.520000"),
            longitude=Decimal("28.980000"),
            address="Dakhla Oasis",
        )
        luxury.full_clean()
        self.assertEqual(luxury.price_range, "$$$$")

    def test_deterministic_planner_includes_oasis_center_and_popularity_ordering(self):
        from unittest.mock import patch

        Attraction.objects.create(
            name="Kharga Lesser Site",
            description="Less famous Kharga stop",
            attraction_type="historical",
            visit_duration_minutes=45,
            opening_time="08:00:00",
            closing_time="17:00:00",
            ticket_price=10.00,
            latitude=25.4500,
            longitude=30.5500,
            address="Kharga Oasis",
            popularity_rank=45,
            is_featured=False,
            oasis_center="kharga",
        )
        Attraction.objects.create(
            name="Temple of Hibis",
            description="Most iconic Kharga temple",
            attraction_type="historical",
            visit_duration_minutes=90,
            opening_time="08:00:00",
            closing_time="17:00:00",
            ticket_price=100.00,
            latitude=25.4764,
            longitude=30.5558,
            address="Kharga Oasis",
            popularity_rank=1,
            is_featured=True,
            oasis_center="kharga",
        )

        with patch("tourism.ai_planner._build_gemini_itinerary", return_value=None):
            res = self.client.post(
                "/api/tourism/attractions/generate_plan/",
                {"days": 1, "budget": "medium", "interests": []},
                format="json",
            )
        self.assertEqual(res.status_code, 200)
        activities = res.data["itinerary"][0]["activities"]
        self.assertEqual(activities[0]["name"], "Temple of Hibis")
        self.assertEqual(activities[0]["oasis_center"], "kharga")
        self.assertEqual(activities[0]["popularity_rank"], 1)

    def test_chat_api_grounded_english_and_arabic_fallback_on_gemini_failure(self):
        import os
        from unittest.mock import MagicMock, patch
        from .models import GovernorProfile, TeamMember

        TeamMember.objects.create(name="Kareem Masoud", role="Full-Stack Lead")
        GovernorProfile.load()

        mock_client = MagicMock()
        mock_client.models.generate_content.side_effect = RuntimeError("429 Resource Exhausted")

        with patch.dict(os.environ, {"GEMINI_API_KEY": "fake-key-for-test"}):
            with patch("tourism.views.genai.Client", return_value=mock_client):
                # English query -> HTTP 200 grounded fallback
                en_res = self.client.post(
                    "/api/tourism/chat/",
                    {"message": "Tell me about White Desert and why New Valley Hub should win the hackathon?"},
                    format="json",
                )
                self.assertEqual(en_res.status_code, 200)
                self.assertTrue(en_res.data.get("fallback"))
                self.assertIn("• **", en_res.data["response"])
                self.assertIn("not won yet", en_res.data["response"].lower())

                # Arabic query -> HTTP 200 grounded Arabic fallback
                ar_res = self.client.post(
                    "/api/tourism/chat/",
                    {"message": "ليه مشروع بوابة الوادي الجديد يستحق يفوز في هاكاثون الوادي الجديد؟"},
                    format="json",
                )
                self.assertEqual(ar_res.status_code, 200)
                self.assertTrue(ar_res.data.get("fallback"))
                self.assertIn("• **", ar_res.data["response"])
                self.assertIn("هاكاثون الوادي الجديد", ar_res.data["response"])
                self.assertIn("لسه ما فازتش", ar_res.data["response"])

                # Arabic DB entity query -> grounded attraction/product reply
                ar_dates = self.client.post(
                    "/api/tourism/chat/",
                    {"message": "إيه أسعار البلح والمنتجات في السوق؟"},
                    format="json",
                )
                self.assertEqual(ar_dates.status_code, 200)
                self.assertTrue(ar_dates.data.get("fallback"))
                self.assertIn("Organic Medjool Dates", ar_dates.data["response"])

        # Missing API key must also return HTTP 200 fallback (never 500/503)
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}):
            no_key_res = self.client.post(
                "/api/tourism/chat/",
                {"message": "Where can I stay in Dakhla?"},
                format="json",
            )
            self.assertEqual(no_key_res.status_code, 200)
            self.assertTrue(no_key_res.data.get("fallback"))
            self.assertIn("Desert Lodge Dakhla", no_key_res.data["response"])

    def test_chat_api_skips_fallback_model_on_401_403_auth_error(self):
        import os
        from unittest.mock import MagicMock, patch

        mock_client = MagicMock()
        mock_client.models.generate_content.side_effect = RuntimeError("403 PERMISSION_DENIED: API key not valid")

        with patch.dict(os.environ, {"GEMINI_API_KEY": "bad-key", "GEMINI_MODEL": "gemini-3.5-flash-lite"}):
            with patch("tourism.views.genai.Client", return_value=mock_client):
                res = self.client.post(
                    "/api/tourism/chat/",
                    {"message": "Best places in Kharga"},
                    format="json",
                )
        self.assertEqual(res.status_code, 200)
        self.assertTrue(res.data.get("fallback"))
        # Must NOT retry a second model after 403 auth error
        self.assertEqual(mock_client.models.generate_content.call_count, 1)

    def test_chat_api_strict_per_message_language_enforcement(self):
        import os
        import re
        from unittest.mock import MagicMock, patch
        from .models import GovernorProfile, TeamMember

        ar_re = re.compile(r"[\u0600-\u06FF]")
        TeamMember.objects.create(name="Kareem Mas3ud", role="Electrical and Communication Engineer")
        gov = GovernorProfile.load()
        gov.name = "الدكتورة / حنان مجدي نور الدين"
        gov.title = "محافظ الوادي الجديد"
        gov.welcome_message = "أهلاً بكم في محافظة الوادي الجديد."
        gov.save()

        # 1. Verify Gemini prompt & system_instruction for English turn have ZERO Arabic script
        captured_calls = []

        def fake_generate_content(**kwargs):
            captured_calls.append(kwargs)
            resp = MagicMock()
            resp.text = (
                "Here are the top Kharga highlights."
                if "100% in natural, warm, direct English" in kwargs["contents"]
                else "دي أهم المعالم في الخارجة."
            )
            return resp

        mock_client = MagicMock()
        mock_client.models.generate_content.side_effect = fake_generate_content

        with patch.dict(os.environ, {"GEMINI_API_KEY": "fake-key-for-test"}):
            with patch("tourism.views.genai.Client", return_value=mock_client):
                en_res = self.client.post(
                    "/api/tourism/chat/",
                    {"message": "What are the best places to visit in Kharga Oasis?"},
                    format="json",
                )
                self.assertEqual(en_res.status_code, 200)
                self.assertEqual(en_res.data.get("language"), "en")
                self.assertFalse(en_res.data.get("fallback"))
                self.assertIsNone(ar_re.search(en_res.data["response"]))

                en_call = captured_calls[0]
                en_sys = en_call["config"].system_instruction
                self.assertIsNone(ar_re.search(en_sys), "English system_instruction must contain zero Arabic characters")
                self.assertIsNone(ar_re.search(en_call["contents"]), "English prompt contents must contain zero Arabic characters")
                self.assertIn("CRITICAL LANGUAGE RULE", en_sys)
                self.assertIn("PER-TURN LANGUAGE INSTRUCTION", en_call["contents"])

                # 2. Verify Arabic turn enforces Egyptian Arabic
                ar_res = self.client.post(
                    "/api/tourism/chat/",
                    {"message": "إيه أفضل الأماكن في الخارجة؟"},
                    format="json",
                )
                self.assertEqual(ar_res.status_code, 200)
                self.assertEqual(ar_res.data.get("language"), "ar")
                ar_call = captured_calls[1]
                self.assertIn("Egyptian Arabic", ar_call["config"].system_instruction)
                self.assertIn("Egyptian Arabic", ar_call["contents"])

        # 3. Verify grounded fallback outputs pure English (zero Arabic) even for Governor & general English queries
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}):
            for msg in [
                "Who is the governor of New Valley?",
                "Hello, tell me about New Valley!",
                "What are the best hotels in Dakhla?",
                "Why should New Valley Hub win the hackathon?",
            ]:
                res = self.client.post("/api/tourism/chat/", {"message": msg}, format="json")
                self.assertEqual(res.status_code, 200)
                self.assertTrue(res.data.get("fallback"))
                self.assertEqual(res.data.get("language"), "en")
                self.assertIsNone(
                    ar_re.search(res.data["response"]),
                    f"English fallback leaked Arabic for {msg!r}: {res.data['response']!r}",
                )

            ar_gov = self.client.post(
                "/api/tourism/chat/",
                {"message": "مين محافظ الوادي الجديد؟"},
                format="json",
            )
            self.assertEqual(ar_gov.status_code, 200)
            self.assertEqual(ar_gov.data.get("language"), "ar")
            self.assertIsNotNone(ar_re.search(ar_gov.data["response"]))
