import json
import logging
import os
from google import genai
from google.genai import types
from .models import Attraction

logger = logging.getLogger(__name__)

DAILY_RATES_EGP = {
    'low': 550,
    'medium': 1300,
    'high': 3500,
}

_CLUSTER_MAP = {
    'kharga': 'Kharga & Baris',
    'baris': 'Kharga & Baris',
    'dakhla': 'Dakhla & Balat',
    'balat': 'Dakhla & Balat',
    'farafra': 'Farafra & White Desert',
    'gilf_kebir': 'Gilf Kebir & Southwest Desert',
}


def _build_thinking_config():
    """Safely instantiate ThinkingConfig(thinking_level='minimal') if supported by google-genai."""
    tc_cls = getattr(types, 'ThinkingConfig', None)
    if tc_cls is None:
        return None
    try:
        return tc_cls(thinking_level='minimal')
    except (TypeError, ValueError, AttributeError):
        return None


def _is_auth_error(exc):
    """Return True if a GenAI exception represents an HTTP 401/403 authentication error."""
    code = getattr(exc, 'code', None) or getattr(exc, 'status_code', None)
    if code in (401, 403, '401', '403'):
        return True
    msg = str(exc).lower()
    return any(
        token in msg
        for token in (
            '401',
            '403',
            'api_key_invalid',
            'api key not valid',
            'permission_denied',
            'permission denied',
            'unauthenticated',
            'unauthorized',
        )
    )


def _oasis_cluster(attr):
    """Classify an attraction into its geographical New Valley oasis cluster."""
    center = getattr(attr, 'oasis_center', None)
    if center in ('farafra', 'dakhla', 'balat', 'baris', 'gilf_kebir'):
        return _CLUSTER_MAP[center]
    lat = float(attr.latitude)
    lon = float(attr.longitude)
    if lat >= 26.6:
        return 'Farafra & White Desert'
    if lat < 24.2 and lon < 27.5:
        return 'Gilf Kebir & Southwest Desert'
    if lon < 29.7:
        return 'Dakhla & Balat'
    return 'Kharga & Baris'


def _serialize_activity(attr, slot, request=None, ai_tip=None):
    image_url = attr.image or None
    if image_url and not str(image_url).startswith(('http://', 'https://', 'data:')) and request:
        image_url = request.build_absolute_uri(image_url)

    return {
        'id': attr.id,
        'name': attr.name,
        'time': slot,
        'description': attr.description,
        'tip': ai_tip or '',
        'oasis': _oasis_cluster(attr),
        'oasis_center': getattr(attr, 'oasis_center', 'kharga'),
        'popularity_rank': getattr(attr, 'popularity_rank', 50),
        'is_featured': bool(getattr(attr, 'is_featured', False)),
        'attraction_type': attr.attraction_type,
        'visit_duration_minutes': attr.visit_duration_minutes,
        'address': attr.address,
        'latitude': float(attr.latitude),
        'longitude': float(attr.longitude),
        'image': image_url,
        'price': float(attr.ticket_price),
    }


def _build_gemini_itinerary(days, budget_key, interests, pool, must_include_id=None, request=None):
    """Attempt AI-curated, geographically grouped itinerary via Google GenAI SDK."""
    api_key = os.environ.get('GEMINI_API_KEY', '').strip()
    if not api_key or not pool:
        return None

    model_name = os.environ.get('GEMINI_MODEL', 'gemini-3.5-flash-lite').strip() or 'gemini-3.5-flash-lite'
    by_id = {a.id: a for a in pool}

    catalog_lines = [
        (
            f"- id={a.id} | name={a.name} | type={a.attraction_type} "
            f"| oasis={_oasis_cluster(a)} ({a.oasis_center}) "
            f"| rank={a.popularity_rank}{' [FEATURED]' if a.is_featured else ''} "
            f"| price_egp={a.ticket_price}"
        )
        for a in pool
    ]
    must_line = ""
    if must_include_id and must_include_id in by_id:
        must_line = f"\nMANDATORY: You MUST include attraction id={must_include_id} ({by_id[must_include_id].name}) on Day 1."

    prompt = f"""Plan a {days}-day eco-tourism itinerary in New Valley Governorate, Egypt.
Budget tier: {budget_key}.
Preferred interests: {', '.join(interests) if interests else 'balanced mix of natural, historical, cultural'}.{must_line}

Rules:
1. Pick ONLY attraction IDs from the catalog below. Never invent IDs or duplicate an attraction across days.
2. Pick exactly 2 attractions per day (Morning and Afternoon) where available, prioritizing lower rank / [FEATURED] iconic landmarks.
3. Group attractions on the same day within the SAME oasis cluster to minimize travel distance and CO2 emissions!
4. Add a concise 1-sentence local tip per stop.

Catalog:
{chr(10).join(catalog_lines)}

Return ONLY valid JSON with this exact schema:
{{
  "days": [
    {{
      "day": 1,
      "theme": "Short day theme (e.g. Ancient Kharga Heritage)",
      "stops": [
        {{"id": 75, "time": "Morning", "tip": "Arrive early for golden-hour photography."}},
        {{"id": 80, "time": "Afternoon", "tip": "Bring water and a sun hat."}}
      ]
    }}
  ]
}}"""

    try:
        client = genai.Client(api_key=api_key, http_options=types.HttpOptions(timeout=9000))
        candidate_models = list(dict.fromkeys([model_name, 'gemini-3.6-flash']))[:2]
        thinking_cfg = _build_thinking_config()
        raw_text = ''
        last_exc = None
        for candidate in candidate_models:
            try:
                config_kwargs = {'response_mime_type': 'application/json'}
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
                raw_text = (response.text or '').strip()
                if raw_text:
                    break
            except Exception as model_exc:
                last_exc = model_exc
                if _is_auth_error(model_exc):
                    logger.warning(f'[ai_planner] Auth error on {candidate}; skipping fallback model: {model_exc}')
                    break
                logger.warning(f'[ai_planner] Model {candidate} failed, trying fallback: {model_exc}')
        if not raw_text:
            if last_exc:
                raise last_exc
            return None
        parsed = json.loads(raw_text)
        raw_days = parsed.get('days', [])
        if not isinstance(raw_days, list) or len(raw_days) == 0:
            return None

        used_ids = set()
        itinerary = []
        total_ticket_price = 0.0

        for idx, day_obj in enumerate(raw_days[:days], start=1):
            stops = day_obj.get('stops', [])
            activities = []
            for s_idx, stop in enumerate(stops[:2]):
                aid = stop.get('id')
                try:
                    aid = int(aid)
                except (TypeError, ValueError):
                    continue
                if aid in by_id and aid not in used_ids:
                    attr = by_id[aid]
                    used_ids.add(aid)
                    slot = stop.get('time') or ('Morning' if s_idx == 0 else 'Afternoon')
                    tip = str(stop.get('tip', '')).strip()[:180]
                    activities.append(_serialize_activity(attr, slot, request=request, ai_tip=tip))
                    total_ticket_price += float(attr.ticket_price)
            if activities:
                itinerary.append({
                    'day': idx,
                    'theme': str(day_obj.get('theme', f'Day {idx} Oasis Discovery'))[:80],
                    'activities': activities,
                })

        # Ensure must_include_id was respected
        if must_include_id and must_include_id in by_id and must_include_id not in used_ids:
            return None

        if len(itinerary) == days:
            return itinerary, total_ticket_price
        return None
    except Exception as exc:
        logger.warning(f'[ai_planner] Gemini fallback triggered: {exc}')
        return None


