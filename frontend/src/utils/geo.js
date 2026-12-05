import { OASES } from '../data/oases.js';

const EARTH_RADIUS_KM = 6371;

const toRadians = (deg) => (deg * Math.PI) / 180;

const parseCoord = (value) => {
  if (value === null || value === undefined || value === '') return NaN;
  const num = Number(value);
  return Number.isFinite(num) ? num : NaN;
};

/**
 * Great-circle Haversine distance in kilometers between two WGS84 coordinates.
 */
export function haversineKm(lat1, lng1, lat2, lng2) {
  const aLat = parseCoord(lat1);
  const aLng = parseCoord(lng1);
  const bLat = parseCoord(lat2);
  const bLng = parseCoord(lng2);

  if (
    !Number.isFinite(aLat) ||
    !Number.isFinite(aLng) ||
    !Number.isFinite(bLat) ||
    !Number.isFinite(bLng)
  ) {
    return 0;
  }

  const dLat = toRadians(bLat - aLat);
  const dLng = toRadians(bLng - aLng);
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);

  const a =
    sinLat * sinLat +
    Math.cos(toRadians(aLat)) * Math.cos(toRadians(bLat)) * sinLng * sinLng;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));

  return EARTH_RADIUS_KM * c;
}

/**
 * Approximate desert highway road distance using 1.25x road detour factor.
 */
export function roadDistanceKm(lat1, lng1, lat2, lng2) {
  return Math.round(haversineKm(lat1, lng1, lat2, lng2) * 1.25);
}

/**
 * Convert saved CO2 (kg) into equivalent desert date palms absorbing carbon (~21 kg CO2/year per mature palm).
 */
export function co2ToDatePalms(savedKgCo2) {
  const kg = Number(savedKgCo2);
  if (!Number.isFinite(kg) || kg <= 0) return 0;
  const palms = kg / 21;
  if (palms < 1) {
    return Number(Math.max(0.1, palms).toFixed(1));
  }
  return Math.round(palms * 10) / 10;
}

const OASIS_PATTERNS = [
  {
    key: 'gilf_kebir',
    regex: /\b(gilf|kebir|wadi\s*sura|swimmers|beasts|silica\s*glass|uweinat)\b|الجلف|وادي\s*صورة|السباحين|العوينات/i,
  },
  {
    key: 'baris',
    regex: /\b(baris|paris|dush|doush|darb\s*el[\s-]*arbain|baghdad)\b|باريس|دوش|درب\s*الأربعين/i,
  },
  {
    key: 'balat',
    regex: /\b(balat|ain\s*asil|qila|khentika|bashendi|bashandi|isment|tenida)\b|بلاط|عين\s*أصيل|خنتيكا|بشندي/i,
  },
  {
    key: 'farafra',
    regex: /\b(farafra|white\s*desert|crystal\s*mountain|black\s*desert|badr\s*museum|bir\s*sitta|bir\s*sahara|djara|ain\s*el[\s-]*serow|kharafish|abu\s*minqar)\b|الفرافرة|الصحراء\s*البيضاء|جبل\s*الكريستال|الصحراء\s*السوداء|متحف\s*بدر|بئر\s*ستة|الجارة/i,
  },
  {
    key: 'dakhla',
    regex: /\b(dakhla|al[\s-]*qasr|el[\s-]*qasr|qasr\s*dakhla|mut|moot|muzawaka|muzzawaka|deir\s*(el|al)[\s-]*hagar|qalamun|gedida|rashda|hindaw|budkhulu|mawhub)\b|الداخلة|القصر|موط|المزوقة|دير\s*الحجر|القلمون|الراشدة/i,
  },
  {
    key: 'kharga',
    regex: /\b(kharga|hibis|bagawat|ghuwayta|ghweita|zayan|zaiyan|labeka|nadora|mustafa\s*kashef|dabadib|new\s*valley\s*museum|bulaq|nasser\s*el[\s-]*thawra|monira)\b|الخارجة|هيبس|البجوات|الغويطة|الزيان|اللبخة|الناضورة|الدباديب|بولاق|متحف\s*الوادي/i,
  },
];

const VALID_KEYS = new Set(OASES.map((o) => o.key));

/**
 * Determine which New Valley administrative center / oasis an attraction, hotel, or service belongs to.
 * Returns one of: 'kharga' | 'dakhla' | 'farafra' | 'balat' | 'baris' | 'gilf_kebir'
 */
export function detectOasisCenter(item) {
  if (!item) return 'kharga';

  if (typeof item === 'string') {
    const lower = item.trim().toLowerCase();
    if (VALID_KEYS.has(lower)) return lower;
    for (const { key, regex } of OASIS_PATTERNS) {
      if (regex.test(item)) return key;
    }
    return 'kharga';
  }

  // 1. Explicit oasis/center field if present on object
  const explicit = (item.oasis || item.oasis_key || item.center || '').toString().trim().toLowerCase();
  if (VALID_KEYS.has(explicit)) return explicit;

  // 2. Primary text fields (name & address)
  const primaryText = [item.name, item.name_ar, item.title, item.address, item.location, item.city]
    .filter(Boolean)
    .join(' ');

  if (primaryText) {
    for (const { key, regex } of OASIS_PATTERNS) {
      if (regex.test(primaryText)) return key;
    }
  }

  // 3. GPS nearest center lookup
  const lat = parseCoord(item.latitude ?? item.lat);
  const lng = parseCoord(item.longitude ?? item.lng);
  if (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
    let bestKey = 'kharga';
    let bestDist = Infinity;
    for (const oasis of OASES) {
      const d = haversineKm(lat, lng, oasis.lat, oasis.lng);
      if (d < bestDist) {
        bestDist = d;
        bestKey = oasis.key;
      }
    }
    return bestKey;
  }

  // 4. Fallback to description text
  const secondaryText = [item.description, item.description_ar].filter(Boolean).join(' ');
  if (secondaryText) {
    for (const { key, regex } of OASIS_PATTERNS) {
      if (regex.test(secondaryText)) return key;
    }
  }

  return 'kharga';
}

/**
 * Find the nearest items to a target GPS coordinate, enriched with distanceKm and roadKm.
 */
export function findNearestItems(lat, lng, items, limit = 3) {
  const originLat = parseCoord(lat);
  const originLng = parseCoord(lng);
  if (!Number.isFinite(originLat) || !Number.isFinite(originLng) || !Array.isArray(items)) {
    return [];
  }

  const maxResults = Math.max(0, Number(limit) || 3);

  return items
    .map((item) => {
      const itemLat = parseCoord(item?.latitude ?? item?.lat);
      const itemLng = parseCoord(item?.longitude ?? item?.lng);
      if (!Number.isFinite(itemLat) || !Number.isFinite(itemLng)) return null;
      const rawKm = haversineKm(originLat, originLng, itemLat, itemLng);
      return {
        ...item,
        distanceKm: Math.round(rawKm * 10) / 10,
        roadKm: Math.round(rawKm * 1.25),
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, maxResults);
}
