export type LanguageCode = 'kn' | 'hi' | 'en';

export type SpeechLocale = 'kn-IN' | 'hi-IN' | 'en-IN';

export type VerificationStatus =
  | 'Patient Reported'
  | 'Patient Confirmed'
  | 'Needs Clarification'
  | 'Consultant Verified';

export type ConsultationStatus =
  | 'Draft'
  | 'Awaiting Consultant Review'
  | 'Clarification Requested'
  | 'Reviewed';

export type RegistrationField = 'name' | 'age' | 'gender' | 'mobile';

export type VoiceState =
  | 'idle'
  | 'speaking'
  | 'listening'
  | 'processing'
  | 'recognised'
  | 'waiting_confirmation'
  | 'error';

export interface PatientProfile {
  patientId: string;
  fullName: string;
  age: string;
  gender: string;
  mobileNumber: string;
  language: LanguageCode;
}

export interface TranscriptTurn {
  id: string;
  speaker: 'patient' | 'assistant';
  text: string;
  englishTranslation?: string;
  timestamp: string;
  isSkipped?: boolean;
}

export interface SymptomEntry {
  symptom: string;
  location: string;
  duration: string;
  onset: string;
  progression: string;
  verificationStatus: VerificationStatus;
}

export interface SummarySection {
  value: string;
  verificationStatus: VerificationStatus;
}

export interface AllergySection {
  status: 'Known' | 'None reported' | 'Not sure' | 'Not provided';
  details: string;
  verificationStatus: VerificationStatus;
}

export interface ClarificationItem {
  id: string;
  question: string;
  reason: string;
  verificationStatus: VerificationStatus;
}

export interface StructuredSummary {
  chiefComplaint: SummarySection;
  chiefComplaintEnglish: string;
  symptoms: SymptomEntry[];
  medicalHistory: SummarySection;
  currentMedications: SummarySection;
  allergies: AllergySection;
  additionalInformation: SummarySection;
  needsClarification: ClarificationItem[];
}

export interface ConsultationRecord {
  consultationId: string;
  patient: PatientProfile;
  createdAt: string;
  updatedAt: string;
  status: ConsultationStatus;
  transcript: TranscriptTurn[];
  summary: StructuredSummary;
  consultantNotes: string;
  clarificationRequest?: string;
  isDemoRecord?: boolean;
  aiModeUsed: 'gemini' | 'demo';
}

export interface UrgentSymptomCheck {
  isEmergency: boolean;
  matchedCategory?: 'chest_pain' | 'breathing_difficulty' | 'unconsciousness' | 'stroke_signs';
  matchedPhrase?: string;
}
