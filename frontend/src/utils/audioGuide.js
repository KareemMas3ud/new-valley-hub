/**
 * Human-sounding Museum & Heritage Audio Guide engine powered by Web Speech API.
 * - Waits for asynchronous voice lists (`onvoiceschanged`)
 * - Strictly matches active language (`ar` -> Arabic voices, `en` -> English voices)
 * - Ranks natural / neural voices highest (`Google`, `Natural`, `Online`, `Aria`, `Jenny`, `Salma`, `Shakir`)
 * - Converts dry metadata/abbreviations into warm docent storytelling prose
 * - Splits into balanced sentences with natural breathing pauses & calm narrator cadence
 */

let cachedVoices = [];
let activeSessionId = 0;
let pauseTimerId = null;

function refreshVoiceCache() {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const voices = window.speechSynthesis.getVoices();
  if (voices && voices.length > 0) {
    cachedVoices = voices;
  }
  return cachedVoices;
}

/**
 * Ensures browser speech synthesis voices are loaded (handles Chromium's async onvoiceschanged).
 */
export function waitForVoices(timeoutMs = 900) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return Promise.resolve([]);
  }

  const existing = refreshVoiceCache();
  if (existing.length > 0) {
    return Promise.resolve(existing);
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', handleChange);
      resolve(refreshVoiceCache());
    };
    const handleChange = () => {
      if (window.speechSynthesis.getVoices().length > 0) {
        finish();
      }
    };

    window.speechSynthesis.addEventListener?.('voiceschanged', handleChange);
    // Fallback for browsers that only expose onvoiceschanged property
    const prevHandler = window.speechSynthesis.onvoiceschanged;
    window.speechSynthesis.onvoiceschanged = () => {
      if (typeof prevHandler === 'function') prevHandler();
      handleChange();
    };

    window.setTimeout(finish, timeoutMs);
  });
}

/**
 * Picks the highest-quality natural/neural voice strictly matching `lang` ('ar' or 'en').
 * Returns `null` if no matching language voice exists so the browser falls back via `utterance.lang`
 * instead of reading Arabic with an English voice (or vice versa).
 */
export function selectBestVoice(voices, lang = 'en') {
  if (!Array.isArray(voices) || voices.length === 0) return null;

  const isArabic = lang === 'ar';
  const matching = voices.filter((v) => {
    const code = (v.lang || '').toLowerCase();
    return isArabic ? code.startsWith('ar') : code.startsWith('en');
  });

  if (matching.length === 0) return null;

  const scoreVoice = (voice) => {
    const name = (voice.name || '').toLowerCase();
    const code = (voice.lang || '').toLowerCase();
    let score = 0;

    // Neural / Online / High-quality voice families
    if (name.includes('natural')) score += 60;
    if (name.includes('online')) score += 45;
    if (name.includes('neural')) score += 50;
    if (name.includes('google')) score += 48;

    if (isArabic) {
      if (name.includes('salma')) score += 55;
      if (name.includes('shakir')) score += 52;
      if (name.includes('zariyah') || name.includes('hamed')) score += 45;
      if (name.includes('maged') || name.includes('laila') || name.includes('mariam')) score += 30;
      if (code === 'ar-eg') score += 35;
      else if (code === 'ar-sa') score += 25;
      else if (code.startsWith('ar')) score += 12;
    } else {
      if (name.includes('aria')) score += 55;
      if (name.includes('jenny')) score += 52;
      if (name.includes('sonia') || name.includes('ryan') || name.includes('libby')) score += 50;
      if (name.includes('guy') || name.includes('emma') || name.includes('andrew')) score += 42;
      if (name.includes('samantha') || name.includes('daniel') || name.includes('karen')) score += 28;
      if (code === 'en-gb') score += 26;
      else if (code === 'en-us') score += 22;
      else if (code.startsWith('en')) score += 10;
    }

    // Demote notoriously robotic legacy voices when better voices exist
    if (name.includes('espeak') || name.includes('compact')) score -= 35;
    if (voice.localService === false) score += 8;

    return score;
  };

  const ranked = [...matching].sort((a, b) => scoreVoice(b) - scoreVoice(a));
  return ranked[0] || null;
}

const ORDINAL_EN = {
  '1st': 'first',
  '2nd': 'second',
  '3rd': 'third',
  '4th': 'fourth',
  '5th': 'fifth',
  '6th': 'sixth',
  '7th': 'seventh',
  '8th': 'eighth',
  '9th': 'ninth',
  '10th': 'tenth',
  '11th': 'eleventh',
  '12th': 'twelfth',
  '13th': 'thirteenth',
  '14th': 'fourteenth',
  '15th': 'fifteenth',
  '16th': 'sixteenth',
  '17th': 'seventeenth',
  '18th': 'eighteenth',
  '19th': 'nineteenth',
  '20th': 'twentieth',
  '21st': 'twenty-first',
  '26th': 'twenty-sixth',
  '27th': 'twenty-seventh',
};

