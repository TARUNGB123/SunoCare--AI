import type { LanguageCode, RegistrationField } from '../types/consultation';

/**
 * Extracts a registration field value strictly from the patient's actual spoken
 * transcript without inventing or fabricating information.
 * Returns "" if no recognizable value is present in the transcript.
 */
export function extractSpokenRegistrationValue(
  field: RegistrationField,
  transcript: string,
  language: LanguageCode
): string {
  const cleaned = transcript.replace(/\s+/g, ' ').trim();
  if (!cleaned) return '';

  if (field === 'name') {
    let name = cleaned
      .replace(/^(my\s+(full\s+)?name\s+is|i\s+am|this\s+is|it'?s|name\s+is)\s+/i, '')
      .replace(/^(ನನ್ನ\s*(ಪೂರ್ಣ\s*)?ಹೆಸರು\s*)/, '')
      .replace(/^(मेरा\s*(पूरा\s*)?नाम\s*)/, '')
      .replace(/\s+(ಹೌದು|ಅಂತ|ಎಂದು|ಇದೆ|ಆಗಿದೆ)$/, '')
      .replace(/\s+(है|हूँ|हूं)$/, '')
      .replace(/[.!?।]+$/g, '')
      .trim();

    return name;
  }

  if (field === 'age') {
    const digitsMatch = cleaned.match(/\b(\d{1,3})\b/);
    if (digitsMatch) {
      const num = Number(digitsMatch[1]);
      if (num > 0 && num <= 125) {
        return String(num);
      }
    }
    return '';
  }

  if (field === 'gender') {
    const lower = cleaned.toLowerCase();
    if (
      /\b(male|man|boy|gentleman|m)\b/.test(lower) ||
      /ಪುರುಷ|ಗಂಡಸು|ಗಂಡು/.test(cleaned) ||
      /पुरुष|आदमी|लड़का|मर्द/.test(cleaned)
    ) {
      if (language === 'kn') return 'ಪುರುಷ (Male)';
      if (language === 'hi') return 'पुरुष (Male)';
      return 'Male';
    }
    if (
      /\b(female|woman|girl|lady|f)\b/.test(lower) ||
      /ಮಹಿಳೆ|ಹೆಂಗಸು|ಹೆಣ್ಣು/.test(cleaned) ||
      /महिला|औरत|लड़की|स्त्री/.test(cleaned)
    ) {
      if (language === 'kn') return 'ಮಹಿಳೆ (Female)';
      if (language === 'hi') return 'महिला (Female)';
      return 'Female';
    }
    if (/\bother\b/.test(lower) || /ಇತರೆ/.test(cleaned) || /अन्य/.test(cleaned)) {
      if (language === 'kn') return 'ಇತರೆ (Other)';
      if (language === 'hi') return 'अन्य (Other)';
      return 'Other';
    }
    return '';
  }

  if (field === 'mobile') {
    const digitsOnly = cleaned.replace(/[^\d]/g, '');
    if (digitsOnly.length >= 6) {
      return digitsOnly.length === 10
        ? `${digitsOnly.slice(0, 5)} ${digitsOnly.slice(5)}`
        : digitsOnly;
    }
    return '';
  }

  return '';
}
