import React from 'react';
import { Globe } from 'lucide-react';
import type { AppLocale } from '../locales/strings';

export const QUICK_LOCALES: { code: AppLocale; label: string; nativeLabel: string }[] = [
  { code: 'en', label: 'EN', nativeLabel: 'English' },
  { code: 'te', label: 'TE', nativeLabel: 'తెలుగు' },
  { code: 'hi', label: 'HI', nativeLabel: 'हिन्दी' },
  { code: 'ta', label: 'TA', nativeLabel: 'தமிழ்' },
  { code: 'kn', label: 'KN', nativeLabel: 'ಕನ್ನಡ' },
  { code: 'ml', label: 'ML', nativeLabel: 'മലയാളം' },
];

interface LanguageSwitcherProps {
  locale: AppLocale;
  onChange: (next: AppLocale) => void;
  compact?: boolean;
  ariaLabel?: string;
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  locale,
  onChange,
  compact = false,
  ariaLabel = 'Select language',
}) => {
  const isQuick = QUICK_LOCALES.some((l) => l.code === locale);
  const selectValue: AppLocale = isQuick ? locale : 'en';

  return (
    <label
      className={`inline-flex items-center gap-1 rounded-xl bg-white/90 border border-[#D2E8EE] text-[#07585E] hover:border-[#008B89] transition shrink-0 cursor-pointer ${
        compact ? 'h-9 px-1.5 text-[11px]' : 'min-h-[38px] px-2.5 text-xs'
      }`}
    >
      <Globe className={`${compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} text-[#008B89] shrink-0`} />
      <select
        value={isQuick ? locale : selectValue}
        onChange={(e) => onChange(e.target.value as AppLocale)}
        aria-label={ariaLabel}
        className="bg-transparent font-bold text-[#152C37] focus:outline-none cursor-pointer pr-0.5 max-w-[82px]"
      >
        {QUICK_LOCALES.map((opt) => (
          <option key={opt.code} value={opt.code}>
            {compact ? opt.nativeLabel : `${opt.nativeLabel} (${opt.label})`}
          </option>
        ))}
      </select>
    </label>
  );
};