def _build_deterministic_itinerary(days, interests, all_attractions, must_include_id=None, request=None):
    """Geographically clustered deterministic itinerary fallback (zero external dependencies)."""
    interest_set = {str(i).lower() for i in (interests or [])}

    # Group by oasis cluster so consecutive stops minimize inter-oasis CO2
    cluster_order = [
        'Kharga & Baris',
        'Dakhla & Balat',
        'Farafra & White Desert',
        'Gilf Kebir & Southwest Desert',
    ]
    clusters = {c: [] for c in cluster_order}
    for attr in all_attractions:
        cluster_name = _oasis_cluster(attr)
        clusters.setdefault(cluster_name, []).append(attr)

    # Order candidates within each oasis cluster by interest match, then (-is_featured, popularity_rank, id)
    def _sort_key(attr):
        interest_priority = 0 if (not interest_set or attr.attraction_type in interest_set) else 1
        return (
            interest_priority,
            -int(bool(getattr(attr, 'is_featured', False))),
            int(getattr(attr, 'popularity_rank', 50)),
            attr.id,
        )

    for cluster_name in clusters:
        clusters[cluster_name].sort(key=_sort_key)

    # Put must-include attraction and its oasis cluster first
    flattened = []
    if must_include_id:
        target = next((a for a in all_attractions if a.id == must_include_id), None)
        if target:
            target_cluster = _oasis_cluster(target)
            cluster_order = [target_cluster] + [c for c in cluster_order if c != target_cluster]
            clusters[target_cluster] = [target] + [a for a in clusters[target_cluster] if a.id != must_include_id]

    for c in cluster_order:
        flattened.extend(clusters.get(c, []))

    itinerary = []
    total_ticket_price = 0.0
    idx = 0
    for day in range(1, days + 1):
        activities = []
        for slot_idx in range(2):
            if idx < len(flattened):
                attr = flattened[idx]
                slot = 'Morning' if slot_idx == 0 else 'Afternoon'
                activities.append(_serialize_activity(attr, slot, request=request))
                total_ticket_price += float(attr.ticket_price)
                idx += 1
        theme = activities[0]['oasis'] if activities else f'Day {day} Exploration'
        itinerary.append({
            'day': day,
            'theme': theme,
            'activities': activities,
        })
    return itinerary, total_ticket_price


def generate_itinerary(days, budget_level, interests, must_include_id=None, request=None):
    """
    Generate a personalized eco-tourism itinerary for New Valley.
    Uses Google Gemini (google-genai) for smart geographic grouping,
    with an automatic deterministic geographic fallback.
    """
    try:
        days = int(days)
    except (TypeError, ValueError):
        days = 3
    days = max(1, min(days, 7))

    budget_key = str(budget_level or 'medium').strip().lower()
    if budget_key not in DAILY_RATES_EGP:
        budget_key = 'medium'

    if not isinstance(interests, list):
        interests = []

    try:
        must_include_id = int(must_include_id) if must_include_id is not None else None
    except (TypeError, ValueError):
        must_include_id = None

    all_attractions = list(Attraction.objects.all())
    base_cost = DAILY_RATES_EGP[budget_key] * days

    ai_result = _build_gemini_itinerary(
        days, budget_key, interests, all_attractions,
        must_include_id=must_include_id, request=request,
    )
    if ai_result is not None:
        itinerary, total_ticket_price = ai_result
        ai_powered = True
    else:
        itinerary, total_ticket_price = _build_deterministic_itinerary(
            days, interests, all_attractions,
            must_include_id=must_include_id, request=request,
        )
        ai_powered = False

    return {
        'itinerary': itinerary,
        'total_estimated_cost': round(base_cost + total_ticket_price, 2),
        'ai_powered': ai_powered,
    }
