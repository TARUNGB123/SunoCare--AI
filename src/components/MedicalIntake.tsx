import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  PhoneCall,
  Send,
  ShieldAlert,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  LanguageCode,
  PatientProfile,
  StructuredSummary,
  TranscriptTurn,
} from '../types/consultation';
import { useSpeechEngine } from '../hooks/useSpeechEngine';
import { TRANSLATIONS } from '../utils/i18n';
import { detectUrgentSymptoms } from '../utils/safety';
import {
  buildDemoSummaryFromTranscript,
  generateSummaryWithGemini,
  processIntakeTurnWithGemini,
  runDemoIntakeTurn,
} from '../utils/apiClient';
import { DEMO_SCRIPT_SCENARIOS } from '../utils/demoData';

interface MedicalIntakeProps {
  language: LanguageCode;
  patientDraft: Omit<PatientProfile, 'patientId'>;
  transcript: TranscriptTurn[];
  onUpdateTranscript: (turns: TranscriptTurn[]) => void;
  onBackToRegistration: () => void;
  onCompleteToSummary: (summary: StructuredSummary, updatedTranscript: TranscriptTurn[]) => void;
  isDemoMode: boolean;
  onEnableDemoMode: () => void;
}

export function MedicalIntake({
  language,
  patientDraft,
  transcript,
  onUpdateTranscript,
  onBackToRegistration,
  onCompleteToSummary,
  isDemoMode,
  onEnableDemoMode,
}: MedicalIntakeProps) {
  const t = TRANSLATIONS[language];
  const speech = useSpeechEngine(language);

  const [textInput, setTextInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);
  const [readyForSummary, setReadyForSummary] = useState(false);
  const [emergencyDetected, setEmergencyDetected] = useState<{
    category?: string;
    triggerText: string;
  } | null>(null);
  const [apiNotice, setApiNotice] = useState<string | null>(null);

  const chatContainerRef = useRef<HTMLDivElement | null>(null);

  // Ensure initial assistant prompt is present on first enter
  useEffect(() => {
    if (transcript.length === 0) {
      const openingTurn: TranscriptTurn = {
        id: `turn-open-${Date.now()}`,
        speaker: 'assistant',
        text: t.medicalIntakePrompt,
        englishTranslation: 'Tell me what is bothering you. You can explain it in your own words.',
        timestamp: new Date().toISOString(),
      };
      onUpdateTranscript([openingTurn]);
      void speech.speak(t.medicalIntakePrompt, language);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = chatContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [transcript.length]);

  const handleBack = () => {
    speech.stopAll();
    onBackToRegistration();
  };

  const submitUtterance = async (rawText: string, isSkipped = false) => {
    const clean = rawText.trim();
    if (!clean && !isSkipped) return;

    setApiNotice(null);
    setTextInput('');
    speech.setLiveTranscript('');

    // Client-side instant red-flag urgent symptom safety check
    if (!isSkipped) {
      const urgent = detectUrgentSymptoms(clean);
      if (urgent.isEmergency) {
        speech.stopAll();
        setEmergencyDetected({
          category: urgent.matchedCategory,
          triggerText: clean,
        });
        return;
      }
    }

    const patientTurn: TranscriptTurn = {
      id: `turn-pt-${Date.now()}`,
      speaker: 'patient',
      text: isSkipped ? t.skip : clean,
      englishTranslation: isSkipped ? 'Skipped by patient' : undefined,
      timestamp: new Date().toISOString(),
      isSkipped,
    };

    const nextHistory = [...transcript, patientTurn];
    onUpdateTranscript(nextHistory);

    speech.setVoiceState('processing');
    setIsProcessing(true);

    try {
      const patientTurnsCount = nextHistory.filter((item) => item.speaker === 'patient').length;

      const aiResp = isDemoMode
        ? runDemoIntakeTurn({
            language,
            patientTurnsCount,
            latestUtterance: patientTurn.text,
          })
        : await processIntakeTurnWithGemini({
            language,
            patientProfile: patientDraft,
            history: transcript,
            latestUtterance: patientTurn.text,
          });

      if (aiResp.isEmergency) {
        speech.stopAll();
        setEmergencyDetected({
          category: aiResp.emergencyReason,
          triggerText: clean,
        });
        return;
      }

      const enrichedPatientTurn: TranscriptTurn = {
        ...patientTurn,
        englishTranslation: aiResp.englishTranslation || patientTurn.englishTranslation,
      };

      const assistantTurn: TranscriptTurn = {
        id: `turn-asst-${Date.now() + 1}`,
        speaker: 'assistant',
        text: aiResp.assistantMessage,
        englishTranslation: aiResp.assistantMessageEnglish,
        timestamp: new Date().toISOString(),
      };

      const updatedTurns = [...transcript, enrichedPatientTurn, assistantTurn];
      onUpdateTranscript(updatedTurns);
      setReadyForSummary(aiResp.readyForSummary);

      speech.setVoiceState('idle');
      if (aiResp.assistantMessage) {
        void speech.speak(aiResp.assistantMessage, language);
      }
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Live AI service is currently unavailable.';
      setApiNotice(msg);
      speech.setVoiceState('error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFinishAndSummarize = async () => {
    speech.stopAll();
    setIsGeneratingSummary(true);
    setApiNotice(null);

    try {
      if (isDemoMode) {
        const summary = buildDemoSummaryFromTranscript({ language, transcript });
        onCompleteToSummary(summary, transcript);
        return;
      }

      const result = await generateSummaryWithGemini({
        language,
        patientProfile: patientDraft,
        transcript,
      });

      const translationMap = new Map(
        result.turnTranslations.map((item) => [item.id, item.englishTranslation])
      );
      const updatedTranscript = transcript.map((turn) => ({
        ...turn,
        englishTranslation: translationMap.get(turn.id) || turn.englishTranslation,
      }));

      onCompleteToSummary(result.summary, updatedTranscript);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Could not generate AI summary right now.';
      setApiNotice(msg);
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  // Emergency Urgent Symptom Screen
  if (emergencyDetected) {
    return (
      <section className="max-w-2xl mx-auto space-y-6">
        <div
          role="alert"
          className="bg-red-50 border-2 border-red-600 rounded-2xl p-8 sm:p-10 space-y-6 text-center"
        >
          <div className="w-16 h-16 rounded-full bg-red-600 text-white flex items-center justify-center mx-auto">
            <AlertTriangle className="w-8 h-8" aria-hidden="true" />
          </div>

          <div className="space-y-3">
            <h1 className="text-2xl sm:text-3xl font-bold text-red-900">{t.emergencyHeading}</h1>
            <p className="text-lg sm:text-xl font-bold text-red-800">{t.emergencyActionText}</p>
            <p className="text-base text-red-900/90 max-w-lg mx-auto">{t.emergencySubtext}</p>
          </div>

          <div className="p-4 rounded-xl bg-white border border-red-200 text-left space-y-1">
            <div className="text-xs font-semibold text-red-700">Reported Statement</div>
            <p className="text-sm text-slate-800">“{emergencyDetected.triggerText}”</p>
          </div>

          <div className="flex flex-wrap justify-center gap-4 pt-2">
            <a
              href="tel:108"
              className="inline-flex items-center gap-2 px-6 py-3.5 min-h-[48px] rounded-xl bg-red-700 hover:bg-red-800 text-white font-semibold text-base"
            >
              <PhoneCall className="w-5 h-5" aria-hidden="true" />
              <span>Emergency Services (108 / 112)</span>
            </a>
            <button
              type="button"
              onClick={() => {
                setEmergencyDetected(null);
                handleBack();
              }}
              className="inline-flex items-center gap-2 px-5 py-3.5 min-h-[48px] rounded-xl bg-white hover:bg-red-100 border border-red-300 text-red-900 font-semibold text-base cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Exit Intake</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  const demoScenario =
    DEMO_SCRIPT_SCENARIOS.find((s) => s.language === language) ?? DEMO_SCRIPT_SCENARIOS[0];
  const patientTurnCount = transcript.filter((turn) => turn.speaker === 'patient').length;
  const nextDemoReply =
    patientTurnCount === 0
      ? demoScenario.sampleUtterances[0]
      : demoScenario.followUpReplies[patientTurnCount - 1]?.patientReply ??
        demoScenario.sampleUtterances[patientTurnCount];

  return (
    <section className="max-w-6xl mx-auto space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0F2942] text-sm font-semibold transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>{t.back}</span>
        </button>

        <div className="flex items-center gap-3 text-sm text-slate-600">
          <span className="font-semibold text-[#0F2942]">{patientDraft.fullName}</span>
          {patientDraft.age && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{patientDraft.age} yrs</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{isDemoMode ? 'Demo Mode Active' : 'Live AI Intake'}</span>
          <button
            type="button"
            onClick={() => speech.setTtsEnabled(!speech.ttsEnabled)}
            aria-label={speech.ttsEnabled ? 'Mute voice output' : 'Enable voice output'}
            className="p-2 min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer"
          >
            {speech.ttsEnabled ? (
              <Volume2 className="w-4 h-4 text-[#0F2942]" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4 text-slate-400" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Top: Voice Interaction Panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
          <div className="space-y-2">
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F2942] leading-snug">
              {t.medicalIntakePrompt}
            </h1>
            <p className="text-sm text-slate-600">{t.medicalIntakeHint}</p>
          </div>

          {!speech.speechSupported && (
            <div
              role="status"
              className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm"
            >
              {t.voiceUnavailableNotice}
            </div>
          )}

          {/* Large Accessible Microphone Control */}
          <div className="p-6 rounded-2xl bg-[#F4F6F9] border border-slate-200 flex flex-col items-center text-center space-y-4">
            <div className="text-sm font-semibold text-[#0F2942]">
              {isProcessing ? t.voiceStates.processing : t.voiceStates[speech.voiceState]}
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
                disabled={!speech.speechSupported || isProcessing}
                onClick={() => {
                  if (speech.voiceState === 'listening') {
                    speech.stopListening();
                  } else {
                    speech.startListening({
                      language,
                      onFinalTranscript: (spoken) => {
                        void submitUtterance(spoken);
                      },
                    });
                  }
                }}
                aria-label={
                  speech.voiceState === 'listening' ? t.stopListening : t.tapToSpeak
                }
                className={`relative z-10 w-28 h-28 rounded-full flex items-center justify-center transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F2942] ${
                  !speech.speechSupported
                    ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                    : speech.voiceState === 'listening'
                    ? 'bg-[#B91C1C] hover:bg-[#991B1B] text-white shadow-lg cursor-pointer'
                    : 'bg-[#EA580C] hover:bg-[#C2410C] text-white shadow-md cursor-pointer'
                }`}
              >
                {speech.voiceState === 'listening' ? (
                  <MicOff className="w-10 h-10" aria-hidden="true" />
                ) : (
                  <Mic className="w-10 h-10" aria-hidden="true" />
                )}
              </button>
            </div>

            <span className="text-sm font-semibold text-[#0F2942]">
              {speech.voiceState === 'listening' ? t.stopListening : t.tapToSpeak}
            </span>

            {speech.liveTranscript && (
              <div className="w-full p-3 rounded-xl bg-white border border-slate-200 text-left">
                <div className="text-xs font-medium text-slate-500">Live Transcription</div>
                <p className="text-sm font-medium text-[#0F2942] mt-0.5">
                  {speech.liveTranscript}
                </p>
              </div>
            )}

            {speech.voiceError && (
              <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                {speech.voiceError}
              </p>
            )}
          </div>

          {/* Demo Helper Chip for Presenters */}
          {nextDemoReply && (
            <div className="p-4 rounded-xl bg-orange-50/70 border border-orange-200 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#C2410C] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  Demo Mode Sample Utterance
                </span>
              </div>
              <p className="text-sm text-[#0F2942] font-medium">“{nextDemoReply}”</p>
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => {
                  onEnableDemoMode();
                  void submitUtterance(nextDemoReply);
                }}
                className="w-full py-2.5 px-3 rounded-lg bg-white hover:bg-orange-100 border border-orange-300 text-xs font-semibold text-[#C2410C] transition-colors cursor-pointer"
              >
                Speak / Send Sample Response
              </button>
            </div>
          )}

          <div className="flex items-start gap-2 text-xs text-slate-500 pt-1">
            <ShieldAlert className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
            <p>{t.disclaimer}</p>
          </div>
        </div>

        {/* Right: Conversation Thread + Manual Input + Finish */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl flex flex-col min-h-[520px]">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <h2 className="text-base font-bold text-[#0F2942]">Conversation</h2>
            {patientTurnCount > 0 && (
              <button
                type="button"
                disabled={isGeneratingSummary || isProcessing}
                onClick={() => void handleFinishAndSummarize()}
                className={`inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  readyForSummary
                    ? 'bg-[#EA580C] hover:bg-[#C2410C] text-white'
                    : 'bg-[#0F2942] hover:bg-[#163A5C] text-white'
                }`}
              >
                {isGeneratingSummary ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Preparing Summary...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>{t.finishAndSummarize}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>
            )}
          </div>

          {/* API error notice with explicit Demo Mode opt-in */}
          {apiNotice && (
            <div
              role="status"
              className="mx-6 mt-4 p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <span>{apiNotice}</span>
              {!isDemoMode && (
                <button
                  type="button"
                  onClick={() => {
                    onEnableDemoMode();
                    setApiNotice(null);
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Continue in Demo Mode
                </button>
              )}
            </div>
          )}

          {/* Transcript Messages */}
          <div
            ref={chatContainerRef}
            className="flex-1 p-6 space-y-4 overflow-y-auto max-h-[420px]"
          >
            {transcript.map((turn) => {
              const isAssistant = turn.speaker === 'assistant';
              return (
                <div
                  key={turn.id}
                  className={`flex flex-col ${isAssistant ? 'items-start' : 'items-end'}`}
                >
                  <span className="text-xs font-medium text-slate-500 mb-1">
                    {isAssistant ? 'SunoCare' : patientDraft.fullName || 'Patient'}
                  </span>
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-base leading-relaxed ${
                      isAssistant
                        ? 'bg-[#F4F6F9] text-[#0F2942] border border-slate-200'
                        : 'bg-[#0F2942] text-white'
                    }`}
                  >
                    <p>{turn.text}</p>
                    {turn.englishTranslation &&
                      language !== 'en' &&
                      turn.englishTranslation !== turn.text && (
                        <p
                          className={`text-xs mt-1.5 pt-1.5 border-t ${
                            isAssistant
                              ? 'border-slate-200 text-slate-600'
                              : 'border-white/20 text-slate-200'
                          }`}
                        >
                          {turn.englishTranslation}
                        </p>
                      )}
                  </div>
                </div>
              );
            })}

            {isProcessing && (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-[#EA580C]" aria-hidden="true" />
                <span>SunoCare is reviewing your response...</span>
              </div>
            )}
          </div>

          {/* Manual Fallback & Skip Bar */}
          <div className="p-4 sm:p-5 border-t border-slate-200 bg-slate-50/70 rounded-b-2xl space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void submitUtterance(textInput);
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <label htmlFor="manual-intake-input" className="sr-only">
                {t.typeResponsePlaceholder}
              </label>
              <input
                id="manual-intake-input"
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={t.typeResponsePlaceholder}
                disabled={isProcessing}
                className="flex-1 min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-base text-[#0F2942] focus:outline-2 focus:outline-[#EA580C]"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={!textInput.trim() || isProcessing}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[48px] rounded-xl bg-[#0F2942] hover:bg-[#163A5C] disabled:bg-slate-300 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>{t.sendResponse}</span>
                </button>
                {patientTurnCount > 0 && (
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => void submitUtterance('', true)}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[48px] rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-sm font-semibold cursor-pointer"
                  >
                    <SkipForward className="w-4 h-4" aria-hidden="true" />
                    <span>{t.skip}</span>
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
