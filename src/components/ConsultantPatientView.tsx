import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Edit3,
  Languages,
  Save,
  ShieldCheck,
} from 'lucide-react';
import type { ConsultationRecord, LanguageCode, StructuredSummary } from '../types/consultation';
import { markRecordReviewed, verifyAllSummaryFields } from '../utils/consultationStore';
import { ConsultationStatusLabel, VerificationBadge } from './StatusLabel';

interface ConsultantPatientViewProps {
  record: ConsultationRecord;
  onUpdateRecord: (updated: ConsultationRecord) => void;
  onBackToDashboard: () => void;
}

const LANGUAGE_NAMES: Record<LanguageCode, string> = {
  kn: 'Kannada (ಕನ್ನಡ)',
  hi: 'Hindi (हिन्दी)',
  en: 'English',
};

export function ConsultantPatientView({
  record,
  onUpdateRecord,
  onBackToDashboard,
}: ConsultantPatientViewProps) {
  const [isEditingSummary, setIsEditingSummary] = useState(false);
  const [draftSummary, setDraftSummary] = useState<StructuredSummary>(record.summary);
  const [notes, setNotes] = useState<string>(record.consultantNotes);
  const [clarificationNote, setClarificationNote] = useState<string>(
    record.clarificationRequest || ''
  );
  const [showClarificationBox, setShowClarificationBox] = useState(false);
  const [transcriptView, setTranscriptView] = useState<'both' | 'original' | 'english'>('both');
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const handleSaveEditedSummary = () => {
    const nowIso = new Date().toISOString();
    const updated: ConsultationRecord = {
      ...record,
      updatedAt: nowIso,
      summary: {
        ...draftSummary,
        chiefComplaint: {
          ...draftSummary.chiefComplaint,
          verificationStatus: 'Consultant Verified',
        },
        medicalHistory: {
          ...draftSummary.medicalHistory,
          verificationStatus: 'Consultant Verified',
        },
        currentMedications: {
          ...draftSummary.currentMedications,
          verificationStatus: 'Consultant Verified',
        },
        allergies: {
          ...draftSummary.allergies,
          verificationStatus: 'Consultant Verified',
        },
        additionalInformation: {
          ...draftSummary.additionalInformation,
          verificationStatus: 'Consultant Verified',
        },
      },
    };
    onUpdateRecord(updated);
    setIsEditingSummary(false);
    setFeedbackMessage('Summary edits saved and marked Consultant Verified.');
  };

  const handleVerifyInformation = () => {
    const verified = verifyAllSummaryFields({
      ...record,
      consultantNotes: notes,
    });
    setDraftSummary(verified.summary);
    onUpdateRecord(verified);
    setFeedbackMessage('All patient-reported sections verified by consultant.');
  };

  const handleSaveNote = () => {
    onUpdateRecord({
      ...record,
      consultantNotes: notes,
      updatedAt: new Date().toISOString(),
    });
    setFeedbackMessage('Consultant note saved.');
  };

  const handleRequestClarification = () => {
    const clean = clarificationNote.trim();
    if (!clean) return;
    const updated: ConsultationRecord = {
      ...record,
      status: 'Clarification Requested',
      clarificationRequest: clean,
      consultantNotes: notes,
      updatedAt: new Date().toISOString(),
      summary: {
        ...record.summary,
        needsClarification: [
          ...record.summary.needsClarification,
          {
            id: `clar-con-${Date.now()}`,
            question: clean,
            reason: 'Requested by consultant during review',
            verificationStatus: 'Needs Clarification',
          },
        ],
      },
    };
    setDraftSummary(updated.summary);
    onUpdateRecord(updated);
    setShowClarificationBox(false);
    setFeedbackMessage('Clarification requested and status updated.');
  };

  const handleMarkReviewed = () => {
    const reviewed = markRecordReviewed(record, notes);
    setDraftSummary(reviewed.summary);
    onUpdateRecord(reviewed);
    setFeedbackMessage('Consultation marked as Reviewed.');
  };

  const formattedTime = (() => {
    try {
      return new Intl.DateTimeFormat('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(record.createdAt));
    } catch {
      return record.createdAt;
    }
  })();

  const activeSummary = isEditingSummary ? draftSummary : record.summary;

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToDashboard}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0F2942] text-sm font-semibold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Dashboard</span>
        </button>

        <div className="flex items-center gap-3">
          <ConsultationStatusLabel status={record.status} />
        </div>
      </div>

      {/* Patient Information Header */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500">
              <span>{record.patient.patientId}</span>
              <span aria-hidden="true">·</span>
              <span>{record.consultationId}</span>
              <span aria-hidden="true">·</span>
              <span>{formattedTime}</span>
            </div>
            <h1 className="text-2xl font-bold text-[#0F2942]">{record.patient.fullName}</h1>
          </div>

          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Age</dt>
              <dd className="font-semibold font-mono tabular-nums text-[#0F2942]">
                {record.patient.age || 'Not provided'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Gender</dt>
              <dd className="font-semibold text-[#0F2942]">
                {record.patient.gender || 'Not provided'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Language</dt>
              <dd className="font-semibold text-[#0F2942]">
                {LANGUAGE_NAMES[record.patient.language]}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Mobile</dt>
              <dd className="font-semibold font-mono tabular-nums text-[#0F2942]">
                {record.patient.mobileNumber || 'Skipped'}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {feedbackMessage && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-medium flex items-center justify-between"
        >
          <span>{feedbackMessage}</span>
          <button
            type="button"
            onClick={() => setFeedbackMessage(null)}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Two-Column Review Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Structured Summary + Verification + Notes */}
        <div className="lg:col-span-7 space-y-6">
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <h2 className="text-lg font-bold text-[#0F2942]">Patient-Reported Summary</h2>
              <div className="flex flex-wrap items-center gap-2">
                {isEditingSummary ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftSummary(record.summary);
                        setIsEditingSummary(false);
                      }}
                      className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveEditedSummary}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F2942] hover:bg-[#163A5C] text-white text-xs font-semibold cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Save Verified Edits</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftSummary(record.summary);
                        setIsEditingSummary(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F2942] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit Summary</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleVerifyInformation}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-800 cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Verify Information</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Chief Complaint */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Chief Complaint
                </h3>
                <VerificationBadge status={activeSummary.chiefComplaint.verificationStatus} />
              </div>
              {isEditingSummary ? (
                <textarea
                  rows={2}
                  value={draftSummary.chiefComplaint.value}
                  onChange={(e) =>
                    setDraftSummary({
                      ...draftSummary,
                      chiefComplaint: { ...draftSummary.chiefComplaint, value: e.target.value },
                      chiefComplaintEnglish: e.target.value,
                    })
                  }
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-sm text-[#0F2942]"
                />
              ) : (
                <p className="text-base font-semibold text-[#0F2942]">
                  {activeSummary.chiefComplaint.value}
                </p>
              )}
            </div>

            {/* Symptoms */}
            <div className="space-y-2.5 pt-4 border-t border-slate-200">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Symptoms
              </h3>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
                {activeSummary.symptoms.map((sym, idx) => (
                  <div key={idx} className="p-3.5 bg-slate-50/50 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#0F2942]">{sym.symptom}</span>
                      <VerificationBadge status={sym.verificationStatus} />
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <div>
                        <span className="text-slate-500 block">Location</span>
                        <span className="font-medium text-slate-800">{sym.location}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Duration</span>
                        <span className="font-medium text-slate-800">{sym.duration}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Onset</span>
                        <span className="font-medium text-slate-800">{sym.onset}</span>
                      </div>
                      <div>
                        <span className="text-slate-500 block">Progression</span>
                        <span className="font-medium text-slate-800">{sym.progression}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Medical History / Meds / Allergies */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Medical History
                  </h3>
                  <VerificationBadge status={activeSummary.medicalHistory.verificationStatus} />
                </div>
                {isEditingSummary ? (
                  <textarea
                    rows={2}
                    value={draftSummary.medicalHistory.value}
                    onChange={(e) =>
                      setDraftSummary({
                        ...draftSummary,
                        medicalHistory: { ...draftSummary.medicalHistory, value: e.target.value },
                      })
                    }
                    className="w-full p-2.5 rounded-lg border border-slate-300 text-sm text-[#0F2942]"
                  />
                ) : (
                  <p className="text-sm text-slate-700">{activeSummary.medicalHistory.value}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Current Medications
                  </h3>
                  <VerificationBadge status={activeSummary.currentMedications.verificationStatus} />
                </div>
                {isEditingSummary ? (
                  <textarea
                    rows={2}
                    value={draftSummary.currentMedications.value}
                    onChange={(e) =>
                      setDraftSummary({
                        ...draftSummary,
                        currentMedications: {
                          ...draftSummary.currentMedications,
                          value: e.target.value,
                        },
                      })
                    }
                    className="w-full p-2.5 rounded-lg border border-slate-300 text-sm text-[#0F2942]"
                  />
                ) : (
                  <p className="text-sm text-slate-700">
                    {activeSummary.currentMedications.value}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Allergies
                  </h3>
                  <VerificationBadge status={activeSummary.allergies.verificationStatus} />
                </div>
                {isEditingSummary ? (
                  <input
                    type="text"
                    value={draftSummary.allergies.details}
                    onChange={(e) =>
                      setDraftSummary({
                        ...draftSummary,
                        allergies: { ...draftSummary.allergies, details: e.target.value },
                      })
                    }
                    className="w-full p-2 rounded-lg border border-slate-300 text-sm text-[#0F2942]"
                  />
                ) : (
                  <p className="text-sm text-slate-700">
                    <span className="font-semibold text-[#0F2942]">
                      {activeSummary.allergies.status}:
                    </span>{' '}
                    {activeSummary.allergies.details}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Additional Information
                  </h3>
                  <VerificationBadge
                    status={activeSummary.additionalInformation.verificationStatus}
                  />
                </div>
                {isEditingSummary ? (
                  <input
                    type="text"
                    value={draftSummary.additionalInformation.value}
                    onChange={(e) =>
                      setDraftSummary({
                        ...draftSummary,
                        additionalInformation: {
                          ...draftSummary.additionalInformation,
                          value: e.target.value,
                        },
                      })
                    }
                    className="w-full p-2 rounded-lg border border-slate-300 text-sm text-[#0F2942]"
                  />
                ) : (
                  <p className="text-sm text-slate-700">
                    {activeSummary.additionalInformation.value}
                  </p>
                )}
              </div>
            </div>

            {/* Needs Clarification */}
            {activeSummary.needsClarification.length > 0 && (
              <div className="space-y-2 pt-4 border-t border-slate-200">
                <h3 className="text-xs font-bold uppercase tracking-wide text-amber-800">
                  Information Needing Clarification
                </h3>
                <ul className="space-y-2">
                  {activeSummary.needsClarification.map((item) => (
                    <li
                      key={item.id}
                      className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start justify-between gap-3 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-amber-950">{item.question}</p>
                        {item.reason && (
                          <p className="text-xs text-amber-800 mt-0.5">{item.reason}</p>
                        )}
                      </div>
                      <VerificationBadge status={item.verificationStatus} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Consultant Notes & Review Actions */}
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0F2942]">Consultant Notes & Sign-Off</h2>

            <div>
              <label htmlFor="consultant-notes-input" className="sr-only">
                Consultant Notes
              </label>
              <textarea
                id="consultant-notes-input"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add clinical verification notes, clarifications checked during OPD, or follow-up remarks..."
                className="w-full p-3.5 rounded-xl border border-slate-300 text-sm text-[#0F2942] focus:outline-2 focus:outline-[#EA580C]"
              />
            </div>

            {showClarificationBox && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
                <label
                  htmlFor="clarification-request-input"
                  className="text-xs font-bold text-amber-900 block"
                >
                  Specify what needs clarification from the patient
                </label>
                <input
                  id="clarification-request-input"
                  type="text"
                  value={clarificationNote}
                  onChange={(e) => setClarificationNote(e.target.value)}
                  placeholder="e.g. Confirm exact name and dosage of BP tablet"
                  className="w-full p-2.5 rounded-lg border border-amber-300 bg-white text-sm text-[#0F2942]"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowClarificationBox(false)}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleRequestClarification}
                    className="px-3.5 py-1.5 rounded-lg bg-amber-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Submit Clarification Request
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleSaveNote}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs sm:text-sm font-semibold text-[#0F2942] cursor-pointer"
                >
                  <Save className="w-4 h-4" aria-hidden="true" />
                  <span>Add Consultant Note</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowClarificationBox((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-xs sm:text-sm font-semibold text-amber-900 cursor-pointer"
                >
                  <AlertCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Request Clarification</span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleMarkReviewed}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>Mark Consultation Reviewed</span>
              </button>
            </div>
          </section>
        </div>

        {/* Right: Original Conversation + English Translation */}
        <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#0F2942] flex items-center gap-2">
                <Languages className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                <span>Original Conversation</span>
              </h2>
              <span className="text-xs text-slate-500">{LANGUAGE_NAMES[record.patient.language]}</span>
            </div>

            {record.patient.language !== 'en' && (
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
                {(
                  [
                    { id: 'both', label: 'Original + English' },
                    { id: 'original', label: 'Original Script' },
                    { id: 'english', label: 'English Translation' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTranscriptView(tab.id)}
                    className={`flex-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                      transcriptView === tab.id
                        ? 'bg-white text-[#0F2942] shadow-xs'
                        : 'text-slate-600 hover:text-[#0F2942]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="p-5 space-y-4 max-h-[680px] overflow-y-auto">
            {record.transcript.length === 0 ? (
              <p className="text-sm text-slate-500">No transcript turns recorded.</p>
            ) : (
              record.transcript.map((turn) => {
                const isPatient = turn.speaker === 'patient';
                const hasSeparateTranslation =
                  Boolean(turn.englishTranslation) && turn.englishTranslation !== turn.text;
                return (
                  <div
                    key={turn.id}
                    className={`p-4 rounded-xl border ${
                      isPatient
                        ? 'bg-sky-50/50 border-sky-200'
                        : 'bg-[#F4F6F9] border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-1.5">
                      <span>{isPatient ? record.patient.fullName : 'SunoCare Assistant'}</span>
                    </div>

                    {transcriptView !== 'english' && (
                      <p className="text-sm font-medium text-[#0F2942] leading-relaxed">
                        {turn.text}
                      </p>
                    )}

                    {hasSeparateTranslation && transcriptView !== 'original' && (
                      <div
                        className={`${
                          transcriptView === 'both'
                            ? 'mt-2.5 pt-2.5 border-t border-slate-200/80'
                            : ''
                        }`}
                      >
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 block mb-0.5">
                          English Translation
                        </span>
                        <p className="text-sm text-slate-700 leading-relaxed">
                          {turn.englishTranslation}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
