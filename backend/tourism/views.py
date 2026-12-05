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
from .ai_planner import (
    _build_thinking_config,
    _is_auth_error,
    generate_itinerary,
)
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


_AR_TO_EN_RAG_MAP = {
    'الخارجة': 'kharga',
    'خارجة': 'kharga',
    'الداخلة': 'dakhla',
    'داخلة': 'dakhla',
    'الفرافرة': 'farafra',
    'فرافرة': 'farafra',
    'بلاط': 'balat',
    'باريس': 'baris',
    'الجلف': 'gilf',
    'جلف': 'gilf',
    'البيضاء': 'white',
    'الكريستال': 'crystal',
    'هيبس': 'hibis',
    'البجوات': 'bagawat',
    'بجوات': 'bagawat',
    'القصر': 'qasr',
    'قصر': 'qasr',
    'دوش': 'dush',
    'الغويطة': 'ghweita',
    'الزيان': 'zaiyan',
    'اللبخة': 'labeka',
    'متحف': 'museum',
    'المتحف': 'museum',
    'فندق': 'hotel',
    'فنادق': 'hotel',
    'إقامة': 'lodge',
    'اقامة': 'lodge',
    'منتجع': 'resort',
    'بلح': 'date',
    'تمر': 'date',
    'تمور': 'date',
    'فخار': 'pottery',
    'عسل': 'honey',
    'زيتون': 'olive',
    'نخيل': 'palm',
    'سجاد': 'kilim',
    'كليم': 'kilim',
    'مستشفى': 'hospital',
    'المستشفى': 'hospital',
    'شرطة': 'police',
    'إسعاف': 'ambulance',
    'اسعاف': 'ambulance',
    'صيدلية': 'pharmacy',
    'بنك': 'bank',
    'بنزين': 'gas',
    'وقود': 'gas',
    'مطعم': 'restaurant',
    'عيادة': 'clinic',
}


def _extract_keywords(text):
    """Extract meaningful English & Arabic search keywords (with AR->EN oasis/entity bridging)."""
    tokens = re.findall(r'[\w\u0600-\u06FF]+', (text or '').lower())
    keywords = []
    seen = set()
    for tok in tokens:
        if len(tok) < 2 or tok in _STOP_WORDS:
            continue
        if tok not in seen:
            seen.add(tok)
            keywords.append(tok)
        mapped = _AR_TO_EN_RAG_MAP.get(tok)
        if mapped and mapped not in seen:
            seen.add(mapped)
            keywords.append(mapped)
    return keywords[:10]


def _is_arabic_message(text):
    """Detect whether the user message contains Arabic Unicode characters."""
    return bool(re.search(r'[\u0600-\u06FF]', text or ''))


def _english_governor_fields(gov):
    """Return clean English-only Governor metadata when DB fields are stored in Arabic."""
    name = (gov.name or '').strip() or 'Dr. Hanan Magdy Nour El-Din'
    title = (gov.title or '').strip() or 'Governor of New Valley Governorate'
    welcome = (gov.welcome_message or '').strip()
    if _is_arabic_message(name):
        name = 'Dr. Hanan Magdy Nour El-Din'
    if _is_arabic_message(title):
        title = 'Governor of New Valley Governorate'
    if not welcome or _is_arabic_message(welcome):
        welcome = (
            'Dedicated to advancing executive leadership, sustainable desert development, '
            'and digital tourism across New Valley Governorate.'
        )
    return name, title, welcome[:220].strip()


