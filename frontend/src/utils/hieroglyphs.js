/**
 * Phonetic Egyptian Hieroglyphic Transliteration Engine
 * Maps Arabic script and English letters/digraphs into authentic
 * Unicode Egyptian Hieroglyphs (U+13000..U+1342F).
 */

const ARABIC_DIACRITICS_RE = /[\u064B-\u065F\u0670\u0640]/g;
const ARABIC_CHAR_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;
const HIEROGLYPH_CHAR_RE = /^[\u{13000}-\u{1342F}]$/u;

const ARABIC_DIGRAPH_MAP = {
    لا: '𓃭𓄿',
    لأ: '𓃭𓄿',
    لإ: '𓃭𓄿',
    لآ: '𓃭𓄿',
};

const ARABIC_LETTER_MAP = {
    ا: '𓄿', // Vulture (aleph)
    أ: '𓄿',
    إ: '𓄿',
    آ: '𓄿',
    ٱ: '𓄿',
    ء: '𓄿',
    ب: '𓃀', // Foot
    ت: '𓏏', // Bread loaf
    ة: '𓏏',
    ث: '𓍿', // Tethering rope
    ج: '𓎼', // Jar stand
    ح: '𓎛', // Twisted flax
    خ: '𓐍', // Placenta / sieve
    د: '𓂧', // Hand
    ذ: '𓆓', // Cobra
    ر: '𓂋', // Mouth
    ز: '𓊃', // Door bolt
    س: '𓋴', // Folded cloth
    ش: '𓈙', // Pool
    ص: '𓋴', // Folded cloth
    ض: '𓂧', // Hand
    ط: '𓏏', // Bread loaf
    ظ: '𓆓', // Cobra
    ع: '𓂝', // Forearm
    غ: '𓎼', // Jar stand
    ف: '𓆑', // Horned viper
    ق: '𓈎', // Hill slope
    ك: '𓎡', // Basket with handle
    ل: '𓃭', // Recumbent lion
    م: '𓅓', // Owl
    ن: '𓈖', // Water ripple
    ه: '𓉔', // Reed shelter
    و: '𓅱', // Quail chick
    ؤ: '𓅱',
    ي: '𓇋', // Reed leaf
    ئ: '𓇋',
    ى: '𓇋',
    // Lam-Alef Unicode presentation ligatures
    '\uFEFB': '𓃭𓄿',
    '\uFEFC': '𓃭𓄿',
    '\uFEF7': '𓃭𓄿',
    '\uFEF8': '𓃭𓄿',
    '\uFEF9': '𓃭𓄿',
    '\uFEFA': '𓃭𓄿',
    '\uFEF5': '𓃭𓄿',
    '\uFEF6': '𓃭𓄿',
};

const ENGLISH_DIGRAPH_MAP = {
    sh: '𓈙', // Pool
    kh: '𓐍', // Placenta / sieve
    ch: '𓍿', // Tethering rope
    th: '𓍿', // Tethering rope
    ph: '𓆑', // Horned viper
    ee: '𓇌', // Double reed leaf
    ie: '𓇌', // Double reed leaf
    oo: '𓅱', // Quail chick
    ou: '𓅱', // Quail chick
};

const ENGLISH_LETTER_MAP = {
    a: '𓄿',
    b: '𓃀',
    c: '𓎡',
    d: '𓂧',
    e: '𓇋',
    f: '𓆑',
    g: '𓎼',
    h: '𓎛',
    i: '𓇋',
    j: '𓆓',
    k: '𓎡',
    l: '𓃭',
    m: '𓅓',
    n: '𓈖',
    o: '𓅱',
    p: '𓊪',
    q: '𓈎',
    r: '𓂋',
    s: '𓋴',
    t: '𓏏',
    u: '𓅱',
    v: '𓆑',
    w: '𓅱',
    x: '𓎡𓋴',
    y: '𓇌',
    z: '𓊃',
};

/**
 * Returns true if the provided string contains any Arabic script characters.
 * @param {string} text
 * @returns {boolean}
 */
export function hasArabicChars(text) {
    if (!text) return false;
    return ARABIC_CHAR_RE.test(String(text));
}

/**
 * Transliterates Arabic and/or English text into Unicode Egyptian Hieroglyphs.
 * Strips Arabic tashkeel/tatweel, preserves word spacing cleanly, and ignores
 * unsupported punctuation or symbols.
 *
 * @param {string} input
 * @returns {string}
 */
export function toHieroglyphs(input) {
    if (input === null || input === undefined) return '';

    const normalized = String(input)
        .replace(ARABIC_DIACRITICS_RE, '')
        .trim();

    if (!normalized) return '';

    const words = normalized.split(/\s+/);
    const translatedWords = [];

    for (const word of words) {
        const chars = Array.from(word);
        let glyphs = '';

        for (let i = 0; i < chars.length; ) {
            const ch = chars[i];
            const next = i + 1 < chars.length ? chars[i + 1] : '';

            // Preserve existing Egyptian Hieroglyphs if already present
            if (HIEROGLYPH_CHAR_RE.test(ch)) {
                glyphs += ch;
                i += 1;
                continue;
            }

            // Arabic digraphs (e.g. لا)
            if (next) {
                const arPair = ch + next;
                if (ARABIC_DIGRAPH_MAP[arPair]) {
                    glyphs += ARABIC_DIGRAPH_MAP[arPair];
                    i += 2;
                    continue;
                }
            }

            // Single Arabic letter
            if (ARABIC_LETTER_MAP[ch]) {
                glyphs += ARABIC_LETTER_MAP[ch];
                i += 1;
                continue;
            }

            // English digraphs (case-insensitive)
            if (next) {
                const enPair = (ch + next).toLowerCase();
                if (ENGLISH_DIGRAPH_MAP[enPair]) {
                    glyphs += ENGLISH_DIGRAPH_MAP[enPair];
                    i += 2;
                    continue;
                }
            }

            // Single English letter (case-insensitive)
            const lower = ch.toLowerCase();
            if (ENGLISH_LETTER_MAP[lower]) {
                glyphs += ENGLISH_LETTER_MAP[lower];
                i += 1;
                continue;
            }

            // Strip unsupported symbols gracefully
            i += 1;
        }

        if (glyphs) {
            translatedWords.push(glyphs);
        }
    }

    return translatedWords.join('  ');
}
