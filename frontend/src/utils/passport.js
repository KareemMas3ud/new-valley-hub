import { CORE_FIVE_OASES } from '../data/oases.js';

const STORAGE_KEY = 'nvh_passport_stamps';
const CORE_KEYS = new Set(CORE_FIVE_OASES.map((o) => o.key));

/**
 * Read collected oasis stamps from localStorage.
 * Shape: Array<{ oasisKey: string, attractionId: string, attractionName: string, collectedAt: string }>
 */
export function getPassportStamps() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Collect an oasis stamp for a visited attraction. Deduplicates by attractionId and dispatches
 * `nvh-passport-updated` on window so Passport UI updates live.
 */
export function collectOasisStamp(oasisKey, attractionId, attractionName) {
  const normalizedKey = String(oasisKey || 'kharga').trim().toLowerCase();
  const normalizedId = String(attractionId ?? '').trim();
  const label = String(attractionName || '').trim();

  const existing = getPassportStamps();
  const alreadyCollected =
    normalizedId !== '' &&
    existing.some((stamp) => String(stamp.attractionId) === normalizedId);

  if (alreadyCollected) {
    return existing;
  }

  const entry = {
    oasisKey: normalizedKey,
    attractionId: normalizedId || `${normalizedKey}-${Date.now()}`,
    attractionName: label,
    collectedAt: new Date().toISOString(),
  };

  const next = [...existing, entry];

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota / storage errors
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent('nvh-passport-updated', {
        detail: { stamps: next, latest: entry },
      })
    );
  }

  return next;
}

/**
 * Check whether an attraction stamp has already been collected.
 */
export function hasCollectedAttraction(attractionId) {
  if (attractionId === undefined || attractionId === null || attractionId === '') return false;
  const target = String(attractionId).trim();
  return getPassportStamps().some((stamp) => String(stamp.attractionId) === target);
}

/**
 * Count how many of the 5 core New Valley oases have been unlocked in the Explorer Passport.
 */
export function getUnlockedOasesCount(stamps) {
  const list = Array.isArray(stamps) ? stamps : getPassportStamps();
  const unlocked = new Set();
  for (const stamp of list) {
    const key = stamp?.oasisKey ? String(stamp.oasisKey).trim().toLowerCase() : '';
    if (CORE_KEYS.has(key)) {
      unlocked.add(key);
    }
  }
  return unlocked.size;
}
