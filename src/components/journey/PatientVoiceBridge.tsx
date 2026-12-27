import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Languages,
  Maximize2,
  Mic,
  MicOff,
  Volume2,
  X,
} from 'lucide-react';
import { resolveAnatomyAsset } from '../../anatomy/assetManifest';
import { BODY_REGIONS } from '../../anatomy/data/regions';
import { makeId, makeMeta, usePatientJourneyState } from '../../services/patientJourneyStore';
import type { VoiceBridgeEntry } from '../../services/patientJourneyTypes';

interface PatientVoiceBridgeProps {
  initialRegionId?: string;
  onExploreRegion?: (regionId: string) => void;
}

const VOICE_LANGS = [
  { code: 'te', label: 'Telugu (తెలుగు)', speechCode: 'te-IN' },
  { code: 'en', label: 'English', speechCode: 'en-IN' },
  { code: 'hi', label: 'Hindi (हिन्दी)', speechCode: 'hi-IN' },
  { code: 'ta', label: 'Tamil (தமிழ்)', speechCode: 'ta-IN' },
  { code: 'kn', label: 'Kannada (ಕನ್ನಡ)', speechCode: 'kn-IN' },
  { code: 'ml', label: 'Malayalam (മലയാളം)', speechCode: 'ml-IN' },
] as const;

