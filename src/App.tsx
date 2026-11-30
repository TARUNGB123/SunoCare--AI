import { useEffect, useState } from 'react';
import { Mic, Stethoscope } from 'lucide-react';
import type {
  ConsultationRecord,
  LanguageCode,
  PatientProfile,
  StructuredSummary,
  TranscriptTurn,
} from './types/consultation';
import {
  confirmPatientConsultation,
  loadConsultations,
  saveConsultations,
} from './utils/consultationStore';
import { createSeedConsultations, type DemoScriptScenario } from './utils/demoData';
import { WelcomeScreen } from './components/WelcomeScreen';
import { LanguageSelector } from './components/LanguageSelector';
import { RegistrationFlow } from './components/RegistrationFlow';
import { MedicalIntake } from './components/MedicalIntake';
import { SummaryConfirmation } from './components/SummaryConfirmation';
import { ConsultantDashboard } from './components/ConsultantDashboard';
import { ConsultantPatientView } from './components/ConsultantPatientView';

type AppMode = 'patient' | 'consultant';
type PatientStep = 'welcome' | 'language' | 'registration' | 'intake' | 'summary';

function createEmptyDraft(language: LanguageCode = 'kn'): Omit<PatientProfile, 'patientId'> {
  return {
    fullName: '',
    age: '',
    gender: '',
    mobileNumber: '',
    language,
  };
}

