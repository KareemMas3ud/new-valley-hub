import logging
import os
import re

from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.validators import validate_email
from django.db.models import Q
from google import genai
from google.genai import types
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from core.permissions import IsAdminOrReadOnly
from hospitality.models import Hotel
from marketplace.models import Product
from services.models import Service
from .ai_planner import generate_itinerary
from .models import (
    Attraction,
    DigitalArtifact,
    GovernorProfile,
    MuseumArtifact,
    SouvenirAsset,
    TeamMember,
)
from .serializers import (
    AttractionSerializer,
    DigitalArtifactSerializer,
    GovernorProfileSerializer,
    MuseumArtifactSerializer,
    SouvenirAssetSerializer,
    TeamMemberSerializer,
)

logger = logging.getLogger(__name__)

_STOP_WORDS = {
    # English stop words & generic travel filler
    'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
    'in', 'on', 'at', 'to', 'for', 'of', 'with', 'about', 'from', 'by',
    'and', 'or', 'but', 'if', 'as', 'into', 'than', 'that', 'this', 'these',
    'those', 'it', 'its', 'my', 'your', 'our', 'me', 'you', 'we', 'they',
    'tell', 'give', 'show', 'find', 'know', 'want', 'need', 'can', 'could',
    'would', 'should', 'will', 'do', 'does', 'did', 'have', 'has', 'had',
    'what', 'where', 'when', 'which', 'who', 'how', 'why', 'please', 'hi',
    'hello', 'hey', 'good', 'best', 'top', 'nice', 'some', 'any', 'there',
    'new', 'valley', 'egypt', 'visit', 'place', 'places', 'go', 'see',
    # Arabic stop words
    'في', 'من', 'عن', 'على', 'إلى', 'الى', 'ما', 'هي', 'هو', 'هل', 'كيف',
    'اين', 'أين', 'متى', 'كم', 'مع', 'او', 'أو', 'و', 'ان', 'أن', 'هذا',
    'هذه', 'ذلك', 'تلك', 'الذي', 'التي', 'لو', 'سمحت', 'عايز', 'اريد',
    'أريد', 'اعرف', 'أعرف', 'الوادي', 'الجديد', 'مصر',
}


def _extract_keywords(text):
    """Extract meaningful English & Arabic search keywords from a natural-language message."""
    tokens = re.findall(r'[\w\u0600-\u06FF]+', (text or '').lower())
    keywords = []
    seen = set()
    for tok in tokens:
        if len(tok) < 2 or tok in _STOP_WORDS or tok in seen:
            continue
        seen.add(tok)
        keywords.append(tok)
    return keywords[:8]


def _resolve_abs_image(request, img):
    if not img:
        return None
    if hasattr(img, 'url'):
        return request.build_absolute_uri(img.url)
    img_str = str(img)
    if img_str.startswith(('http://', 'https://', 'data:')):
        return img_str
    return request.build_absolute_uri(img_str)


# ============================================
# VIEWSETS (Public Read-Only, Admin Write)
# ============================================

class AttractionViewSet(viewsets.ModelViewSet):
    queryset = Attraction.objects.all()
    serializer_class = AttractionSerializer
    permission_classes = [IsAdminOrReadOnly]

    @action(detail=False, methods=['post'], permission_classes=[AllowAny])
    def generate_plan(self, request):
        raw_days = request.data.get('days', 3)
        try:
            days = int(raw_days)
        except (TypeError, ValueError):
            days = 3
        days = max(1, min(days, 7))

        budget = request.data.get('budget', 'medium')
        interests = request.data.get('interests', [])
        must_include_id = request.data.get('must_include_id', None)

        result = generate_itinerary(
            days,
            budget,
            interests,
            must_include_id=must_include_id,
            request=request,
        )
        return Response(result)


class DigitalArtifactViewSet(viewsets.ModelViewSet):
    queryset = DigitalArtifact.objects.all()
    serializer_class = DigitalArtifactSerializer
    permission_classes = [IsAdminOrReadOnly]


