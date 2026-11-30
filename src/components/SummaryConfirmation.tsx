import { useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Edit3,
  ShieldAlert,
  Stethoscope,
} from 'lucide-react';
import type {
  ConsultationRecord,
  LanguageCode,
  PatientProfile,
  StructuredSummary,
} from '../types/consultation';
import { TRANSLATIONS } from '../utils/i18n';
import { VerificationBadge } from './StatusLabel';

interface SummaryConfirmationProps {
  language: LanguageCode;
  patientDraft: Omit<PatientProfile, 'patientId'>;
  summary: StructuredSummary;
  onUpdateSummary: (next: StructuredSummary) => void;
  onBackToIntake: () => void;
  onConfirmAndSubmit: () => ConsultationRecord;
  confirmedRecord: ConsultationRecord | null;
  onOpenConsultantRecord: (consultationId: string) => void;
  onStartNewConsultation: () => void;
}

export function SummaryConfirmation({
  language,
  patientDraft,
  summary,
  onUpdateSummary,
  onBackToIntake,
  onConfirmAndSubmit,
  confirmedRecord,
  onOpenConsultantRecord,
  onStartNewConsultation,
}: SummaryConfirmationProps) {
  const t = TRANSLATIONS[language];
  const [isEditing, setIsEditing] = useState(false);

  if (confirmedRecord) {
    return (
      <section className="max-w-2xl mx-auto">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 text-center space-y-6">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2942]">
              {t.confirmationSuccessHeading}
            </h1>
            <p className="text-base text-slate-600 max-w-lg mx-auto">
              {t.confirmationSuccessBody}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-5 rounded-xl bg-[#F4F6F9] border border-slate-200 text-left">
            <div>
              <div className="text-xs font-medium text-slate-500">Patient ID</div>
              <div className="text-base font-bold font-mono tabular-nums text-[#0F2942] mt-0.5">
                {confirmedRecord.patient.patientId}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500">Consultation ID</div>
              <div className="text-base font-bold font-mono tabular-nums text-[#0F2942] mt-0.5">
                {confirmedRecord.consultationId}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500">Status</div>
              <div className="text-sm font-bold text-[#C2410C] mt-0.5">
                {confirmedRecord.status}
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Fictional demo record · {t.disclaimer}
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenConsultantRecord(confirmedRecord.consultationId)}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 min-h-[48px] rounded-xl bg-[#0F2942] hover:bg-[#163A5C] text-white text-base font-semibold cursor-pointer"
            >
              <Stethoscope className="w-5 h-5" aria-hidden="true" />
              <span>View in Consultant Dashboard</span>
            </button>
            <button
              type="button"
              onClick={onStartNewConsultation}
              className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-[#0F2942] text-base font-semibold cursor-pointer"
            >
              <span>Start Another Consultation</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToIntake}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0F2942] text-sm font-semibold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.back}</span>
        </button>

        <span className="text-sm font-medium text-slate-600">
          Review & Confirm Before Sending to Consultant
        </span>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <h1 className="text-2xl font-bold text-[#0F2942]">{t.summaryHeading}</h1>
            <p className="text-sm text-slate-600 mt-1">
              {patientDraft.fullName} · {patientDraft.age} yrs · {patientDraft.gender}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0F2942] text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Edit3 className="w-4 h-4" aria-hidden="true" />
              <span>{isEditing ? 'Done Editing' : t.editInformation}</span>
            </button>
          </div>
        </div>

        {/* Chief Complaint */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">
              Chief Complaint
            </h2>
            <VerificationBadge status={summary.chiefComplaint.verificationStatus} />
          </div>
          {isEditing ? (
            <textarea
              rows={2}
              value={summary.chiefComplaint.value}
              onChange={(e) =>
                onUpdateSummary({
                  ...summary,
                  chiefComplaint: { ...summary.chiefComplaint, value: e.target.value },
                  chiefComplaintEnglish: e.target.value,
                })
              }
              className="w-full p-3 rounded-xl border border-slate-300 text-base text-[#0F2942]"
            />
          ) : (
            <p className="text-lg font-semibold text-[#0F2942]">{summary.chiefComplaint.value}</p>
          )}
        </div>

        {/* Symptoms */}
        <div className="space-y-3 pt-4 border-t border-slate-200">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">Symptoms</h2>
          {summary.symptoms.length === 0 ? (
            <p className="text-sm text-slate-600">No structured symptoms extracted.</p>
          ) : (
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
              {summary.symptoms.map((sym, idx) => (
                <div key={idx} className="p-4 bg-slate-50/50 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#0F2942] text-base">{sym.symptom}</span>
                    <VerificationBadge status={sym.verificationStatus} />
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                    <div>
                      <span className="text-xs text-slate-500 block">Location</span>
                      <span className="font-medium text-slate-800">{sym.location}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500 block">Duration</span>
                      <span className="font-medium text-slate-800">{sym.duration}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500 block">Onset</span>
                      <span className="font-medium text-slate-800">{sym.onset}</span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500 block">Progression</span>
                      <span className="font-medium text-slate-800">{sym.progression}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* History, Medications, Allergies */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4 border-t border-slate-200">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#0F2942] whitespace-nowrap">Medical History</h2>
              <VerificationBadge status={summary.medicalHistory.verificationStatus} />
            </div>
            {isEditing ? (
              <textarea
                rows={3}
                value={summary.medicalHistory.value}
                onChange={(e) =>
                  onUpdateSummary({
                    ...summary,
                    medicalHistory: { ...summary.medicalHistory, value: e.target.value },
                  })
                }
                className="w-full p-2.5 rounded-lg border border-slate-300 text-sm text-[#0F2942]"
              />
            ) : (
              <p className="text-sm text-slate-700 leading-relaxed">
                {summary.medicalHistory.value}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#0F2942] whitespace-nowrap">Current Medications</h2>
              <VerificationBadge status={summary.currentMedications.verificationStatus} />
            </div>
            {isEditing ? (
              <textarea
                rows={3}
                value={summary.currentMedications.value}
                onChange={(e) =>
                  onUpdateSummary({
                    ...summary,
                    currentMedications: {
                      ...summary.currentMedications,
                      value: e.target.value,
                    },
                  })
                }
                className="w-full p-2.5 rounded-lg border border-slate-300 text-sm text-[#0F2942]"
              />
            ) : (
              <p className="text-sm text-slate-700 leading-relaxed">
                {summary.currentMedications.value}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#0F2942] whitespace-nowrap">Allergies</h2>
              <VerificationBadge status={summary.allergies.verificationStatus} />
            </div>
            {isEditing ? (
              <div className="space-y-2">
                <select
                  value={summary.allergies.status}
                  onChange={(e) =>
                    onUpdateSummary({
                      ...summary,
                      allergies: {
                        ...summary.allergies,
                        status: e.target.value as StructuredSummary['allergies']['status'],
                      },
                    })
                  }
                  className="w-full p-2 rounded-lg border border-slate-300 text-sm text-[#0F2942]"
                >
                  <option value="Known">Known</option>
                  <option value="None reported">None reported</option>
                  <option value="Not sure">Not sure</option>
                  <option value="Not provided">Not provided</option>
                </select>
                <input
                  type="text"
                  value={summary.allergies.details}
                  onChange={(e) =>
                    onUpdateSummary({
                      ...summary,
                      allergies: { ...summary.allergies, details: e.target.value },
                    })
                  }
                  className="w-full p-2 rounded-lg border border-slate-300 text-sm text-[#0F2942]"
                />
              </div>
            ) : (
              <p className="text-sm text-slate-700 leading-relaxed">
                <span className="font-semibold text-[#0F2942]">{summary.allergies.status}:</span>{' '}
                {summary.allergies.details}
              </p>
            )}
          </div>
        </div>

        {/* Additional Information & Needs Clarification */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-slate-200">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#0F2942] whitespace-nowrap">Additional Information</h2>
              <VerificationBadge status={summary.additionalInformation.verificationStatus} />
            </div>
            {isEditing ? (
              <textarea
                rows={2}
                value={summary.additionalInformation.value}
                onChange={(e) =>
                  onUpdateSummary({
                    ...summary,
                    additionalInformation: {
                      ...summary.additionalInformation,
                      value: e.target.value,
                    },
                  })
                }
                className="w-full p-2.5 rounded-lg border border-slate-300 text-sm text-[#0F2942]"
              />
            ) : (
              <p className="text-sm text-slate-700">{summary.additionalInformation.value}</p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#0F2942]">Information Needing Clarification</h2>
              <VerificationBadge status="Needs Clarification" />
            </div>
            {summary.needsClarification.length === 0 ? (
              <p className="text-sm text-slate-500">None flagged.</p>
            ) : (
              <ul className="space-y-1.5 text-sm text-amber-900">
                {summary.needsClarification.map((item) => (
                  <li key={item.id} className="p-2.5 rounded-lg bg-amber-50 border border-amber-200">
                    {item.question}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-2 text-xs text-slate-600 max-w-md">
            <ShieldAlert className="w-4 h-4 text-[#0F2942] shrink-0 mt-0.5" aria-hidden="true" />
            <p>{t.disclaimer}</p>
          </div>

          <button
            type="button"
            onClick={onConfirmAndSubmit}
            className="inline-flex items-center justify-center gap-2 px-7 py-4 min-h-[52px] rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-base sm:text-lg font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Check className="w-5 h-5" aria-hidden="true" />
            <span>{t.confirmInformation}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
