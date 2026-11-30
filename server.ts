import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { detectUrgentSymptoms, sanitizeText } from './src/utils/safety';
import { classifyGeminiError } from './src/utils/geminiError';
import type { LanguageCode, RegistrationField } from './src/types/consultation';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isValidLanguage(lang: unknown): lang is LanguageCode {
  return lang === 'kn' || lang === 'hi' || lang === 'en';
}

function isValidField(field: unknown): field is RegistrationField {
  return field === 'name' || field === 'age' || field === 'gender' || field === 'mobile';
}

function languageName(lang: LanguageCode): string {
  if (lang === 'kn') return 'Kannada (ಕನ್ನಡ)';
  if (lang === 'hi') return 'Hindi (हिन्दी)';
  return 'Indian English';
}

function parseModelJson<T>(rawText: string | undefined): T {
  const trimmed = (rawText ?? '').trim();
  if (!trimmed) {
    throw new Error('Invalid AI response: empty output from model.');
  }
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    throw new Error('Invalid AI response: model output was not valid JSON.');
  }
}

export function createApiRouter(): express.Router {
  const apiRouter = express.Router();

  // Ensure every API response defaults to JSON content-type
  apiRouter.use((_req, res, next) => {
    res.type('application/json');
    next();
  });

  apiRouter.get('/health', (_req, res) => {
    const ai = getGeminiClient();
    res.status(200).json({
      ok: true,
      geminiConfigured: ai !== null,
      model: MODEL_NAME,
    });
  });

  apiRouter.post('/gemini/parse-registration', async (req, res) => {
    const { language, field, transcript } = req.body ?? {};
    if (!isValidLanguage(language) || !isValidField(field) || typeof transcript !== 'string') {
      res.status(400).json({ error: 'Invalid registration payload.', code: 'BAD_REQUEST' });
      return;
    }

    const cleanTranscript = sanitizeText(transcript, 400);
    if (!cleanTranscript) {
      res.status(400).json({ error: 'Transcript is empty.', code: 'EMPTY_TRANSCRIPT' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Use Demo Mode or Manual Entry.',
        code: 'GEMINI_UNAVAILABLE',
      });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Extract the patient's ${field} from their spoken utterance.\nLanguage: ${languageName(language)}\nSpoken utterance: "${cleanTranscript}"`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            `You are SunoCare's multilingual registration assistant. Extract ONLY the requested field (${field}) from the user's spoken input. ` +
            `Support Kannada, Hindi, English, and mixed code-switched speech (Kannada-English, Hindi-English). ` +
            `Rules: NEVER invent, guess, or fabricate values. If the utterance does not clearly contain ${field}, set extractedValue to "" and needsRepeat to true. ` +
            `For gender, normalize cleanly in the patient's language (e.g. "ಪುರುಷ (Male)" / "ಮಹಿಳೆ (Female)" for Kannada, "पुरुष (Male)" / "महिला (Female)" for Hindi, "Male" / "Female" / "Other" for English). ` +
            `For age, extract digits only (e.g., "64"). For mobile, extract digits cleanly (e.g., "98450 11223"). ` +
            `Write a polite single-sentence confirmationPrompt in ${languageName(language)} repeating the extracted value and asking if it is correct.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              extractedValue: { type: Type.STRING },
              needsRepeat: { type: Type.BOOLEAN },
              confirmationPrompt: { type: Type.STRING },
            },
            required: ['extractedValue', 'needsRepeat', 'confirmationPrompt'],
          },
        },
      });

      const parsed = parseModelJson<{
        extractedValue?: unknown;
        needsRepeat?: unknown;
        confirmationPrompt?: unknown;
      }>(response.text);

      res.status(200).json({
        extractedValue: typeof parsed.extractedValue === 'string' ? parsed.extractedValue : '',
        needsRepeat: Boolean(parsed.needsRepeat),
        confirmationPrompt:
          typeof parsed.confirmationPrompt === 'string' ? parsed.confirmationPrompt : '',
      });
    } catch (err) {
      const classified = classifyGeminiError(err);
      console.error(`[SunoCare /api/gemini/parse-registration] ${classified.code}:`, classified.message);
      res.status(classified.httpStatus).json({
        error: classified.message,
        code: classified.code,
      });
    }
  });

  apiRouter.post('/gemini/intake-turn', async (req, res) => {
    const { language, patientProfile, history, latestUtterance } = req.body ?? {};
    if (!isValidLanguage(language) || typeof latestUtterance !== 'string') {
      res.status(400).json({ error: 'Invalid intake payload.', code: 'BAD_REQUEST' });
      return;
    }

    const cleanUtterance = sanitizeText(latestUtterance, 1200);
    if (!cleanUtterance) {
      res.status(400).json({ error: 'Patient utterance is empty.', code: 'EMPTY_UTTERANCE' });
      return;
    }

    // Immediate deterministic red-flag safety check before calling LLM
    const localEmergency = detectUrgentSymptoms(cleanUtterance);
    if (localEmergency.isEmergency) {
      res.status(200).json({
        isEmergency: true,
        emergencyReason: localEmergency.matchedCategory ?? 'urgent_symptom',
        englishTranslation: cleanUtterance,
        assistantMessage: '',
        assistantMessageEnglish: '',
        readyForSummary: false,
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Switch to Demo Mode or continue manually.',
        code: 'GEMINI_UNAVAILABLE',
      });
      return;
    }

    const safeHistory = Array.isArray(history)
      ? history
          .slice(-12)
          .map((t: { speaker?: string; text?: string }) => ({
            speaker: t?.speaker === 'assistant' ? 'SunoCare' : 'Patient',
            text: sanitizeText(String(t?.text ?? ''), 600),
          }))
      : [];

    const patientTurnsCount = safeHistory.filter((t) => t.speaker === 'Patient').length + 1;

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: JSON.stringify({
          language: languageName(language),
          patientAge: sanitizeText(String(patientProfile?.age ?? ''), 20),
          patientGender: sanitizeText(String(patientProfile?.gender ?? ''), 40),
          conversationSoFar: safeHistory,
          latestPatientUtterance: cleanUtterance,
          patientTurnNumber: patientTurnsCount,
        }),
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            `You are SunoCare, a warm, respectful multilingual patient intake assistant for Indian healthcare.\n` +
            `CRITICAL BOUNDARIES:\n` +
            `- You are NOT a doctor. NEVER diagnose diseases, NEVER suggest conditions, NEVER prescribe medicines, NEVER recommend treatments.\n` +
            `- Ask ONLY ONE short, simple follow-up question at a time in ${languageName(language)} (simple everyday words, elderly-friendly, no medical jargon).\n` +
            `- Support mixed-language speech (Kannada-English, Hindi-English).\n` +
            `- NEVER repeat a question whose answer the patient already gave in latestPatientUtterance or conversationSoFar.\n` +
            `- Focus on clarifying: onset/duration, location, severity/progression (better/worse), associated symptoms (e.g. fever/vomiting if relevant to complaint), existing medications, or allergies—only what hasn't been covered yet.\n` +
            `- EMERGENCY SAFETY: Set isEmergency=true immediately if the patient mentions severe chest pain, severe breathing difficulty, unconsciousness, or stroke-like symptoms (facial droop, slurred speech, sudden one-sided weakness).\n` +
            `- When at least 3 patient turns have occurred OR enough intake context (complaint, duration/progression, associated symptoms, meds/allergies) is captured, set readyForSummary=true and write a gentle closing sentence thanking the patient and inviting them to review their summary.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              isEmergency: { type: Type.BOOLEAN },
              emergencyReason: { type: Type.STRING },
              englishTranslation: {
                type: Type.STRING,
                description: 'Accurate English translation of latestPatientUtterance.',
              },
              assistantMessage: {
                type: Type.STRING,
                description: 'Single follow-up question or closing message in the patient language.',
              },
              assistantMessageEnglish: {
                type: Type.STRING,
                description: 'English translation of assistantMessage.',
              },
              readyForSummary: { type: Type.BOOLEAN },
            },
            required: [
              'isEmergency',
              'englishTranslation',
              'assistantMessage',
              'assistantMessageEnglish',
              'readyForSummary',
            ],
          },
        },
      });

      const parsed = parseModelJson<Record<string, unknown>>(response.text);
      res.status(200).json(parsed);
    } catch (err) {
      const classified = classifyGeminiError(err);
      console.error(`[SunoCare /api/gemini/intake-turn] ${classified.code}:`, classified.message);
      res.status(classified.httpStatus).json({
        error: classified.message,
        code: classified.code,
      });
    }
  });

  apiRouter.post('/gemini/generate-summary', async (req, res) => {
    const { language, patientProfile, transcript } = req.body ?? {};
    if (!isValidLanguage(language) || !Array.isArray(transcript)) {
      res.status(400).json({ error: 'Invalid summary payload.', code: 'BAD_REQUEST' });
      return;
    }

    const cleanTranscript = transcript
      .slice(-24)
      .map((t: { id?: string; speaker?: string; text?: string }) => ({
        id: sanitizeText(String(t?.id ?? ''), 60),
        speaker: t?.speaker === 'assistant' ? 'assistant' : 'patient',
        text: sanitizeText(String(t?.text ?? ''), 800),
      }));

    const hasPatientSpeech = cleanTranscript.some(
      (t) => t.speaker === 'patient' && t.text.trim().length > 0
    );
    if (!hasPatientSpeech) {
      res.status(400).json({
        error: 'Transcript contains no patient responses to summarize.',
        code: 'EMPTY_TRANSCRIPT',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Switch to Demo Mode to test offline summary generation.',
        code: 'GEMINI_UNAVAILABLE',
      });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: JSON.stringify({
          language: languageName(language),
          patientProfile: {
            fullName: sanitizeText(String(patientProfile?.fullName ?? ''), 120),
            age: sanitizeText(String(patientProfile?.age ?? ''), 20),
            gender: sanitizeText(String(patientProfile?.gender ?? ''), 40),
          },
          transcript: cleanTranscript,
        }),
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          systemInstruction:
            `You are SunoCare structuring a patient-reported health summary for a healthcare consultant.\n` +
            `STRICT GROUNDING RULES:\n` +
            `- Organize ONLY facts explicitly stated by the patient in the transcript. NEVER invent, infer diagnoses, invent medication names, or fabricate medical history.\n` +
            `- If medical history or medications were not mentioned, explicitly state "Not provided by patient".\n` +
            `- If medications or details are vague (e.g. "BP tablet"), include them in needsClarification with verificationStatus="Needs Clarification".\n` +
            `- For allergies, status must be one of: "Known", "None reported", "Not sure", "Not provided".\n` +
            `- All extracted patient-reported sections should use verificationStatus="Patient Reported" unless unclear ("Needs Clarification").\n` +
            `- Provide clear, concise English wording for the consultant (and preserve key native terms in parentheses where helpful), plus turnTranslations mapping each transcript turn id to its accurate English translation.`,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              chiefComplaintValue: { type: Type.STRING },
              chiefComplaintEnglish: { type: Type.STRING },
              symptoms: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    symptom: { type: Type.STRING },
                    location: { type: Type.STRING },
                    duration: { type: Type.STRING },
                    onset: { type: Type.STRING },
                    progression: { type: Type.STRING },
                    verificationStatus: { type: Type.STRING },
                  },
                  required: ['symptom', 'location', 'duration', 'onset', 'progression', 'verificationStatus'],
                },
              },
              medicalHistory: { type: Type.STRING },
              medicalHistoryStatus: { type: Type.STRING },
              currentMedications: { type: Type.STRING },
              currentMedicationsStatus: { type: Type.STRING },
              allergiesStatus: { type: Type.STRING },
              allergiesDetails: { type: Type.STRING },
              additionalInformation: { type: Type.STRING },
              needsClarification: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    reason: { type: Type.STRING },
                  },
                  required: ['question', 'reason'],
                },
              },
              turnTranslations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    englishTranslation: { type: Type.STRING },
                  },
                  required: ['id', 'englishTranslation'],
                },
              },
            },
            required: [
              'chiefComplaintValue',
              'chiefComplaintEnglish',
              'symptoms',
              'medicalHistory',
              'medicalHistoryStatus',
              'currentMedications',
              'currentMedicationsStatus',
              'allergiesStatus',
              'allergiesDetails',
              'additionalInformation',
              'needsClarification',
              'turnTranslations',
            ],
          },
        },
      });

      const raw = parseModelJson<Record<string, unknown>>(response.text);
      const normalizeStatus = (s: unknown) =>
        s === 'Needs Clarification' ? 'Needs Clarification' : 'Patient Reported';

      const allergyEnum =
        raw.allergiesStatus === 'Known' ||
        raw.allergiesStatus === 'None reported' ||
        raw.allergiesStatus === 'Not sure' ||
        raw.allergiesStatus === 'Not provided'
          ? raw.allergiesStatus
          : 'Not provided';

      const summary = {
        chiefComplaint: {
          value: String(raw.chiefComplaintValue || 'Not specified'),
          verificationStatus: 'Patient Reported',
        },
        chiefComplaintEnglish: String(raw.chiefComplaintEnglish || raw.chiefComplaintValue || 'Not specified'),
        symptoms: Array.isArray(raw.symptoms)
          ? raw.symptoms.map((sym: Record<string, unknown>) => ({
              symptom: String(sym.symptom || 'Reported symptom'),
              location: String(sym.location || 'Not specified'),
              duration: String(sym.duration || 'Not specified'),
              onset: String(sym.onset || 'Not specified'),
              progression: String(sym.progression || 'Not specified'),
              verificationStatus: normalizeStatus(sym.verificationStatus),
            }))
          : [],
        medicalHistory: {
          value: String(raw.medicalHistory || 'Not provided by patient'),
          verificationStatus: normalizeStatus(raw.medicalHistoryStatus),
        },
        currentMedications: {
          value: String(raw.currentMedications || 'Not provided by patient'),
          verificationStatus: normalizeStatus(raw.currentMedicationsStatus),
        },
        allergies: {
          status: allergyEnum,
          details: String(raw.allergiesDetails || 'Not provided by patient'),
          verificationStatus: 'Patient Reported',
        },
        additionalInformation: {
          value: String(raw.additionalInformation || 'None reported'),
          verificationStatus: 'Patient Reported',
        },
        needsClarification: Array.isArray(raw.needsClarification)
          ? raw.needsClarification.map((item: Record<string, unknown>, idx: number) => ({
              id: `clar-${Date.now()}-${idx}`,
              question: String(item.question || ''),
              reason: String(item.reason || ''),
              verificationStatus: 'Needs Clarification',
            }))
          : [],
      };

      res.status(200).json({
        summary,
        turnTranslations: Array.isArray(raw.turnTranslations) ? raw.turnTranslations : [],
      });
    } catch (err) {
      const classified = classifyGeminiError(err);
      console.error(`[SunoCare /api/gemini/generate-summary] ${classified.code}:`, classified.message);
      res.status(classified.httpStatus).json({
        error: classified.message,
        code: classified.code,
      });
    }
  });

  // Catch-all for unknown /api/* endpoints or unsupported methods so they NEVER fall through to index.html
  apiRouter.use((req, res) => {
    res.status(404).json({
      error: `API endpoint not found: ${req.method} ${req.originalUrl}`,
      code: 'API_ROUTE_NOT_FOUND',
    });
  });

  return apiRouter;
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '1mb' }));

  // Malformed JSON body error handler for API requests (prevents Express HTML error response)
  app.use('/api', (err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({
        error: 'Invalid JSON in request body.',
        code: 'INVALID_JSON',
      });
      return;
    }
    next(err);
  });

  app.use('/api', createApiRouter());

  // Final JSON error handler for /api so Express never returns HTML error pages
  app.use('/api', (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message = err instanceof Error ? err.message : 'Internal server error.';
    res.status(500).json({ error: message, code: 'INTERNAL_ERROR' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use((req, res, next) => {
      // Defense in depth: never pass /api/* to Vite SPA fallback
      if (req.path === '/api' || req.path.startsWith('/api/')) {
        res.status(404).json({
          error: `API endpoint not found: ${req.method} ${req.originalUrl}`,
          code: 'API_ROUTE_NOT_FOUND',
        });
        return;
      }
      vite.middlewares(req, res, next);
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      if (req.path === '/api' || req.path.startsWith('/api/')) {
        res.status(404).json({
          error: `API endpoint not found: ${req.method} ${req.originalUrl}`,
          code: 'API_ROUTE_NOT_FOUND',
        });
        return;
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`SunoCare server listening on http://0.0.0.0:${port}`);
  });
}

// Only start listening when executed directly (allows importing createApiRouter in tests)
const isDirectRun =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectRun) {
  startServer();
}
