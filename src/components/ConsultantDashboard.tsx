import { useMemo, useState } from 'react';
import { Eye, PlusCircle, RotateCcw, Search, ShieldAlert } from 'lucide-react';
import type {
  ConsultationRecord,
  ConsultationStatus,
  LanguageCode,
} from '../types/consultation';
import { computeDashboardStats, filterConsultations } from '../utils/consultationStore';
import { ConsultationStatusLabel } from './StatusLabel';

interface ConsultantDashboardProps {
  consultations: ConsultationRecord[];
  onSelectConsultation: (consultationId: string) => void;
  onStartNewPatient: () => void;
  onResetDemoData: () => void;
}

const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  kn: 'ಕನ್ನಡ (Kannada)',
  hi: 'हिन्दी (Hindi)',
  en: 'English',
};

export function ConsultantDashboard({
  consultations,
  onSelectConsultation,
  onStartNewPatient,
  onResetDemoData,
}: ConsultantDashboardProps) {
  const [search, setSearch] = useState('');
  const [languageFilter, setLanguageFilter] = useState<'all' | LanguageCode>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ConsultationStatus>('all');

  const stats = useMemo(() => computeDashboardStats(consultations), [consultations]);

  const filtered = useMemo(
    () =>
      filterConsultations(consultations, {
        search,
        language: languageFilter,
        status: statusFilter,
      }),
    [consultations, search, languageFilter, statusFilter]
  );

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2942] tracking-tight">
            Consultant Dashboard
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Review patient-reported summaries, inspect original language transcripts, and verify
            records.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onResetDemoData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 min-h-[42px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Demo Data</span>
          </button>
          <button
            type="button"
            onClick={onStartNewPatient}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-sm font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <PlusCircle className="w-4 h-4" aria-hidden="true" />
            <span>New Patient Intake</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Strip */}
      <section aria-label="Consultation metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Patients', value: stats.totalPatients, accent: 'text-[#0F2942]' },
          { label: 'New Consultations', value: stats.newConsultations, accent: 'text-[#0F2942]' },
          { label: 'Awaiting Review', value: stats.awaitingReview, accent: 'text-[#EA580C]' },
          { label: 'Reviewed', value: stats.reviewed, accent: 'text-emerald-700' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between"
          >
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {kpi.label}
            </span>
            <span className={`text-3xl font-bold font-mono tabular-nums mt-2 ${kpi.accent}`}>
              {kpi.value}
            </span>
          </div>
        ))}
      </section>

      {/* Search & Filters */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <label htmlFor="consultant-search" className="sr-only">
              Search patients by ID, name, or complaint
            </label>
            <input
              id="consultant-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Patient ID, Name, or Complaint..."
              className="w-full pl-10 pr-4 py-2.5 min-h-[42px] rounded-xl border border-slate-300 text-sm text-[#0F2942] focus:outline-2 focus:outline-[#EA580C]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              {(
                [
                  { id: 'all', label: 'All Languages' },
                  { id: 'kn', label: 'Kannada' },
                  { id: 'hi', label: 'Hindi' },
                  { id: 'en', label: 'English' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setLanguageFilter(tab.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    languageFilter === tab.id
                      ? 'bg-white text-[#0F2942] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F2942]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <label htmlFor="status-filter" className="sr-only">
              Filter by status
            </label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | ConsultationStatus)}
              className="px-3.5 py-2 min-h-[40px] rounded-xl border border-slate-300 bg-white text-xs font-semibold text-[#0F2942]"
            >
              <option value="all">All Statuses</option>
              <option value="Awaiting Consultant Review">Awaiting Consultant Review</option>
              <option value="Clarification Requested">Clarification Requested</option>
              <option value="Reviewed">Reviewed</option>
            </select>
          </div>
        </div>

        {/* Consultation Table */}
        {filtered.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <p className="text-base font-semibold text-[#0F2942]">
              No consultations match the current search or filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setLanguageFilter('all');
                setStatusFilter('all');
              }}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-[#0F2942] hover:bg-slate-50 cursor-pointer"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="py-3.5 px-4">Patient ID</th>
                  <th className="py-3.5 px-4">Patient Name</th>
                  <th className="py-3.5 px-4">Age</th>
                  <th className="py-3.5 px-4">Language</th>
                  <th className="py-3.5 px-4">Main Complaint</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((record) => (
                  <tr
                    key={record.consultationId}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3.5 px-4 font-mono tabular-nums font-semibold text-[#0F2942] whitespace-nowrap">
                      {record.patient.patientId}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-[#0F2942]">
                      {record.patient.fullName}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {record.patient.age || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                      {LANGUAGE_LABELS[record.patient.language]}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 max-w-xs truncate">
                      {record.summary.chiefComplaintEnglish || record.summary.chiefComplaint.value}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                      {formatDate(record.createdAt)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <ConsultationStatusLabel status={record.status} />
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectConsultation(record.consultationId)}
                        aria-label={`View consultation for ${record.patient.fullName}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg border border-slate-300 bg-white hover:border-[#0F2942] hover:bg-slate-50 text-xs font-semibold text-[#0F2942] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="flex items-start gap-2 text-xs text-slate-500">
        <ShieldAlert className="w-4 h-4 text-[#0F2942] shrink-0 mt-0.5" aria-hidden="true" />
        <p>
          SunoCare organises patient-reported health information. It does not diagnose conditions or
          replace professional medical advice. All final clinical decisions belong to the
          healthcare professional.
        </p>
      </div>
    </div>
  );
}
