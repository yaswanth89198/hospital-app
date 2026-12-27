import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  ExternalLink,
  ImageOff,
  Languages,
  Loader2,
  Maximize2,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  CURATED_MEDICINE_PRODUCTS,
  getCuratedProductImageUrl,
  MED_UI_STRINGS,
  MEDICAL_CATEGORIES,
  MEDICAL_DEVICE_CATALOG,
  type CuratedMedicineProduct,
  type MedicalCategoryId,
  type MedicalDeviceItem,
  type MedicalLang,
} from '../../data/medicalCatalogData';
import {
  MedicineLabelScanner,
  type LiveMedicineSearchHit,
} from './MedicineLabelScanner';
import {
  ProductDetailModal,
  type DetailModalTarget,
} from './ProductDetailModal';

interface EnlargedPhotoState {
  url: string;
  title: string;
  subtitle?: string;
}

export const MedicinesReferenceHub: React.FC = () => {
  const [lang, setLang] = useState<MedicalLang>('en');
  const [selectedCategory, setSelectedCategory] = useState<MedicalCategoryId>('all');
  const [searchInput, setSearchInput] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [liveResults, setLiveResults] = useState<LiveMedicineSearchHit[]>([]);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [detailTarget, setDetailTarget] = useState<DetailModalTarget | null>(null);
  const [enlargedPhoto, setEnlargedPhoto] = useState<EnlargedPhotoState | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const t = MED_UI_STRINGS[lang];

  const runLiveSearch = async (query: string) => {
    const clean = query.trim();
    setActiveQuery(clean);
    if (clean.length < 2) {
      setLiveResults([]);
      setLiveError(null);
      return;
    }
    setLiveLoading(true);
    setLiveError(null);
    try {
      const resp = await fetch(
        `/api/medicines/search?q=${encodeURIComponent(clean)}&pageSize=8`
      );
      const data = (await resp.json()) as {
        results?: LiveMedicineSearchHit[];
        error?: string;
      };
      if (!resp.ok || data.error) {
        setLiveResults([]);
        setLiveError(data.error || 'Could not reach NIH DailyMed right now.');
      } else {
        setLiveResults(Array.isArray(data.results) ? data.results : []);
      }
    } catch {
      setLiveResults([]);
      setLiveError('Unable to reach official NIH DailyMed registry. Please retry.');
    } finally {
      setLiveLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runLiveSearch(searchInput);
  };

  const handleClear = () => {
    setSearchInput('');
    setActiveQuery('');
    setLiveResults([]);
    setLiveError(null);
  };

  const filteredCurated = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    return CURATED_MEDICINE_PRODUCTS.filter((p) => {
      if (selectedCategory !== 'all' && p.categoryId !== selectedCategory) return false;
      if (!q) return true;
      const hay = [
        p.displayName,
        p.displayNameTe,
        p.genericName,
        p.brandName,
        p.manufacturer,
        p.drugClass,
        p.clinicalUses,
        p.fluidCode || '',
        ...p.searchKeywords,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [selectedCategory, searchInput]);

  const filteredDevices = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    return MEDICAL_DEVICE_CATALOG.filter((d) => {
      if (selectedCategory !== 'all' && d.categoryId !== selectedCategory) return false;
      if (!q) return true;
      const hay = [
        d.nameEn,
        d.nameTe,
        d.capacityOrSize || '',
        d.deviceType,
        d.intendedUses,
        ...d.searchKeywords,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [selectedCategory, searchInput]);

  const markBroken = (url: string) => {
    setBrokenImages((prev) => ({ ...prev, [url]: true }));
  };

  const selectedCatMeta = MEDICAL_CATEGORIES.find((c) => c.id === selectedCategory);

  return (
    <div className="space-y-4">
      {/* Header + Language Toggle + Label Scanner */}
      <div className="rounded-2xl bg-white border border-[#D2E8EE] p-4 sm:p-5 space-y-3 shadow-2xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-extrabold text-[#152C37] tracking-tight">
              {t.heading}
            </h2>
            <p className="text-xs sm:text-sm text-[#4C6771] mt-0.5 max-w-2xl">
              {t.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* English / Telugu Language Switch */}
            <div
              className="inline-flex items-center rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] p-1"
              role="group"
              aria-label="Language switch"
            >
              <Languages className="w-3.5 h-3.5 text-[#008B89] ml-1.5 mr-1" />
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`min-h-[30px] px-2.5 rounded-lg text-xs font-bold cursor-pointer ${
                  lang === 'en' ? 'bg-[#008B89] text-white' : 'text-[#4C6771]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('te')}
                className={`min-h-[30px] px-2.5 rounded-lg text-xs font-bold cursor-pointer ${
                  lang === 'te' ? 'bg-[#008B89] text-white' : 'text-[#4C6771]'
                }`}
              >
                తెలుగు
              </button>
            </div>

            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="min-h-[38px] px-3.5 rounded-xl bg-[#008B89] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#07585E] cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-4 h-4" />
              <span>{t.scanLabelBtn}</span>
            </button>
          </div>
        </div>

        {/* Safety disclaimer */}
        <div className="rounded-xl bg-[#EAF6FB] border border-[#008B89]/25 px-3 py-2 text-xs text-[#152C37] flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-[#008B89] shrink-0 mt-0.5" />
          <span className="leading-relaxed">{t.safetyBanner}</span>
        </div>

        {/* Live Search Form */}
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#4C6771] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full min-h-[44px] pl-9 pr-9 rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] text-sm text-[#152C37] focus:outline-none focus:border-[#008B89]"
            />
            {searchInput && (
              <button
                type="button"
                onClick={handleClear}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#4C6771] hover:text-[#152C37] cursor-pointer"
                aria-label={t.clearBtn}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-xl bg-[#008B89] text-white text-xs sm:text-sm font-extrabold hover:bg-[#07585E] cursor-pointer whitespace-nowrap"
          >
            {t.searchBtn}
          </button>
        </form>

        {/* All Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`shrink-0 min-h-[34px] px-3 rounded-lg text-xs font-bold border cursor-pointer whitespace-nowrap transition-colors ${
              selectedCategory === 'all'
                ? 'bg-[#008B89] text-white border-[#008B89]'
                : 'bg-[#F3FAFD] text-[#152C37] border-[#D2E8EE] hover:bg-[#DFF3F2]'
            }`}
          >
            {t.allCategories}
          </button>
          {MEDICAL_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`shrink-0 min-h-[34px] px-3 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#008B89] text-white border-[#008B89]'
                    : 'bg-[#F3FAFD] text-[#152C37] border-[#D2E8EE] hover:bg-[#DFF3F2]'
                }`}
              >
                {lang === 'te' ? cat.shortTe : cat.shortEn}
              </button>
            );
          })}
        </div>

        {/* Active category full title + optional one-click live query */}
        {selectedCatMeta && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <p className="text-xs font-bold text-[#07585E]">
              {lang === 'te' ? selectedCatMeta.nameTe : selectedCatMeta.nameEn}
            </p>
            {selectedCatMeta.defaultSearchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput(selectedCatMeta.defaultSearchQuery || '');
                  void runLiveSearch(selectedCatMeta.defaultSearchQuery || '');
                }}
                className="text-xs font-bold text-[#008B89] underline underline-offset-2 cursor-pointer"
              >
                Search live NIH DailyMed for “{selectedCatMeta.defaultSearchQuery}”
              </button>
            )}
          </div>
        )}
      </div>

      {/* Live DailyMed API Search Results — Horizontal Rows */}
      {(liveLoading || liveError || activeQuery) && (
        <section className="rounded-2xl bg-white border border-[#D2E8EE] p-4 sm:p-5 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-[#152C37]">
              {t.liveResultsHeading}
              {activeQuery ? ` · “${activeQuery}”` : ''}
            </h3>
            {activeQuery && (
              <button
                type="button"
                onClick={handleClear}
                className="text-xs font-bold text-[#4C6771] hover:text-[#152C37] cursor-pointer"
              >
                {t.clearBtn}
              </button>
            )}
          </div>

          {liveLoading ? (
            <div className="flex items-center gap-2 text-sm text-[#07585E] py-4">
              <Loader2 className="w-4 h-4 animate-spin text-[#008B89]" />
              <span>{t.loadingLive}</span>
            </div>
          ) : liveError ? (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
              {liveError}
            </div>
          ) : liveResults.length === 0 ? (
            <p className="text-xs text-[#4C6771] py-2">{t.noMatches}</p>
          ) : (
            <div className="space-y-2.5">
              {liveResults.map((hit) => {
                const broken = !hit.primaryImageUrl || Boolean(brokenImages[hit.primaryImageUrl]);
                return (
                  <article
                    key={hit.setid}
                    className="rounded-xl border border-[#D2E8EE] bg-[#F8FCFE] hover:border-[#008B89] p-3.5 flex flex-col sm:flex-row items-stretch justify-between gap-3 transition-colors"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#008B89]">
                        NIH DailyMed · {hit.imageCount > 0 ? `${hit.imageCount} label photos` : 'Text label'}
                      </div>
                      <h4 className="text-sm font-extrabold text-[#152C37] leading-snug">
                        {hit.title}
                      </h4>
                      <p className="text-xs text-[#4C6771]">{hit.manufacturer}</p>
                      <button
                        type="button"
                        onClick={() =>
                          setDetailTarget({
                            kind: 'spl',
                            setid: hit.setid,
                            fallbackTitle: hit.title,
                            fallbackManufacturer: hit.manufacturer,
                          })
                        }
                        className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-[#008B89] hover:text-[#07585E] cursor-pointer"
                      >
                        <span>{t.viewDetails}</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="w-full sm:w-32 shrink-0 flex flex-col justify-center">
                      {!broken && hit.primaryImageUrl ? (
                        <button
                          type="button"
                          onClick={() =>
                            setEnlargedPhoto({
                              url: hit.primaryImageUrl!,
                              title: hit.title,
                              subtitle: `${hit.manufacturer} · NIH DailyMed`,
                            })
                          }
                          className="w-full h-24 rounded-lg bg-white border border-[#D2E8EE] hover:border-[#008B89] p-1 flex flex-col items-center justify-center cursor-zoom-in"
                          aria-label={`Enlarge ${hit.title} photo`}
                        >
                          <img
                            src={hit.primaryImageUrl}
                            alt={hit.title}
                            loading="lazy"
                            onError={() => markBroken(hit.primaryImageUrl!)}
                            className="max-h-16 max-w-full object-contain"
                          />
                          <span className="text-[9px] font-bold text-[#008B89] mt-1 inline-flex items-center gap-0.5">
                            <Maximize2 className="w-2.5 h-2.5" />
                            <span>Enlarge</span>
                          </span>
                        </button>
                      ) : (
                        <div className="w-full h-24 rounded-lg border border-dashed border-[#CBD5E1] bg-white px-2 flex flex-col items-center justify-center text-center gap-1 text-slate-400">
                          <ImageOff className="w-5 h-5" />
                          <span className="text-[10px] font-bold text-slate-600 leading-tight">
                            Exact product photo unavailable
                          </span>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Curated Verified Medicines, IV Fluids & Injections — Horizontal Rows */}
      {filteredCurated.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm sm:text-base font-extrabold text-[#152C37]">
              {selectedCategory === 'iv_fluids' ? t.ivFluidSpotlight : t.curatedHeading}
            </h3>
            <span className="text-[11px] font-semibold text-[#4C6771]">
              {filteredCurated.length} verified records · NIH DailyMed / FDA
            </span>
          </div>

          {selectedCategory === 'injections' && (
            <div className="rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-2.5 text-xs text-amber-950 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{t.injectionWarning}</span>
            </div>
          )}

          <div className="space-y-3">
            {filteredCurated.map((prod) => (
              <MedicineRow
                key={prod.id}
                product={prod}
                lang={lang}
                broken={brokenImages}
                onBroken={markBroken}
                onEnlarge={(url) =>
                  setEnlargedPhoto({
                    url,
                    title: lang === 'te' ? prod.displayNameTe : prod.displayName,
                    subtitle: `${prod.manufacturer} · ${prod.sourceName}`,
                  })
                }
                onOpen={() =>
                  setDetailTarget({
                    kind: 'spl',
                    setid: prod.setid,
                    curated: prod,
                  })
                }
              />
            ))}
          </div>
        </section>
      )}

      {/* Syringes & Medical Devices — Horizontal Rows */}
      {filteredDevices.length > 0 && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm sm:text-base font-extrabold text-[#152C37]">
              {selectedCategory === 'syringes' ? t.syringeComparison : t.devicesHeading}
            </h3>
            <span className="text-[11px] font-semibold text-[#4C6771]">
              {filteredDevices.length} device records
            </span>
          </div>

          <div className="space-y-3">
            {filteredDevices.map((dev) => (
              <DeviceRow
                key={dev.id}
                device={dev}
                lang={lang}
                broken={brokenImages}
                onBroken={markBroken}
                onEnlarge={(url) =>
                  setEnlargedPhoto({
                    url,
                    title: lang === 'te' ? dev.nameTe : dev.nameEn,
                    subtitle: dev.sourceName,
                  })
                }
                onOpen={() => setDetailTarget({ kind: 'device', device: dev })}
              />
            ))}
          </div>
        </section>
      )}

      {filteredCurated.length === 0 && filteredDevices.length === 0 && !activeQuery && (
        <div className="rounded-2xl bg-white border border-[#D2E8EE] p-6 text-center space-y-2">
          <p className="text-sm font-bold text-[#152C37]">{t.noMatches}</p>
          <button
            type="button"
            onClick={() => void runLiveSearch(searchInput || selectedCatMeta?.defaultSearchQuery || '')}
            className="min-h-[40px] px-4 rounded-xl bg-[#008B89] text-white text-xs font-bold cursor-pointer"
          >
            Search live NIH DailyMed registry
          </button>
        </div>
      )}

      {/* Dedicated Front/Back & Official Label Product Modal */}
      <ProductDetailModal
        target={detailTarget}
        lang={lang}
        onClose={() => setDetailTarget(null)}
      />

      {/* Tap-to-Enlarge Quick Photo Lightbox */}
      {enlargedPhoto && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={enlargedPhoto.title}
          onClick={() => setEnlargedPhoto(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-white border border-[#D2E8EE] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#F3FAFD] border-b border-[#D2E8EE] flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h4 className="text-sm font-extrabold text-[#152C37] truncate">
                  {enlargedPhoto.title}
                </h4>
                {enlargedPhoto.subtitle && (
                  <p className="text-[11px] text-[#4C6771] truncate">{enlargedPhoto.subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setEnlargedPhoto(null)}
                aria-label={t.close}
                className="min-w-[34px] min-h-[34px] rounded-lg bg-white border border-[#D2E8EE] text-[#152C37] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-white flex items-center justify-center max-h-[70vh] overflow-auto">
              <img
                src={enlargedPhoto.url}
                alt={enlargedPhoto.title}
                className="max-h-[60vh] max-w-full object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* Consent-Gated Medicine Label Scanner (OCR) Modal */}
      {scannerOpen && (
        <MedicineLabelScanner
          lang={lang}
          onClose={() => setScannerOpen(false)}
          onSelectMatch={(hit) => {
            setScannerOpen(false);
            setDetailTarget({
              kind: 'spl',
              setid: hit.setid,
              fallbackTitle: hit.title,
              fallbackManufacturer: hit.manufacturer,
            });
          }}
        />
      )}
    </div>
  );
};

const MedicineRow: React.FC<{
  product: CuratedMedicineProduct;
  lang: MedicalLang;
  broken: Record<string, boolean>;
  onBroken: (url: string) => void;
  onEnlarge: (url: string) => void;
  onOpen: () => void;
}> = ({ product, lang, broken, onBroken, onEnlarge, onOpen }) => {
  const imgUrl = getCuratedProductImageUrl(product);
  const showPlaceholder = !imgUrl || Boolean(broken[imgUrl]);

  return (
    <article className="rounded-2xl bg-white border border-[#D2E8EE] hover:border-[#008B89] p-4 shadow-2xs flex flex-col sm:flex-row items-stretch justify-between gap-4 transition-colors">
      {/* Left: Complete Medicine Information */}
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#008B89]">
            {product.drugClass}
          </span>
          {product.fluidCode && (
            <span className="px-2 py-0.5 rounded-md bg-[#008B89] text-white text-[10px] font-extrabold">
              {product.fluidCode}
            </span>
          )}
        </div>
        <h4 className="text-sm sm:text-base font-extrabold text-[#152C37] leading-snug">
          {lang === 'te' ? product.displayNameTe : product.displayName}
        </h4>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#4C6771]">
          <p>
            <strong className="text-[#152C37]">Generic:</strong> {product.genericName}
          </p>
          <p>
            <strong className="text-[#152C37]">Manufacturer:</strong> {product.manufacturer}
          </p>
        </div>
        <p className="text-xs text-[#4C6771] leading-relaxed">
          {product.composition || product.clinicalUses}
        </p>
        <div className="pt-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF5F8]">
          <span className="text-[11px] font-semibold text-[#4C6771]">
            {product.prescriptionRequired}
          </span>
          <button
            type="button"
            onClick={onOpen}
            className="text-xs font-extrabold text-[#008B89] hover:text-[#07585E] cursor-pointer"
          >
            Open Official Label →
          </button>
        </div>
      </div>

      {/* Right: Small Verified Product Photo (Tap to Enlarge) */}
      <div className="w-full sm:w-36 shrink-0 flex flex-col justify-center">
        {!showPlaceholder && imgUrl ? (
          <button
            type="button"
            onClick={() => onEnlarge(imgUrl)}
            className="w-full h-28 rounded-xl bg-white border border-[#D2E8EE] hover:border-[#008B89] p-1.5 flex flex-col items-center justify-center cursor-zoom-in transition-colors"
            aria-label={`Enlarge ${product.displayName} photo`}
          >
            <img
              src={imgUrl}
              alt={`${product.displayName} official packaging`}
              loading="lazy"
              onError={() => onBroken(imgUrl)}
              className="max-h-20 max-w-full object-contain"
            />
            <span className="text-[10px] font-bold text-[#008B89] mt-1 inline-flex items-center gap-1">
              <Maximize2 className="w-2.5 h-2.5" />
              <span>Tap to enlarge</span>
            </span>
          </button>
        ) : (
          <div className="w-full h-28 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-2.5 flex flex-col items-center justify-center text-center gap-1 text-slate-400">
            <ImageOff className="w-5 h-5" />
            <p className="text-[10px] font-bold text-slate-600 leading-tight">
              Exact product photo unavailable
            </p>
          </div>
        )}
      </div>
    </article>
  );
};

const DeviceRow: React.FC<{
  device: MedicalDeviceItem;
  lang: MedicalLang;
  broken: Record<string, boolean>;
  onBroken: (url: string) => void;
  onEnlarge: (url: string) => void;
  onOpen: () => void;
}> = ({ device, lang, broken, onBroken, onEnlarge, onOpen }) => {
  const imgUrl = device.imageUrl;
  const showPlaceholder = !imgUrl || Boolean(broken[imgUrl]);

  return (
    <article className="rounded-2xl bg-white border border-[#D2E8EE] hover:border-[#008B89] p-4 shadow-2xs flex flex-col sm:flex-row items-stretch justify-between gap-4 transition-colors">
      {/* Left: Device Details */}
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#008B89]">
            {device.reusability}
          </span>
          {device.capacityOrSize && (
            <span className="px-2 py-0.5 rounded-md bg-[#152C37] text-white text-[10px] font-extrabold">
              {device.capacityOrSize}
            </span>
          )}
        </div>
        <h4 className="text-sm sm:text-base font-extrabold text-[#152C37] leading-snug">
          {lang === 'te' ? device.nameTe : device.nameEn}
        </h4>
        <p className="text-xs text-[#4C6771] leading-relaxed">{device.intendedUses}</p>
        <div className="pt-1.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF5F8]">
          <span className="text-[11px] font-semibold text-[#4C6771]">
            {device.sterilityStatus}
          </span>
          <button
            type="button"
            onClick={onOpen}
            className="text-xs font-extrabold text-[#008B89] hover:text-[#07585E] cursor-pointer"
          >
            Device Details →
          </button>
        </div>
      </div>

      {/* Right: Small Verified Photo (Tap to Enlarge) */}
      <div className="w-full sm:w-36 shrink-0 flex flex-col justify-center">
        {!showPlaceholder && imgUrl ? (
          <button
            type="button"
            onClick={() => onEnlarge(imgUrl)}
            className="w-full h-28 rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] hover:border-[#008B89] p-1.5 flex flex-col items-center justify-center cursor-zoom-in transition-colors"
            aria-label={`Enlarge ${device.nameEn} photo`}
          >
            <img
              src={imgUrl}
              alt={device.nameEn}
              loading="lazy"
              onError={() => onBroken(imgUrl)}
              className="max-h-20 max-w-full object-contain rounded"
            />
            <span className="text-[10px] font-bold text-[#008B89] mt-1 inline-flex items-center gap-1">
              <Maximize2 className="w-2.5 h-2.5" />
              <span>Tap to enlarge</span>
            </span>
          </button>
        ) : (
          <div className="w-full h-28 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-2.5 flex flex-col items-center justify-center text-center gap-1 text-slate-500">
            <ImageOff className="w-5 h-5 text-slate-400" />
            <p className="text-[10px] font-bold text-slate-600 leading-tight">
              Exact product photo unavailable
            </p>
          </div>
        )}
      </div>
    </article>
  );
};
