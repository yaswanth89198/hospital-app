import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  MapPin,
  Mic,
  MicOff,
  PhoneCall,
  ShieldAlert,
  Vibrate,
  Volume2,
  X,
} from 'lucide-react';

interface EmergencySosScreenProps {
  onOpenHospitals: () => void;
  onOpenSkinCare: () => void;
}

type Sensitivity = 'low' | 'medium' | 'high';

const THRESHOLD_BY_SENSITIVITY: Record<Sensitivity, number> = {
  low: 28,
  medium: 20,
  high: 14,
};

const COUNTDOWN_SECONDS = 5;

const AMBULANCE_BANNER_SRC = '/src/assets/images/sos_ambulance_banner_1797782125405.jpg';

export const EmergencySosScreen: React.FC<EmergencySosScreenProps> = ({
  onOpenHospitals,
  onOpenSkinCare,
}) => {
  const [shakeEnabled, setShakeEnabled] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);
  const [sensitivity, setSensitivity] = useState<Sensitivity>('medium');
  const [motionStatus, setMotionStatus] = useState<string>('Off by default');
  const [countdown, setCountdown] = useState<number | null>(null);
  const [dialerPromptReady, setDialerPromptReady] = useState(false);

  // Optional Voice Assistance state (off by default)
  const [voiceListening, setVoiceListening] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<string>('Optional — tap to listen or read steps aloud');
  const [lastTranscript, setLastTranscript] = useState<string>('');
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const lastShakeAtRef = useRef<number>(0);
  const countdownTimerRef = useRef<number | null>(null);

  const clearCountdown = useCallback(() => {
    if (countdownTimerRef.current !== null) {
      window.clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    setCountdown(null);
    setDialerPromptReady(false);
  }, []);

  const triggerCountdown = useCallback(() => {
    if (countdownTimerRef.current !== null) return;
    setDialerPromptReady(false);
    setCountdown(COUNTDOWN_SECONDS);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([180, 90, 180]);
      } catch {
        // Ignore vibration restrictions
      }
    }
    countdownTimerRef.current = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          if (countdownTimerRef.current !== null) {
            window.clearInterval(countdownTimerRef.current);
            countdownTimerRef.current = null;
          }
          setDialerPromptReady(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  useEffect(() => {
    return () => {
      if (countdownTimerRef.current !== null) {
        window.clearInterval(countdownTimerRef.current);
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore stop errors
        }
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
    };
  }, []);

  useEffect(() => {
    if (!shakeEnabled) return;
    if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) {
      setMotionStatus('Motion sensors unavailable on this browser. Use Simulate Shake to test.');
      return;
    }
    const threshold = THRESHOLD_BY_SENSITIVITY[sensitivity];
    const handleMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity || event.acceleration;
      if (!acc) return;
      const magnitude = Math.sqrt(
        (acc.x ?? 0) ** 2 + (acc.y ?? 0) ** 2 + (acc.z ?? 0) ** 2
      );
      const now = Date.now();
      if (magnitude > threshold && now - lastShakeAtRef.current > 2500) {
        lastShakeAtRef.current = now;
        triggerCountdown();
      }
    };
    window.addEventListener('devicemotion', handleMotion);
    setMotionStatus(`Listening while this screen is open (${sensitivity} sensitivity)`);
    return () => {
      window.removeEventListener('devicemotion', handleMotion);
    };
  }, [shakeEnabled, sensitivity, triggerCountdown]);

  const handleToggleShake = async () => {
    if (shakeEnabled) {
      setShakeEnabled(false);
      setMotionStatus('Off by default');
      return;
    }
    if (!consentChecked) {
      setMotionStatus('Please confirm you understand foreground-only and false-trigger limits first.');
      return;
    }
    const dme = window.DeviceMotionEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof dme?.requestPermission === 'function') {
      try {
        const res = await dme.requestPermission();
        if (res !== 'granted') {
          setMotionStatus('Motion sensor permission was declined. Use the red Call 112 button directly.');
          return;
        }
      } catch {
        setMotionStatus('Unable to request motion permission on this device.');
        return;
      }
    }
    setShakeEnabled(true);
  };

  const handleSpeakGuidance = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setVoiceStatus('Voice playback is not supported on this browser.');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(
        'Emergency SOS. Stay calm and check your surroundings for safety. Tap the red Call 112 button to open your phone dialer. This app does not dispatch an ambulance automatically.'
      );
      utterance.rate = 0.95;
      utterance.onend = () => setVoiceStatus('Finished reading emergency guidance.');
      window.speechSynthesis.speak(utterance);
      setVoiceStatus('Reading emergency steps aloud…');
    } catch {
      setVoiceStatus('Unable to play voice guidance right now.');
    }
  };

  const handleToggleVoiceCommand = () => {
    if (voiceListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
      setVoiceListening(false);
      setVoiceStatus('Voice listener stopped.');
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };

    const RecognitionCtor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!RecognitionCtor) {
      setVoiceStatus('Speech recognition is unavailable in this browser. Use the red Call 112 button directly.');
      return;
    }

    try {
      const rec = new RecognitionCtor();
      rec.lang = 'en-IN';
      rec.interimResults = false;
      rec.onresult = (ev) => {
        const transcript = (ev.results?.[0]?.[0]?.transcript || '').toLowerCase().trim();
        setLastTranscript(transcript);
        if (transcript.includes('cancel') || transcript.includes('stop')) {
          clearCountdown();
          setVoiceStatus('Heard "cancel" — countdown cancelled.');
        } else if (transcript.includes('hospital')) {
          setVoiceStatus('Heard "hospital" — opening Nearby Hospitals.');
          onOpenHospitals();
        } else if (
          transcript.includes('112') ||
          transcript.includes('call') ||
          transcript.includes('emergency') ||
          transcript.includes('sos')
        ) {
          setVoiceStatus('Heard emergency command — starting 5-second dialer prompt (never auto-dials).');
          triggerCountdown();
        } else {
          setVoiceStatus(`Heard "${transcript}" — say "Call 112", "Hospitals", or "Cancel".`);
        }
      };
      rec.onerror = () => {
        setVoiceListening(false);
        setVoiceStatus('Microphone permission declined or speech unavailable.');
      };
      rec.onend = () => {
        setVoiceListening(false);
      };
      recognitionRef.current = rec;
      setVoiceListening(true);
      setVoiceStatus('Listening… Say "Call 112", "Hospitals", or "Cancel".');
      rec.start();
    } catch {
      setVoiceListening(false);
      setVoiceStatus('Could not start microphone voice commands.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-red-200 rounded-2xl overflow-hidden shadow-xs">
        {/* Realistic Ambulance Banner Image */}
        <div className="relative h-44 sm:h-52 w-full bg-[#152C37] overflow-hidden">
          <img
            src={AMBULANCE_BANNER_SRC}
            alt="Modern emergency medical ambulance parked outside a hospital entrance"
            className="w-full h-full object-cover object-center"
            referrerPolicy="no-referrer"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#0B1B24]/85 via-[#0B1B24]/30 to-transparent"
            aria-hidden="true"
          />
          <div className="absolute bottom-3 left-4 right-4 text-white flex items-end justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-red-200">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Emergency Assistance</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight font-display">
                Emergency SOS · 112
              </h1>
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-3.5">
          {/* Large Call 112 button */}
          <a
            href="tel:112"
            className="w-full min-h-[58px] rounded-2xl bg-[#DC2626] hover:bg-[#B91C1C] active:scale-[0.99] text-white font-extrabold text-lg inline-flex items-center justify-center gap-3 shadow-md shadow-red-600/20 transition"
          >
            <PhoneCall className="w-6 h-6" />
            <span>Call 112</span>
          </a>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <a
              href="tel:108"
              className="min-h-[46px] px-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-red-100 transition"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Call 108 (select states)</span>
            </a>
            <button
              type="button"
              onClick={onOpenHospitals}
              className="min-h-[46px] px-4 rounded-xl bg-[#EAF6FB] border border-[#CBE4EB] text-[#07585E] text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-[#DDF1F8] transition cursor-pointer"
            >
              <MapPin className="w-4 h-4" />
              <span>Nearby Hospitals</span>
            </button>
          </div>

          <p className="text-xs text-[#4C6771] leading-relaxed flex items-start gap-2 bg-[#F6FBFD] border border-[#D8EBF0] rounded-xl p-3">
            <Info className="w-4 h-4 text-[#008B89] shrink-0 mt-0.5" />
            <span>
              Tapping <strong>Call 112</strong> opens your phone dialer — this app never auto-dials
              and cannot dispatch an ambulance automatically. Outside India, call your local
              emergency number (e.g., 911, 999).
            </span>
          </p>
        </div>
      </div>

      {/* Countdown Alert Dialog Card */}
      {countdown !== null && (
        <div
          role="alertdialog"
          aria-live="assertive"
          className="bg-red-950 text-white rounded-2xl p-5 shadow-lg space-y-4 border border-red-400"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-red-200">
                {dialerPromptReady ? 'Ready to call' : 'Cancellable SOS countdown'}
              </div>
              <div className="text-2xl font-extrabold font-display mt-0.5">
                {dialerPromptReady
                  ? 'Tap Call 112 to open phone dialer'
                  : `Opening prompt in ${countdown}s`}
              </div>
            </div>
            <button
              type="button"
              onClick={clearCountdown}
              aria-label="Cancel SOS countdown"
              className="min-w-[44px] min-h-[44px] rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="w-full h-2.5 rounded-full bg-white/20 overflow-hidden">
            <div
              className="h-full bg-red-400 transition-all duration-700"
              style={{ width: `${((COUNTDOWN_SECONDS - countdown) / COUNTDOWN_SECONDS) * 100}%` }}
            />
          </div>

          <p className="text-xs text-red-100">
            For safety, browsers never auto-dial without your tap. Cancel if triggered by mistake.
          </p>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={clearCountdown}
              className="flex-1 min-h-[48px] rounded-xl bg-white text-[#152C37] font-bold text-sm hover:bg-red-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <a
              href="tel:112"
              className="flex-1 min-h-[48px] rounded-xl bg-red-500 hover:bg-red-400 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Open dialer (112)</span>
            </a>
          </div>
        </div>
      )}

      {/* Optional Voice Assistance */}
      <section className="bg-white border border-[#D4E8EE] rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-start gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-[#EAF6FB] flex items-center justify-center shrink-0">
            <Volume2 className="w-5 h-5 text-[#07585E]" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#152C37] font-display">
              Optional Voice Assistance
            </h2>
            <p className="text-xs text-[#4C6771] mt-0.5">
              Read emergency instructions aloud or use opt-in voice commands (&ldquo;Call 112&rdquo;, &ldquo;Hospitals&rdquo;, &ldquo;Cancel&rdquo;). Never records audio or auto-dials.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleSpeakGuidance}
            className="min-h-[46px] px-4 rounded-xl bg-[#EAF6FB] border border-[#CBE4EB] text-[#07585E] text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-[#DDF1F8] cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            <span>Read steps aloud</span>
          </button>

          <button
            type="button"
            onClick={handleToggleVoiceCommand}
            className={`min-h-[46px] px-4 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition ${
              voiceListening
                ? 'bg-[#DC2626] text-white'
                : 'bg-white border border-[#008B89]/40 text-[#07585E] hover:bg-[#DFF3F2]'
            }`}
          >
            {voiceListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span>{voiceListening ? 'Stop listening' : 'Listen for command'}</span>
          </button>
        </div>

        <p className="text-xs text-[#4C6771]">
          {voiceStatus}
          {lastTranscript && <span className="ml-1 font-semibold">(Last: &ldquo;{lastTranscript}&rdquo;)</span>}
        </p>
      </section>

      {/* Optional Shake-to-SOS */}
      <section className="bg-white border border-[#D4E8EE] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#EAF6FB] flex items-center justify-center shrink-0">
              <Vibrate className="w-5 h-5 text-[#07585E]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#152C37] font-display">
                Shake-to-SOS (optional opt-in)
              </h2>
              <p className="text-xs text-[#4C6771] mt-0.5">
                Off by default. Triggers a 5-second cancellable countdown before showing the 112 dialer prompt.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={shakeEnabled}
            onClick={handleToggleShake}
            className={`min-w-[54px] min-h-[34px] px-1 rounded-full transition flex items-center shrink-0 cursor-pointer ${
              shakeEnabled ? 'bg-[#008B89] justify-end' : 'bg-[#CBDCE2] justify-start'
            }`}
            aria-label="Toggle Shake-to-SOS"
          >
            <span className="w-6 h-6 rounded-full bg-white shadow-xs" />
          </button>
        </div>

        <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[#F6FBFD] border border-[#DCECEF] text-xs text-[#4C6771] cursor-pointer">
          <input
            type="checkbox"
            checked={consentChecked}
            onChange={(e) => setConsentChecked(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-[#008B89] shrink-0"
          />
          <span>
            I understand Shake-to-SOS only works while this screen is open in the foreground,
            depends on device motion permissions, may false-trigger when moving quickly, and never
            auto-dials or dispatches an ambulance.
          </span>
        </label>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#152C37]">Sensitivity</div>
          <div className="grid grid-cols-3 gap-2">
            {(['low', 'medium', 'high'] as Sensitivity[]).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setSensitivity(level)}
                className={`min-h-[44px] rounded-xl text-xs font-semibold capitalize border transition cursor-pointer ${
                  sensitivity === level
                    ? 'bg-[#008B89] text-white border-[#008B89]'
                    : 'bg-white text-[#152C37] border-[#CFE3E9] hover:bg-[#EAF6FB]'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#4C6771]">
          {shakeEnabled ? (
            <CheckCircle2 className="w-4 h-4 text-[#008B89] shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
          )}
          <span>{motionStatus}</span>
        </div>

        <button
          type="button"
          onClick={triggerCountdown}
          className="w-full min-h-[46px] rounded-xl border border-[#008B89] text-[#07585E] font-semibold text-sm hover:bg-[#EAF6FB] active:scale-[0.99] transition cursor-pointer"
        >
          Simulate Shake (test 5s countdown)
        </button>
      </section>

      <section className="bg-white border border-[#D4E8EE] rounded-2xl p-4 shadow-xs space-y-2.5">
        <h2 className="text-sm font-bold text-[#152C37]">Common emergency warning signs</h2>
        <ul className="space-y-1.5 text-xs text-[#4C6771] list-disc pl-4">
          <li>Trouble breathing, chest pain or pressure, or bluish lips/face.</li>
          <li>Sudden weakness, numbness, drooping face, confusion, or severe headache.</li>
          <li>Heavy uncontrolled bleeding, major burn, head/neck injury, or severe allergic swelling.</li>
        </ul>
        <button
          type="button"
          onClick={onOpenSkinCare}
          className="mt-2 min-h-[44px] px-3 rounded-xl text-xs font-semibold text-[#008B89] hover:bg-[#EAF6FB] transition cursor-pointer"
        >
          For minor scrapes instead? View Skin Care &amp; OTC Guide →
        </button>
      </section>
    </div>
  );
};
