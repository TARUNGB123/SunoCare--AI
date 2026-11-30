import { useState } from 'react';
import { ArrowRight, Mic, PlayCircle, ShieldAlert, Stethoscope } from 'lucide-react';
import { DEMO_SCRIPT_SCENARIOS, type DemoScriptScenario } from '../utils/demoData';

interface WelcomeScreenProps {
  onStartConsultation: () => void;
  onOpenConsultant: () => void;
  onLaunchDemoScenario: (scenario: DemoScriptScenario) => void;
}

export function WelcomeScreen({
  onStartConsultation,
  onOpenConsultant,
  onLaunchDemoScenario,
}: WelcomeScreenProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="space-y-10">
      {/* Main Hero Split */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-8 sm:p-10 lg:p-12 flex flex-col justify-between space-y-8">
            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600">
                <span>Kannada · हिन्दी · English</span>
                <span aria-hidden="true">·</span>
                <span>Voice-First Patient Intake</span>
              </div>

              <div className="space-y-3">
                <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-[#0F2942] text-balance">
                  SunoCare
                </h1>
                <p className="text-xl sm:text-2xl font-semibold text-[#EA580C] text-balance">
                  Your Voice. Your Health. Better Conversations.
                </p>
              </div>

              <p className="text-base sm:text-lg text-slate-700 leading-relaxed max-w-2xl">
                Tell us about your health in your own words. SunoCare helps organise your
                information for your healthcare professional.
              </p>
            </div>

            <div className="space-y-5">
              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onStartConsultation}
                  className="inline-flex items-center justify-center gap-3 px-7 py-4 min-h-[56px] rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-lg font-semibold transition-colors shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F2942] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Mic className="w-5 h-5" aria-hidden="true" />
                  <span>Start Consultation</span>
                  <ArrowRight className="w-5 h-5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onOpenConsultant}
                  className="inline-flex items-center justify-center gap-2.5 px-5 py-4 min-h-[56px] rounded-xl bg-white hover:bg-slate-50 text-[#0F2942] border border-slate-300 text-base font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F2942] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Stethoscope className="w-5 h-5 text-[#0F2942]" aria-hidden="true" />
                  <span>Consultant Dashboard</span>
                </button>
              </div>

              <div className="flex items-start gap-2.5 pt-2 text-xs sm:text-sm text-slate-600">
                <ShieldAlert className="w-4 h-4 text-[#0F2942] shrink-0 mt-0.5" aria-hidden="true" />
                <p>
                  SunoCare organises patient-reported health information. It does not diagnose
                  conditions or replace professional medical advice.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#0F2942] relative min-h-[280px] lg:min-h-[420px]">
            {!imgError ? (
              <img
                src="/src/assets/images/hero_sunocare_clinic_1796057476611.jpg"
                alt="An elderly patient speaking comfortably in his own language with an attentive clinician in a sunlit clinic"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-white/90 text-center space-y-3">
                <Mic className="w-12 h-12 text-[#F97316]" aria-hidden="true" />
                <p className="text-lg font-semibold">
                  SunoCare does not replace the doctor.
                </p>
                <p className="text-sm text-slate-200 max-w-xs">
                  It makes sure the doctor hears the patient clearly.
                </p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0F2942]/95 via-[#0F2942]/65 to-transparent p-6">
              <p className="text-sm sm:text-base font-medium text-white">
                “SunoCare does not replace the doctor. It makes sure the doctor hears the patient
                clearly.”
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Step Workflow Strip */}
      <section aria-labelledby="how-sunocare-works" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
          <h2 id="how-sunocare-works" className="text-lg font-bold text-[#0F2942]">
            How SunoCare Works
          </h2>
          <p className="text-sm text-slate-600">
            Built for elderly patients, regional speech, and clear clinical handoffs
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              step: '01. Speak Naturally',
              body: 'Choose Kannada, Hindi, or English and explain symptoms in everyday words.',
            },
            {
              step: '02. Guided Follow-ups',
              body: 'AI asks one clear follow-up question at a time without medical jargon.',
            },
            {
              step: '03. Patient Confirms',
              body: 'Patient reviews and corrects their structured summary before submission.',
            },
            {
              step: '04. Consultant Reviews',
              body: 'Clinician sees both structured summary and original language transcript.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-2"
            >
              <h3 className="text-base font-bold text-[#0F2942]">{item.step}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Hackathon Demo Mode Quick Launch */}
      <section
        aria-labelledby="demo-mode-heading"
        className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 id="demo-mode-heading" className="text-lg font-bold text-[#0F2942]">
              Demo Mode: Try a Fictional Patient Journey
            </h2>
            <p className="text-sm text-slate-600">
              Jump directly into a pre-filled Kannada, Hindi, or English intake walkthrough with
              one click.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500">
            Fictional Demo Data Only
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {DEMO_SCRIPT_SCENARIOS.map((scenario) => (
            <button
              key={scenario.id}
              type="button"
              onClick={() => onLaunchDemoScenario(scenario)}
              className="text-left p-4 rounded-xl border border-slate-200 hover:border-[#EA580C] hover:bg-orange-50/40 transition-colors flex flex-col justify-between gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F2942]"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#0F2942]">{scenario.patientName}</span>
                  <span className="text-xs font-mono text-slate-500">
                    {scenario.language.toUpperCase()}
                  </span>
                </div>
                <p className="text-xs text-slate-600 line-clamp-2">
                  “{scenario.sampleUtterances[0]}”
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#EA580C]">
                <PlayCircle className="w-4 h-4" aria-hidden="true" />
                Launch Patient Intake Demo
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