const ORDINAL_AR = {
  '1st': 'الأول',
  '2nd': 'الثاني',
  '3rd': 'الثالث',
  '4th': 'الرابع',
  '5th': 'الخامس',
  '6th': 'السادس',
  '7th': 'السابع',
  '8th': 'الثامن',
  '9th': 'التاسع',
  '10th': 'العاشر',
  '11th': 'الحادي عشر',
  '12th': 'الثاني عشر',
};

/**
 * Cleans metadata labels, brackets, symbols, and abbreviations into smooth spoken narration.
 */
export function prepareSpokenText(rawText, lang = 'en') {
  if (!rawText || typeof rawText !== 'string') return '';
  const isArabic = lang === 'ar';

  let text = rawText
    // Remove markdown decorations & bullets
    .replace(/[*_`~#>]/g, ' ')
    .replace(/[•·|]/g, ', ')
    // Remove raw metadata field prefixes
    .replace(/\b(Period|Era|Collection|Location|Address|Origin|Material|Dimensions|Category|Type)\s*:\s*/gi, '')
    .replace(/(العصر|الحقبة|المجموعة|الموقع|العنوان|الفترة التاريخية)\s*:\s*/g, '')
    // Replace parentheses with natural spoken commas
    .replace(/\(([^)]+)\)/g, ', $1, ')
    // Strip URLs
    .replace(/https?:\/\/\S+/g, '');

  if (isArabic) {
    text = text
      .replace(/\b(\d+(?:st|nd|rd|th))\s*[-–—]\s*(\d+(?:st|nd|rd|th))\b/gi, (_, a, b) => {
        const wa = ORDINAL_AR[a.toLowerCase()] || a;
        const wb = ORDINAL_AR[b.toLowerCase()] || b;
        return `${wa} إلى ${wb}`;
      })
      .replace(/\bB\.?\s*C\.?\s*E\.?\b|\bB\.?\s*C\.?\b/gi, 'قبل الميلاد')
      .replace(/\bA\.?\s*D\.?\b|\bC\.?\s*E\.?\b/gi, 'ميلادياً')
      .replace(/\bق\.?\s*م\.?\b/g, 'قبل الميلاد')
      .replace(/\bkm\b/gi, 'كيلومتر')
      .replace(/\bCO2\b|CO₂/gi, 'ثاني أكسيد الكربون')
      .replace(/\bEGP\b/gi, 'جنيه مصري')
      .replace(/\bUNESCO\b/gi, 'اليونسكو')
      .replace(/&/g, ' و ');
  } else {
    text = text
      // Century ranges: "3rd-2nd" -> "third to second"
      .replace(/\b(\d+(?:st|nd|rd|th))\s*[-–—]\s*(\d+(?:st|nd|rd|th))\b/gi, (_, a, b) => {
        const wa = ORDINAL_EN[a.toLowerCase()] || a;
        const wb = ORDINAL_EN[b.toLowerCase()] || b;
        return `${wa} to ${wb}`;
      })
      // Standalone ordinals: "6th century" -> "sixth century"
      .replace(/\b(\d+(?:st|nd|rd|th))\b/gi, (match) => ORDINAL_EN[match.toLowerCase()] || match)
      // Numeric year ranges like 522-486 -> 522 to 486
      .replace(/\b(\d{2,4})\s*[-–—]\s*(\d{2,4})\b/g, '$1 to $2')
      .replace(/\bB\.?\s*C\.?\s*E\.?\b|\bB\.?\s*C\.?\b/gi, 'Before Christ')
      .replace(/\bA\.?\s*D\.?\b|\bC\.?\s*E\.?\b/gi, 'Common Era')
      .replace(/\bkm\b/gi, 'kilometers')
      .replace(/\bCO2\b|CO₂/gi, 'carbon dioxide')
      .replace(/\bEGP\b/gi, 'Egyptian pounds')
      .replace(/&/g, ' and ')
      .replace(/\s+[—–-]\s+/g, ', ');
  }

  return text
    .replace(/\s*,\s*,+/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Crafts warm, natural museum tour-guide narration from structured attraction/artifact fields.
 */
export function buildMuseumNarration({
  name = '',
  description = '',
  location = '',
  period = '',
  collection = '',
  kind = 'attraction',
  lang = 'en',
}) {
  const isArabic = lang === 'ar';
  const cleanName = prepareSpokenText(name, lang);
  const cleanDesc = prepareSpokenText(description, lang);
  const cleanLoc = prepareSpokenText(location, lang);
  const cleanPeriod = prepareSpokenText(period, lang);
  const cleanCollection = prepareSpokenText(collection, lang);

  const parts = [];

  if (kind === 'artifact') {
    if (isArabic) {
      parts.push(`مرحباً بكم في الدليل الصوتي لمتحف الوادي الجديد الافتراضي. نعرض أمامكم اليوم ${cleanName}.`);
      if (cleanPeriod) {
        parts.push(`تعود هذه القطعة الأثرية الفريدة إلى ${cleanPeriod}.`);
      }
      if (cleanDesc) {
        parts.push(cleanDesc);
      }
      if (cleanCollection || cleanLoc) {
        parts.push(`تُعد هذه القطعة جزءاً من ${cleanCollection || 'مجموعة آثار الوادي الجديد'}، ويمكن مشاهدتها في ${cleanLoc || 'متحف الوادي الجديد'}.`);
      }
    } else {
      parts.push(`Welcome to the New Valley Virtual Museum audio guide. Before you is the ${cleanName}.`);
      if (cleanPeriod) {
        parts.push(`Dating back to the ${cleanPeriod}, this remarkable artifact reflects the timeless heritage of Egypt's Western Desert.`);
      }
      if (cleanDesc) {
        parts.push(cleanDesc);
      }
      if (cleanCollection || cleanLoc) {
        parts.push(`It forms part of the ${cleanCollection || 'New Valley Heritage Collection'}${cleanLoc ? `, preserved at ${cleanLoc}` : ''}.`);
      }
    }
  } else {
    if (isArabic) {
      parts.push(`مرحباً بكم في ${cleanName}${cleanLoc ? `، في ${cleanLoc}` : ''}.`);
      if (cleanDesc) {
        parts.push(cleanDesc);
      }
    } else {
      parts.push(`Welcome to ${cleanName}${cleanLoc ? `, located in ${cleanLoc}` : ''}.`);
      if (cleanDesc) {
        parts.push(cleanDesc);
      }
    }
  }

  return parts.filter(Boolean).join(' ');
}

