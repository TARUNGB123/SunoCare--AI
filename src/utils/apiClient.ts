import type {
  LanguageCode,
  PatientProfile,
  RegistrationField,
  StructuredSummary,
  TranscriptTurn,
} from '../types/consultation';
import { DEMO_SCRIPT_SCENARIOS } from './demoData';
import {
  GeminiUnavailableError,
  buildApiUrl,
  parseHttpJsonBody,
} from './apiResponse';

export { GeminiUnavailableError };

export interface ParsedRegistrationResponse {
  extractedValue: string;
  needsRepeat: boolean;
  confirmationPrompt: string;
}

export interface IntakeTurnResponse {
  isEmergency: boolean;
  emergencyReason?: string;
  englishTranslation: string;
  assistantMessage: string;
  assistantMessageEnglish: string;
  readyForSummary: boolean;
}

export interface GeneratedSummaryResponse {
  summary: StructuredSummary;
  turnTranslations: Array<{ id: string; englishTranslation: string }>;
}

function getConfiguredApiBaseUrl(): string | undefined {
  return typeof import.meta !== 'undefined' && import.meta.env
    ? (import.meta.env.VITE_API_BASE_URL as string | undefined)
    : undefined;
}

async function fetchJson<T>(endpoint: string, init?: RequestInit): Promise<T> {
  const url = buildApiUrl(endpoint, getConfiguredApiBaseUrl());
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new GeminiUnavailableError(
      'Unable to connect to the SunoCare backend server. Please verify the server is running or continue in Demo Mode.',
      'BACKEND_UNAVAILABLE',
      0
    );
  }

  const rawBody = await res.text();
  return parseHttpJsonBody<T>({
    rawBody,
    contentType: res.headers.get('content-type'),
    status: res.status,
    ok: res.ok,
    statusText: res.statusText,
  });
}

export async function checkServerHealth(): Promise<{ ok: boolean; geminiConfigured: boolean }> {
  try {
    return await fetchJson<{ ok: boolean; geminiConfigured: boolean }>('/api/health');
  } catch {
    return { ok: false, geminiConfigured: false };
  }
}

