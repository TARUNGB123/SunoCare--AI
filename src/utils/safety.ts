import type { UrgentSymptomCheck } from '../types/consultation';

const URGENT_PATTERNS: Array<{
  category: NonNullable<UrgentSymptomCheck['matchedCategory']>;
  patterns: RegExp[];
}> = [
  {
    category: 'chest_pain',
    patterns: [
      /\b(severe|crushing|tight|heavy|intense)\s+(chest\s+pain|pain\s+in\s+(my|the)\s+chest|chest\s+pressure)\b/i,
      /\bchest\s+pain\b.*\b(radiating|arm|jaw|sweating|breath)\b/i,
      /\bsevere\s+chest\b/i,
      /ಎದೆ\s*ನೋವು/,
      /ತೀವ್ರ\s*ಎದೆ/,
      /सीने\s*में\s*(तेज|भयानक|बहुत)?\s*दर्द/,
      /छाती\s*में\s*(तेज|बहुत)?\s*दर्द/,
    ],
  },
  {
    category: 'breathing_difficulty',
    patterns: [
      /\b(cannot|can't|unable\s+to|hard\s+to|difficulty|struggling\s+to|severe\s+trouble)\s+breath(e|ing)\b/i,
      /\bsevere\s+(shortness\s+of\s+breath|breathlessness)\b/i,
      /\bgasping\s+for\s+air\b/i,
      /ಉಸಿರಾಡಲು\s*(ತುಂಬಾ\s*)?(ಕಷ್ಟ|ಆಗುತ್ತಿಲ್ಲ)/,
      /ಉಸಿರುಗಟ್ಟ/,
      /सांस\s*(लेने\s*में\s*(बहुत|काफी|गंभीर)?\s*तकलीफ|फूल|नहीं\s*आ\s*रही)/,
    ],
  },
  {
    category: 'unconsciousness',
    patterns: [
      /\b(unconscious|passed\s+out|fainted\s+and\s+not\s+waking|unresponsive|collapsed)\b/i,
      /ಪ್ರಜ್ಞೆ\s*(ತಪ್ಪ|ಇಲ್ಲ)/,
      /बेहोश/,
      /होश\s*(नहीं|खो)/,
    ],
  },
  {
    category: 'stroke_signs',
    patterns: [
      /\b(face\s+drooping|slurred\s+speech|sudden\s+weakness\s+(on|in)\s+one\s+side|cannot\s+lift\s+(my|one)\s+arm|stroke\s+symptoms?)\b/i,
      /\b(paralysis|sudden\s+numbness\s+on\s+one\s+side)\b/i,
      /ಮುಖ\s*ವಕ್ರ/,
      /ಒಂದು\s*ಬದಿ\s*(ಶಕ್ತಿ|ಬಲ)\s*ಇಲ್ಲ/,
      /ಮಾತು\s*ತೊದಲ/,
      /मुंह\s*टेढ़ा/,
      /एक\s*तरफ\s*(लकवा|सुन्न|कमजोरी)/,
      /बोलने\s*में\s*लड़खड़ा/,
    ],
  },
];

export function detectUrgentSymptoms(inputText: string): UrgentSymptomCheck {
  const normalized = inputText.trim();
  if (!normalized) {
    return { isEmergency: false };
  }

  for (const group of URGENT_PATTERNS) {
    for (const pattern of group.patterns) {
      const match = normalized.match(pattern);
      if (match) {
        return {
          isEmergency: true,
          matchedCategory: group.category,
          matchedPhrase: match[0],
        };
      }
    }
  }

  return { isEmergency: false };
}

export function generatePatientId(seedNumber?: number): string {
  const num =
    typeof seedNumber === 'number'
      ? seedNumber
      : Math.floor(1000 + Math.random() * 9000);
  return `SC-PT-${num}`;
}

export function generateConsultationId(seedNumber?: number): string {
  const num =
    typeof seedNumber === 'number'
      ? seedNumber
      : Math.floor(10000 + Math.random() * 90000);
  return `SC-CN-${num}`;
}

export function sanitizeText(value: string, maxLength = 2000): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLength);
}
