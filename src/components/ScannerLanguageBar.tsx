import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Globe,
  Loader2,
  Pause,
  Play,
  Square,
  Volume2,
} from 'lucide-react';
import {
  SCANNER_LANGUAGES,
  findMatchingSpeechVoice,
  getScannerLanguage,
} from '../data/scannerLanguages';

interface ScannerLanguageBarProps {
  language: string;
  onLanguageChange: (nextCode: string) => void;
  translating: boolean;
  translationError: string | null;
  speechText: string;
  disabled?: boolean;
}

export const ScannerLanguageBar: React.FC<ScannerLanguageBarProps> = ({
  language,
  onLanguageChange,
  translating,
  translationError,
  speechText,
  disabled = false,
}) => {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speakState, setSpeakState] = useState<'idle' | 'playing' | 'paused'>('idle');
  const [ttsRuntimeError, setTtsRuntimeError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      try {
        setVoices(window.speechSynthesis.getVoices() || []);
      } catch {
        setVoices([]);
      }
    };
    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, []);

  // Stop speech whenever language or text changes
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakState('idle');
    setTtsRuntimeError(null);
  }, [language, speechText]);

  const langMeta = useMemo(() => getScannerLanguage(language), [language]);
  const voiceCheck = useMemo(
    () => findMatchingSpeechVoice(langMeta, voices),
    [langMeta, voices]
  );

  const handlePlayOrResume = () => {
    setTtsRuntimeError(null);
    if (!speechText.trim()) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setTtsRuntimeError('Read Aloud is not supported in this browser.');
      return;
    }
    if (!voiceCheck.supported || !voiceCheck.voice) {
      setTtsRuntimeError(
        voiceCheck.reason || `No installed voice found for ${langMeta.label}.`
      );
      return;
    }
    if (speakState === 'paused') {
      window.speechSynthesis.resume();
      setSpeakState('playing');
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(speechText);
      utterance.voice = voiceCheck.voice;
      utterance.lang = voiceCheck.voice.lang || langMeta.bcp47;
      utterance.rate = 0.96;
      utterance.onend = () => setSpeakState('idle');
      utterance.onerror = () => {
        setSpeakState('idle');
        setTtsRuntimeError(`Unable to play audio in ${langMeta.label} on this device.`);
      };
      window.speechSynthesis.speak(utterance);
      setSpeakState('playing');
    } catch {
      setSpeakState('idle');
      setTtsRuntimeError(`Unable to start Read Aloud for ${langMeta.label}.`);
    }
  };

  const handlePause = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speakState === 'playing') {
      window.speechSynthesis.pause();
      setSpeakState('paused');
    }
  };

  const handleStop = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    setSpeakState('idle');
  };

  return (
    <div className="rounded-2xl bg-white/95 border border-[#D2E8EE] p-3.5 space-y-2.5 shadow-2xs">
      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 justify-between">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="w-8 h-8 rounded-lg bg-[#EAF6FB] text-[#008B89] flex items-center justify-center shrink-0">
            <Globe className="w-4 h-4" />
          </span>
          <label htmlFor="scanner-lang-select" className="text-xs font-bold text-[#152C37] shrink-0">
            Language:
          </label>
          <select
            id="scanner-lang-select"
            value={language}
            disabled={disabled || translating}
            onChange={(e) => onLanguageChange(e.target.value)}
            className="min-h-[38px] flex-1 max-w-[260px] rounded-xl bg-[#F3FAFD] border border-[#CFE4EC] px-2.5 text-xs font-semibold text-[#152C37] focus:outline-none focus:ring-2 focus:ring-[#008B89]"
          >
            {SCANNER_LANGUAGES.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label}
                {opt.nativeLabel !== opt.label ? ` (${opt.nativeLabel})` : ''}
              </option>
            ))}
          </select>
          {translating && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#008B89] shrink-0">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Translating…</span>
            </span>
          )}
        </div>

        {/* Read Aloud controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#4C6771] mr-1">
            <Volume2 className="w-3.5 h-3.5 text-[#008B89]" />
            <span>Read Aloud</span>
          </span>

          {speakState === 'playing' ? (
            <button
              type="button"
              onClick={handlePause}
              className="min-h-[36px] px-3 rounded-lg bg-[#008B89] text-white text-xs font-bold inline-flex items-center gap-1 hover:bg-[#07585E] cursor-pointer"
            >
              <Pause className="w-3.5 h-3.5" />
              <span>Pause</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePlayOrResume}
              disabled={!speechText.trim() || !voiceCheck.supported}
              className="min-h-[36px] px-3 rounded-lg bg-[#008B89] text-white text-xs font-bold inline-flex items-center gap-1 hover:bg-[#07585E] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{speakState === 'paused' ? 'Resume' : 'Play'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleStop}
            disabled={speakState === 'idle'}
            className="min-h-[36px] px-2.5 rounded-lg bg-[#F3FAFD] border border-[#CFE4EC] text-[#152C37] text-xs font-bold inline-flex items-center gap-1 hover:bg-[#EAF6FB] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <Square className="w-3 h-3" />
            <span>Stop</span>
          </button>
        </div>
      </div>

      <p className="text-[11px] text-[#4C6771] leading-snug">
        Translates explanatory text only. Original medicine names, dosages, numbers, units, and printed lab results remain unchanged.
      </p>

      {translationError && (
        <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-700" />
          <span>{translationError}</span>
        </div>
      )}

      {(ttsRuntimeError || !voiceCheck.supported || (voiceCheck.reason && langMeta.isTransliteration)) && (
        <div className="flex items-start gap-2 rounded-xl bg-[#F3FAFD] border border-[#CFE4EC] px-3 py-2 text-[11px] text-[#35515C]">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#008B89]" />
          <span>{ttsRuntimeError || voiceCheck.reason}</span>
        </div>
      )}
    </div>
  );
};