/**
 * Splits narration into natural sentences for expressive cadence and breathing pauses.
 */
export function chunkNarrationSentences(text) {
  if (!text) return [];
  const rawChunks = text
    .split(/(?<=[.!?\u061F\u061B])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const balanced = [];
  for (const chunk of rawChunks) {
    if (chunk.length <= 210) {
      balanced.push(chunk);
    } else {
      // Split overly long sentences cleanly on commas/semicolons
      const subParts = chunk
        .split(/(?<=[,\u060C;:])\s+/)
        .map((s) => s.trim())
        .filter(Boolean);
      let current = '';
      for (const sub of subParts) {
        if ((current + ' ' + sub).trim().length > 180 && current) {
          balanced.push(current.trim());
          current = sub;
        } else {
          current = (current + ' ' + sub).trim();
        }
      }
      if (current) balanced.push(current.trim());
    }
  }

  return balanced;
}

/**
 * Stops any ongoing narration immediately and clears scheduled inter-sentence pauses.
 */
export function stopAudioGuide() {
  activeSessionId += 1;
  if (pauseTimerId) {
    window.clearTimeout(pauseTimerId);
    pauseTimerId = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Speaks narration cleanly with neural voice ranking, warm cadence, and natural inter-sentence pauses.
 */
export async function speakAudioGuide(text, {
  lang = 'en',
  rate = 0.92,
  pitch = 0.98,
  pauseMs = 190,
  onStart,
  onEnd,
  onError,
} = {}) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onError?.('Speech synthesis is not supported in this browser.');
    return false;
  }

  stopAudioGuide();
  const sessionId = activeSessionId;
  const cleaned = prepareSpokenText(text, lang);
  const sentences = chunkNarrationSentences(cleaned);

  if (sentences.length === 0) {
    onEnd?.();
    return false;
  }

  const voices = await waitForVoices();
  if (sessionId !== activeSessionId) return false;

  const preferredVoice = selectBestVoice(voices, lang);
  const targetLang = preferredVoice?.lang || (lang === 'ar' ? 'ar-EG' : 'en-GB');

  onStart?.({ voiceName: preferredVoice?.name || null, lang: targetLang });

  const speakSentenceAt = (index) => {
    if (sessionId !== activeSessionId) return;
    if (index >= sentences.length) {
      onEnd?.();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(sentences[index]);
    utterance.lang = targetLang;
    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }
    utterance.rate = rate;
    utterance.pitch = pitch;
    utterance.volume = 1;

    utterance.onend = () => {
      if (sessionId !== activeSessionId) return;
      if (index + 1 < sentences.length) {
        pauseTimerId = window.setTimeout(() => {
          pauseTimerId = null;
          speakSentenceAt(index + 1);
        }, pauseMs);
      } else {
        onEnd?.();
      }
    };

    utterance.onerror = (evt) => {
      if (sessionId !== activeSessionId) return;
      if (evt?.error === 'canceled' || evt?.error === 'interrupted') {
        return;
      }
      onEnd?.();
      onError?.(evt?.error || 'speech_error');
    };

    window.speechSynthesis.speak(utterance);
  };

  speakSentenceAt(0);
  return true;
}

export function isSpeechSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}
