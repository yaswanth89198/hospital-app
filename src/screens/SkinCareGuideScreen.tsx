import React from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
  ScanLine,
  PhoneCall,
  BookOpen,
} from 'lucide-react';
import { SKIN_CARE_SECTIONS, SKIN_SOURCES } from '../services/skinCareData';

interface SkinCareGuideScreenProps {
  regionId?: string;
  onOpenScan: () => void;
  onOpenSos: () => void;
}

export const SkinCareGuideScreen: React.FC<SkinCareGuideScreenProps> = ({
  regionId,
  onOpenScan,
  onOpenSos,
}) => {
  return (
    <div className="space-y-4">
      <div className="bg-white border border-[#D4E8EE] rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#EAF6FB] border border-[#CFE3E9] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6 text-[#008B89]" />
          </div>
          <div className="min-w-0">
            <h1 className="text-[22px] font-bold text-[#152C37] font-display leading-tight">
              Skin Care &amp; OTC Guide
            </h1>
            <p className="text-sm text-[#4C6771] mt-0.5">
              General barrier care, minor superficial scrape hygiene, and non-prescription categories.
              {regionId ? ' Opened from your anatomy view.' : ''}
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2.5 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>
            Educational use only. Not a prescription, dosing instruction, or medical diagnosis. Always ask a pharmacist or doctor before using medicated creams or tablets.
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenScan}
            className="min-h-[44px] px-4 rounded-xl bg-[#008B89] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#07585E] transition cursor-pointer"
          >
            <ScanLine className="w-4 h-4" />
            Check symptoms on Scan
          </button>
          <button
            type="button"
            onClick={onOpenSos}
            className="min-h-[44px] px-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-semibold inline-flex items-center gap-2 hover:bg-red-100 transition cursor-pointer"
          >
            <PhoneCall className="w-4 h-4" />
            Emergency SOS (112)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {SKIN_CARE_SECTIONS.map((section) => {
          const isRedFlag = section.category === 'red_flags';
          return (
            <section
              key={section.id}
              className={`rounded-2xl p-4 shadow-xs border space-y-2.5 ${
                isRedFlag
                  ? 'bg-red-50/70 border-red-200'
                  : 'bg-white border-[#D4E8EE]'
              }`}
            >
              <div className="flex items-start gap-2">
                {isRedFlag ? (
                  <AlertTriangle className="w-4.5 h-4.5 text-red-700 shrink-0 mt-0.5" />
                ) : (
                  <BookOpen className="w-4.5 h-4.5 text-[#008B89] shrink-0 mt-0.5" />
                )}
                <h2 className="text-base font-bold text-[#152C37] font-display leading-snug">
                  {section.title}
                </h2>
              </div>
              <p className="text-xs text-[#4C6771] leading-relaxed">{section.summary}</p>
              <ul className="space-y-1.5 text-xs text-[#152C37] leading-relaxed list-disc pl-4">
                {section.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <section className="bg-white border border-[#D4E8EE] rounded-2xl p-4 shadow-xs space-y-2.5">
        <h2 className="text-sm font-bold text-[#152C37]">Authoritative public health references</h2>
        <div className="space-y-2">
          {SKIN_SOURCES.map((source) => (
            <a
              key={source.url}
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-[#F6FBFD] border border-[#DCECEF] hover:bg-[#EAF6FB] transition"
            >
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#07585E] truncate">{source.title}</div>
                <div className="text-xs text-[#4C6771]">{source.org}</div>
              </div>
              <ExternalLink className="w-4 h-4 text-[#008B89] shrink-0" />
            </a>
          ))}
        </div>
      </section>
    </div>
  );
};
