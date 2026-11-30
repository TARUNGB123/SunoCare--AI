import type {
  ConsultationRecord,
  ConsultationStatus,
  LanguageCode,
  PatientProfile,
  RegistrationField,
  StructuredSummary,
  TranscriptTurn,
  VerificationStatus,
} from '../types/consultation';
import { createSeedConsultations } from './demoData';
import { generateConsultationId, generatePatientId } from './safety';

export const STORAGE_KEY = 'sunocare_consultations_v1';

export const REGISTRATION_ORDER: RegistrationField[] = ['name', 'age', 'gender', 'mobile'];

export interface DashboardStats {
  totalPatients: number;
  newConsultations: number;
  awaitingReview: number;
  reviewed: number;
}

export interface ConsultationFilter {
  search: string;
  language: 'all' | LanguageCode;
  status: 'all' | ConsultationStatus;
}

export function computeDashboardStats(records: ConsultationRecord[]): DashboardStats {
  const uniquePatients = new Set(records.map((r) => r.patient.patientId));
  const now = Date.now();
  const oneDayMs = 24 * 60 * 60 * 1000;

  let newConsultations = 0;
  let awaitingReview = 0;
  let reviewed = 0;

  for (const record of records) {
    const createdMs = Date.parse(record.createdAt);
    if (!Number.isNaN(createdMs) && now - createdMs <= oneDayMs) {
      newConsultations += 1;
    }
    if (
      record.status === 'Awaiting Consultant Review' ||
      record.status === 'Clarification Requested'
    ) {
      awaitingReview += 1;
    } else if (record.status === 'Reviewed') {
      reviewed += 1;
    }
  }

  return {
    totalPatients: uniquePatients.size,
    newConsultations,
    awaitingReview,
    reviewed,
  };
}

