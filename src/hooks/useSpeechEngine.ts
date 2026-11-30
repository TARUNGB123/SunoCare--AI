import { useCallback, useEffect, useRef, useState } from 'react';
import type { LanguageCode, VoiceState } from '../types/consultation';
import { SPEECH_LOCALE_MAP } from '../utils/i18n';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export interface UseSpeechEngineReturn {
  speechSupported: boolean;
  ttsSupported: boolean;
  ttsEnabled: boolean;
  setTtsEnabled: (enabled: boolean) => void;
  voiceState: VoiceState;
  setVoiceState: (state: VoiceState) => void;
  liveTranscript: string;
  setLiveTranscript: (text: string) => void;
  voiceError: string | null;
  clearVoiceError: () => void;
  speak: (text: string, lang?: LanguageCode) => Promise<void>;
  startListening: (options: {
    language: LanguageCode;
    onFinalTranscript: (transcript: string) => void;
  }) => Promise<void>;
  stopListening: () => void;
  stopAll: () => void;
}

export function useSpeechEngine(language: LanguageCode): UseSpeechEngineReturn {
  const [speechSupported] = useState<boolean>(() => getSpeechRecognitionConstructor() !== null);
  const [ttsSupported] = useState<boolean>(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window
  );
  const [ttsEnabled, setTtsEnabled] = useState<boolean>(true);
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const isStartingRef = useRef<boolean>(false);
  const sessionIdRef = useRef<number>(0);
  const finalBufferRef = useRef<string>('');
  const latestDisplayRef = useRef<string>('');
  const hadErrorRef = useRef<boolean>(false);
  const abortedRef = useRef<boolean>(false);
  const onFinalCallbackRef = useRef<((t: string) => void) | null>(null);

  const stopSpeechSynthesis = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore browser synthesis cancel errors
      }
    }
  }, []);

  const stopListening = useCallback(() => {
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch {
        // Ignore stop errors if already ended
      }
    }
  }, []);

  const stopAll = useCallback(() => {
    sessionIdRef.current += 1;
    isStartingRef.current = false;
    abortedRef.current = true;
    onFinalCallbackRef.current = null;
    stopSpeechSynthesis();
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.onstart = null;
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.abort();
      } catch {
        // Ignore abort errors
      }
      recognitionRef.current = null;
    }
    setVoiceState((prev) => (prev === 'listening' || prev === 'speaking' ? 'idle' : prev));
  }, [stopSpeechSynthesis]);

  useEffect(() => {
    return () => {
      stopAll();
    };
  }, [stopAll]);

  const speak = useCallback(
    (text: string, overrideLang?: LanguageCode): Promise<void> => {
      return new Promise((resolve) => {
        if (!ttsEnabled || !ttsSupported || !text.trim()) {
          resolve();
          return;
        }
        // Do not interrupt an active microphone session
        if (recognitionRef.current || isStartingRef.current) {
          resolve();
          return;
        }
        stopSpeechSynthesis();
        const targetLang = SPEECH_LOCALE_MAP[overrideLang ?? language];
        try {
          const utterance = new SpeechSynthesisUtterance(text);
          utterance.lang = targetLang;
          utterance.rate = 0.94;
          const voices = window.speechSynthesis.getVoices();
          const matchingVoice =
            voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase()) ??
            voices.find((v) => v.lang.toLowerCase().startsWith(targetLang.slice(0, 2)));
          if (matchingVoice) {
            utterance.voice = matchingVoice;
          }

          setVoiceState('speaking');
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            setVoiceState((curr) => (curr === 'speaking' ? 'idle' : curr));
            resolve();
          };
          utterance.onend = finish;
          utterance.onerror = finish;
          // Safety timeout in case headless browsers stall synthesis callbacks
          window.setTimeout(finish, 4500);
          window.speechSynthesis.speak(utterance);
        } catch {
          setVoiceState('idle');
          resolve();
        }
      });
    },
    [language, stopSpeechSynthesis, ttsEnabled, ttsSupported]
  );

  const startListening = useCallback(
    async (options: {
      language: LanguageCode;
      onFinalTranscript: (transcript: string) => void;
    }) => {
      // Prevent simultaneous microphone sessions
      if (isStartingRef.current || recognitionRef.current) {
        return;
      }

      const Ctor = getSpeechRecognitionConstructor();
      if (!Ctor) {
        setVoiceError(
          'Voice recognition is unavailable on this browser. You can continue with Manual Entry.'
        );
        setVoiceState('error');
        return;
      }

      stopAll();
      const currentSessionId = sessionIdRef.current + 1;
      sessionIdRef.current = currentSessionId;
      isStartingRef.current = true;
      abortedRef.current = false;
      hadErrorRef.current = false;
      finalBufferRef.current = '';
      latestDisplayRef.current = '';
      onFinalCallbackRef.current = options.onFinalTranscript;
      setVoiceError(null);
      setLiveTranscript('');

      // Explicitly request real microphone permission from the browser when mediaDevices is available
      if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          stream.getTracks().forEach((track) => track.stop());
        } catch (err) {
          isStartingRef.current = false;
          if (sessionIdRef.current !== currentSessionId || abortedRef.current) {
            return;
          }
          const errName = err instanceof DOMException ? err.name : '';
          const msg =
            errName === 'NotAllowedError' || errName === 'PermissionDeniedError'
              ? 'Microphone permission was denied. Please allow microphone access in your browser or continue with Manual Entry.'
              : errName === 'NotFoundError' || errName === 'DevicesNotFoundError'
              ? 'No microphone was found on this device. Please connect a microphone or use Manual Entry.'
              : 'Unable to access your microphone. Please check permissions or use Manual Entry.';
          setVoiceError(msg);
          setVoiceState('error');
          onFinalCallbackRef.current = null;
          return;
        }
      }

      if (sessionIdRef.current !== currentSessionId || abortedRef.current) {
        isStartingRef.current = false;
        return;
      }

      try {
        const rec = new Ctor();
        rec.lang = SPEECH_LOCALE_MAP[options.language];
        rec.interimResults = true;
        rec.continuous = false;
        rec.maxAlternatives = 1;
        recognitionRef.current = rec;
        setVoiceState('listening');

        rec.onstart = () => {
          isStartingRef.current = false;
          if (sessionIdRef.current === currentSessionId && !abortedRef.current) {
            setVoiceState('listening');
          }
        };

        rec.onresult = (event: SpeechRecognitionEventLike) => {
          if (sessionIdRef.current !== currentSessionId || abortedRef.current) return;
          let interim = '';
          let finalChunk = '';
          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const result = event.results[i];
            const phrase = result[0]?.transcript ?? '';
            if (result.isFinal) {
              finalChunk += `${phrase} `;
            } else {
              interim += phrase;
            }
          }
          if (finalChunk.trim()) {
            finalBufferRef.current = `${finalBufferRef.current} ${finalChunk}`.trim();
          }
          const display = `${finalBufferRef.current} ${interim}`.trim();
          latestDisplayRef.current = display;
          setLiveTranscript(display);

          // Stop listening automatically once a final response is captured
          if (finalChunk.trim()) {
            try {
              rec.stop();
            } catch {
              // Ignore if recognition already stopped
            }
          }
        };

        rec.onerror = (event: SpeechRecognitionErrorEventLike) => {
          isStartingRef.current = false;
          if (sessionIdRef.current !== currentSessionId || abortedRef.current) return;
          if (event.error === 'aborted') {
            setVoiceState('idle');
            return;
          }
          hadErrorRef.current = true;
          const msg =
            event.error === 'not-allowed' || event.error === 'service-not-allowed'
              ? 'Microphone permission was denied. Please allow microphone access or use Manual Entry.'
              : event.error === 'audio-capture'
              ? 'No microphone input was detected. Please check your microphone or use Manual Entry.'
              : event.error === 'no-speech'
              ? "I couldn't understand that. Please try again."
              : "I couldn't understand that. Please try again.";
          setVoiceError(msg);
          setVoiceState('error');
        };

        rec.onend = () => {
          isStartingRef.current = false;
          if (recognitionRef.current === rec) {
            recognitionRef.current = null;
          }
          if (sessionIdRef.current !== currentSessionId || abortedRef.current) return;

          const captured =
            finalBufferRef.current.trim() || latestDisplayRef.current.trim();
          if (captured) {
            setVoiceState('recognised');
            const cb = onFinalCallbackRef.current;
            onFinalCallbackRef.current = null;
            cb?.(captured);
          } else if (!hadErrorRef.current) {
            setVoiceError("I couldn't understand that. Please try again.");
            setVoiceState('error');
            onFinalCallbackRef.current = null;
          } else {
            onFinalCallbackRef.current = null;
          }
        };

        rec.start();
      } catch {
        isStartingRef.current = false;
        recognitionRef.current = null;
        onFinalCallbackRef.current = null;
        setVoiceError(
          'Voice recognition could not start in this browser. You can continue with Manual Entry.'
        );
        setVoiceState('error');
      }
    },
    [stopAll]
  );

  const clearVoiceError = useCallback(() => {
    setVoiceError(null);
    setVoiceState((curr) => (curr === 'error' ? 'idle' : curr));
  }, []);

  return {
    speechSupported,
    ttsSupported,
    ttsEnabled,
    setTtsEnabled,
    voiceState,
    setVoiceState,
    liveTranscript,
    setLiveTranscript,
    voiceError,
    clearVoiceError,
    speak,
    startListening,
    stopListening,
    stopAll,
  };
}