export default function App() {
  const [consultations, setConsultations] = useState<ConsultationRecord[]>(() =>
    loadConsultations()
  );
  const [mode, setMode] = useState<AppMode>('patient');
  const [patientStep, setPatientStep] = useState<PatientStep>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        return 'language';
      }
      if (params.get('mode') === 'consultant') {
        return 'welcome';
      }
    }
    return 'welcome';
  });

  const [language, setLanguage] = useState<LanguageCode>('kn');
  const [patientDraft, setPatientDraft] = useState<Omit<PatientProfile, 'patientId'>>(() =>
    createEmptyDraft('kn')
  );
  const [transcript, setTranscript] = useState<TranscriptTurn[]>([]);
  const [summary, setSummary] = useState<StructuredSummary | null>(null);
  const [confirmedRecord, setConfirmedRecord] = useState<ConsultationRecord | null>(null);
  const [selectedConsultationId, setSelectedConsultationId] = useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(false);
  const [registrationInitialStage, setRegistrationInitialStage] = useState<
    'choice' | 'collecting' | 'review'
  >('choice');

  // Respect ?mode=consultant query param for direct testing
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('mode') === 'consultant') {
        setMode('consultant');
      }
    }
  }, []);

  useEffect(() => {
    saveConsultations(consultations);
  }, [consultations]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [mode, patientStep, selectedConsultationId]);

  const startFreshConsultation = () => {
    setMode('patient');
    setPatientStep('language');
    setRegistrationInitialStage('choice');
    setPatientDraft(createEmptyDraft(language));
    setTranscript([]);
    setSummary(null);
    setConfirmedRecord(null);
    setIsDemoMode(false);
  };

  const handleSelectLanguage = (chosen: LanguageCode) => {
    setLanguage(chosen);
    setPatientDraft((prev) => ({ ...prev, language: chosen }));
    setRegistrationInitialStage('choice');
    setPatientStep('registration');
  };

  const handleLaunchDemoScenario = (scenario: DemoScriptScenario) => {
    setMode('patient');
    setIsDemoMode(true);
    setLanguage(scenario.language);
    setPatientDraft({
      fullName: scenario.patientName,
      age: scenario.age,
      gender: scenario.gender,
      mobileNumber: scenario.mobile,
      language: scenario.language,
    });
    setTranscript([]);
    setSummary(null);
    setConfirmedRecord(null);
    setRegistrationInitialStage('review');
    setPatientStep('intake');
  };

  const handleConfirmAndSubmit = (): ConsultationRecord => {
    if (!summary) {
      throw new Error('No summary available to confirm.');
    }
    const created = confirmPatientConsultation({
      patient: { ...patientDraft, language },
      transcript,
      summary,
      aiModeUsed: isDemoMode ? 'demo' : 'gemini',
    });
    setConsultations((prev) => [created, ...prev]);
    setConfirmedRecord(created);
    return created;
  };

  const handleUpdateConsultation = (updated: ConsultationRecord) => {
    setConsultations((prev) =>
      prev.map((item) => (item.consultationId === updated.consultationId ? updated : item))
    );
  };

  const handleResetDemoData = () => {
    const seeds = createSeedConsultations();
    setConsultations(seeds);
    setSelectedConsultationId(null);
  };

  const selectedConsultation =
    consultations.find((c) => c.consultationId === selectedConsultationId) ?? null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] text-[#0F2942]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              setMode('patient');
              setPatientStep('welcome');
            }}
            className="text-xl font-extrabold tracking-tight text-[#0F2942] whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2"
          >
            <span className="w-7 h-7 rounded-lg bg-[#0F2942] text-white inline-flex items-center justify-center">
              <Mic className="w-4 h-4 text-[#F97316]" aria-hidden="true" />
            </span>
            <span>SunoCare</span>
          </button>

          {/* Zone 2: Concise single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => {
                setMode('patient');
                setPatientStep('welcome');
              }}
              className={`hover:text-[#0F2942] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'patient' && patientStep === 'welcome'
                  ? 'text-[#0F2942] font-semibold'
                  : ''
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={startFreshConsultation}
              className={`hover:text-[#0F2942] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'patient' && patientStep !== 'welcome'
                  ? 'text-[#0F2942] font-semibold'
                  : ''
              }`}
            >
              Patient Intake
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('consultant');
                setSelectedConsultationId(null);
              }}
              className={`hover:text-[#0F2942] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'consultant' ? 'text-[#0F2942] font-semibold' : ''
              }`}
            >
              Consultant Queue
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('patient');
                setPatientStep('welcome');
                window.setTimeout(() => {
                  document.getElementById('demo-mode-heading')?.scrollIntoView({ behavior: 'smooth' });
                }, 50);
              }}
              className="hover:text-[#0F2942] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Demo Scenarios
            </button>
          </nav>

          {/* Zone 3: Single Primary Action Button */}
          <div className="flex items-center shrink-0">
            {mode === 'patient' ? (
              <button
                type="button"
                onClick={() => {
                  setMode('consultant');
                  setSelectedConsultationId(null);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-[#0F2942] hover:bg-[#163A5C] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Stethoscope className="w-4 h-4 text-[#F97316]" aria-hidden="true" />
                <span>Consultant Mode</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setMode('patient')}
                className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Mic className="w-4 h-4" aria-hidden="true" />
                <span>Patient Mode</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {mode === 'patient' ? (
          <>
            {patientStep === 'welcome' && (
              <WelcomeScreen
                onStartConsultation={startFreshConsultation}
                onOpenConsultant={() => {
                  setMode('consultant');
                  setSelectedConsultationId(null);
                }}
                onLaunchDemoScenario={handleLaunchDemoScenario}
              />
            )}

            {patientStep === 'language' && (
              <LanguageSelector
                selectedLanguage={language}
                onSelectLanguage={handleSelectLanguage}
                onBack={() => setPatientStep('welcome')}
              />
            )}

            {patientStep === 'registration' && (
              <RegistrationFlow
                language={language}
                patientDraft={patientDraft}
                onUpdateDraft={setPatientDraft}
                onBackToLanguage={() => setPatientStep('language')}
                onProceedToIntake={() => setPatientStep('intake')}
                initialStage={registrationInitialStage}
                isDemoMode={isDemoMode}
                onEnableDemoMode={() => setIsDemoMode(true)}
              />
            )}

            {patientStep === 'intake' && (
              <MedicalIntake
                language={language}
                patientDraft={patientDraft}
                transcript={transcript}
                onUpdateTranscript={setTranscript}
                onBackToRegistration={() => {
                  setRegistrationInitialStage('review');
                  setPatientStep('registration');
                }}
                onCompleteToSummary={(generatedSummary, updatedTurns) => {
                  setTranscript(updatedTurns);
                  setSummary(generatedSummary);
                  setConfirmedRecord(null);
                  setPatientStep('summary');
                }}
                isDemoMode={isDemoMode}
                onEnableDemoMode={() => setIsDemoMode(true)}
              />
            )}

            {patientStep === 'summary' && summary && (
              <SummaryConfirmation
                language={language}
                patientDraft={patientDraft}
                summary={summary}
                onUpdateSummary={setSummary}
                onBackToIntake={() => setPatientStep('intake')}
                onConfirmAndSubmit={handleConfirmAndSubmit}
                confirmedRecord={confirmedRecord}
                onOpenConsultantRecord={(id) => {
                  setMode('consultant');
                  setSelectedConsultationId(id);
                }}
                onStartNewConsultation={startFreshConsultation}
              />
            )}
          </>
        ) : selectedConsultation ? (
          <ConsultantPatientView
            record={selectedConsultation}
            onUpdateRecord={handleUpdateConsultation}
            onBackToDashboard={() => setSelectedConsultationId(null)}
          />
        ) : (
          <ConsultantDashboard
            consultations={consultations}
            onSelectConsultation={(id) => setSelectedConsultationId(id)}
            onStartNewPatient={startFreshConsultation}
            onResetDemoData={handleResetDemoData}
          />
        )}
      </main>

      {/* Quiet Clinical Footer */}
      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500">
          <span>
            SunoCare · Your Voice. Your Health. Better Conversations. (Fictional Demo Prototype)
          </span>
          <span>
            SunoCare organises patient-reported health information. It does not diagnose conditions
            or replace professional medical advice.
          </span>
        </div>
      </footer>
    </div>
  );
}