export function filterConsultations(
  records: ConsultationRecord[],
  filter: ConsultationFilter
): ConsultationRecord[] {
  const query = filter.search.trim().toLowerCase();

  return records
    .filter((record) => {
      if (filter.language !== 'all' && record.patient.language !== filter.language) {
        return false;
      }
      if (filter.status !== 'all' && record.status !== filter.status) {
        return false;
      }
      if (!query) {
        return true;
      }
      const haystack = [
        record.patient.patientId,
        record.consultationId,
        record.patient.fullName,
        record.summary.chiefComplaint.value,
        record.summary.chiefComplaintEnglish,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    })
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}

export function confirmPatientConsultation(params: {
  patient: Omit<PatientProfile, 'patientId'> & { patientId?: string };
  transcript: TranscriptTurn[];
  summary: StructuredSummary;
  aiModeUsed: 'gemini' | 'demo';
  nowIso?: string;
}): ConsultationRecord {
  const timestamp = params.nowIso ?? new Date().toISOString();
  const patientId = params.patient.patientId?.trim() || generatePatientId();
  const consultationId = generateConsultationId();

  const promoteStatus = (status: VerificationStatus): VerificationStatus =>
    status === 'Needs Clarification' || status === 'Consultant Verified'
      ? status
      : 'Patient Confirmed';

  const confirmedSummary: StructuredSummary = {
    ...params.summary,
    chiefComplaint: {
      ...params.summary.chiefComplaint,
      verificationStatus: promoteStatus(params.summary.chiefComplaint.verificationStatus),
    },
    symptoms: params.summary.symptoms.map((sym) => ({
      ...sym,
      verificationStatus: promoteStatus(sym.verificationStatus),
    })),
    medicalHistory: {
      ...params.summary.medicalHistory,
      verificationStatus: promoteStatus(params.summary.medicalHistory.verificationStatus),
    },
    currentMedications: {
      ...params.summary.currentMedications,
      verificationStatus: promoteStatus(params.summary.currentMedications.verificationStatus),
    },
    allergies: {
      ...params.summary.allergies,
      verificationStatus: promoteStatus(params.summary.allergies.verificationStatus),
    },
    additionalInformation: {
      ...params.summary.additionalInformation,
      verificationStatus: promoteStatus(params.summary.additionalInformation.verificationStatus),
    },
  };

  return {
    consultationId,
    patient: {
      ...params.patient,
      patientId,
    },
    createdAt: timestamp,
    updatedAt: timestamp,
    status: 'Awaiting Consultant Review',
    transcript: params.transcript,
    summary: confirmedSummary,
    consultantNotes: '',
    aiModeUsed: params.aiModeUsed,
  };
}

/**
 * Prevents AI-generated regeneration from silently overwriting fields that a
 * consultant has already explicitly verified.
 */
export function mergeAiSummaryPreservingVerified(
  existing: StructuredSummary,
  incomingAi: StructuredSummary
): StructuredSummary {
  const keepIfVerified = <T extends { verificationStatus: VerificationStatus }>(
    current: T,
    next: T
  ): T => (current.verificationStatus === 'Consultant Verified' ? current : next);

  return {
    chiefComplaint: keepIfVerified(existing.chiefComplaint, incomingAi.chiefComplaint),
    chiefComplaintEnglish:
      existing.chiefComplaint.verificationStatus === 'Consultant Verified'
        ? existing.chiefComplaintEnglish
        : incomingAi.chiefComplaintEnglish,
    symptoms: incomingAi.symptoms.map((incomingSym, index) => {
      const existingSym = existing.symptoms[index];
      if (existingSym && existingSym.verificationStatus === 'Consultant Verified') {
        return existingSym;
      }
      return incomingSym;
    }),
    medicalHistory: keepIfVerified(existing.medicalHistory, incomingAi.medicalHistory),
    currentMedications: keepIfVerified(
      existing.currentMedications,
      incomingAi.currentMedications
    ),
    allergies: keepIfVerified(existing.allergies, incomingAi.allergies),
    additionalInformation: keepIfVerified(
      existing.additionalInformation,
      incomingAi.additionalInformation
    ),
    needsClarification: incomingAi.needsClarification,
  };
}

export function verifyAllSummaryFields(record: ConsultationRecord): ConsultationRecord {
  const nowIso = new Date().toISOString();
  const s = record.summary;
  return {
    ...record,
    updatedAt: nowIso,
    summary: {
      ...s,
      chiefComplaint: { ...s.chiefComplaint, verificationStatus: 'Consultant Verified' },
      symptoms: s.symptoms.map((sym) => ({
        ...sym,
        verificationStatus: 'Consultant Verified',
      })),
      medicalHistory: { ...s.medicalHistory, verificationStatus: 'Consultant Verified' },
      currentMedications: { ...s.currentMedications, verificationStatus: 'Consultant Verified' },
      allergies: { ...s.allergies, verificationStatus: 'Consultant Verified' },
      additionalInformation: {
        ...s.additionalInformation,
        verificationStatus: 'Consultant Verified',
      },
      needsClarification: s.needsClarification.map((item) => ({
        ...item,
        verificationStatus: 'Consultant Verified',
      })),
    },
  };
}

export function markRecordReviewed(
  record: ConsultationRecord,
  consultantNotes: string
): ConsultationRecord {
  const verified = verifyAllSummaryFields(record);
  return {
    ...verified,
    status: 'Reviewed',
    consultantNotes,
    updatedAt: new Date().toISOString(),
  };
}

export function getPreviousRegistrationStep(currentIndex: number): number {
  return Math.max(0, currentIndex - 1);
}

export function loadConsultations(): ConsultationRecord[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createSeedConsultations();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeds = createSeedConsultations();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeds));
      return seeds;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seeds = createSeedConsultations();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeds));
      return seeds;
    }
    return parsed as ConsultationRecord[];
  } catch {
    return createSeedConsultations();
  }
}

export function saveConsultations(records: ConsultationRecord[]): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}
