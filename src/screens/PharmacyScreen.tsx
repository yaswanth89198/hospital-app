import React, { useState } from 'react';
import {
  Activity,
  Barcode,
  BookOpen,
  ClipboardList,
  MapPin,
  Mic,
  Phone,
  Pill,
  Scale,
  Search,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import pharmacyHeroImg from '../assets/images/pharmacy_interior_hero_1798204954823.jpg';
import type { LocalizedStrings } from '../locales/strings';
import type { NearbyPharmacyPlace, PharmacyMedicineRecord } from '../services/pharmacyTypes';
import { PharmacyCatalogAndCompare } from '../components/pharmacy/PharmacyCatalogAndCompare';
import { NearbyPharmaciesPanel } from '../components/pharmacy/NearbyPharmaciesPanel';
import { BodySystemMedicineLibrary } from '../components/pharmacy/BodySystemMedicineLibrary';
import { PharmacyOrdersAndContact } from '../components/pharmacy/PharmacyOrdersAndContact';

type PharmacySection = 'catalog' | 'compare' | 'nearby' | 'systems' | 'orders' | 'emergency';

interface PharmacyScreenProps {
  strings: LocalizedStrings;
  initialSearchQuery?: string;
  onOpenPrescriptionScanner: () => void;
  onOpenCareGuide: (regionId?: string) => void;
  onExploreBodySystem: (
    regionId: string,
    preferredLayer: 'bones' | 'muscles' | 'nerves' | 'skin' | 'organs' | 'vessels'
  ) => void;
  onOpenSos: () => void;
}

export const PharmacyScreen: React.FC<PharmacyScreenProps> = ({
  strings,
  initialSearchQuery = '',
  onOpenPrescriptionScanner,
  onOpenCareGuide,
  onExploreBodySystem,
  onOpenSos,
}) => {
  const [section, setSection] = useState<PharmacySection>('catalog');
  const [heroSearch, setHeroSearch] = useState(initialSearchQuery);
  const [catalogQuery, setCatalogQuery] = useState(initialSearchQuery);
  const [selectedPharmacy, setSelectedPharmacy] = useState<NearbyPharmacyPlace | null>(null);
  const [draftMedicine, setDraftMedicine] = useState<PharmacyMedicineRecord | null>(null);

  React.useEffect(() => {
    if (initialSearchQuery && initialSearchQuery.trim()) {
      const clean = initialSearchQuery.trim();
      setHeroSearch(clean);
      setCatalogQuery(clean);
      setSection('catalog');
    }
  }, [initialSearchQuery]);

  const jumpToCatalogSearch = () => {
    setCatalogQuery(heroSearch.trim());
    setSection('catalog');
  };

  const quickActions: {
    id: string;
    label: string;
    sub: string;
    Icon: React.FC<{ className?: string }>;
    onClick: () => void;
    tone?: 'default' | 'teal' | 'rose';
  }[] = [
    {
      id: 'upload_rx',
      label: strings.pharmacyUploadRx,
      sub: 'Extract & verify exact meds',
      Icon: Upload,
      onClick: onOpenPrescriptionScanner,
      tone: 'teal',
    },
    {
      id: 'browse',
      label: strings.pharmacyBrowseCatalog,
      sub: '17 categories + import',
      Icon: Pill,
      onClick: () => setSection('catalog'),
    },
    {
      id: 'compare',
      label: strings.pharmacyComparePrices,
      sub: 'Like-for-like + NPPA',
      Icon: Scale,
      onClick: () => setSection('compare'),
    },
    {
      id: 'nearby',
      label: strings.pharmacyNearby,
      sub: 'Retail, hospital & Jan Aushadhi',
      Icon: MapPin,
      onClick: () => setSection('nearby'),
    },
    {
      id: 'pharmacist',
      label: strings.pharmacyContactPharmacist,
      sub: 'Availability & Rx review',
      Icon: Phone,
      onClick: () => setSection('orders'),
    },
    {
      id: 'orders',
      label: strings.pharmacyOrders,
      sub: 'Saved inquiry drafts',
      Icon: ClipboardList,
      onClick: () => setSection('orders'),
    },
    {
      id: 'systems',
      label: 'Body System Library',
      sub: '12 educational systems',
      Icon: Activity,
      onClick: () => setSection('systems'),
    },
    {
      id: 'emergency',
      label: strings.pharmacyEmergencyAssist,
      sub: '24-hour & 112 SOS',
      Icon: ShieldAlert,
      onClick: () => setSection('emergency'),
      tone: 'rose',
    },
  ];

  const sectionTabs: { id: PharmacySection; label: string }[] = [
    { id: 'catalog', label: 'Medicine Catalog' },
    { id: 'compare', label: 'Price Comparison' },
    { id: 'nearby', label: 'Nearby Pharmacies' },
    { id: 'systems', label: 'Body Systems' },
    { id: 'orders', label: 'Pharmacist & Orders' },
    { id: 'emergency', label: 'Emergency Assist' },
  ];

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-5 pt-3 pb-24 space-y-4">
      {/* Bright Modern Pharmacy Interior Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-[#D2E8EE] bg-white shadow-sm">
        <div className="relative h-56 sm:h-64 w-full">
          <img
            src={pharmacyHeroImg}
            alt="Bright modern clinical pharmacy interior"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#063A40]/88 via-[#07585E]/72 to-[#07585E]/25" />
          <div className="absolute inset-0 p-5 sm:p-7 flex flex-col justify-between text-white max-w-2xl">
            <div className="space-y-1.5">
              <p className="text-[11px] uppercase tracking-wider font-bold text-[#B9ECE8]">
                {strings.appName} · Verified Information First
              </p>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight">
                {strings.pharmacyTitle}
              </h1>
              <p className="text-xs sm:text-sm text-[#E4F7F6] leading-relaxed">
                {strings.pharmacySubtitle}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#4C6771] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={heroSearch}
                  onChange={(e) => setHeroSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') jumpToCatalogSearch();
                  }}
                  placeholder={strings.pharmacySearchPlaceholder}
                  aria-label={strings.pharmacySearchPlaceholder}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white text-[#152C37] text-xs sm:text-sm shadow-sm focus:outline-none focus:ring-2 focus:ring-[#3ED0C7]"
                />
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={jumpToCatalogSearch}
                  className="px-4 py-2.5 rounded-xl bg-[#00A8A3] hover:bg-[#008B89] text-white text-xs sm:text-sm font-bold shadow-sm cursor-pointer"
                >
                  Search
                </button>
                <button
                  type="button"
                  onClick={() => setSection('catalog')}
                  title={strings.pharmacyVoiceSearch}
                  aria-label={strings.pharmacyVoiceSearch}
                  className="p-2.5 rounded-xl bg-white/95 text-[#07585E] hover:bg-white cursor-pointer"
                >
                  <Mic className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSection('catalog')}
                  title={strings.pharmacyBarcodeSearch}
                  aria-label={strings.pharmacyBarcodeSearch}
                  className="p-2.5 rounded-xl bg-white/95 text-[#07585E] hover:bg-white cursor-pointer"
                >
                  <Barcode className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Preserved Care Guide & Honest Live Status Bar */}
        <div className="px-4 sm:px-6 py-2.5 bg-[#F5FCFB] border-t border-[#D9ECEF] flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[#3C5863]">
            Live pharmacy checkout and commercial pricing APIs are <strong>not connected</strong> — educational references, official lookup links, and dataset import are ready.
          </span>
          <button
            type="button"
            onClick={() => onOpenCareGuide()}
            className="inline-flex items-center gap-1.5 font-bold text-[#008B89] hover:text-[#07585E] cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            {strings.pharmacyOpenCareGuide}
          </button>
        </div>
      </section>

      {/* Quick Action Grid */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {quickActions.map(({ id, label, sub, Icon, onClick, tone }) => (
          <button
            key={id}
            type="button"
            onClick={onClick}
            className={`text-left rounded-2xl border p-3.5 transition-all cursor-pointer flex flex-col gap-1.5 ${
              tone === 'teal'
                ? 'bg-[#008B89] border-[#008B89] text-white hover:bg-[#07585E]'
                : tone === 'rose'
                  ? 'bg-rose-50 border-rose-200 text-rose-950 hover:bg-rose-100'
                  : 'bg-white border-[#D2E8EE] text-[#152C37] hover:border-[#008B89] hover:bg-[#F7FCFC]'
            }`}
          >
            <Icon
              className={`w-5 h-5 ${
                tone === 'teal' ? 'text-white' : tone === 'rose' ? 'text-rose-700' : 'text-[#008B89]'
              }`}
            />
            <span className="text-xs font-bold leading-snug">{label}</span>
            <span
              className={`text-[10.5px] leading-tight ${
                tone === 'teal' ? 'text-[#DCF6F5]' : tone === 'rose' ? 'text-rose-800' : 'text-[#55747F]'
              }`}
            >
              {sub}
            </span>
          </button>
        ))}
      </section>

      {/* Section Switcher */}
      <div className="flex flex-wrap gap-2 border-b border-[#D2E8EE] pb-2">
        {sectionTabs.map((t) => {
          const active = section === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSection(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#152C37] text-white'
                  : 'bg-white border border-[#D2E8EE] text-[#3C5863] hover:bg-[#F2FAFA]'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Active Section Content */}
      {(section === 'catalog' || section === 'compare') && (
        <PharmacyCatalogAndCompare
          key={`${section}-${catalogQuery}`}
          initialView={section === 'compare' ? 'compare' : 'catalog'}
          externalSearchQuery={catalogQuery}
          onStartInquiry={(med) => {
            setDraftMedicine(med);
            setSection('orders');
          }}
        />
      )}

      {section === 'nearby' && (
        <NearbyPharmaciesPanel
          onSelectForInquiry={(place) => {
            setSelectedPharmacy(place);
            setSection('orders');
          }}
        />
      )}

      {section === 'systems' && (
        <BodySystemMedicineLibrary
          onExploreBodySystem={onExploreBodySystem}
          onOpenCareGuide={onOpenCareGuide}
        />
      )}

      {section === 'orders' && (
        <PharmacyOrdersAndContact
          selectedPharmacy={selectedPharmacy}
          draftMedicine={draftMedicine}
          onOpenPrescriptionScanner={onOpenPrescriptionScanner}
          onOpenSos={onOpenSos}
          onClearDraftContext={() => setDraftMedicine(null)}
        />
      )}

      {section === 'emergency' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-rose-950 flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-700" />
                Urgent Emergency Care Comes First
              </h2>
              <p className="text-xs text-rose-900">
                If someone has chest pain, difficulty breathing, severe bleeding, stroke symptoms, or severe allergic swelling, do NOT wait for a pharmacy — call 112 immediately.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 shrink-0">
              <a
                href="tel:112"
                className="px-4 py-2.5 rounded-xl bg-rose-700 text-white text-xs font-bold hover:bg-rose-800 inline-flex items-center gap-1.5"
              >
                <Phone className="w-4 h-4" /> Call 112
              </a>
              <button
                type="button"
                onClick={onOpenSos}
                className="px-4 py-2.5 rounded-xl bg-white border border-rose-300 text-rose-900 text-xs font-bold hover:bg-rose-100 cursor-pointer"
              >
                Open Emergency SOS
              </button>
            </div>
          </div>

          <NearbyPharmaciesPanel
            compactEmergencyMode
            onSelectForInquiry={(place) => {
              setSelectedPharmacy(place);
              setSection('orders');
            }}
          />
        </div>
      )}
    </div>
  );
};
