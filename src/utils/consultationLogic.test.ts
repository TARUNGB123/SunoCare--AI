import test from 'node:test';
import assert from 'node:assert/strict';
import { detectUrgentSymptoms, generateConsultationId, generatePatientId } from './safety';
import {
  computeDashboardStats,
  confirmPatientConsultation,
  filterConsultations,
  getPreviousRegistrationStep,
  markRecordReviewed,
  mergeAiSummaryPreservingVerified,
  verifyAllSummaryFields,
} from './consultationStore';
import { DEMO_SCRIPT_SCENARIOS, createSeedConsultations } from './demoData';
import { extractSpokenRegistrationValue } from './speechParsing';
import { SPEECH_LOCALE_MAP } from './i18n';
import { GeminiUnavailableError, buildApiUrl, parseHttpJsonBody } from './apiResponse';
import { classifyGeminiError } from './geminiError';

test('detectUrgentSymptoms detects severe chest pain, breathing difficulty, unconsciousness, and stroke signs across languages', () => {
  assert.equal(detectUrgentSymptoms('I have severe chest pain radiating to my arm').isEmergency, true);
  assert.equal(detectUrgentSymptoms('ನನಗೆ ತೀವ್ರ ಎದೆ ನೋವು ಇದೆ').isEmergency, true);
  assert.equal(detectUrgentSymptoms('मुझे सांस लेने में बहुत तकलीफ हो रही है').isEmergency, true);
  assert.equal(detectUrgentSymptoms('Patient collapsed and is unconscious').isEmergency, true);
  assert.equal(detectUrgentSymptoms('Sudden weakness on one side and slurred speech').isEmergency, true);

  // Non-urgent symptoms must not trigger emergency stop
  assert.equal(
    detectUrgentSymptoms('ನನಗೆ ನಿನ್ನೆ ಸಂಜೆ ಇಂದ ಹೊಟ್ಟೆ ನೋವು ಇದೆ ಮತ್ತು ವಾಕರಿಕೆ ಆಗುತ್ತಿದೆ.').isEmergency,
    false
  );
  assert.equal(detectUrgentSymptoms('I have had mild knee pain for two weeks').isEmergency, false);
});

test('ID generators follow SC-PT- and SC-CN- formats', () => {
  assert.match(generatePatientId(1042), /^SC-PT-1042$/);
  assert.match(generateConsultationId(55123), /^SC-CN-55123$/);
  assert.match(generatePatientId(), /^SC-PT-\d{4}$/);
  assert.match(generateConsultationId(), /^SC-CN-\d{5}$/);
});

test('confirmPatientConsultation assigns Patient ID, Consultation ID, Awaiting Consultant Review status, and promotes Patient Reported fields', () => {
  const scenario = DEMO_SCRIPT_SCENARIOS[0];
  const record = confirmPatientConsultation({
    patient: {
      fullName: 'Ramesh Kumar',
      age: '64',
      gender: 'Male',
      mobileNumber: '9845011223',
      language: 'kn',
    },
    transcript: [],
    summary: scenario.summary,
    aiModeUsed: 'gemini',
  });

  assert.equal(record.status, 'Awaiting Consultant Review');
  assert.match(record.patient.patientId, /^SC-PT-\d+$/);
  assert.match(record.consultationId, /^SC-CN-\d+$/);
  assert.equal(record.summary.chiefComplaint.verificationStatus, 'Patient Confirmed');
  // Needs Clarification must remain Needs Clarification until consultant resolves it
  assert.equal(record.summary.currentMedications.verificationStatus, 'Needs Clarification');
});

test('mergeAiSummaryPreservingVerified never overwrites Consultant Verified fields', () => {
  const seeds = createSeedConsultations();
  const ramesh = verifyAllSummaryFields(seeds[0]);
  const incomingAi = {
    ...DEMO_SCRIPT_SCENARIOS[1].summary,
    chiefComplaint: {
      value: 'AI hallucinated overwrite attempt',
      verificationStatus: 'Patient Reported' as const,
    },
  };

  const merged = mergeAiSummaryPreservingVerified(ramesh.summary, incomingAi);
  assert.equal(merged.chiefComplaint.value, ramesh.summary.chiefComplaint.value);
  assert.equal(merged.chiefComplaint.verificationStatus, 'Consultant Verified');
  assert.equal(merged.allergies.verificationStatus, 'Consultant Verified');
});

test('computeDashboardStats, filterConsultations, and markRecordReviewed update counts and status cleanly', () => {
  const seeds = createSeedConsultations();
  const initialStats = computeDashboardStats(seeds);
  assert.equal(initialStats.totalPatients, 3);
  assert.equal(initialStats.awaitingReview, 2);
  assert.equal(initialStats.reviewed, 1);

  const knFiltered = filterConsultations(seeds, {
    search: 'Ramesh',
    language: 'kn',
    status: 'Awaiting Consultant Review',
  });
  assert.equal(knFiltered.length, 1);
  assert.equal(knFiltered[0].patient.language, 'kn');

  const reviewed = markRecordReviewed(knFiltered[0], 'Reviewed in OPD');
  assert.equal(reviewed.status, 'Reviewed');
  assert.equal(reviewed.consultantNotes, 'Reviewed in OPD');
  assert.equal(reviewed.summary.chiefComplaint.verificationStatus, 'Consultant Verified');

  const updatedList = seeds.map((r) => (r.consultationId === reviewed.consultationId ? reviewed : r));
  const updatedStats = computeDashboardStats(updatedList);
  assert.equal(updatedStats.awaitingReview, 1);
  assert.equal(updatedStats.reviewed, 2);
});