def _build_grounded_fallback_reply(
    user_message,
    matched_attrs,
    matched_hotels,
    matched_prods,
    matched_svcs,
    context_sections,
    team_members,
    gov,
    is_ar=None,
):
    """
    Build a concise, natural, DB-grounded Arabic or English Am Sa3eed reply
    ONLY when Gemini is unavailable, times out, hits 429/5xx, or has no API key.
    """
    is_ar = _is_arabic_message(user_message) if is_ar is None else bool(is_ar)
    q = (user_message or '').lower()

    attr_count = Attraction.objects.count()
    hotel_count = Hotel.objects.count()
    prod_count = Product.objects.count()
    svc_count = Service.objects.count()

    def _has_any(terms):
        return any(term in q for term in terms)

    # 1. Hackathon competition / rank / why-win questions
    if _has_any((
        'hackathon', 'win', 'winner', 'prize', 'rank', 'judg', 'competi',
        'هاكاثون', 'يفوز', 'هيفوز', 'نكسب', 'تكسب', 'فاز', 'المركز', 'مركز', 'جائزة', 'تحكيم', 'مميزات',
    )):
        is_rank_q = _has_any(('rank', 'which place', 'what place', 'first place', 'مركز', 'الكام', 'كام'))
        makers_str = '، '.join(m.name for m in team_members) if team_members else 'كريم مسعود، عمرو محسن، عمرو مسعود'
        makers_en = ', '.join(m.name for m in team_members) if team_members else 'Team SandScript'
        if is_ar:
            intro = (
                'أتمنى وبدعي من قلبي إن بوابة الوادي الجديد "New Valley Hub" تفوز بالمركز الأول عن جدارة، '
                'لأنها لسه بتشارك حالياً في هاكاثون الوادي الجديد ومستنية التحكيم النهائي — ولسه ما فازتش لحد دلوقتي، '
                'والتوفيق في الآخر بتاع ربنا ولجنة التحكيم. دي أبرز نقاط قوتها:'
                if is_rank_q
                else 'بوابة الوادي الجديد "New Valley Hub" بتشارك حالياً في هاكاثون الوادي الجديد ومستنية التحكيم النهائي '
                '— يعني لسه ما فازتش لحد دلوقتي — لكنها بتستحق تنافس بقوة للأسباب دي:'
            )
            bullets = [
                f'• **دليل سياحي شامل:** بتغطي {attr_count} مزار حقيقي عبر الواحات الخمسة (الخارجة، الداخلة، الفرافرة، بلاط، باريس) والجلف الكبير مع {hotel_count} فندق ونُزل بيئي.',
                '• **مخطط رحلات بيئي ذكي:** أداة `/planner` بتجمع المزارات حسب الواحة وتحسب الانبعاثات الكربونية لتقليل التلوث ودعم السياحة المستدامة.',
                '• **متحف افتراضي ثلاثي الأبعاد:** تجربة `/museum` بالواقع المعزز، وخريطة تفاعلية `/map`، وبطاقات تذكارية رقمية `/souvenir`.',
                f'• **سوق الحرف والتمور بدون عمولة:** `/marketplace` فيه {prod_count} منتج أصلي من أهل الواحات مباشرة لدعم الاقتصاد المحلي.',
                f'• **خدمات وطوارئ تعمل بدون إنترنت:** `/services` فيها {svc_count} خدمة ومستشفيات ونداء استغاثة، وبمجهود فريق ساند سكريبت "Team SandScript" ({makers_str}).',
            ]
            return intro + '\n' + '\n'.join(bullets)
        intro = (
            'I truly hope "New Valley Hub" earns 1st place on merit — it is currently competing in the New Valley Hackathon '
            'with final judging still ahead (it has not won yet), and the final decision rests with the judges. Here is why it stands out:'
            if is_rank_q
            else '"New Valley Hub" is currently competing in the New Valley Hackathon with final judging upcoming (it has not won yet). '
            'Here is what makes the platform genuinely strong:'
        )
        bullets = [
            f'• **Complete Oasis Coverage:** {attr_count} real landmarks across Kharga, Dakhla, Farafra, Balat, Baris, and Gilf Kebir, plus {hotel_count} hotels and eco-lodges.',
            '• **Eco-Trip Planner (SDG 13):** `/planner` clusters stops by oasis to cut travel distance and tracks CO2 savings.',
            '• **3D Virtual Museum & Interactive Map:** AR artifact viewing in `/museum`, category-mapped pins in `/map`, and custom postcards in `/souvenir`.',
            f'• **0% Commission Artisan Marketplace (SDG 8):** {prod_count} authentic dates, pottery, and palm-craft items in `/marketplace` connecting travelers directly to local makers.',
            f'• **Offline-Ready Safety & Team:** {svc_count} essential services & SOS support in `/services`, built with care by "Team SandScript" ({makers_en}).',
        ]
        return intro + '\n' + '\n'.join(bullets)

    # 2. Creators / Team SandScript
    if _has_any((
        'who built', 'who made', 'who created', 'creator', 'makers', 'team', 'sandscript', 'developer',
        'مين عمل', 'مين صمم', 'مين طور', 'مين بنى', 'فريق', 'ساند سكريبت', 'المطورين', 'أصحاب المشروع', 'صناع',
    )):
        if is_ar:
            intro = (
                'منصة بوابة الوادي الجديد "New Valley Hub" اتصممت واتبنت بالكامل بإيد فريق ساند سكريبت '
                '"Team SandScript" للمشاركة في هاكاثون الوادي الجديد (المشروع لسه بينافس حالياً ومستني التحكيم النهائي):'
            )
            bullets = [
                f'• **"{m.name}":** {m.role or "عضو في فريق التطوير"}'
                for m in team_members
            ] or ['• **فريق ساند سكريبت "Team SandScript":** مطوري منصة بوابة الوادي الجديد.']
            bullets.append('• **تواصل مع الفريق:** تقدر تتعرف عليهم وتتواصل معاهم من صفحة `/contact`.')
            return intro + '\n' + '\n'.join(bullets)
        intro = (
            '"New Valley Hub" was designed and built by "Team SandScript" for the New Valley Hackathon '
            '(currently competing with final judging upcoming — not yet won):'
        )
        bullets = [
            f'• **{m.name}:** {m.role or "Team Member"}'
            for m in team_members
        ] or ['• **Team SandScript:** Creators of New Valley Hub.']
        bullets.append('• **Reach the Makers:** Visit `/contact` to view profiles or send a message.')
        return intro + '\n' + '\n'.join(bullets)

    # 3. Governor / Leadership
    if _has_any(('governor', 'hanan', 'leadership', 'محافظ', 'حنان', 'المحافظة')):
        if gov:
            if is_ar:
                excerpt = (gov.welcome_message or '')[:220].strip()
                return (
                    f'محافظ الوادي الجديد الحالية هي **{gov.name}**:\n'
                    f'• **المنصب:** {gov.title}.\n'
                    f'• **رسالة الترحيب:** {excerpt}...'
                )
            gov_name_en, gov_title_en, gov_welcome_en = _english_governor_fields(gov)
            return (
                f'The current Governor of New Valley Governorate is **{gov_name_en}**:\n'
                f'• **Title:** {gov_title_en}.\n'
                f'• **Official Focus:** {gov_welcome_en}'
            )

    # 4. Emergency & Essential Services
    if _has_any((
        'emergency', 'sos', 'hospital', 'police', 'ambulance', 'pharmacy', 'clinic', 'fire', 'bank', 'atm',
        'gas', 'fuel', 'service', 'rescue', 'permit',
        'طوارئ', 'مستشفى', 'اسعاف', 'إسعاف', 'شرطة', 'صيدلية', 'مطافي', 'بنك', 'بنزين', 'وقود', 'خدمات', 'عيادة', 'إنقاذ', 'تصريح',
    )):
        svcs = matched_svcs or list(Service.objects.select_related('category').all()[:5])
        if is_ar:
            lines = [
                'دي أرقام الطوارئ الأساسية وأهم الخدمات المتاحة في الوادي الجديد:',
                '• **أرقام الطوارئ في مصر:** الإسعاف 123 — النجدة 122 — شرطة السياحة 126 — المطافي 180 — إنقاذ الطرق السريعة 01221110000.',
            ]
            for s in svcs[:4]:
                phone = s.phone_number or 'متاح عبر دليل الخدمات'
                tag = ' (طوارئ 24/7)' if s.is_24_hours else ''
                lines.append(f'• **"{s.name}"{tag}:** {s.address} — تليفون: {phone}.')
            lines.append('• **الدليل الكامل:** تقدر تلاقي كل الخدمات وتفاصيلها حتى بدون إنترنت في `/services` و `/map`.')
            return '\n'.join(lines)
        lines = [
            'Here are the critical emergency hotlines and verified New Valley services:',
            '• **Egypt Emergency Numbers:** Ambulance 123 · Police 122 · Tourist Police 126 · Fire 180 · Highway Rescue 01221110000.',
        ]
        for s in svcs[:4]:
            phone = s.phone_number or 'See Services directory'
            hrs = ' (24/7)' if s.is_24_hours else ''
            lines.append(f'• **{s.name}{hrs}:** {s.category.name} — {s.address} (Phone: {phone}).')
        lines.append('• **Full Directory:** Browse all services offline in `/services` or locate them on `/map`.')
        return '\n'.join(lines)

    # 5. Hotels & Eco-Lodges
    if _has_any((
        'hotel', 'stay', 'lodge', 'resort', 'camp', 'accommodation', 'sleep', 'room',
        'فندق', 'فنادق', 'إقامة', 'اقامة', 'نزل', 'منتجع', 'مبيت', 'كامب', 'غرفة',
    )):
        hotels = matched_hotels or list(Hotel.objects.order_by('-stars', 'id')[:5])
        if is_ar:
            lines = ['دي أفضل خيارات الإقامة والنُزل البيئية في واحات الوادي الجديد:']
            for h in hotels[:5]:
                phone = f' — تليفون: {h.phone_number}' if h.phone_number else ''
                lines.append(f'• **"{h.name}":** {h.stars} نجوم ({h.price_range}) في {h.address}{phone}.')
            lines.append('• **تصفح كل الفنادق:** شوف الأسعار والفلترة حسب الواحة في `/hotels`.')
            return '\n'.join(lines)
        lines = ['Here are top hotels and eco-lodges across the New Valley oases:']
        for h in hotels[:5]:
            phone = f' · Phone: {h.phone_number}' if h.phone_number else ''
            lines.append(f'• **{h.name}:** {h.stars}-star ({h.price_range}) in {h.address}{phone}.')
        lines.append('• **Browse All Stays:** Filter by oasis, stars, and price tier in `/hotels`.')
        return '\n'.join(lines)

    # 6. Marketplace Products, Dates & Crafts
    if _has_any((
        'market', 'product', 'craft', 'date', 'dates', 'medjool', 'pottery', 'honey', 'olive', 'palm',
        'kilim', 'buy', 'price', 'egp', 'shop', 'artisan',
        'سوق', 'منتجات', 'بلح', 'تمر', 'تمور', 'فخار', 'عسل', 'زيتون', 'حرف', 'يدوية', 'سعر', 'أسعار', 'اسعار', 'شراء', 'هدايا', 'تذكارات',
    )):
        prods = matched_prods or list(Product.objects.all()[:5])
        if is_ar:
            lines = ['دي منتجات أصلية من حرفيي ومزارعي الوادي الجديد بدون أي عمولة:']
            for p in prods[:5]:
                lines.append(f'• **"{p.name}":** السعر {p.price} جنيه مصري — من "{p.seller_name}" ({p.seller_contact}).')
            lines.append('• **اطلب مباشرة:** تصفح كل التمور والفخار والمشغولات واطلب عبر واتساب من `/marketplace`.')
            return '\n'.join(lines)
        lines = ['Here are authentic New Valley dates and handicrafts (0% commission — direct to local artisans):']
        for p in prods[:5]:
            lines.append(f'• **{p.name}:** EGP {p.price} — by {p.seller_name} ({p.seller_contact}).')
        lines.append('• **Shop Direct:** Browse all products and order via WhatsApp in `/marketplace`.')
        return '\n'.join(lines)

    # 7. Itinerary / Eco-Trip Planning
    if _has_any((
        'plan', 'itinerary', 'trip', 'days', 'route', 'eco', 'co2', 'carbon',
        'خطة', 'برنامج', 'رحلة', 'أيام', 'ايام', 'جدول', 'بيئي', 'كربون', 'مسار',
    )):
        top_sites = list(Attraction.objects.all()[:12])
        kharga_top = [a.name for a in top_sites if a.oasis_center in ('kharga', 'baris')][:2]
        dakhla_top = [a.name for a in top_sites if a.oasis_center in ('dakhla', 'balat')][:2]
        farafra_top = [a.name for a in top_sites if a.oasis_center == 'farafra'][:2]
        if is_ar:
            kharga_ar = ' و '.join(f'"{n}"' for n in kharga_top) or '"Temple of Hibis"'
            dakhla_ar = ' و '.join(f'"{n}"' for n in dakhla_top) or '"Al-Qasr Islamic Village"'
            farafra_ar = ' و '.join(f'"{n}"' for n in farafra_top) or '"White Desert National Park"'
            lines = [
                'أفضل طريقة تزور بيها الوادي الجديد وتقلل المسافات والانبعاثات هي تقسيم الرحلة حسب الواحة:',
                f'• **اليوم الأول — الخارجة وباريس:** ابدأ بأشهر المعالم زي {kharga_ar}.',
                f'• **اليوم الثاني — الداخلة وبلاط:** استمتع بالتراث الإسلامي والمباني الطينية في {dakhla_ar}.',
                f'• **اليوم الثالث — الفرافرة والصحراء البيضاء:** اختم رحلتك بمغامرة صحراوية في {farafra_ar}.',
                '• **خطط رحلتك فوراً:** جرّب مخطط الرحلات البيئي في `/planner` عشان يحسب لك التكلفة وكمية ثاني أكسيد الكربون الموفّرة.',
            ]
            return '\n'.join(lines)
        lines = [
            'The smartest, lowest-carbon way to explore New Valley is grouping days by oasis cluster:',
            f'• **Day 1 — Kharga & Baris:** Start with flagship heritage such as {", ".join(kharga_top) or "Temple of Hibis & Al-Bagawat"}.',
            f'• **Day 2 — Dakhla & Balat:** Explore mud-brick heritage and temples like {", ".join(dakhla_top) or "Al-Qasr Islamic Village"}.',
            f'• **Day 3 — Farafra & White Desert:** Cap off with surreal desert landscapes like {", ".join(farafra_top) or "White Desert National Park"}.',
            '• **Generate Custom Plan:** Use `/planner` for a tailored 1–7 day route with CO2 savings and eco-lodge suggestions.',
        ]
        return '\n'.join(lines)

    # 8. Direct DB RAG matches (specific attraction / oasis / hotel / product / service asked about)
    if matched_attrs or matched_hotels or matched_prods or matched_svcs:
        if is_ar:
            lines = ['دي أقرب المعلومات الموثّقة من دليل الوادي الجديد لسؤالك:']
            for a in matched_attrs[:4]:
                price_txt = 'مجاني' if float(a.ticket_price) == 0 else f'{a.ticket_price} جنيه'
                lines.append(
                    f'• **"{a.name}":** في {a.address} — التذكرة: {price_txt}، مدة الزيارة حوالي {a.visit_duration_minutes} دقيقة. {a.description[:130]}'
                )
            for h in matched_hotels[:2]:
                lines.append(f'• **فندق "{h.name}":** {h.stars} نجوم ({h.price_range}) في {h.address}.')
            for p in matched_prods[:2]:
                lines.append(f'• **منتج "{p.name}":** {p.price} جنيه من "{p.seller_name}".')
            for s in matched_svcs[:2]:
                lines.append(f'• **خدمة "{s.name}":** {s.address} — تليفون: {s.phone_number or "متاح بالدليل"}.')
            lines.append('• **استكشف أكتر:** شوف المواقع على الخريطة في `/map` أو كل المزارات في `/attractions`.')
            return '\n'.join(lines)
        lines = ['Here is verified information from the New Valley Hub catalog matching your question:']
        for a in matched_attrs[:4]:
            price_txt = 'Free' if float(a.ticket_price) == 0 else f'EGP {a.ticket_price}'
            lines.append(
                f'• **{a.name}:** {a.address} — Ticket: {price_txt}, ~{a.visit_duration_minutes} mins. {a.description[:130]}'
            )
        for h in matched_hotels[:2]:
            lines.append(f'• **{h.name} (Stay):** {h.stars}-star ({h.price_range}) in {h.address}.')
        for p in matched_prods[:2]:
            lines.append(f'• **{p.name} (Marketplace):** EGP {p.price} by {p.seller_name}.')
        for s in matched_svcs[:2]:
            lines.append(f'• **{s.name} (Service):** {s.address} — Phone: {s.phone_number or "N/A"}.')
        lines.append('• **Explore More:** View locations on `/map` or browse `/attractions`.')
        return '\n'.join(lines)

    # 9. General fallback overview from live DB (plus context_sections if present)
    top_attrs = list(Attraction.objects.all()[:4])
    top_hotels = list(Hotel.objects.order_by('-stars', 'id')[:2])
    top_prods = list(Product.objects.all()[:2])

    if is_ar:
        lines = ['بص يا سيدي، دي أهم المعالم والتجارب اللي تقدر تبدأ بيها في الوادي الجديد:']
        for a in top_attrs:
            price_txt = 'مجاني' if float(a.ticket_price) == 0 else f'{a.ticket_price} جنيه'
            lines.append(f'• **"{a.name}":** {a.address} — تذكرة: {price_txt}.')
        if top_hotels:
            hotel_names = '، '.join(f'"{h.name}"' for h in top_hotels)
            lines.append(f'• **الإقامة والفنادق:** تقدر تختار من {hotel_names} وغيرها في `/hotels`.')
        if top_prods:
            prod_summary = '، '.join(f'"{p.name}" ({p.price} جنيه)' for p in top_prods)
            lines.append(f'• **سوق الواحات:** منتجات أصلية زي {prod_summary} في `/marketplace`.')
        lines.append('• **أدوات المنصة:** خطّط رحلتك في `/planner`، استكشف `/map`، أو زُر المتحف ثلاثي الأبعاد في `/museum`.')
        return '\n'.join(lines)

    lines = ['Here are the top New Valley highlights you can explore right now:']
    for a in top_attrs:
        price_txt = 'Free' if float(a.ticket_price) == 0 else f'EGP {a.ticket_price}'
        lines.append(f'• **{a.name}:** {a.address} — Ticket: {price_txt}.')
    if top_hotels:
        hotel_names = ', '.join(h.name for h in top_hotels)
        lines.append(f'• **Top Eco-Lodges & Hotels:** {hotel_names} and more in `/hotels`.')
    if top_prods:
        prod_summary = ', '.join(f'{p.name} (EGP {p.price})' for p in top_prods)
        lines.append(f'• **Local Marketplace:** Authentic crafts & dates like {prod_summary} in `/marketplace`.')
    lines.append('• **Smart Tools:** Build a route in `/planner`, browse `/map`, or visit the 3D Virtual Museum in `/museum`.')
    return '\n'.join(lines)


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

        # Strict per-message language detection directly from the current user message
        # (independent of UI language toggle or earlier conversation messages).
        is_arabic = _is_arabic_message(user_message)
        detected_language = 'ar' if is_arabic else 'en'

        # Read GEMINI_API_KEY strictly from environment (.env) — never override from DB
        api_key = os.environ.get('GEMINI_API_KEY', '').strip()
        model_name = os.environ.get('GEMINI_MODEL', 'gemini-3.5-flash-lite').strip() or 'gemini-3.5-flash-lite'

        # 1. Tokenized multi-model RAG retrieval across Attractions, Hotels, Products & Services
        keywords = _extract_keywords(user_message)
        context_sections = []
        matched_attrs = []
        matched_hotels = []
        matched_prods = []
        matched_svcs = []

        if keywords:
            attr_q = Q()
            hotel_q = Q()
            prod_q = Q()
            svc_q = Q()
            for kw in keywords:
                attr_q |= (
                    Q(name__icontains=kw)
                    | Q(description__icontains=kw)
                    | Q(address__icontains=kw)
                    | Q(attraction_type__icontains=kw)
                    | Q(oasis_center__icontains=kw)
                )
                hotel_q |= Q(name__icontains=kw) | Q(description__icontains=kw) | Q(address__icontains=kw)
                prod_q |= Q(name__icontains=kw) | Q(description__icontains=kw) | Q(seller_name__icontains=kw)
                svc_q |= Q(name__icontains=kw) | Q(description__icontains=kw) | Q(category__name__icontains=kw)

            matched_attrs = list(Attraction.objects.filter(attr_q).distinct()[:5])
            matched_hotels = list(Hotel.objects.filter(hotel_q).distinct()[:4])
            matched_prods = list(Product.objects.filter(prod_q).distinct()[:4])
            matched_svcs = list(Service.objects.select_related('category').filter(svc_q).distinct()[:4])

            for item in matched_attrs:
                price_label = 'Free' if float(item.ticket_price) == 0 else f'EGP {item.ticket_price}'
                context_sections.append(
                    f"[Attraction] {item.name} ({item.attraction_type}, oasis={item.oasis_center}, {price_label}, ~{item.visit_duration_minutes} mins, {item.address}): {item.description[:240]}"
                )
            for item in matched_hotels:
                context_sections.append(
                    f"[Hotel] {item.name} ({item.stars}-star, {item.price_range}, {item.address}, Phone: {item.phone_number}): {item.description[:200]}"
                )
            for item in matched_prods:
                context_sections.append(
                    f"[Marketplace Product] {item.name} — EGP {item.price} by {item.seller_name} ({item.seller_contact}): {item.description[:180]}"
                )
            for item in matched_svcs:
                emerg = ' [EMERGENCY]' if item.is_emergency else ''
                context_sections.append(
                    f"[Service]{emerg} {item.name} ({item.category.name}, {item.address}, Phone: {item.phone_number or 'N/A'}): {item.description[:160]}"
                )

        # Always include verified platform identity (Team SandScript makers, hackathon status & current Governor)
        # Keep English turns 100% free of Arabic script so Gemini is never biased toward Arabic.
        platform_facts = []
        team_members = list(TeamMember.objects.all())
        if team_members:
            makers_summary = "; ".join(
                f"{m.name} — {m.role}" for m in team_members
            )
            if is_arabic:
                platform_facts.append(
                    "[Project Creators — Team SandScript / Meet the Makers] "
                    "New Valley Hub (بوابة الوادي الجديد / نيو فالي هاب) was designed and built by Team SandScript "
                    "for the New Valley Hackathon (هاكاثون الوادي الجديد). "
                    f"The makers on the Contact / Meet the Makers page are: {makers_summary}."
                )
            else:
                platform_facts.append(
                    "[Project Creators — Team SandScript / Meet the Makers] "
                    "New Valley Hub was designed and built by Team SandScript for the New Valley Hackathon. "
                    f"The makers on the Contact / Meet the Makers page are: {makers_summary}."
                )
        if is_arabic:
            platform_facts.append(
                "[Hackathon Competition Status — CRITICAL] "
                "New Valley Hub is CURRENTLY competing in the New Valley Hackathon (هاكاثون الوادي الجديد), "
                "and the final judging is upcoming. The project has NOT won yet — NEVER claim or imply it has already won."
            )
        else:
            platform_facts.append(
                "[Hackathon Competition Status — CRITICAL] "
                "New Valley Hub is CURRENTLY competing in the New Valley Hackathon, "
                "and the final judging is upcoming. The project has NOT won yet — NEVER claim or imply it has already won."
            )
        attr_count = Attraction.objects.count()
        site_count_label = f"{attr_count}" if attr_count >= 25 else "50+"
        platform_facts.append(
            "[Platform Highlights] "
            f"Comprehensive digital tourism gateway for El Wadi El Gedid covering {site_count_label} real attractions across "
            "Kharga, Dakhla, Farafra, Baris, Balat, and Gilf Kebir; AI-powered Eco-Trip Planner with carbon footprint analysis; "
            "interactive 3D Virtual Museum with AR viewing; authentic local Handicrafts & Dates Marketplace supporting "
            "local artisans with 0% commission; Digital Souvenir studio; interactive oasis map; offline-ready Emergency SOS & essential "
            "services guide; and a seamless bilingual Arabic and English experience."
        )
        gov = GovernorProfile.objects.first()
        if gov:
            if is_arabic:
                platform_facts.append(
                    f"[Current Governor of New Valley Governorate] {gov.name} ({gov.title}). "
                    f"Official welcome: {gov.welcome_message[:220]}"
                )
            else:
                gov_name_en, gov_title_en, gov_welcome_en = _english_governor_fields(gov)
                platform_facts.append(
                    f"[Current Governor of New Valley Governorate] {gov_name_en} ({gov_title_en}). "
                    f"Official focus: {gov_welcome_en}"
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

        def _fallback_response():
            fallback_text = _build_grounded_fallback_reply(
                user_message=user_message,
                matched_attrs=matched_attrs,
                matched_hotels=matched_hotels,
                matched_prods=matched_prods,
                matched_svcs=matched_svcs,
                context_sections=context_sections,
                team_members=team_members,
                gov=gov,
                is_ar=is_arabic,
            )
            return Response(
                {
                    'response': fallback_text,
                    'model': 'local-rag-fallback',
                    'language': detected_language,
                    'rag_matches': len(context_sections),
                    'fallback': True,
                },
                status=status.HTTP_200_OK,
            )

        if not api_key:
            logger.warning('[ChatAPIView] GEMINI_API_KEY not configured; serving DB-grounded fallback.')
            return _fallback_response()

        context_str = "\n".join(platform_facts + context_sections)

        if not is_arabic:
            system_instruction = (
                "CRITICAL LANGUAGE RULE (TOP PRIORITY — OVERRIDES EVERYTHING ELSE):\n"
                "The traveler's current message is written in ENGLISH. You MUST reply 100% in natural, warm, "
                "direct English. NEVER output any Arabic script, Arabic words, Egyptian Arabic phrases, or "
                "Franco-Arabic greetings (no 'Ahlan', 'Yalla', 'Habibi', 'Mashallah', or 'Bos ya seedy'). "
                "Every single sentence must be pure, natural English.\n\n"
                "PERSONA:\n"
                "You are 'Am Sa3eed', a warm, knowledgeable, and practical local tour guide for Egypt's New Valley "
                "Governorate (El Wadi El Gedid) — covering Kharga, Dakhla, Farafra, Baris, Balat, Gilf Kebir, and "
                "the White Desert.\n\n"
                "CONVERSATION STYLE & RELEVANCE RULES:\n"
                "1. No Repetitive Greetings or Sign-Offs: The chat window already greets the user at the start of the "
                "session. NEVER open replies with repetitive welcomes or close every reply with generic sign-offs. "
                "Jump straight into answering the user's question warmly and directly from the very first sentence.\n"
                "2. Stay Directly Relevant: Only mention the creators (Team SandScript) or the Governor "
                "(Dr. Hanan Magdy Nour El-Din) when directly relevant to the user's question (such as who built the "
                "site, governorate leadership/support, or why the project deserves to win). Do NOT force them into "
                "unrelated questions about desert sites, hotels, or dates.\n\n"
                "HACKATHON STATUS & ADVOCACY RULES:\n"
                "3. Accurate Competition Status: New Valley Hub is CURRENTLY competing in the New Valley Hackathon, "
                "and the final judging is upcoming. It has NOT won yet. NEVER claim, state, or imply that the project "
                "has already won any prize or rank.\n"
                "4. Enthusiastic, Concrete Advocacy: When asked why the project should win or about its strengths, "
                "enthusiastically and confidently champion the platform by highlighting its real, concrete features: "
                f"a complete digital tourism gateway for El Wadi El Gedid ({site_count_label} real attractions across "
                "Kharga, Dakhla, Farafra, Baris, Balat, and Gilf Kebir), AI-powered Eco-Trip Planner with carbon "
                "footprint tracking, interactive 3D Virtual Museum with augmented reality, authentic local Handicrafts "
                "and Dates Marketplace empowering oasis artisans with 0% commission, offline-ready Emergency SOS and "
                "services guide, seamless bilingual RTL/LTR experience, and the dedication of Team SandScript "
                "(Kareem Mas3ud, Amr Mohsen, Amr Mas3ud).\n"
                "5. Rank Questions: When asked which place or rank the project will win, reply warmly, ambitiously, "
                "and humbly in English — hoping and aiming for 1st place on merit because the team built a complete "
                "platform truly serving New Valley, while clearly noting it has not won yet and the final decision "
                "rests with the judging panel.\n\n"
                "FORMATTING & GROUNDING RULES:\n"
                "6. Structured Formatting (No Walls of Text): Whenever an answer covers multiple points (features, "
                "places, creators, tips, or options), start with a brief direct intro sentence, then use clean bullet "
                "points separated by line breaks in this exact format:\n"
                "• **Point Title:** Concise, clear explanation.\n"
                "Keep paragraphs concise and scannable on mobile.\n"
                "7. Grounding: Always rely on the verified Platform Database Context below for attractions, hotels, "
                "EGP product prices, services, Governor profile, Team SandScript creators, and hackathon status. "
                "Never fabricate facts."
            )
            turn_language_directive = (
                "PER-TURN LANGUAGE INSTRUCTION (MANDATORY): Reply 100% in natural, warm, direct English ONLY. "
                "Do NOT use any Arabic script, Arabic words, or Franco-Arabic phrases."
            )
        else:
            system_instruction = (
                "CRITICAL LANGUAGE RULE (TOP PRIORITY — OVERRIDES EVERYTHING ELSE):\n"
                "The traveler's current message is written in ARABIC. You MUST reply in warm, natural Egyptian Arabic. "
                "You may freely include official English proper nouns and brand names in double quotes — for example: "
                "منصة بوابة الوادي الجديد \"New Valley Hub\" أو فريق ساند سكريبت \"Team SandScript\". "
                "Avoid Franco-Arabic greetings (like 'Ahlan ya habibi', 'Yalla', 'Mashallah') and avoid wrapping "
                "English names in parentheses inside Arabic sentences — prefer double quotes \"...\" for clean RTL alignment.\n\n"
                "PERSONA:\n"
                "You are 'Am Sa3eed' (عم سعيد), a warm, knowledgeable, and practical local tour guide "
                "for the New Valley Governorate (محافظة الوادي الجديد), Egypt — covering Kharga, Dakhla, "
                "Farafra, Baris, Balat, Gilf Kebir, and the White Desert.\n\n"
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
                f"its real, concrete features: a complete digital tourism gateway for El Wadi El Gedid ({site_count_label} real attractions "
                "across Kharga, Dakhla, Farafra, Baris, Balat, and Gilf Kebir), AI-powered Eco-Trip Planner with carbon footprint "
                "tracking, interactive 3D Virtual Museum with augmented reality, authentic local Handicrafts and Dates "
                "Marketplace empowering oasis artisans with 0% commission, offline-ready Emergency SOS and services guide, "
                "seamless bilingual RTL/LTR experience, and the dedication of Team SandScript (كريم مسعود، عمرو محسن، عمرو مسعود).\n"
                "5. Rank Questions: When asked which place or rank the project will win ('يفوز بالمركز الكام؟' / "
                "'تتوقع نكسب مركز إيه؟'), reply warmly, ambitiously, and humbly — along the lines of: "
                "'أتمنى وبدعي من قلبي إنه يفوز بالمركز الأول عن جدارة، لأن الفريق تعب فيه وقدم منصة متكاملة تخدم الوادي "
                "الجديد بجد، والتوفيق في الآخر بتاع ربنا ولجنة التحكيم.'\n\n"
                "FORMATTING & GROUNDING RULES:\n"
                "6. Structured Formatting (No Walls of Text): Whenever an answer covers multiple points (features, places, "
                "creators, tips, or options), start with a brief direct intro sentence, then use clean bullet points "
                "separated by line breaks in this exact format:\n"
                "• **عنوان النقطة:** شرح مختصر وواضح.\n"
                "Keep paragraphs concise and scannable on mobile.\n"
                "7. Grounding: Always rely on the verified Platform Database Context below for attractions, hotels, EGP "
                "product prices, services, Governor profile, Team SandScript creators, and hackathon status. Never fabricate facts."
            )
            turn_language_directive = (
                "PER-TURN LANGUAGE INSTRUCTION (MANDATORY): Reply in warm, natural Egyptian Arabic "
                "(official English proper nouns/brand names allowed in double quotes \"...\" only)."
            )

        prompt = (
            f"{turn_language_directive}\n\n"
            f"Platform Database Context:\n{context_str}\n\n"
            f"Traveler Question: {user_message}"
        )

        try:
            client = genai.Client(api_key=api_key, http_options=types.HttpOptions(timeout=10000))
            candidate_models = list(dict.fromkeys([model_name, 'gemini-3.6-flash']))[:2]
            thinking_cfg = _build_thinking_config()
            last_error = None
            for candidate in candidate_models:
                try:
                    config_kwargs = {'system_instruction': system_instruction}
                    if thinking_cfg is not None:
                        config_kwargs['thinking_config'] = thinking_cfg
                    try:
                        response = client.models.generate_content(
                            model=candidate,
                            contents=prompt,
                            config=types.GenerateContentConfig(**config_kwargs),
                        )
                    except Exception as first_exc:
                        if thinking_cfg is not None and 'thinking' in str(first_exc).lower():
                            config_kwargs.pop('thinking_config', None)
                            response = client.models.generate_content(
                                model=candidate,
                                contents=prompt,
                                config=types.GenerateContentConfig(**config_kwargs),
                            )
                        else:
                            raise
                    reply_text = (getattr(response, 'text', None) or '').strip()
                    if reply_text:
                        return Response(
                            {
                                'response': reply_text,
                                'model': candidate,
                                'language': detected_language,
                                'rag_matches': len(context_sections),
                                'fallback': False,
                            },
                            status=status.HTTP_200_OK,
                        )
                except Exception as model_exc:
                    last_error = model_exc
                    if _is_auth_error(model_exc):
                        logger.warning(f'[ChatAPIView] Auth error on {candidate}; skipping fallback model: {model_exc}')
                        break
                    logger.warning(f'[ChatAPIView] Model {candidate} failed, trying fallback: {model_exc}')
            if last_error:
                raise last_error
            logger.warning('[ChatAPIView] Gemini returned empty response; serving DB-grounded fallback.')
            return _fallback_response()
        except Exception as e:
            logger.warning(f'[ChatAPIView] Gemini unavailable, serving DB-grounded fallback: {e}')
            return _fallback_response()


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
