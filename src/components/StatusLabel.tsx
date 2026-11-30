import { AlertCircle, CheckCircle2, Clock, FileCheck2, ShieldCheck } from 'lucide-react';
import type { ConsultationStatus, VerificationStatus } from '../types/consultation';

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  if (status === 'Consultant Verified') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md whitespace-nowrap shrink-0">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
        Consultant Verified
      </span>
    );
  }
  if (status === 'Patient Confirmed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F2942] bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5 text-[#0F2942]" aria-hidden="true" />
        Patient Confirmed
      </span>
    );
  }
  if (status === 'Needs Clarification') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md whitespace-nowrap shrink-0">
        <AlertCircle className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
        Needs Clarification
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md whitespace-nowrap shrink-0">
      <FileCheck2 className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
      Patient Reported
    </span>
  );
}

export function ConsultationStatusLabel({ status }: { status: ConsultationStatus }) {
  if (status === 'Reviewed') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md whitespace-nowrap shrink-0">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
        Reviewed
      </span>
    );
  }
  if (status === 'Clarification Requested') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md whitespace-nowrap shrink-0">
        <AlertCircle className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
        Clarification Requested
      </span>
    );
  }
  if (status === 'Awaiting Consultant Review') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C2410C] bg-orange-50 border border-orange-200 px-2.5 py-1 rounded-md whitespace-nowrap shrink-0">
        <Clock className="w-3.5 h-3.5 text-[#EA580C]" aria-hidden="true" />
        Awaiting Consultant Review
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-md whitespace-nowrap shrink-0">
      Draft
    </span>
  );
}