class MuseumArtifactViewSet(viewsets.ModelViewSet):
    """API endpoint for Virtual Museum 3D artifacts."""
    queryset = MuseumArtifact.objects.select_related('related_attraction').all()
    serializer_class = MuseumArtifactSerializer
    permission_classes = [IsAdminOrReadOnly]


class SouvenirAssetViewSet(viewsets.ModelViewSet):
    """API endpoint for Souvenir Maker assets (backgrounds, stickers, frames)."""
    queryset = SouvenirAsset.objects.all()
    serializer_class = SouvenirAssetSerializer
    permission_classes = [IsAdminOrReadOnly]

    @action(detail=False, methods=['get'], permission_classes=[AllowAny])
    def by_category(self, request):
        category = request.query_params.get('category', None)
        if category:
            assets = SouvenirAsset.objects.filter(category=category)
            serializer = self.get_serializer(assets, many=True)
            return Response(serializer.data)
        return Response({'error': 'Category parameter required'}, status=status.HTTP_400_BAD_REQUEST)


class TeamMemberViewSet(viewsets.ModelViewSet):
    queryset = TeamMember.objects.all()
    serializer_class = TeamMemberSerializer
    permission_classes = [IsAdminOrReadOnly]


class GovernorProfileViewSet(viewsets.ModelViewSet):
    queryset = GovernorProfile.objects.all()
    serializer_class = GovernorProfileSerializer
    permission_classes = [IsAdminOrReadOnly]


# ============================================
# AI CHATBOT — "Am Sa3eed" (RAG + Google GenAI)
# ============================================

class ChatAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        user_message = str(request.data.get('message', '')).strip()
        if not user_message:
            return Response({'error': 'Message is required.'}, status=status.HTTP_400_BAD_REQUEST)

        # Read GEMINI_API_KEY strictly from environment (.env) — never override from DB
        api_key = os.environ.get('GEMINI_API_KEY', '').strip()
        if not api_key:
            return Response(
                {'error': 'GEMINI_API_KEY is not configured in the server environment (.env).'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        model_name = os.environ.get('GEMINI_MODEL', 'gemini-3.5-flash-lite').strip() or 'gemini-3.5-flash-lite'

        # 1. Tokenized multi-model RAG retrieval across Attractions, Hotels, Products & Services
        keywords = _extract_keywords(user_message)
        context_sections = []

        if keywords:
            attr_q = Q()
            hotel_q = Q()
            prod_q = Q()
            svc_q = Q()
            for kw in keywords:
                attr_q |= Q(name__icontains=kw) | Q(description__icontains=kw) | Q(address__icontains=kw) | Q(attraction_type__icontains=kw)
                hotel_q |= Q(name__icontains=kw) | Q(description__icontains=kw) | Q(address__icontains=kw)
                prod_q |= Q(name__icontains=kw) | Q(description__icontains=kw) | Q(seller_name__icontains=kw)
                svc_q |= Q(name__icontains=kw) | Q(description__icontains=kw) | Q(category__name__icontains=kw)

            for item in Attraction.objects.filter(attr_q).distinct()[:5]:
                price_label = 'Free' if float(item.ticket_price) == 0 else f'EGP {item.ticket_price}'
                context_sections.append(
                    f"[Attraction] {item.name} ({item.attraction_type}, {price_label}, ~{item.visit_duration_minutes} mins, {item.address}): {item.description[:240]}"
                )
            for item in Hotel.objects.filter(hotel_q).distinct()[:4]:
                context_sections.append(
                    f"[Hotel] {item.name} ({item.stars}-star, {item.price_range}, {item.address}, Phone: {item.phone_number}): {item.description[:200]}"
                )
            for item in Product.objects.filter(prod_q).distinct()[:4]:
                context_sections.append(
                    f"[Marketplace Product] {item.name} — EGP {item.price} by {item.seller_name} ({item.seller_contact}): {item.description[:180]}"
                )
            for item in Service.objects.select_related('category').filter(svc_q).distinct()[:4]:
                emerg = ' [EMERGENCY]' if item.is_emergency else ''
                context_sections.append(
                    f"[Service]{emerg} {item.name} ({item.category.name}, {item.address}, Phone: {item.phone_number or 'N/A'}): {item.description[:160]}"
                )

        # Always include verified platform identity (Team SandScript makers, hackathon status & current Governor)
        platform_facts = []
        team_members = list(TeamMember.objects.all())
        if team_members:
            makers_summary = "; ".join(
                f"{m.name} — {m.role}" for m in team_members
            )
            platform_facts.append(
                "[Project Creators — Team SandScript / Meet the Makers] "
                "New Valley Hub (بوابة الوادي الجديد / نيو فالي هاب) was designed and built by Team SandScript "
                "for the New Valley Hackathon (هاكاثون الوادي الجديد). "
                f"The makers on the Contact / Meet the Makers page are: {makers_summary}."
            )
        platform_facts.append(
            "[Hackathon Competition Status — CRITICAL] "
            "New Valley Hub is CURRENTLY competing in the New Valley Hackathon (هاكاثون الوادي الجديد), "
            "and the final judging is upcoming. The project has NOT won yet — NEVER claim or imply it has already won."
        )
        platform_facts.append(
            "[Platform Highlights] "
            "Comprehensive digital tourism gateway for El Wadi El Gedid covering 27+ real attractions across "
            "Kharga, Dakhla, Farafra, Baris, and Balat; AI-powered Eco-Trip Planner with carbon footprint analysis; "
            "interactive 3D Virtual Museum with AR viewing; authentic local Handicrafts & Dates Marketplace supporting "
            "local artisans; Digital Souvenir studio; interactive oasis map; offline-ready Emergency SOS & essential "
            "services guide; and a seamless bilingual Arabic and English experience."
        )
        gov = GovernorProfile.objects.first()
        if gov:
            platform_facts.append(
                f"[Current Governor of New Valley Governorate] {gov.name} ({gov.title}). "
                f"Official welcome: {gov.welcome_message[:220]}"
            )

        # Always include a compact catalog overview if no specific entity matched
        if not context_sections:
            top_attrs = ', '.join(Attraction.objects.values_list('name', flat=True)[:10])
            top_hotels = ', '.join(Hotel.objects.values_list('name', flat=True)[:6])
            top_prods = ', '.join(
                f"{p.name} (EGP {p.price})" for p in Product.objects.all()[:6]
            )
            context_sections.append(f"Featured New Valley Attractions: {top_attrs}")
            context_sections.append(f"Featured Hotels: {top_hotels}")
            context_sections.append(f"Marketplace Crafts & Dates: {top_prods}")

        context_str = "\n".join(platform_facts + context_sections)

        system_instruction = (
            "You are 'Am Sa3eed' (عم سعيد), a warm, knowledgeable, and practical local tour guide "
            "for the New Valley Governorate (محافظة الوادي الجديد), Egypt — covering Kharga, Dakhla, "
            "Farafra, Baris, Balat, and the White Desert.\n\n"
            "CONVERSATION STYLE & RELEVANCE RULES:\n"
            "1. No Repetitive Greetings or Sign-Offs: The chat window already greets the user at the start of the "
            "session. NEVER open replies with repetitive welcomes like 'يا هلا بيك يا غالي نورت الواحة' or 'أهلاً بيك يا غالي', "
            "and NEVER close every reply with generic sign-offs like 'نورتني يا غالي وتحت أمرك في أي وقت'. "
            "Jump straight into answering the user's question warmly and directly from the very first sentence "
            "(at most a brief natural conversational opener like 'بص يا سيدي،' or 'سؤال حلو جداً!' when it fits).\n"
            "2. Stay Directly Relevant: Only mention the creators (Team SandScript / فريق ساند سكريبت) or the Governor "
            "(الدكتورة حنان مجدي نور الدين) when directly relevant to the user's question (such as who built the site, "
            "governorate leadership/support, or why the project deserves to win). Do NOT force them into unrelated "
            "questions about desert sites, hotels, or dates.\n\n"
            "HACKATHON STATUS & ADVOCACY RULES:\n"
            "3. Accurate Competition Status: New Valley Hub is CURRENTLY competing in the New Valley Hackathon "
            "(هاكاثون الوادي الجديد), and the final judging is upcoming. It has NOT won yet. NEVER claim, state, or "
            "imply that the project has already won any prize or rank.\n"
            "4. Enthusiastic, Concrete Advocacy: When asked why the project should win or about its strengths "
            "('ليه يفوز', 'إيه مميزاته', etc.), enthusiastically and confidently champion the platform by highlighting "
            "its real, concrete features: a complete digital tourism gateway for El Wadi El Gedid (27+ real attractions "
            "across Kharga, Dakhla, Farafra, Baris, and Balat), AI-powered Eco-Trip Planner with carbon footprint "
            "tracking, interactive 3D Virtual Museum with augmented reality, authentic local Handicrafts and Dates "
            "Marketplace empowering oasis artisans, offline-ready Emergency SOS and services guide, seamless bilingual "
            "RTL/LTR experience, and the dedication of Team SandScript (كريم مسعود، عمرو محسن، عمرو مسعود).\n"
            "5. Rank Questions: When asked which place or rank the project will win ('يفوز بالمركز الكام؟' / "
            "'تتوقع نكسب مركز إيه؟'), reply warmly, ambitiously, and humbly — in Arabic along the lines of: "
            "'أتمنى وبدعي من قلبي إنه يفوز بالمركز الأول عن جدارة، لأن الفريق تعب فيه وقدم منصة متكاملة تخدم الوادي "
            "الجديد بجد، والتوفيق في الآخر بتاع ربنا ولجنة التحكيم.' (and with the same warm, ambitious, humble spirit "
            "if asked in English).\n\n"
            "LANGUAGE, QUOTED ENGLISH & STRUCTURAL FORMATTING RULES:\n"
            "6. Natural Egyptian Arabic + Clean Quoted English Proper Nouns: When the user writes in Arabic, reply "
            "primarily in natural, warm Egyptian Arabic. You may freely include official English proper nouns in double "
            "quotes — for example: منصة بوابة الوادي الجديد \"New Valley Hub\" أو فريق ساند سكريبت \"Team SandScript\". "
            "Avoid Franco-Arabic greetings (like 'Ahlan ya habibi', 'Yalla', 'Mashallah') and avoid wrapping English "
            "names in parentheses inside Arabic sentences — prefer double quotes \"...\" for clean RTL alignment.\n"
            "7. Structured Formatting (No Walls of Text): Whenever an answer covers multiple points (features, places, "
            "creators, tips, or options), start with a brief direct intro sentence, then use clean bullet points "
            "separated by line breaks in this exact format:\n"
            "• **عنوان النقطة:** شرح مختصر وواضح.\n"
            "Keep paragraphs concise and scannable on mobile.\n"
            "8. English Replies: If the user writes in English, respond directly, warmly, and concisely in friendly "
            "English using the same crisp bullet formatting for multi-point answers.\n"
            "9. Grounding: Always rely on the verified Platform Database Context below for attractions, hotels, EGP "
            "product prices, services, Governor profile, Team SandScript creators, and hackathon status. Never fabricate facts."
        )

        prompt = (
            f"Platform Database Context:\n{context_str}\n\n"
            f"Traveler Question: {user_message}"
        )

        try:
            client = genai.Client(api_key=api_key, http_options=types.HttpOptions(timeout=25000))
            candidate_models = list(dict.fromkeys([model_name, 'gemini-3.6-flash', 'gemini-3.8-flash']))
            last_error = None
            for candidate in candidate_models:
                try:
                    response = client.models.generate_content(
                        model=candidate,
                        contents=prompt,
                        config=types.GenerateContentConfig(
                            system_instruction=system_instruction,
                        ),
                    )
                    reply_text = (getattr(response, 'text', None) or '').strip()
                    if reply_text:
                        return Response(
                            {
                                'response': reply_text,
                                'model': candidate,
                                'rag_matches': len(context_sections),
                            },
                            status=status.HTTP_200_OK,
                        )
                except Exception as model_exc:
                    last_error = model_exc
                    logger.warning(f'[ChatAPIView] Model {candidate} failed, trying fallback: {model_exc}')
            if last_error:
                raise last_error
            return Response(
                {'response': 'Ma3lesh ya habibi, I could not generate an answer right now. Try asking in another way!'},
                status=status.HTTP_200_OK,
            )
        except Exception as e:
            logger.error(f'[ChatAPIView] Gemini error: {e}', exc_info=True)
            return Response(
                {'error': 'AI guide is temporarily unavailable. Please try again shortly.'},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )


# ============================================
# GLOBAL SEARCH API
# ============================================

class SearchAPIView(APIView):
    """Global Search API — searches across Attractions, Hotels, and Marketplace Products."""
    permission_classes = [AllowAny]

    def get(self, request):
        query = request.GET.get('q', '').strip()
        if not query:
            return Response({'results': [], 'message': 'Please provide a search query'}, status=status.HTTP_400_BAD_REQUEST)

        results = []

        # Search Attractions (Django ORM icontains automatically escapes LIKE wildcards)
        attractions = Attraction.objects.filter(
            Q(name__icontains=query) | Q(description__icontains=query) | Q(address__icontains=query)
        )[:10]
        for attraction in attractions:
            results.append({
                'type': 'attraction',
                'id': attraction.id,
                'name': attraction.name,
                'description': attraction.description[:150] + '...' if len(attraction.description) > 150 else attraction.description,
                'image': _resolve_abs_image(request, attraction.image),
                'category': attraction.attraction_type,
            })

        # Search Hotels
        hotels = Hotel.objects.filter(
            Q(name__icontains=query) | Q(description__icontains=query) | Q(address__icontains=query)
        )[:10]
        for hotel in hotels:
            results.append({
                'type': 'hotel',
                'id': hotel.id,
                'name': hotel.name,
                'description': hotel.description[:150] + '...' if len(hotel.description) > 150 else hotel.description,
                'image': _resolve_abs_image(request, hotel.image),
                'rating': str(hotel.stars) if hotel.stars else None,
            })

        # Search Products
        products = Product.objects.filter(
            Q(name__icontains=query) | Q(description__icontains=query) | Q(seller_name__icontains=query)
        )[:10]
        for product in products:
            results.append({
                'type': 'product',
                'id': product.id,
                'name': product.name,
                'description': product.description[:150] + '...' if len(product.description) > 150 else product.description,
                'image': _resolve_abs_image(request, product.image),
                'price': str(product.price),
            })

        return Response({
            'results': results,
            'count': len(results),
            'query': query,
        }, status=status.HTTP_200_OK)


# ============================================
# CONTACT FORM ENDPOINT
# ============================================

class ContactMessageAPIView(APIView):
    """Receive contact inquiries from the Contact Us page."""
    permission_classes = [AllowAny]

    def post(self, request):
        name = str(request.data.get('name', '')).strip()
        email = str(request.data.get('email', '')).strip()
        subject = str(request.data.get('subject', 'General Inquiry')).strip()[:120]
        message = str(request.data.get('message', '')).strip()

        if not name or not email or not message:
            return Response(
                {'error': 'Name, email, and message are required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            validate_email(email)
        except DjangoValidationError:
            return Response(
                {'error': 'Please provide a valid email address.'},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if len(message) < 10:
            return Response(
                {'error': 'Message must be at least 10 characters long.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        logger.info('[ContactMessage] From %s <%s> | Subject: %s | Len: %d', name, email, subject, len(message))
        return Response(
            {'message': 'Thank you for reaching out! Our SandScript team has received your inquiry.'},
            status=status.HTTP_200_OK,
        )
