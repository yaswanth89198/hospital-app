import React, { useEffect, useRef } from 'react';
import {
  Activity,
  Bone,
  BookOpen,
  Brain,
  ChevronRight,
  Droplets,
  Dumbbell,
  Ear,
  Eye,
  Footprints,
  Hand,
  HeartPulse,
  Layers,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Wind,
} from 'lucide-react';
import { ORGAN_ASSETS } from '../anatomy/assetManifest';
import {
  BODY_SYSTEMS_DETAIL_DATA,
  type BodySystemDetailId,
} from '../data/bodySystemsData';
import { HOME_BODY_PARTS, HOME_FULL_BODY_IMAGE } from '../data/homeBodyRegions';
import type { AppLocale, LocalizedStrings } from '../locales/strings';
import { TELUGU_TERM_PREVIEW } from '../locales/strings';

interface HomeScreenProps {
  strings: LocalizedStrings;
  locale: AppLocale;
  selectedPartId: string;
  onSelectPart: (partId: string) => void;
  onOpenOrgan: (organId: string) => void;
  onOpenSystem: (systemId: BodySystemDetailId) => void;
  onOpenScan: () => void;
  onOpenIndex: () => void;
  onOpenSkinCare: () => void;
}

interface DirectAnatomyCard {
  id: string;
  title: string;
  subtitle: string;
  imageSrc: string;
  imageAlt: string;
  fit: 'contain' | 'cover';
  Icon: React.FC<{ className?: string }>;
  onClick: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  strings,
  locale,
  selectedPartId,
  onSelectPart,
  onOpenOrgan,
  onOpenSystem,
  onOpenScan,
  onOpenIndex,
  onOpenSkinCare,
}) => {
  const cardsSectionRef = useRef<HTMLElement | null>(null);
  const bodySectionRef = useRef<HTMLElement | null>(null);
  const selectedPart =
    HOME_BODY_PARTS.find((p) => p.id === selectedPartId) || HOME_BODY_PARTS[0];

  const scrollToCards = () => {
    cardsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  useEffect(() => {
    if (!selectedPartId) {
      onSelectPart(HOME_BODY_PARTS[0].id);
    }
  }, [selectedPartId, onSelectPart]);

  // Helper builders so every card uses verified local assets & opens its detail view directly
  const organCard = (
    organId: string,
    title: string,
    subtitle: string,
    Icon: React.FC<{ className?: string }>
  ): DirectAnatomyCard => {
    const asset = ORGAN_ASSETS[organId]?.primary;
    return {
      id: `organ_${organId}`,
      title,
      subtitle,
      imageSrc: asset?.src ?? '',
      imageAlt: asset?.alt ?? title,
      fit: 'contain',
      Icon,
      onClick: () => onOpenOrgan(organId),
    };
  };

  const systemCard = (
    systemId: BodySystemDetailId,
    Icon: React.FC<{ className?: string }>
  ): DirectAnatomyCard => {
    const sys = BODY_SYSTEMS_DETAIL_DATA[systemId];
    return {
      id: `system_${systemId}`,
      title: sys.name,
      subtitle: sys.subtitle,
      imageSrc: sys.cardImage,
      imageAlt: sys.cardAlt,
      fit: sys.cardFit ?? 'cover',
      Icon,
      onClick: () => onOpenSystem(systemId),
    };
  };

  // All direct-access interactive Home cards: organs, dedicated systems & key body regions
  const directAnatomyCards: DirectAnatomyCard[] = [
    organCard('heart', 'Heart', 'Chambers, valves & coronary flow', HeartPulse),
    organCard('brain', 'Brain', 'Lobes, cutaway & brainstem', Brain),
    systemCard('muscular', Dumbbell),
    systemCard('skeletal', Bone),
    systemCard('nervous', Activity),
    systemCard('skin', Layers),
    organCard('lungs', 'Lungs', 'Lobes, bronchi & alveoli', Wind),
    organCard('liver', 'Liver', 'Lobes, ducts & gallbladder', Stethoscope),
    organCard('kidneys', 'Kidneys', 'Filtration, cortex & ureters', Droplets),
    organCard('stomach', 'Stomach', 'Acid digestion & mucosal folds', HeartPulse),
    organCard('pancreas', 'Pancreas', 'Enzymes, insulin & ducts', Sparkles),
    organCard('small_intestine', 'Small Intestine', 'Duodenum, jejunum & ileum', Activity),
    organCard('large_intestine', 'Large Intestine', 'Colon segments & water balance', Activity),
    systemCard('vessels', Droplets),
    systemCard('eyes', Eye),
    systemCard('ears', Ear),
    systemCard('hands', Hand),
    systemCard('feet', Footprints),
    systemCard('spine_joints', Bone),
    organCard('spleen', 'Spleen', 'Immune pulp & blood filter', ShieldCheck),
    organCard('bladder', 'Bladder', 'Detrusor wall & urine storage', Droplets),
    organCard('trachea', 'Trachea', 'Cartilage rings & bronchi', Wind),
    organCard('larynx', 'Larynx', 'Vocal folds & epiglottis', Wind),
    organCard('thyroid', 'Thyroid', 'Metabolism lobes & parathyroids', Sparkles),
  ];

  return (
    <div className="space-y-4">
      {/* Compact wide teal hero banner */}
      <section className="relative overflow-hidden rounded-2xl bg-[#008B89] shadow-sm min-h-[148px] sm:min-h-[190px] flex items-center">
        <img
          src="/src/assets/images/hero_educator_banner_1797673789449.jpg"
          alt="Medical educator holding a tablet next to a human skeleton teaching model"
          className="absolute inset-0 w-full h-full object-cover object-[72%_20%]"
          referrerPolicy="no-referrer"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#07585E]/95 via-[#008B89]/75 to-transparent"
          aria-hidden="true"
        />
        <div className="relative z-10 p-5 sm:p-7 max-w-[70%] sm:max-w-[56%] space-y-2.5">
          <h1 className="text-[21px] sm:text-[30px] font-extrabold text-white leading-[1.14] tracking-tight text-balance">
            {strings.discoverBody}
          </h1>
          <p className="hidden sm:block text-sm text-[#E4F7F6] leading-relaxed">
            Open the Heart, Brain, Muscular System, organs, bones, nerves, and sensory regions directly from any card below.
          </p>
          <button
            type="button"
            onClick={scrollToCards}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-white text-[#07585E] text-sm font-bold shadow-sm hover:bg-[#EAF6FB] active:scale-[0.98] transition cursor-pointer whitespace-nowrap"
          >
            <span>Explore Organs &amp; Systems</span>
            <ChevronRight className="w-4 h-4 text-[#008B89]" />
          </button>
        </div>
      </section>

      {/* Primary Scan & Problem Check entry card */}
      <button
        type="button"
        onClick={onOpenScan}
        className="w-full min-h-[60px] rounded-2xl bg-[#DFF3F2] border border-[#008B89]/25 px-3.5 sm:px-4 py-3 flex items-center justify-between gap-2.5 text-left hover:bg-[#D2EEEC] active:scale-[0.99] transition cursor-pointer"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-white text-[#008B89] flex items-center justify-center shadow-2xs shrink-0">
            <ScanLine className="w-5 h-5" strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <div className="text-[14px] sm:text-[15px] font-bold text-[#07585E] leading-snug truncate">
              {strings.scanCardTitle}
            </div>
            <div className="text-[11px] sm:text-xs text-[#4C6771] truncate">
              {strings.scanCardSubtitle}
            </div>
          </div>
        </div>
        <ChevronRight className="w-5 h-5 text-[#07585E] shrink-0" />
      </button>

      {/* Direct Interactive Image Cards — Home → Organ / System Detail (No intermediate Anatomy tab) */}
      <section
        ref={cardsSectionRef}
        aria-labelledby="anatomy-services-heading"
        className="scroll-mt-16"
      >
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div>
            <h2 id="anatomy-services-heading" className="text-[17px] sm:text-lg font-extrabold text-[#152C37]">
              Organs, Systems &amp; Body Regions
            </h2>
            <p className="text-xs text-[#4C6771] mt-0.5">
              Tap any card for direct interactive cutaways, close-up views, nerve supply, and blood supply.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenIndex}
            className="inline-flex items-center gap-1 min-h-[38px] px-2.5 rounded-lg text-xs font-semibold text-[#008B89] hover:bg-white/80 cursor-pointer whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Body Index</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
          {directAnatomyCards.map(({ id, title, subtitle, imageSrc, imageAlt, fit, Icon, onClick }) => {
            const teLabel = locale === 'te' ? TELUGU_TERM_PREVIEW[title] : undefined;
            return (
              <button
                key={id}
                type="button"
                onClick={onClick}
                className="group rounded-2xl bg-white border border-[#D2E8EE] shadow-2xs hover:shadow-md hover:border-[#008B89]/40 overflow-hidden text-left transition flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008B89]"
              >
                <div className="w-full aspect-[4/3] bg-[#F5FAFC] overflow-hidden border-b border-[#EEF5F8]">
                  <img
                    src={imageSrc}
                    alt={imageAlt}
                    loading="lazy"
                    className={`w-full h-full ${
                      fit === 'contain' ? 'object-contain bg-white' : 'object-cover'
                    } group-hover:scale-[1.03] transition-transform duration-200 select-none`}
                  />
                </div>
                <div className="p-2.5 sm:p-3 flex items-center justify-between gap-1.5 flex-1">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Icon className="w-3.5 h-3.5 text-[#008B89] shrink-0" />
                      <span className="text-[13px] sm:text-sm font-bold text-[#152C37] leading-tight truncate">
                        {title}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#4C6771] mt-0.5 truncate">
                      {teLabel ? teLabel : subtitle}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#6B858F] group-hover:text-[#008B89] shrink-0" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Full-length numbered body reference preserved on Home */}
      <section
        ref={bodySectionRef}
        aria-labelledby="home-body-guide-heading"
        className="rounded-2xl bg-white border border-[#D2E8EE] shadow-sm p-3.5 sm:p-5 scroll-mt-16"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 id="home-body-guide-heading" className="text-[17px] sm:text-lg font-extrabold text-[#152C37]">
              Interactive Human Body Guide
            </h2>
            <p className="text-xs text-[#4C6771] mt-0.5">
              Tap a number (1–19) on the body or choose from the list to view educational details alongside the image.
            </p>
          </div>
          <span className="text-[11px] font-semibold text-[#07585E] bg-[#DFF3F2] px-2.5 py-1 rounded-full">
            Educational Reference
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          {/* LEFT: Full-length realistic human body photo with small numbered markers */}
          <div className="md:col-span-5 flex flex-col items-center">
            <div className="relative w-full max-w-[340px] mx-auto aspect-[3/4] rounded-xl overflow-hidden bg-[#F5F7F8] border border-[#E2EEF2]">
              <img
                src={HOME_FULL_BODY_IMAGE.src}
                alt={HOME_FULL_BODY_IMAGE.alt}
                className="w-full h-full object-contain select-none"
                draggable={false}
              />

              {HOME_BODY_PARTS.map((part) => {
                const isSelected = part.id === selectedPart.id;
                return (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => onSelectPart(part.id)}
                    aria-label={`${part.number}. ${part.nameEn}`}
                    aria-pressed={isSelected}
                    title={`${part.number}. ${part.nameEn}`}
                    style={{ left: `${part.x}%`, top: `${part.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center w-[22px] h-[22px] sm:w-[24px] sm:h-[24px] rounded-full text-[10px] sm:text-[11px] font-bold leading-none transition-all cursor-pointer shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#07585E] focus-visible:ring-offset-1 ${
                      isSelected
                        ? 'bg-[#008B89] text-white ring-2 ring-white scale-115 z-20 shadow-md'
                        : 'bg-white/95 text-[#07585E] border border-[#008B89]/70 hover:bg-[#DFF3F2] hover:scale-110 z-10'
                    }`}
                  >
                    {part.number}
                  </button>
                );
              })}
            </div>
            <p className="text-[10.5px] text-[#5B7580] text-center mt-2">
              Front view anatomical orientation: Right side appears on viewer’s left; Left side on viewer’s right.
            </p>
          </div>

          {/* RIGHT: Same-page detail panel for selected numbered region */}
          <div className="md:col-span-7 space-y-3.5">
            <div className="rounded-2xl bg-[#F7FCFD] border border-[#D2E8EE] p-3.5 sm:p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-[#008B89] text-white text-sm font-extrabold shrink-0">
                    {selectedPart.number}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-base sm:text-lg font-extrabold text-[#152C37] leading-tight">
                      {locale === 'te' ? selectedPart.nameTe : selectedPart.nameEn}
                    </h3>
                    {locale === 'te' ? (
                      <div className="text-xs text-[#4C6771]">{selectedPart.nameEn}</div>
                    ) : (
                      <div className="text-xs text-[#4C6771]">{selectedPart.nameTe}</div>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-start">
                <div className="sm:col-span-5 aspect-[4/3] rounded-xl overflow-hidden bg-white border border-[#DCEBF0]">
                  <img
                    src={selectedPart.imageSrc}
                    alt={selectedPart.imageAlt}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                </div>
                <div className="sm:col-span-7 space-y-2.5">
                  <p className="text-[13px] text-[#223E48] leading-relaxed">
                    {selectedPart.summary}
                  </p>
                  <div>
                    <div className="text-[11px] font-bold uppercase tracking-wide text-[#07585E] mb-1">
                      Main Function
                    </div>
                    <p className="text-xs text-[#3F5A64] leading-relaxed">
                      {selectedPart.functionText}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-[#E1EFF3]">
                <div className="text-[11px] font-bold uppercase tracking-wide text-[#07585E] mb-1.5">
                  Key Structures
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  {selectedPart.keyStructures.map((item) => (
                    <li
                      key={item}
                      className="text-xs text-[#1D3943] bg-white border border-[#DCEBF0] rounded-lg px-2.5 py-1.5"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={onOpenScan}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-[#008B89] text-white text-xs font-bold hover:bg-[#007371] transition cursor-pointer"
                >
                  <ScanLine className="w-3.5 h-3.5" />
                  <span>Check in Scan</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenIndex}
                  className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-white border border-[#C6E0E7] text-[#07585E] text-xs font-bold hover:bg-[#EAF6FB] transition cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Search Body Index</span>
                </button>
              </div>
            </div>

            {/* Compact numbered region selector chips */}
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wide text-[#4C6771] mb-1.5">
                All Body Regions (1–19)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {HOME_BODY_PARTS.map((part) => {
                  const active = part.id === selectedPart.id;
                  return (
                    <button
                      key={part.id}
                      type="button"
                      onClick={() => onSelectPart(part.id)}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                        active
                          ? 'bg-[#008B89] text-white border-[#008B89]'
                          : 'bg-white text-[#23404B] border-[#D2E8EE] hover:border-[#008B89]/50 hover:bg-[#F2FAFB]'
                      }`}
                    >
                      <span className="font-bold">{part.number}.</span>
                      <span>{part.nameEn}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      <button
        type="button"
        onClick={onOpenSkinCare}
        className="w-full min-h-[50px] rounded-2xl bg-white border border-[#D2E8EE] px-4 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#F3FAFD] transition cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <ShieldCheck className="w-4.5 h-4.5 text-[#008B89] shrink-0" />
          <div className="min-w-0">
            <span className="text-[13px] font-bold text-[#152C37]">Skin Care &amp; OTC Guide</span>
            <span className="hidden sm:inline text-xs text-[#4C6771] ml-2">
              Everyday barrier care &amp; minor scrape hygiene
            </span>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-[#008B89] shrink-0" />
      </button>

      <p className="text-[11px] text-center text-[#4C6771] pt-1">
        {strings.eduNotice} · {strings.emergencyLine}
      </p>
    </div>
  );
};
