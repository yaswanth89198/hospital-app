import React from 'react';
import { Accessibility, Volume2 } from 'lucide-react';
import type { AppSettings, FontScale } from '../../services/settingsStore';

interface PatientAssistanceSettingsPanelProps {
  settings: AppSettings;
  onUpdateSettings: React.Dispatch<React.SetStateAction<AppSettings>>;
}

const SCALE_CHOICES: Array<{ id: FontScale; label: string }> = [
  { id: 'md', label: 'Standard' },
  { id: 'lg', label: 'Large' },
  { id: 'xl', label: 'Extra Large' },
];

export const PatientAssistanceSettingsPanel: React.FC<PatientAssistanceSettingsPanelProps> = ({
  settings,
  onUpdateSettings,
}) => {
  const ap = settings.appearance;

  const speakPreview = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const msg = new SpeechSynthesisUtterance(
      'Patient Assistance Mode is active. Use large buttons and clear text to navigate AnatoScan AI.'
    );
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(msg);
  };

  return (
    <section className="rounded-2xl bg-white border border-[#CFE4EC] p-4 sm:p-5 space-y-3.5 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-sm sm:text-base font-extrabold text-[#152C37] flex items-center gap-2">
            <Accessibility className="w-5 h-5 text-[#008B89]" />
            <span>Patient Assistance Mode</span>
          </h2>
          <p className="text-xs text-[#4C6771] mt-0.5">
            Helpful presets for elderly patients, rural caregivers, and people with visual or mobility needs.
          </p>
        </div>
      </div>

      {/* Text Size Quick Toggle */}
      <div className="space-y-1.5">
        <div className="text-xs font-bold text-[#152C37]">Reading Text Size</div>
        <div className="grid grid-cols-3 gap-2">
          {SCALE_CHOICES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() =>
                onUpdateSettings((p) => ({
                  ...p,
                  appearance: { ...p.appearance, fontScale: c.id },
                }))
              }
              className={`min-h-[42px] rounded-xl border text-xs font-bold cursor-pointer ${
                ap.fontScale === c.id
                  ? 'bg-[#008B89] border-[#008B89] text-white'
                  : 'bg-[#F3FAFD] border-[#D2E8EE] text-[#152C37]'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Toggle Switches */}
      <div className="divide-y divide-[#EEF5F8] text-xs">
        {[
          {
            key: 'largeButtons' as const,
            label: 'Larger touch buttons',
            desc: 'Increases button tap comfort on phones and tablets.',
            value: Boolean(ap.largeButtons),
          },
          {
            key: 'highContrast' as const,
            label: 'High-contrast mode',
            desc: 'Stronger borders and darker ink for outdoor sunlight or low vision.',
            value: Boolean(ap.highContrast),
          },
          {
            key: 'simpleLanguage' as const,
            label: 'Simple-language guidance',
            desc: 'Prefer shorter, plain-word cues across patient assistance tools.',
            value: Boolean(ap.simpleLanguage),
          },
          {
            key: 'voiceReadAloud' as const,
            label: 'Voice read-aloud helper',
            desc: 'Enable quick spoken read-aloud helpers where supported by browser.',
            value: Boolean(ap.voiceReadAloud),
          },
        ].map((item) => (
          <div key={item.key} className="flex items-start justify-between gap-3 py-2.5">
            <div>
              <div className="font-bold text-[#152C37]">{item.label}</div>
              <p className="text-[11px] text-[#4C6771]">{item.desc}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={item.value}
              aria-label={item.label}
              onClick={() =>
                onUpdateSettings((p) => ({
                  ...p,
                  appearance: { ...p.appearance, [item.key]: !p.appearance[item.key] },
                }))
              }
              className={`min-w-[48px] min-h-[28px] px-1 rounded-full transition flex items-center shrink-0 cursor-pointer ${
                item.value ? 'bg-[#008B89] justify-end' : 'bg-[#CBDCE2] justify-start'
              }`}
            >
              <span className="w-4.5 h-4.5 rounded-full bg-white shadow-xs" />
            </button>
          </div>
        ))}
      </div>

      {/* Wheelchair / Mobility Preference Note */}
      <label className="block space-y-1 text-xs">
        <span className="font-bold text-[#152C37]">Wheelchair / mobility preference note (shown in Visit Planner)</span>
        <input
          type="text"
          value={ap.mobilityNote || ''}
          onChange={(e) =>
            onUpdateSettings((p) => ({
              ...p,
              appearance: { ...p.appearance, mobilityNote: e.target.value },
            }))
          }
          placeholder="e.g., Needs wheelchair ramp, ground-floor lift, or caretaker seating"
          className="w-full min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-[#152C37]"
        />
      </label>

      <button
        type="button"
        onClick={speakPreview}
        className="min-h-[40px] px-3.5 rounded-xl bg-[#EAF6FB] border border-[#CFE4EC] text-[#07585E] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
      >
        <Volume2 className="w-4 h-4" />
        <span>Test Voice Read-Aloud</span>
      </button>
    </section>
  );
};
