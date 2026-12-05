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
