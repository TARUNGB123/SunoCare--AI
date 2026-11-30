import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Edit3,
  Keyboard,
  Mic,
  MicOff,
  RotateCcw,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { LanguageCode, PatientProfile, RegistrationField } from '../types/consultation';
import { useSpeechEngine } from '../hooks/useSpeechEngine';
import { TRANSLATIONS } from '../utils/i18n';
import { parseRegistrationWithGemini } from '../utils/apiClient';
import { DEMO_SCRIPT_SCENARIOS } from '../utils/demoData';
import { REGISTRATION_ORDER, getPreviousRegistrationStep } from '../utils/consultationStore';
import { extractSpokenRegistrationValue } from '../utils/speechParsing';

export type RegistrationStage = 'choice' | 'collecting' | 'review';

interface RegistrationFlowProps {
  language: LanguageCode;
  patientDraft: Omit<PatientProfile, 'patientId'>;
  onUpdateDraft: (next: Omit<PatientProfile, 'patientId'>) => void;
  onBackToLanguage: () => void;
  onProceedToIntake: () => void;
  initialStage?: RegistrationStage;
  isDemoMode: boolean;
  onEnableDemoMode: () => void;
}

export function RegistrationFlow({
  language,
  patientDraft,
  onUpdateDraft,
  onBackToLanguage,
  onProceedToIntake,
  initialStage = 'choice',
  isDemoMode,
  onEnableDemoMode,
}: RegistrationFlowProps) {
  const t = TRANSLATIONS[language];
  const speech = useSpeechEngine(language);

  const [stage, setStage] = useState<RegistrationStage>(initialStage);
  const [entryMode, setEntryMode] = useState<'voice' | 'manual'>('voice');
  const [stepIndex, setStepIndex] = useState<number>(0);

  const [manualInput, setManualInput] = useState<string>('');
  const [pendingConfirmation, setPendingConfirmation] = useState<{
    value: string;
    spokenText: string;
    prompt: string;
  } | null>(null);
  const [isProcessingAi, setIsProcessingAi] = useState<boolean>(false);
  const [apiNotice, setApiNotice] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);

  const currentField: RegistrationField = REGISTRATION_ORDER[stepIndex];

  const getFieldValue = (field: RegistrationField): string => {
    if (field === 'name') return patientDraft.fullName;
    if (field === 'age') return patientDraft.age;
    if (field === 'gender') return patientDraft.gender;
    return patientDraft.mobileNumber;
  };

  const setFieldValue = (field: RegistrationField, value: string) => {
    const next = { ...patientDraft };
    if (field === 'name') next.fullName = value;
    if (field === 'age') next.age = value;
    if (field === 'gender') next.gender = value;
    if (field === 'mobile') next.mobileNumber = value;
    onUpdateDraft(next);
  };

  // Sync manual input with existing value when navigating across steps
  useEffect(() => {
    if (stage === 'collecting') {
      setManualInput(getFieldValue(currentField));
      speech.setLiveTranscript('');
      setPendingConfirmation(null);
      setValidationError(null);
      setApiNotice(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, stepIndex]);

  // Speak question automatically in voice mode when entering a step
  useEffect(() => {
    if (stage === 'collecting' && entryMode === 'voice') {
      const q = t.registrationQuestions[currentField];
      void speech.speak(q, language);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, stepIndex, entryMode, language]);

  const stopMicAndGoBack = () => {
    speech.stopAll();
    speech.setLiveTranscript('');
    setValidationError(null);
    setPendingConfirmation(null);

    if (stage === 'choice') {
      onBackToLanguage();
      return;
    }
    if (stage === 'review') {
      const lastIdx = REGISTRATION_ORDER.length - 1;
      setManualInput(getFieldValue(REGISTRATION_ORDER[lastIdx]));
      setStage('collecting');
      setStepIndex(lastIdx);
      return;
    }
    if (stepIndex === 0) {
      setStage('choice');
      return;
    }
    const prevIdx = getPreviousRegistrationStep(stepIndex);
    setManualInput(getFieldValue(REGISTRATION_ORDER[prevIdx]));
    setStepIndex(prevIdx);
  };

  const advanceStep = () => {
    speech.stopAll();
    speech.setLiveTranscript('');
    setPendingConfirmation(null);
    setValidationError(null);
    if (stepIndex < REGISTRATION_ORDER.length - 1) {
      const nextIdx = stepIndex + 1;
      setManualInput(getFieldValue(REGISTRATION_ORDER[nextIdx]));
      setStepIndex(nextIdx);
    } else {
      setStage('review');
    }
  };

  const processSpokenAnswer = async (spokenText: string) => {
    const cleaned = spokenText.trim();
    if (!cleaned) {
      speech.setVoiceState('error');
      setValidationError("I couldn't understand that. Please try again.");
      return;
    }

    setApiNotice(null);
    setValidationError(null);
    speech.setLiveTranscript(cleaned);
    speech.setVoiceState('processing');
    setIsProcessingAi(true);

    try {
      if (isDemoMode) {
        const extracted = extractSpokenRegistrationValue(currentField, cleaned, language);
        if (!extracted) {
          setValidationError("I couldn't understand that. Please try again.");
          speech.setVoiceState('error');
          return;
        }
        setFieldValue(currentField, extracted);
        setManualInput(extracted);
        const prompt = t.confirmRecognisedTemplate(t.fieldLabels[currentField], extracted);
        setPendingConfirmation({ value: extracted, spokenText: cleaned, prompt });
        speech.setVoiceState('waiting_confirmation');
        void speech.speak(prompt, language);
        return;
      }

      const result = await parseRegistrationWithGemini({
        language,
        field: currentField,
        transcript: cleaned,
      });

      const extracted = result.extractedValue.trim();
      if (result.needsRepeat || !extracted) {
        setValidationError("I couldn't understand that. Please try again.");
        speech.setVoiceState('error');
        return;
      }

      setFieldValue(currentField, extracted);
      setManualInput(extracted);
      const prompt =
        result.confirmationPrompt ||
        t.confirmRecognisedTemplate(t.fieldLabels[currentField], extracted);
      setPendingConfirmation({
        value: extracted,
        spokenText: cleaned,
        prompt,
      });
      speech.setVoiceState('waiting_confirmation');
      void speech.speak(prompt, language);
    } catch (err) {
      const msg =
        err instanceof Error && !err.message.trim().startsWith('{')
          ? err.message
          : 'Unable to reach the SunoCare AI service right now. You can continue below or switch to Demo Mode.';
      setApiNotice(msg);

      // Extract cleanly from the patient's actual spoken words without inventing data
      const extracted = extractSpokenRegistrationValue(currentField, cleaned, language);
      if (!extracted) {
        setValidationError("I couldn't understand that. Please try again.");
        speech.setVoiceState('error');
        return;
      }
      setFieldValue(currentField, extracted);
      setManualInput(extracted);
      const prompt = t.confirmRecognisedTemplate(t.fieldLabels[currentField], extracted);
      setPendingConfirmation({ value: extracted, spokenText: cleaned, prompt });
      speech.setVoiceState('waiting_confirmation');
      void speech.speak(prompt, language);
    } finally {
      setIsProcessingAi(false);
    }
  };

  const handleConfirmPending = () => {
    if (!pendingConfirmation) return;
    setFieldValue(currentField, pendingConfirmation.value);
    advanceStep();
  };

  const handleCorrectPending = () => {
    speech.stopAll();
    if (pendingConfirmation) {
      setManualInput(pendingConfirmation.value);
    }
    setPendingConfirmation(null);
    speech.setVoiceState('idle');
  };

  const handleTryAgain = () => {
    speech.stopAll();
    speech.clearVoiceError();
    speech.setLiveTranscript('');
    setValidationError(null);
    setPendingConfirmation(null);
    void speech.startListening({
      language,
      onFinalTranscript: (transcript) => {
        void processSpokenAnswer(transcript);
      },
    });
  };

  const handleRepeatQuestion = () => {
    speech.stopAll();
    setPendingConfirmation(null);
    setValidationError(null);
    void speech.speak(t.registrationQuestions[currentField], language);
  };

  const handleManualSubmit = () => {
    const val = manualInput.trim();
    if (!val && currentField !== 'mobile') {
      setValidationError('Please enter or select a value before continuing.');
      return;
    }
    if (currentField === 'age' && val) {
      const ageNum = Number(val);
      if (Number.isNaN(ageNum) || ageNum <= 0 || ageNum > 125) {
        setValidationError('Please enter a valid age between 1 and 125.');
        return;
      }
    }
    setFieldValue(currentField, val);
    advanceStep();
  };

  const handleSkipMobile = () => {
    setFieldValue('mobile', '');
    advanceStep();
  };

  const handleFillSamplePatient = () => {
    speech.stopAll();
    onEnableDemoMode();
    const scenario =
      DEMO_SCRIPT_SCENARIOS.find((s) => s.language === language) ?? DEMO_SCRIPT_SCENARIOS[0];
    onUpdateDraft({
      fullName: scenario.patientName,
      age: scenario.age,
      gender: scenario.gender,
      mobileNumber: scenario.mobile,
      language,
    });
    setStage('review');
  };

  const demoScenario =
    DEMO_SCRIPT_SCENARIOS.find((s) => s.language === language) ?? DEMO_SCRIPT_SCENARIOS[0];

  const getSampleVoiceUtterance = (): string => {
    if (currentField === 'name') return demoScenario.patientName;
    if (currentField === 'age') return demoScenario.age;
    if (currentField === 'gender') return demoScenario.gender;
    return demoScenario.mobile;
  };

  // 1. Registration Mode Choice Screen
  if (stage === 'choice') {
    return (
      <section className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={stopMicAndGoBack}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0F2942] text-sm font-semibold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{t.back}</span>
          </button>
          <span className="text-sm font-medium text-slate-600">Registration Method</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-8">
          <div className="space-y-2 text-center">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2942] text-balance">
              {t.registrationChoiceHeading}
            </h1>
            <p className="text-base text-slate-600">{t.registrationChoiceSubheading}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <button
              type="button"
              onClick={() => {
                setEntryMode('voice');
                setStepIndex(0);
                setStage('collecting');
              }}
              className="p-7 rounded-2xl bg-[#0F2942] hover:bg-[#163A5C] text-white text-left space-y-4 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#EA580C]"
            >
              <div className="w-12 h-12 rounded-xl bg-[#EA580C] flex items-center justify-center">
                <Mic className="w-6 h-6 text-white" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wide text-orange-300">
                  Primary · Recommended
                </div>
                <h2 className="text-xl font-bold">{t.aiVoiceRegistration}</h2>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {t.aiVoiceRegistrationDesc}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setEntryMode('manual');
                setStepIndex(0);
                setStage('collecting');
              }}
              className="p-7 rounded-2xl bg-white hover:bg-slate-50 text-[#0F2942] border-2 border-slate-200 hover:border-[#0F2942] text-left space-y-4 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F2942]"
            >
              <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center">
                <Keyboard className="w-6 h-6 text-[#0F2942]" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Secondary · Fallback
                </div>
                <h2 className="text-xl font-bold">{t.manualRegistration}</h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {t.manualRegistrationDesc}
                </p>
              </div>
            </button>
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <p className="text-xs text-slate-600">
              Demo Mode: Quickly populate fictional patient details ({demoScenario.patientName}) to
              test Medical Intake right away.
            </p>
            <button
              type="button"
              onClick={handleFillSamplePatient}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px] rounded-xl border border-orange-300 bg-orange-50 hover:bg-orange-100 text-[#C2410C] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Use Sample Patient</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  // 2. Registration Review Screen
  if (stage === 'review') {
    return (
      <section className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={stopMicAndGoBack}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0F2942] text-sm font-semibold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>{t.back}</span>
          </button>
          <span className="text-sm font-medium text-slate-600">Registration Review</span>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-[#0F2942]">{t.reviewRegistrationHeading}</h1>
            <p className="text-sm text-slate-600">
              Verify your details before describing your health concern.
            </p>
          </div>

          <dl className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
            {REGISTRATION_ORDER.map((field, idx) => {
              const val = getFieldValue(field);
              return (
                <div
                  key={field}
                  className="p-4 sm:px-5 flex items-center justify-between gap-4 bg-white"
                >
                  <div>
                    <dt className="text-xs font-medium text-slate-500">{t.fieldLabels[field]}</dt>
                    <dd className="text-base sm:text-lg font-semibold text-[#0F2942] mt-0.5">
                      {val || <span className="text-slate-400 font-normal">Skipped</span>}
                    </dd>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setStepIndex(idx);
                      setStage('collecting');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-[#0F2942] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.correct}</span>
                  </button>
                </div>
              );
            })}
          </dl>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={onProceedToIntake}
              className="flex-1 inline-flex items-center justify-center gap-2 px-6 py-4 min-h-[54px] rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-base sm:text-lg font-semibold transition-colors cursor-pointer"
            >
              <Check className="w-5 h-5" aria-hidden="true" />
              <span>{t.continueToMedicalIntake}</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  // 3. Step-by-step Collection (Name -> Age -> Gender -> Mobile)
  const questionText = t.registrationQuestions[currentField];
  const currentProgressPct = ((stepIndex + 1) / REGISTRATION_ORDER.length) * 100;

  return (
    <section className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={stopMicAndGoBack}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0F2942] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.back}</span>
        </button>

        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold text-[#0F2942] tabular-nums">
            {t.stepOf(stepIndex + 1, REGISTRATION_ORDER.length)}
          </span>
          <button
            type="button"
            onClick={() => speech.setTtsEnabled(!speech.ttsEnabled)}
            aria-label={speech.ttsEnabled ? 'Mute voice prompt' : 'Enable voice prompt'}
            className="p-2.5 min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
          >
            {speech.ttsEnabled ? (
              <Volume2 className="w-4 h-4 text-[#0F2942]" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden" aria-hidden="true">
        <div
          className="h-full bg-[#EA580C] transition-all duration-200"
          style={{ width: `${currentProgressPct}%` }}
        />
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {t.fieldLabels[currentField]}
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2942] leading-snug">
              {questionText}
            </h1>
          </div>

          <button
            type="button"
            onClick={handleRepeatQuestion}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-[#0F2942] shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{t.repeatQuestion}</span>
          </button>
        </div>

        {/* Browser Speech Recognition Unavailable Notice */}
        {!speech.speechSupported && (
          <div
            role="status"
            className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm flex items-start gap-3"
          >
            <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-1">
              <p className="font-semibold">{t.voiceUnavailableNotice}</p>
            </div>
          </div>
        )}

        {/* API unavailable honest notice */}
        {apiNotice && (
          <div
            role="status"
            className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-[#0F2942] text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          >
            <span>{apiNotice}</span>
            {!isDemoMode && (
              <button
                type="button"
                onClick={onEnableDemoMode}
                className="px-3 py-1.5 rounded-lg bg-[#0F2942] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                Switch to Demo Mode
              </button>
            )}
          </div>
        )}

        {/* Voice Interaction Area */}
        {entryMode === 'voice' && !pendingConfirmation && (
          <div className="p-6 rounded-2xl bg-[#F4F6F9] border border-slate-200 flex flex-col items-center text-center space-y-5">
            <div className="text-sm font-semibold text-[#0F2942]">
              {isProcessingAi ? t.voiceStates.processing : t.voiceStates[speech.voiceState]}
            </div>

            <div className="relative flex items-center justify-center">
              {speech.voiceState === 'listening' && (
                <span
                  className="absolute inset-0 rounded-full bg-[#EA580C]/30 animate-voice-ring"
                  aria-hidden="true"
                />
              )}
              <button
                type="button"
                disabled={!speech.speechSupported || isProcessingAi}
                onClick={() => {
                  if (speech.voiceState === 'listening') {
                    speech.stopListening();
                  } else {
                    speech.startListening({
                      language,
                      onFinalTranscript: (transcript) => {
                        void processSpokenAnswer(transcript);
                      },
                    });
                  }
                }}
                aria-label={
                  speech.voiceState === 'listening' ? t.stopListening : t.tapToSpeak
                }
                className={`relative z-10 w-24 h-24 rounded-full flex items-center justify-center transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F2942] ${
                  !speech.speechSupported
                    ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                    : speech.voiceState === 'listening'
                    ? 'bg-[#B91C1C] hover:bg-[#991B1B] text-white shadow-lg cursor-pointer'
                    : 'bg-[#EA580C] hover:bg-[#C2410C] text-white shadow-md cursor-pointer'
                }`}
              >
                {speech.voiceState === 'listening' ? (
                  <MicOff className="w-9 h-9" aria-hidden="true" />
                ) : (
                  <Mic className="w-9 h-9" aria-hidden="true" />
                )}
              </button>
            </div>

            <p className="text-sm font-medium text-slate-700">
              {speech.voiceState === 'listening' ? t.stopListening : t.tapToSpeak}
            </p>

            {/* Live Transcription Box */}
            {speech.liveTranscript && (
              <div className="w-full p-3.5 rounded-xl bg-white border border-slate-200 text-left">
                <div className="text-xs font-medium text-slate-500 mb-1">You said:</div>
                <p className="text-base text-[#0F2942] font-medium">{speech.liveTranscript}</p>
              </div>
            )}

            {(speech.voiceError || validationError) && (
              <div
                role="alert"
                className="w-full text-left text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3"
              >
                <p className="font-semibold">{speech.voiceError || validationError}</p>
                <div className="flex flex-wrap gap-2">
                  {speech.speechSupported && (
                    <button
                      type="button"
                      onClick={handleTryAgain}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs font-semibold cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Try Again</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      speech.stopAll();
                      speech.clearVoiceError();
                      setValidationError(null);
                      setEntryMode('manual');
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 border border-slate-300 text-[#0F2942] text-xs font-semibold cursor-pointer"
                  >
                    <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Manual Entry</span>
                  </button>
                </div>
              </div>
            )}

            {/* Quick Voice Simulation Button for Demo Mode / Browser without Mic */}
            <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onEnableDemoMode();
                  const sample = getSampleVoiceUtterance();
                  speech.setLiveTranscript(sample);
                  void processSpokenAnswer(sample);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F2942] cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#EA580C]" aria-hidden="true" />
                <span>Demo Sample Answer: “{getSampleVoiceUtterance()}”</span>
              </button>
            </div>
          </div>
        )}

        {/* Recognised Answer Confirmation Card */}
        {pendingConfirmation && (
          <div className="p-6 rounded-2xl bg-sky-50/70 border border-sky-200 space-y-5">
            <div className="space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wide text-[#0F2942]">
                {t.voiceStates.waiting_confirmation}
              </div>
              <div className="p-3.5 rounded-xl bg-white border border-sky-200 text-sm text-[#0F2942]">
                <span className="font-semibold text-slate-500">You said: </span>
                <span className="font-semibold">{pendingConfirmation.spokenText}</span>
              </div>
              <p className="text-lg sm:text-xl font-bold text-[#0F2942]">
                {pendingConfirmation.prompt}
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleConfirmPending}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white text-base font-semibold cursor-pointer"
              >
                <Check className="w-5 h-5" aria-hidden="true" />
                <span>{t.confirm}</span>
              </button>
              <button
                type="button"
                onClick={handleCorrectPending}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-[#0F2942] text-base font-semibold cursor-pointer"
              >
                <Edit3 className="w-4 h-4" aria-hidden="true" />
                <span>{t.correct}</span>
              </button>
              <button
                type="button"
                onClick={handleRepeatQuestion}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-[#0F2942] text-base font-semibold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>{t.repeatQuestion}</span>
              </button>
            </div>
          </div>
        )}

        {/* Always-Available Manual Entry Fallback */}
        {!pendingConfirmation && (
          <div className="space-y-4 pt-2 border-t border-slate-200">
            <div className="flex items-center justify-between">
              <label
                htmlFor={`reg-input-${currentField}`}
                className="text-sm font-semibold text-[#0F2942]"
              >
                {entryMode === 'voice'
                  ? `Or type ${t.fieldLabels[currentField]} manually:`
                  : t.fieldLabels[currentField]}
              </label>
              {entryMode === 'manual' && speech.speechSupported && (
                <button
                  type="button"
                  onClick={() => setEntryMode('voice')}
                  className="text-xs font-semibold text-[#EA580C] hover:underline cursor-pointer"
                >
                  Switch to Voice
                </button>
              )}
            </div>

            {currentField === 'gender' ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {t.genderOptions.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => {
                      setFieldValue('gender', option);
                      advanceStep();
                    }}
                    className={`p-4 min-h-[52px] rounded-xl border-2 text-base font-semibold transition-colors cursor-pointer ${
                      manualInput === option
                        ? 'border-[#EA580C] bg-orange-50 text-[#0F2942]'
                        : 'border-slate-200 bg-white hover:border-[#0F2942] text-[#0F2942]'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  key={currentField}
                  id={`reg-input-${currentField}`}
                  type={currentField === 'age' ? 'number' : currentField === 'mobile' ? 'tel' : 'text'}
                  value={manualInput}
                  onChange={(e) => {
                    setManualInput(e.target.value);
                    setValidationError(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleManualSubmit();
                    }
                  }}
                  placeholder={
                    currentField === 'name'
                      ? 'e.g. Ramesh Kumar'
                      : currentField === 'age'
                      ? 'e.g. 64'
                      : 'e.g. 98450 11223 (Optional)'
                  }
                  className="flex-1 min-h-[50px] px-4 py-3 rounded-xl border border-slate-300 text-base text-[#0F2942] focus:outline-2 focus:outline-[#EA580C]"
                />
                <button
                  type="button"
                  onClick={handleManualSubmit}
                  className="px-6 py-3 min-h-[50px] rounded-xl bg-[#0F2942] hover:bg-[#163A5C] text-white text-base font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {t.next}
                </button>
              </div>
            )}

            {validationError && (
              <p role="alert" className="text-sm font-medium text-red-700">
                {validationError}
              </p>
            )}

            {currentField === 'mobile' && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSkipMobile}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl text-sm font-semibold text-slate-600 hover:text-[#0F2942] hover:bg-slate-100 cursor-pointer"
                >
                  <SkipForward className="w-4 h-4" aria-hidden="true" />
                  <span>{t.skip}</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
