import React from 'react';
import { ArrowRight, BookOpen, ShieldCheck } from 'lucide-react';
import { BODY_SYSTEM_MEDICINE_LIBRARY } from '../../services/pharmacyTypes';

interface BodySystemMedicineLibraryProps {
  onExploreBodySystem: (regionId: string, preferredLayer: 'bones' | 'muscles' | 'nerves' | 'skin' | 'organs' | 'vessels') => void;
  onOpenCareGuide: (regionId?: string) => void;
}

export const BodySystemMedicineLibrary: React.FC<BodySystemMedicineLibraryProps> = ({
  onExploreBodySystem,
  onOpenCareGuide,
}) => {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#BFE6E3] bg-[#F2FBF9] p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#008B89] shrink-0 mt-0.5" />
        <div className="text-xs text-[#25454F] space-y-1">
          <p className="font-bold text-[#152C37]">Educational Body-System Medicine Library</p>
          <p>
            Selecting a body system never recommends a medicine or dose from symptoms or photos. Use these clinically reviewed categories to understand formulations discussed by doctors and jump directly into the Human Body Explorer.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {BODY_SYSTEM_MEDICINE_LIBRARY.map((entry) => (
          <article
            key={entry.id}
            className="rounded-2xl border border-[#D2E8EE] bg-white p-4 flex flex-col gap-2 shadow-xs"
          >
            <h4 className="text-sm font-bold text-[#152C37]">{entry.label}</h4>
            <p className="text-xs text-[#3C5863] leading-relaxed">{entry.educationalSummary}</p>
            <p className="text-[11px] text-[#07585E] bg-[#EAF8F7] px-2.5 py-1.5 rounded-lg">
              <strong>Common forms:</strong> {entry.commonFormulationsNote}
            </p>
            <p className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 px-2.5 py-1.5 rounded-lg">
              {entry.safetyBoundary}
            </p>
            <div className="mt-auto pt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  onExploreBodySystem(
                    entry.regionId,
                    (['bones', 'muscles', 'nerves', 'skin', 'organs', 'vessels'].includes(entry.preferredLayer)
                      ? entry.preferredLayer
                      : 'organs')
                  )
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#008B89] text-white text-[11px] font-semibold hover:bg-[#07585E] cursor-pointer"
              >
                Explore Anatomy <ArrowRight className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onOpenCareGuide(entry.regionId)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#C6DEE6] text-[#152C37] text-[11px] font-semibold hover:bg-[#F3FAFA] cursor-pointer"
              >
                <BookOpen className="w-3 h-3 text-[#008B89]" /> Care Guide
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