test('getPreviousRegistrationStep steps backwards safely without resetting to start', () => {
  assert.equal(getPreviousRegistrationStep(2), 1);
  assert.equal(getPreviousRegistrationStep(1), 0);
  assert.equal(getPreviousRegistrationStep(0), 0);
});

test('extractSpokenRegistrationValue extracts real spoken answers in English, Kannada, and Hindi without inventing data', () => {
  assert.equal(extractSpokenRegistrationValue('name', 'My name is Ramesh Kumar.', 'en'), 'Ramesh Kumar');
  assert.equal(extractSpokenRegistrationValue('name', 'ನನ್ನ ಹೆಸರು ರಮೇಶ್ ಕುಮಾರ್', 'kn'), 'ರಮೇಶ್ ಕುಮಾರ್');
  assert.equal(extractSpokenRegistrationValue('name', 'मेरा नाम सुनीता देवी है', 'hi'), 'सुनीता देवी');
  assert.equal(extractSpokenRegistrationValue('age', 'I am 64 years old', 'en'), '64');
  assert.equal(extractSpokenRegistrationValue('age', 'hello there', 'en'), '');
  assert.equal(extractSpokenRegistrationValue('gender', 'I am male', 'en'), 'Male');
  assert.equal(extractSpokenRegistrationValue('gender', 'ಮಹಿಳೆ', 'kn'), 'ಮಹಿಳೆ (Female)');
  assert.equal(extractSpokenRegistrationValue('mobile', '98450 11223', 'en'), '98450 11223');
  assert.equal(extractSpokenRegistrationValue('mobile', 'skip', 'en'), '');
});

test('SPEECH_LOCALE_MAP enforces language-specific recognition locales', () => {
  assert.equal(SPEECH_LOCALE_MAP.en, 'en-IN');
  assert.equal(SPEECH_LOCALE_MAP.kn, 'kn-IN');
  assert.equal(SPEECH_LOCALE_MAP.hi, 'hi-IN');
});

test('parseHttpJsonBody detects HTML fallback and non-JSON responses without SyntaxError', () => {
  assert.throws(
    () =>
      parseHttpJsonBody({
        rawBody: '<!doctype html><html><body>SPA Fallback</body></html>',
        contentType: 'text/html; charset=utf-8',
        status: 200,
        ok: true,
      }),
    (err: unknown) =>
      err instanceof GeminiUnavailableError &&
      err.code === 'NON_JSON_HTML_RESPONSE' &&
      err.message.includes('HTML page instead of JSON')
  );

  assert.throws(
    () =>
      parseHttpJsonBody({
        rawBody: 'Bad Gateway',
        contentType: 'text/plain',
        status: 502,
        ok: false,
      }),
    (err: unknown) =>
      err instanceof GeminiUnavailableError && err.code === 'NON_JSON_RESPONSE'
  );

  assert.throws(
    () =>
      parseHttpJsonBody({
        rawBody: '{"error":"Quota exceeded","code":"QUOTA_EXCEEDED"}',
        contentType: 'application/json; charset=utf-8',
        status: 429,
        ok: false,
      }),
    (err: unknown) =>
      err instanceof GeminiUnavailableError &&
      err.code === 'QUOTA_EXCEEDED' &&
      err.status === 429 &&
      err.message === 'Quota exceeded'
  );

  const parsed = parseHttpJsonBody<{ ok: boolean }>({
    rawBody: '{"ok":true}',
    contentType: 'application/json; charset=utf-8',
    status: 200,
    ok: true,
  });
  assert.deepEqual(parsed, { ok: true });
});

test('buildApiUrl handles optional base URL cleanly', () => {
  assert.equal(buildApiUrl('/api/gemini/intake-turn'), '/api/gemini/intake-turn');
  assert.equal(
    buildApiUrl('api/gemini/intake-turn', 'https://api.example.com/'),
    'https://api.example.com/api/gemini/intake-turn'
  );
});

test('classifyGeminiError classifies invalid API key, quota exceeded, model missing, and unavailable cleanly', () => {
  const invalidKey = classifyGeminiError(
    new Error('{"error":{"code":400,"message":"API key not valid. Please pass a valid API key.","status":"INVALID_ARGUMENT"}}')
  );
  assert.equal(invalidKey.code, 'API_KEY_INVALID');
  assert.equal(invalidKey.httpStatus, 401);

  const quota = classifyGeminiError(
    new Error('{"error":{"code":429,"message":"You exceeded your current quota.","status":"RESOURCE_EXHAUSTED"}}')
  );
  assert.equal(quota.code, 'QUOTA_EXCEEDED');
  assert.equal(quota.httpStatus, 429);

  const notFound = classifyGeminiError(
    new Error('{"error":{"code":404,"message":"models/bad-model is not found","status":"NOT_FOUND"}}')
  );
  assert.equal(notFound.code, 'MODEL_NOT_FOUND');
  assert.equal(notFound.httpStatus, 404);

  const unavailable = classifyGeminiError(
    new Error('{"error":{"code":503,"message":"This model is currently experiencing high demand.","status":"UNAVAILABLE"}}')
  );
  assert.equal(unavailable.code, 'GEMINI_UNAVAILABLE');
  assert.equal(unavailable.httpStatus, 503);
});