export async function parseRegistrationWithGemini(params: {
  language: LanguageCode;
  field: RegistrationField;
  transcript: string;
}): Promise<ParsedRegistrationResponse> {
  if (!params.transcript.trim()) {
    throw new GeminiUnavailableError(
      'No spoken response was captured. Please try speaking again.',
      'EMPTY_TRANSCRIPT',
      400
    );
  }
  return fetchJson<ParsedRegistrationResponse>('/api/gemini/parse-registration', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
}

export async function processIntakeTurnWithGemini(params: {
  language: LanguageCode;
  patientProfile: Partial<PatientProfile>;
  history: TranscriptTurn[];
  latestUtterance: string;
}): Promise<IntakeTurnResponse> {
  if (!params.latestUtterance.trim()) {
    throw new GeminiUnavailableError(
      'Transcript is empty. Please speak or type your health concern before sending.',
      'EMPTY_UTTERANCE',
      400
    );
  }
  return fetchJson<IntakeTurnResponse>('/api/gemini/intake-turn', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
}

export async function generateSummaryWithGemini(params: {
  language: LanguageCode;
  patientProfile: Partial<PatientProfile>;
  transcript: TranscriptTurn[];
}): Promise<GeneratedSummaryResponse> {
  const hasPatientInput = params.transcript.some(
    (turn) => turn.speaker === 'patient' && turn.text.trim().length > 0
  );
  if (!hasPatientInput) {
    throw new GeminiUnavailableError(
      'Cannot generate summary without at least one patient response.',
      'EMPTY_TRANSCRIPT',
      400
    );
  }
  return fetchJson<GeneratedSummaryResponse>('/api/gemini/generate-summary', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
}

/**
 * Clearly labelled Demo Mode helper used ONLY when the user explicitly opts into
 * Demo Mode (or when live Gemini is unavailable and the user clicks Demo Mode).
 */
export function runDemoIntakeTurn(params: {
  language: LanguageCode;
  patientTurnsCount: number;
  latestUtterance: string;
}): IntakeTurnResponse {
  const scenario =
    DEMO_SCRIPT_SCENARIOS.find((s) => s.language === params.language) ??
    DEMO_SCRIPT_SCENARIOS[0];

  const stepIndex = Math.max(0, params.patientTurnsCount - 1);
  const findDemoEnglishTranslation = (): string => {
    const text = params.latestUtterance.trim();
    if (text === scenario.sampleUtterances[0]) {
      if (params.language === 'kn') {
        return 'I have had stomach pain since yesterday evening and I am feeling nauseous.';
      }
      if (params.language === 'hi') {
        return 'I have had pain in both knees and morning stiffness for the past two weeks.';
      }
    }
    const matchedReply = scenario.followUpReplies.find((r) => r.patientReply === text);
    if (matchedReply) return matchedReply.englishReply;
    return text;
  };

  const englishTranslation = findDemoEnglishTranslation();

  if (stepIndex < scenario.followUpReplies.length) {
    const nextFollowUp = scenario.followUpReplies[stepIndex];
    return {
      isEmergency: false,
      englishTranslation,
      assistantMessage: nextFollowUp.question,
      assistantMessageEnglish: nextFollowUp.englishQuestion,
      readyForSummary: false,
    };
  }

  const closingByLang: Record<LanguageCode, { native: string; en: string }> = {
    kn: {
      native: 'ಧನ್ಯವಾದಗಳು. ನಿಮ್ಮ ಎಲ್ಲಾ ಮಾಹಿತಿಯನ್ನು ನಾನು ಸಂಗ್ರಹಿಸಿದ್ದೇನೆ. ಈಗ ನೀವು ಸಾರಾಂಶವನ್ನು ಪರಿಶೀಲಿಸಬಹುದು.',
      en: 'Thank you. I have gathered your details. You can now review your health summary.',
    },
    hi: {
      native: 'धन्यवाद। मैंने आपकी सारी जानकारी एकत्र कर ली है। अब आप अपना सारांश देख सकते हैं।',
      en: 'Thank you. I have gathered your details. You can now review your health summary.',
    },
    en: {
      native: 'Thank you. I have gathered your details. You can now review your health summary.',
      en: 'Thank you. I have gathered your details. You can now review your health summary.',
    },
  };

  return {
    isEmergency: false,
    englishTranslation,
    assistantMessage: closingByLang[params.language].native,
    assistantMessageEnglish: closingByLang[params.language].en,
    readyForSummary: true,
  };
}

export function buildDemoSummaryFromTranscript(params: {
  language: LanguageCode;
  transcript: TranscriptTurn[];
}): StructuredSummary {
  const patientMessages = params.transcript
    .filter((t) => t.speaker === 'patient' && !t.isSkipped)
    .map((t) => t.text.trim())
    .filter(Boolean);

  const scenario =
    DEMO_SCRIPT_SCENARIOS.find((s) => s.language === params.language) ??
    DEMO_SCRIPT_SCENARIOS[0];

  const firstComplaint = patientMessages[0] ?? '';
  const matchesKannadaRamesh =
    params.language === 'kn' &&
    (firstComplaint.includes('ಹೊಟ್ಟೆ ನೋವು') || firstComplaint.includes('ವಾಕರಿಕೆ'));

  if (matchesKannadaRamesh || patientMessages.join(' ') === scenario.sampleUtterances.join(' ')) {
    return scenario.summary;
  }

  const combinedText = patientMessages.join(' · ') || 'No verbal details provided';
  return {
    chiefComplaint: {
      value: firstComplaint || 'Reported health concern',
      verificationStatus: 'Patient Reported',
    },
    chiefComplaintEnglish:
      params.transcript.find((t) => t.speaker === 'patient')?.englishTranslation ||
      firstComplaint ||
      'Patient-reported concern (Demo Mode summary)',
    symptoms: firstComplaint
      ? [
          {
            symptom: firstComplaint,
            location: 'As described by patient',
            duration: patientMessages[1] ? 'Reported in follow-up' : 'Not specified',
            onset: 'Reported by patient',
            progression: patientMessages[1] || 'Not specified',
            verificationStatus: 'Patient Reported',
          },
        ]
      : [],
    medicalHistory: {
      value: 'Not provided by patient',
      verificationStatus: 'Patient Reported',
    },
    currentMedications: {
      value: patientMessages[2] || 'Not provided by patient',
      verificationStatus: patientMessages[2] ? 'Patient Reported' : 'Needs Clarification',
    },
    allergies: {
      status: 'Not provided',
      details: 'Allergies not explicitly specified during conversation.',
      verificationStatus: 'Needs Clarification',
    },
    additionalInformation: {
      value: combinedText,
      verificationStatus: 'Patient Reported',
    },
    needsClarification: [
      {
        id: `clar-demo-${Date.now()}`,
        question: 'Confirm allergies and any regular medications with the patient.',
        reason: 'Captured in offline Demo Mode without live AI extraction.',
        verificationStatus: 'Needs Clarification',
      },
    ],
  };
}