export const PatientVoiceBridge: React.FC<PatientVoiceBridgeProps> = ({
  initialRegionId = 'chest',
  onExploreRegion,
}) => {
  const { activeProfileId, mutate } = usePatientJourneyState();
  const [sourceLang, setSourceLang] = useState<string>('te');
  const [targetLang, setTargetLang] = useState<string>('en');
  const [direction, setDirection] = useState<'patient_to_doctor' | 'doctor_to_patient'>('patient_to_doctor');
  const [originalText, setOriginalText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [providerLabel, setProviderLabel] = useState<'server_api' | 'manual_fallback' | 'unchanged' | null>(null);
  const [translating, setTranslating] = useState(false);
  const [micConsent, setMicConsent] = useState(false);
  const [listening, setListening] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [largeTextMode, setLargeTextMode] = useState(false);
  const [regionId, setRegionId] = useState(initialRegionId || 'chest');
  const [notice, setNotice] = useState<string | null>(null);

  const selectedRegion = useMemo(
    () => BODY_REGIONS.find((r) => r.id === regionId) || BODY_REGIONS[0],
    [regionId]
  );

  const regionAsset = useMemo(
    () =>
      resolveAnatomyAsset({
        regionId: selectedRegion?.id || 'chest',
        layer: 'overview',
        orientation: 'front',
      }),
    [selectedRegion]
  );

  const handleSwap = () => {
    setSourceLang(targetLang);
    setTargetLang(sourceLang);
    setDirection((d) => (d === 'patient_to_doctor' ? 'doctor_to_patient' : 'patient_to_doctor'));
  };

  const handleStartListening = () => {
    if (!micConsent) {
      setNotice('Please confirm microphone consent before starting voice input.');
      return;
    }
    const SR = (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: any }).webkitSpeechRecognition;
    if (!SR) {
      setNotice('Speech-to-text is not supported in this browser. Type your sentence directly.');
      return;
    }
    try {
      const recog = new SR();
      const langMeta = VOICE_LANGS.find((l) => l.code === sourceLang);
      recog.lang = langMeta?.speechCode || 'en-IN';
      recog.interimResults = false;
      setListening(true);
      setNotice(null);
      recog.onresult = (ev: any) => {
        const transcript = ev?.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setOriginalText((prev) => (prev ? `${prev} ${transcript}` : transcript));
          setConfirmed(false);
        }
      };
      recog.onerror = () => {
        setListening(false);
        setNotice('Could not capture voice audio. Check browser microphone permissions or type text.');
      };
      recog.onend = () => setListening(false);
      recog.start();
    } catch {
      setListening(false);
      setNotice('Unable to start microphone on this device.');
    }
  };

  const handleTranslate = async () => {
    const clean = originalText.trim();
    if (!clean) return;
    setTranslating(true);
    setNotice(null);
    setConfirmed(false);

    if (sourceLang === targetLang) {
      setTranslatedText(clean);
      setProviderLabel('unchanged');
      setTranslating(false);
      return;
    }

    try {
      const resp = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetLanguage: targetLang, texts: [clean] }),
      });
      const data = await resp.json().catch(() => ({}));
      if (resp.ok && Array.isArray(data.translations) && data.translations[0]) {
        setTranslatedText(String(data.translations[0]));
        setProviderLabel('server_api');
      } else {
        setProviderLabel('manual_fallback');
        setNotice(
          data.error ||
            'Automated translation is unavailable right now. Please edit or verify the message manually with a family member or hospital interpreter.'
        );
      }
    } catch {
      setProviderLabel('manual_fallback');
      setNotice(
        'Network unavailable for translation API. Manual entry mode active — verify with a human interpreter.'
      );
    } finally {
      setTranslating(false);
    }
  };

  const handleSpeak = (text: string, langCode: string) => {
    if (!text.trim() || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setNotice('Voice playback is not supported on this browser.');
      return;
    }
    const langMeta = VOICE_LANGS.find((l) => l.code === langCode);
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = langMeta?.speechCode || 'en-IN';
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
  };

  const handleSaveEntry = async () => {
    if (!originalText.trim()) return;
    const rec: VoiceBridgeEntry = {
      ...makeMeta('local_user', activeProfileId, {
        id: makeId('voice'),
        source: 'user_manual',
        verificationStatus: confirmed ? 'user_confirmed' : 'unverified',
        consentStatus: micConsent ? 'granted' : 'not_requested',
      }),
      sourceLang,
      targetLang,
      originalText: originalText.trim(),
      translatedText: translatedText.trim(),
      translationProvider: providerLabel || 'manual_fallback',
      userCorrected: true,
      confirmedByPatient: confirmed,
      selectedRegionId: regionId,
      direction,
    };
    await mutate((prev) => ({
      ...prev,
      voiceBridgeHistory: [rec, ...prev.voiceBridgeHistory].slice(0, 30),
    }));
    setNotice('Saved conversation note privately on this device.');
    setTimeout(() => setNotice(null), 3000);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-extrabold text-[#152C37] flex items-center gap-2">
            <Languages className="w-5 h-5 text-[#008B89]" />
            <span>Patient Voice Bridge</span>
          </h2>
          <p className="text-xs text-[#4C6771] mt-0.5">
            Speak or type in Telugu, English, Hindi, Tamil, Kannada, or Malayalam to communicate clearly with clinicians. Always verify important medical instructions with a human interpreter.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setLargeTextMode(true)}
          className="min-h-[40px] px-3 rounded-xl bg-[#EAF6FB] border border-[#CFE4EC] text-[#07585E] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Large-Text Display</span>
        </button>
      </div>

      {/* Language Picker Row */}
      <div className="rounded-2xl bg-white border border-[#D2E8EE] p-4 grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] gap-2.5 items-end text-xs">
        <label className="space-y-1">
          <span className="font-bold text-[#152C37]">From language</span>
          <select
            value={sourceLang}
            onChange={(e) => setSourceLang(e.target.value)}
            className="w-full min-h-[44px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 font-semibold"
          >
            {VOICE_LANGS.map((l) => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={handleSwap}
          aria-label="Swap languages"
          className="min-h-[44px] px-3 rounded-xl bg-[#EAF6FB] hover:bg-[#DFF3F2] border border-[#CFE4EC] text-[#07585E] font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
        >
          <ArrowLeftRight className="w-4 h-4" />
        </button>
        <label className="space-y-1">
          <span className="font-bold text-[#152C37]">To language</span>
          <select
            value={targetLang}
            onChange={(e) => setTargetLang(e.target.value)}
            className="w-full min-h-[44px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 font-semibold"
          >
            {VOICE_LANGS.map((l) => (
              <option key={l.code} value={l.code}>{l.label}</option>
            ))}
          </select>
        </label>
      </div>

      {/* Consent Toggle before Mic */}
      <label className="rounded-xl bg-[#F3FAFD] border border-[#CFE4EC] px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-[#152C37] cursor-pointer">
        <input
          type="checkbox"
          checked={micConsent}
          onChange={(e) => setMicConsent(e.target.checked)}
          className="w-4 h-4 accent-[#008B89]"
        />
        <span>
          <strong>Microphone consent:</strong> I agree to use my device microphone for speech-to-text inside Voice Bridge.
        </span>
      </label>

      {notice && (
        <div role="status" className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-950">
          {notice}
        </div>
      )}

      {/* Side-by-side Original & Translated Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white border border-[#D2E8EE] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[#07585E]">
              Original ({VOICE_LANGS.find((l) => l.code === sourceLang)?.label})
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleStartListening}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer ${
                  listening
                    ? 'bg-red-600 text-white'
                    : 'bg-[#008B89] text-white hover:bg-[#07585E]'
                }`}
              >
                {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                <span>{listening ? 'Listening…' : 'Speak'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleSpeak(originalText, sourceLang)}
                aria-label="Play original text"
                className="min-h-[36px] px-2.5 rounded-lg bg-[#EAF6FB] text-[#07585E] cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
          </div>
          <textarea
            rows={4}
            value={originalText}
            onChange={(e) => {
              setOriginalText(e.target.value);
              setConfirmed(false);
            }}
            placeholder="Type or speak what you want to share..."
            className="w-full rounded-xl bg-[#F8FCFE] border border-[#DCEBF0] p-3 text-sm text-[#152C37]"
          />
          <button
            type="button"
            disabled={translating || !originalText.trim()}
            onClick={() => void handleTranslate()}
            className="w-full min-h-[42px] rounded-xl bg-[#008B89] hover:bg-[#07585E] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
          >
            {translating ? 'Translating…' : 'Translate Text'}
          </button>
        </div>

        <div className="rounded-2xl bg-white border border-[#D2E8EE] p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold text-[#07585E]">
              Translated ({VOICE_LANGS.find((l) => l.code === targetLang)?.label})
            </span>
            <button
              type="button"
              onClick={() => handleSpeak(translatedText, targetLang)}
              aria-label="Play translated text"
              className="min-h-[36px] px-2.5 rounded-lg bg-[#EAF6FB] text-[#07585E] cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
          <textarea
            rows={4}
            value={translatedText}
            onChange={(e) => {
              setTranslatedText(e.target.value);
              setConfirmed(false);
            }}
            placeholder="Translation appears here — edit manually if any word is inaccurate..."
            className="w-full rounded-xl bg-[#F8FCFE] border border-[#DCEBF0] p-3 text-sm text-[#152C37]"
          />
          {providerLabel && (
            <div className="text-[11px] font-semibold text-[#4C6771]">
              Source:{' '}
              {providerLabel === 'server_api'
                ? 'Translation API (verify clinical terms)'
                : providerLabel === 'unchanged'
                  ? 'Same language selected'
                  : 'Manual fallback (API unavailable)'}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setConfirmed((v) => !v)}
              className={`min-h-[38px] px-3 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                confirmed
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-white border-[#CFE4EC] text-[#07585E]'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{confirmed ? 'Confirmed Accurate' : 'Confirm Translation'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSaveEntry()}
              className="min-h-[38px] px-3.5 rounded-lg bg-[#EAF6FB] text-[#07585E] text-xs font-bold cursor-pointer"
            >
              Save Note
            </button>
          </div>
        </div>
      </div>

      {/* Matching Bright Body Part Reference Card */}
      <div className="rounded-2xl bg-white border border-[#D2E8EE] p-4 flex flex-col sm:flex-row items-center gap-4">
        <div className="w-28 h-28 rounded-xl bg-[#F8FCFE] border border-[#DCEBF0] flex items-center justify-center p-2 shrink-0 overflow-hidden">
          {regionAsset.asset?.src ? (
            <img
              src={regionAsset.asset.src}
              alt={`${selectedRegion?.name || regionId} reference`}
              className="max-h-full max-w-full object-contain"
            />
          ) : (
            <span className="text-[10px] text-[#4C6771] text-center leading-tight">
              No exact image
            </span>
          )}
        </div>
        <div className="flex-1 min-w-0 space-y-2 text-xs">
          <div className="font-extrabold text-[#152C37]">Point to a Body Area to Show Your Doctor</div>
          <div className="flex flex-wrap gap-2">
            <select
              value={regionId}
              onChange={(e) => setRegionId(e.target.value)}
              className="min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 font-semibold"
            >
              {BODY_REGIONS.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
            {onExploreRegion && (
              <button
                type="button"
                onClick={() => onExploreRegion(regionId)}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#EAF6FB] text-[#07585E] font-bold cursor-pointer"
              >
                Open in Body Explorer
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Large-Text Fullscreen Display */}
      {largeTextMode && (
        <div
          className="fixed inset-0 z-50 bg-white p-6 flex flex-col justify-between gap-4"
          role="dialog"
          aria-modal="true"
          aria-label="Large-text display for showing doctor"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-extrabold uppercase tracking-wider text-[#008B89]">
              Show This Screen
            </span>
            <button
              type="button"
              onClick={() => setLargeTextMode(false)}
              className="min-h-[48px] px-4 rounded-xl bg-[#EAF6FB] text-[#152C37] font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-5 h-5" />
              <span>Close</span>
            </button>
          </div>
          <div className="flex-1 flex flex-col justify-center gap-6">
            <p className="text-2xl sm:text-4xl font-extrabold text-[#152C37] leading-snug">
              {translatedText || originalText || 'No message entered yet.'}
            </p>
            {originalText && translatedText && (
              <p className="text-lg text-[#4C6771] border-t border-[#DCEBF0] pt-4">
                Original: {originalText}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => handleSpeak(translatedText || originalText, translatedText ? targetLang : sourceLang)}
            className="w-full min-h-[56px] rounded-2xl bg-[#008B89] text-white text-base font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Volume2 className="w-6 h-6" />
            <span>Speak Aloud</span>
          </button>
        </div>
      )}
    </div>
  );
};
