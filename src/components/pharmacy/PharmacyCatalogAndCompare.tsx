import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Barcode,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Database,
  ExternalLink,
  FileUp,
  ImageOff,
  Loader2,
  Lock,
  Mic,
  MicOff,
  Scale,
  Search,
  ShieldAlert,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import {
  MEDICINE_CATEGORIES,
  OFFICIAL_PHARMACY_SOURCES,
  UNAVAILABLE_PRICE_COPY,
  type MedicineCategoryId,
  type PharmacyDataImportLog,
  type PharmacyMedicineRecord,
  type VerifiedSellerOffer,
} from '../../services/pharmacyTypes';
import {
  addToInquiryCart,
  compareLikeForLikeOffers,
  evaluateOrderEligibility,
  getCombinedPharmacyCatalog,
  loadImportLogs,
  loadImportedCatalog,
  loadInquiryCart,
  loadSavedProducts,
  loadVerifiedSellerOffers,
  parseAndValidatePharmacyImport,
  removeFromInquiryCart,
  saveImportedCatalog,
  saveImportLog,
  toggleSavedProduct,
  updateInquiryCartQty,
  type PharmacyInquiryCartItem,
  type PharmacySavedProduct,
} from '../../services/pharmacyStore';

interface PharmacyCatalogAndCompareProps {
  initialView?: 'catalog' | 'compare' | 'import';
  externalSearchQuery?: string;
  onStartInquiry?: (medicine: PharmacyMedicineRecord) => void;
}

interface MatchedPhotoState {
  loading: boolean;
  imageUrl: string | null;
  label: string;
}

export const PharmacyCatalogAndCompare: React.FC<PharmacyCatalogAndCompareProps> = ({
  initialView = 'catalog',
  externalSearchQuery = '',
  onStartInquiry,
}) => {
  const [query, setQuery] = useState(externalSearchQuery);
  const [activeCategory, setActiveCategory] = useState<MedicineCategoryId | 'all'>('all');
  const [useClassFilter, setUseClassFilter] = useState<'all' | 'patient_use' | 'prescription_only' | 'hospital_use'>('all');
  const [catalogVersion, setCatalogVersion] = useState(0);
  const [selectedMedicine, setSelectedMedicine] = useState<PharmacyMedicineRecord | null>(null);
  const [photoMatch, setPhotoMatch] = useState<MatchedPhotoState>({ loading: false, imageUrl: null, label: '' });

  // Voice & Barcode search states
  const [listening, setListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);
  const [barcodeOpen, setBarcodeOpen] = useState(false);
  const [barcodeInput, setBarcodeInput] = useState('');
  const [barcodeNotice, setBarcodeNotice] = useState<string | null>(null);

  // Import pipeline states
  const [showImporter, setShowImporter] = useState(initialView === 'import');
  const [importSourceName, setImportSourceName] = useState('');
  const [importSourceUrl, setImportSourceUrl] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Saved products & Availability Inquiry Cart states
  const [savedProducts, setSavedProducts] = useState<PharmacySavedProduct[]>(() => loadSavedProducts());
  const [cartItems, setCartItems] = useState<PharmacyInquiryCartItem[]>(() => loadInquiryCart());
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [showCartPanel, setShowCartPanel] = useState(false);
  const [detailQty, setDetailQty] = useState(1);

  const { records, importedCount, educationalCount } = useMemo(
    () => getCombinedPharmacyCatalog(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [catalogVersion]
  );

  const importLogs: PharmacyDataImportLog[] = useMemo(
    () => loadImportLogs(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [catalogVersion]
  );

  const sellerOffers: VerifiedSellerOffer[] = useMemo(
    () => loadVerifiedSellerOffers(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [catalogVersion]
  );

  const savedIdSet = useMemo(() => new Set(savedProducts.map((s) => s.productId)), [savedProducts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((item) => {
      if (showSavedOnly && !savedIdSet.has(item.id)) return false;
      if (activeCategory !== 'all' && item.categoryId !== activeCategory) return false;
      if (useClassFilter !== 'all' && item.useClass !== useClassFilter) return false;
      if (!q) return true;
      return (
        item.brandName.toLowerCase().includes(q) ||
        item.genericName.toLowerCase().includes(q) ||
        item.composition.toLowerCase().includes(q) ||
        item.dosageForm.toLowerCase().includes(q) ||
        item.manufacturer.toLowerCase().includes(q) ||
        (item.barcodeGtin || '').toLowerCase().includes(q)
      );
    });
  }, [records, query, activeCategory, useClassFilter, showSavedOnly, savedIdSet]);

  const openProductDetail = async (med: PharmacyMedicineRecord) => {
    setSelectedMedicine(med);
    if (med.imageUrl) {
      setPhotoMatch({
        loading: false,
        imageUrl: med.imageUrl,
        label: med.imageMatchStatus === 'exact_brand' ? 'Source-supplied product photo' : 'Verified reference image',
      });
      return;
    }
    setPhotoMatch({ loading: true, imageUrl: null, label: 'Checking verified product image…' });
    try {
      const params = new URLSearchParams();
      if (med.brandName) params.set('brand', med.brandName);
      params.set('generic', med.composition || med.genericName);
      if (med.productStrength && med.productStrength !== 'Varies by product') {
        params.set('strength', med.productStrength);
      }
      if (med.dosageForm) params.set('dosageForm', med.dosageForm);
      const resp = await fetch(`/api/medicines/match?${params.toString()}`);
      if (!resp.ok) {
        setPhotoMatch({ loading: false, imageUrl: null, label: 'Exact product image unavailable' });
        return;
      }
      const data = (await resp.json()) as {
        status?: string;
        imageUrl?: string | null;
        badge?: string;
        reason?: string;
      };
      if (data.imageUrl && data.status !== 'unavailable') {
        setPhotoMatch({
          loading: false,
          imageUrl: data.imageUrl,
          label: data.badge || 'Verified product reference',
        });
      } else {
        setPhotoMatch({
          loading: false,
          imageUrl: null,
          label: data.reason || 'Exact product image unavailable',
        });
      }
    } catch {
      setPhotoMatch({ loading: false, imageUrl: null, label: 'Exact product image unavailable' });
    }
  };

  const handleVoiceSearch = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };
    const SpeechCtor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechCtor) {
      setVoiceNotice('Voice recognition is not supported on this browser. Please type the medicine name instead.');
      return;
    }
    try {
      const rec = new SpeechCtor();
      rec.lang = 'en-IN';
      rec.interimResults = false;
      setVoiceNotice('Listening for medicine name…');
      setListening(true);
      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setQuery(transcript.trim());
          setVoiceNotice(`Heard: "${transcript.trim()}"`);
        }
      };
      rec.onerror = () => {
        setListening(false);
        setVoiceNotice('Microphone permission denied or no speech detected. Type to search.');
      };
      rec.onend = () => setListening(false);
      rec.start();
    } catch {
      setListening(false);
      setVoiceNotice('Voice search could not start. Please type to search.');
    }
  };

  const handleBarcodeLookup = () => {
    const clean = barcodeInput.trim();
    if (!clean) {
      setBarcodeNotice('Enter a GTIN / EAN barcode number printed on the medicine strip or box.');
      return;
    }
    setQuery(clean);
    const match = records.find((r) => (r.barcodeGtin || '').toLowerCase() === clean.toLowerCase());
    if (match) {
      setBarcodeNotice(`Matched barcode ${clean} in your imported dataset.`);
      void openProductDetail(match);
    } else {
      setBarcodeNotice(
        `No imported dataset record matched barcode "${clean}". Live global barcode database is not connected yet — import a licensed CSV/JSON catalog containing GTIN codes.`
      );
    }
  };

  const handleDatasetFile = async (file: File) => {
    if (!importSourceName.trim()) {
      setImportStatus('Please enter the licensed dataset source name before importing.');
      return;
    }
    setImporting(true);
    setImportStatus(null);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const format: 'csv' | 'tsv' | 'json' = ext === 'json' ? 'json' : ext === 'tsv' ? 'tsv' : 'csv';
      const rawContent = await file.text();
      const existing = loadImportedCatalog();
      const existingKeys = new Set(existing.map((e) => e.dedupeKey));
      const { validRecords, log } = parseAndValidatePharmacyImport({
        rawContent,
        fileName: file.name,
        format,
        sourceName: importSourceName.trim(),
        sourceUrl: importSourceUrl.trim() || undefined,
        existingDedupeKeys: existingKeys,
      });

      // Validate batch server-side as well (honest status, never fakes persistent server DB)
      if (validRecords.length > 0) {
        await fetch('/api/pharmacy/import', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fileName: file.name,
            format,
            sourceName: importSourceName.trim(),
            sourceUrl: importSourceUrl.trim() || undefined,
            records: validRecords,
          }),
        }).catch(() => undefined);
      }

      saveImportedCatalog([...validRecords, ...existing]);
      saveImportLog(log);
      setCatalogVersion((v) => v + 1);
      setImportStatus(
        `Imported ${log.importedCount} record(s), deduplicated ${log.dedupedCount}, rejected ${log.rejectedCount} from "${file.name}".`
      );
    } catch {
      setImportStatus('Unable to read dataset file. Supply UTF-8 CSV, TSV, or JSON.');
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const selectedComparison = selectedMedicine
    ? compareLikeForLikeOffers(selectedMedicine, sellerOffers)
    : null;
  const selectedEligibility = selectedMedicine
    ? evaluateOrderEligibility({
        useClass: selectedMedicine.useClass,
        isControlledDrug: selectedMedicine.isControlledDrug,
        hasVerifiedPrescription: false,
        hasActivePartnerIntegration: false,
      })
    : null;

  return (
    <div className="space-y-4">
      {/* Search + Voice + Barcode + Dataset Import toolbar */}
      <div className="rounded-2xl border border-[#D2E8EE] bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#4C6771] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search brand, generic ingredient, manufacturer, or barcode…"
              aria-label="Search medicine catalog"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#C6DEE6] bg-[#F8FCFC] text-sm text-[#152C37] focus:outline-none focus:ring-2 focus:ring-[#008B89]"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleVoiceSearch}
              className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                listening
                  ? 'bg-red-50 border-red-300 text-red-700'
                  : 'bg-white border-[#C6DEE6] text-[#152C37] hover:bg-[#F2F9FA]'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-[#008B89]" />}
              Voice Search
            </button>
            <button
              type="button"
              onClick={() => setBarcodeOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-[#C6DEE6] bg-white text-xs font-semibold text-[#152C37] hover:bg-[#F2F9FA] cursor-pointer"
            >
              <Barcode className="w-4 h-4 text-[#008B89]" />
              Barcode
            </button>
            <button
              type="button"
              onClick={() => setShowImporter((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-[#EAF8F7] border border-[#BFE6E3] text-xs font-semibold text-[#07585E] hover:bg-[#D5F0EE] cursor-pointer"
            >
              <Database className="w-4 h-4" />
              Import Dataset
            </button>
          </div>
        </div>

        {voiceNotice && <p className="text-xs text-[#07585E] bg-[#EAF8F7] px-3 py-2 rounded-lg">{voiceNotice}</p>}

        {barcodeOpen && (
          <div className="rounded-xl border border-[#D2E8EE] bg-[#F7FBFC] p-3 space-y-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                placeholder="Enter GTIN / EAN barcode number printed on pack…"
                className="flex-1 px-3 py-2 rounded-lg border border-[#C6DEE6] bg-white text-xs text-[#152C37]"
              />
              <button
                type="button"
                onClick={handleBarcodeLookup}
                className="px-3.5 py-2 rounded-lg bg-[#008B89] text-white text-xs font-semibold cursor-pointer"
              >
                Check Barcode
              </button>
            </div>
            {barcodeNotice && <p className="text-xs text-[#4C6771]">{barcodeNotice}</p>}
            <p className="text-[11px] text-[#55747F]">
              Camera barcode scanning requires browser `BarcodeDetector` support; manual barcode lookup works everywhere against imported GTIN records.
            </p>
          </div>
        )}

        {/* Provenance summary bar + Saved / Inquiry Cart controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4C6771] pt-1 border-t border-[#E6F1F4]">
          <span>
            Showing <strong className="text-[#152C37]">{importedCount}</strong> imported licensed records +{' '}
            <strong className="text-[#152C37]">{educationalCount}</strong> preserved reference records
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowSavedOnly((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                showSavedOnly
                  ? 'bg-[#008B89] text-white border-[#008B89]'
                  : 'bg-white text-[#152C37] border-[#C6DEE6] hover:bg-[#EAF8F7]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              Saved ({savedProducts.length})
            </button>
            <button
              type="button"
              onClick={() => setShowCartPanel((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                showCartPanel
                  ? 'bg-[#152C37] text-white border-[#152C37]'
                  : 'bg-white text-[#152C37] border-[#C6DEE6] hover:bg-[#EAF8F7]'
              }`}
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              Inquiry Cart ({cartItems.reduce((acc, i) => acc + i.quantity, 0)})
            </button>
            <span className="font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg">
              {UNAVAILABLE_PRICE_COPY}
            </span>
          </div>
        </div>

        {/* Availability Inquiry Cart Panel */}
        {showCartPanel && (
          <div className="rounded-xl border border-[#BFE6E3] bg-[#F5FCFB] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-bold text-[#152C37]">Availability Inquiry Cart (Not a live checkout)</h3>
                <p className="text-[11px] text-[#4C6771]">
                  Live payment &amp; delivery booking are not connected yet. Hospital-use injections and IV fluids stay locked from home delivery.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCartPanel(false)}
                className="p-1 text-[#4C6771] hover:text-[#152C37] cursor-pointer"
                aria-label="Close inquiry cart"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {cartItems.length === 0 ? (
              <p className="text-xs text-[#55747F] py-2">Your inquiry cart is empty. Add any reference item from the catalog below to select pack quantity.</p>
            ) : (
              <div className="space-y-2">
                {cartItems.map((ci) => (
                  <div
                    key={ci.productId}
                    className="rounded-xl bg-white border border-[#D2E8EE] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[#152C37] truncate">{ci.medicineName}</p>
                      <p className="text-[11px] text-[#4C6771]">
                        {ci.productStrength} · {ci.packQuantity}{' '}
                        {ci.useClass === 'hospital_use' && (
                          <span className="text-rose-700 font-semibold">· Hospital-use only</span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <label className="text-[11px] text-[#4C6771] inline-flex items-center gap-1">
                        Qty
                        <select
                          value={ci.quantity}
                          onChange={(e) => setCartItems(updateInquiryCartQty(ci.productId, Number(e.target.value)))}
                          className="rounded border border-[#C6DEE6] bg-white px-1.5 py-0.5 text-xs font-semibold text-[#152C37]"
                        >
                          {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                            <option key={n} value={n}>{n}</option>
                          ))}
                        </select>
                      </label>
                      <button
                        type="button"
                        onClick={() => setCartItems(removeFromInquiryCart(ci.productId))}
                        className="p-1 rounded hover:bg-rose-50 text-rose-700 cursor-pointer"
                        aria-label={`Remove ${ci.medicineName}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Use class filter */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'all', label: 'All usage types' },
              { id: 'patient_use', label: 'Patient-use / OTC' },
              { id: 'prescription_only', label: 'Prescription only (Rx)' },
              { id: 'hospital_use', label: 'Hospital-use only (locked)' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setUseClassFilter(f.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                useClassFilter === f.id
                  ? 'bg-[#152C37] text-white border-[#152C37]'
                  : 'bg-white text-[#4C6771] border-[#D2E8EE] hover:bg-[#F3FAFA]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* 17 Medicine Categories horizontal strip */}
        <div className="flex flex-wrap gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
              activeCategory === 'all'
                ? 'bg-[#008B89] text-white border-[#008B89]'
                : 'bg-[#F4FAFA] text-[#284852] border-[#CDE4EA]'
            }`}
          >
            All 17 categories
          </button>
          {MEDICINE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer inline-flex items-center gap-1 ${
                activeCategory === cat.id
                  ? 'bg-[#008B89] text-white border-[#008B89]'
                  : cat.hospitalUseOnly
                    ? 'bg-rose-50/70 text-rose-800 border-rose-200 hover:bg-rose-100/70'
                    : 'bg-[#F4FAFA] text-[#284852] border-[#CDE4EA] hover:bg-[#E4F4F4]'
              }`}
            >
              {cat.hospitalUseOnly && <Lock className="w-3 h-3" />}
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Official Import Pipeline Panel */}
      {showImporter && (
        <section className="rounded-2xl border border-[#BFE6E3] bg-[#F5FCFB] p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#152C37]">Official Sources & Licensed Dataset Import</h3>
              <p className="text-xs text-[#4C6771] mt-0.5">
                Import only authorized CSV, TSV, or JSON datasets (columns: <code>brand_name</code>, <code>generic_name</code>, <code>strength</code>, <code>dosage_form</code>, <code>pack_quantity</code>, <code>manufacturer</code>, <code>mrp</code>, <code>barcode_gtin</code>).
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowImporter(false)}
              className="p-1 text-[#4C6771] hover:text-[#152C37] cursor-pointer"
              aria-label="Close importer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {OFFICIAL_PHARMACY_SOURCES.map((src) => (
              <div key={src.id} className="rounded-xl bg-white border border-[#D2E8EE] p-3 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#152C37]">{src.name}</span>
                  {src.url && (
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#008B89] font-semibold hover:underline"
                    >
                      Open
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <p className="text-[11px] text-[#4C6771]">{src.statusLabel}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={importSourceName}
              onChange={(e) => setImportSourceName(e.target.value)}
              placeholder="Licensed source name (required, e.g. Partner CSV 2026)"
              className="px-3 py-2 rounded-xl border border-[#C6DEE6] bg-white text-xs text-[#152C37]"
            />
            <input
              type="url"
              value={importSourceUrl}
              onChange={(e) => setImportSourceUrl(e.target.value)}
              placeholder="Official source URL (optional)"
              className="px-3 py-2 rounded-xl border border-[#C6DEE6] bg-white text-xs text-[#152C37]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.tsv,.json,text/csv,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleDatasetFile(file);
              }}
            />
            <button
              type="button"
              disabled={importing}
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#008B89] text-white text-xs font-semibold hover:bg-[#07585E] cursor-pointer disabled:opacity-60"
            >
              {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileUp className="w-4 h-4" />}
              Upload CSV / TSV / JSON Dataset
            </button>
            {importStatus && <span className="text-xs font-medium text-[#07585E]">{importStatus}</span>}
          </div>

          {importLogs.length > 0 && (
            <div className="rounded-xl bg-white border border-[#D2E8EE] p-3 space-y-1.5">
              <p className="text-xs font-bold text-[#152C37]">Recent Import Logs</p>
              {importLogs.slice(0, 4).map((l) => (
                <div key={l.id} className="text-[11px] text-[#4C6771] flex flex-wrap justify-between gap-1 border-t border-[#EDF5F7] pt-1">
                  <span className="font-semibold text-[#152C37]">{l.fileName} ({l.sourceName})</span>
                  <span>
                    +{l.importedCount} imported · {l.dedupedCount} deduped · {l.rejectedCount} rejected
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Honest Compare banner */}
      {initialView === 'compare' && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 space-y-2">
          <div className="flex items-start gap-2.5">
            <Scale className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-amber-950">{UNAVAILABLE_PRICE_COPY}</h3>
              <p className="text-xs text-amber-900 mt-0.5">
                Live selling prices are compared strictly like-for-like (same brand, strength, dosage form, and pack quantity). No discounts or “lowest market prices” are fabricated. Check official government reference portals below or import a licensed partner feed.
              </p>
              <div className="flex flex-wrap gap-2 mt-2">
                <a
                  href="https://nppa.gov.in/en/pharma_sahi_daam"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                >
                  NPPA Pharma Sahi Daam <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href="https://janaushadhi.gov.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                >
                  PMBI Jan Aushadhi <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Catalog Results Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#D2E8EE] bg-white p-6 text-center space-y-2">
          <p className="text-sm font-semibold text-[#152C37]">No matching medicines in your current catalog.</p>
          <p className="text-xs text-[#4C6771]">
            AnatoScan AI never invents commercial brand entries or prices. Import an authorized CSV/TSV/JSON medicine dataset above, or search the educational generic references.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((item) => {
            const catMeta = MEDICINE_CATEGORIES.find((c) => c.id === item.categoryId);
            const hospitalLocked = item.useClass === 'hospital_use';
            return (
              <article
                key={item.id}
                className="rounded-2xl border border-[#D2E8EE] bg-white p-4 shadow-xs flex flex-col gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-[#152C37]">
                      {item.brandName || item.genericName}
                    </h4>
                    <p className="text-xs text-[#4C6771]">
                      {item.brandName ? `${item.genericName} · ` : ''}
                      {item.dosageForm} · Strength: <span className="font-semibold text-[#152C37]">{item.productStrength}</span>
                    </p>
                    <p className="text-[11px] text-[#55747F] mt-0.5">{item.manufacturer}</p>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-lg shrink-0 border ${
                      hospitalLocked
                        ? 'bg-rose-50 text-rose-800 border-rose-200'
                        : item.prescriptionRequired
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    {hospitalLocked ? 'Hospital Use Only' : item.prescriptionRequired ? 'Rx Required' : 'Patient Use'}
                  </span>
                </div>

                <p className="text-xs text-[#3C5863] line-clamp-2">{item.approvedInfo}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1 border-t border-[#EDF5F7]">
                  <span className="text-[#4C6771]">
                    {catMeta?.label || item.dosageForm} · {item.recordOrigin === 'educational_reference' ? 'Educational reference' : `Source: ${item.sourceName}`}
                  </span>
                  <span className="font-semibold text-[#152C37]">
                    {item.mrpInr !== null ? `Ref MRP: ₹${item.mrpInr.toFixed(2)}` : UNAVAILABLE_PRICE_COPY}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDetailQty(1);
                      void openProductDetail(item);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#008B89] text-white text-xs font-semibold hover:bg-[#07585E] cursor-pointer"
                  >
                    View Details &amp; Price Check
                  </button>
                  <button
                    type="button"
                    onClick={() => setSavedProducts(toggleSavedProduct(item))}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                      savedIdSet.has(item.id)
                        ? 'bg-[#EAF8F7] border-[#008B89] text-[#07585E]'
                        : 'bg-white border-[#C6DEE6] text-[#3C5863] hover:bg-[#F3FAFA]'
                    }`}
                  >
                    {savedIdSet.has(item.id) ? (
                      <>
                        <BookmarkCheck className="w-3.5 h-3.5 text-[#008B89]" /> Saved
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-3.5 h-3.5" /> Save
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCartItems(addToInquiryCart(item, 1));
                      setShowCartPanel(true);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#C6DEE6] bg-white text-xs font-semibold text-[#152C37] hover:bg-[#EAF8F7] cursor-pointer"
                  >
                    <ShoppingCart className="w-3.5 h-3.5 text-[#008B89]" />
                    {hospitalLocked ? 'Hospital Inquiry' : 'Add'}
                  </button>
                  {hospitalLocked && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700">
                      <Lock className="w-3 h-3" /> Checkout locked
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Product Detail Modal — Left Image / Right Details */}
      {selectedMedicine && selectedComparison && selectedEligibility && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Medicine product details"
        >
          <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] overflow-y-auto border border-[#D2E8EE] shadow-xl">
            <div className="sticky top-0 bg-white/95 backdrop-blur-xs border-b border-[#E6F1F4] px-5 py-3.5 flex items-center justify-between gap-2 z-10">
              <div>
                <h3 className="text-base font-bold text-[#152C37]">
                  {selectedMedicine.brandName || selectedMedicine.genericName}
                </h3>
                <p className="text-xs text-[#4C6771]">
                  {selectedMedicine.dosageForm} · {selectedMedicine.packQuantity}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMedicine(null)}
                className="p-2 rounded-xl hover:bg-[#F1F8F9] text-[#4C6771] cursor-pointer"
                aria-label="Close product details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-5">
              {/* LEFT: Real product photograph or honest unavailable state */}
              <div className="md:col-span-5 space-y-2.5">
                <div className="rounded-2xl border border-[#D2E8EE] bg-[#F7FBFC] aspect-square flex flex-col items-center justify-center p-4 text-center overflow-hidden">
                  {photoMatch.loading ? (
                    <Loader2 className="w-6 h-6 animate-spin text-[#008B89]" />
                  ) : photoMatch.imageUrl ? (
                    <img
                      src={photoMatch.imageUrl}
                      alt={selectedMedicine.brandName || selectedMedicine.genericName}
                      className="w-full h-full object-contain rounded-xl"
                    />
                  ) : (
                    <div className="space-y-2 text-[#4C6771]">
                      <ImageOff className="w-8 h-8 mx-auto text-[#8AA5AF]" />
                      <p className="text-xs font-semibold text-[#152C37]">Exact product image unavailable</p>
                      <p className="text-[11px]">
                        No unrelated brand, chemical structure, or AI-generated packaging is substituted.
                      </p>
                    </div>
                  )}
                </div>
                {photoMatch.label && (
                  <p className="text-[11px] text-[#4C6771] text-center">{photoMatch.label}</p>
                )}
              </div>

              {/* RIGHT: Exact clinical, safety & like-for-like pricing details */}
              <div className="md:col-span-7 space-y-3 text-xs">
                <dl className="grid grid-cols-2 gap-2.5 bg-[#F8FCFC] border border-[#E1EFF3] rounded-2xl p-3">
                  <div>
                    <dt className="text-[10px] uppercase tracking-wide text-[#55747F] font-semibold">Brand Name</dt>
                    <dd className="font-bold text-[#152C37] mt-0.5">{selectedMedicine.brandName || 'Generic only (unbranded)'}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-wide text-[#55747F] font-semibold">Generic Ingredient</dt>
                    <dd className="font-bold text-[#152C37] mt-0.5">{selectedMedicine.genericName}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-wide text-[#55747F] font-semibold">Product Strength</dt>
                    <dd className="font-bold text-[#152C37] mt-0.5">{selectedMedicine.productStrength}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-wide text-[#55747F] font-semibold">Manufacturer</dt>
                    <dd className="font-semibold text-[#152C37] mt-0.5">{selectedMedicine.manufacturer}</dd>
                  </div>
                </dl>

                <p className="text-[11px] text-[#07585E] bg-[#EAF8F7] rounded-xl p-2.5">
                  <strong>Strength vs Dose:</strong> Product strength ({selectedMedicine.productStrength}) describes how much active ingredient is in the product. Your prescribed patient dose must come strictly from your doctor’s prescription.
                </p>

                <div className="space-y-1">
                  <p className="font-bold text-[#152C37]">Approved Information</p>
                  <p className="text-[#3C5863] leading-relaxed">{selectedMedicine.approvedInfo}</p>
                </div>

                <div className="space-y-1">
                  <p className="font-bold text-[#152C37]">Safety Information</p>
                  <p className="text-[#3C5863] leading-relaxed">{selectedMedicine.safetyInfo}</p>
                </div>

                {selectedMedicine.useClass === 'hospital_use' && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 flex items-start gap-2 text-rose-900">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
                    <p className="leading-relaxed">
                      <strong>Hospital-use only:</strong> No self-administration instructions or unrestricted checkout are permitted for injections, ampoules/vials, or IV fluids.
                    </p>
                  </div>
                )}

                {/* Like-for-like Price Comparison */}
                <div className="rounded-2xl border border-[#D2E8EE] p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#152C37]">Like-for-Like Price Comparison</span>
                    {selectedComparison.referenceMrpInr !== null && (
                      <span className="font-semibold text-[#07585E]">
                        Ref MRP: ₹{selectedComparison.referenceMrpInr.toFixed(2)}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#4C6771]">{selectedComparison.message}</p>
                  {selectedComparison.comparableOffers.length > 0 ? (
                    <div className="space-y-1.5">
                      {selectedComparison.comparableOffers.map((offer) => (
                        <div key={offer.id} className="rounded-xl bg-[#F6FBFC] border border-[#DCEBEF] p-2.5 flex justify-between items-center">
                          <div>
                            <p className="font-bold text-[#152C37]">{offer.sellerName}</p>
                            <p className="text-[10px] text-[#4C6771]">
                              {offer.stockStatus} · Delivery ₹{offer.deliveryChargeInr.toFixed(2)}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-[#152C37]">₹{offer.totalPayableInr.toFixed(2)}</p>
                            {offer.savingsVsMrpInr !== null && (
                              <p className="text-[10px] text-emerald-700 font-semibold">
                                Verified savings ₹{offer.savingsVsMrpInr.toFixed(2)} vs MRP
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {selectedComparison.officialLinks.slice(0, 2).map((link) => (
                        <a
                          key={link.url}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#C6DEE6] text-[11px] font-semibold text-[#07585E] hover:bg-[#EAF8F7]"
                        >
                          {link.label} <ExternalLink className="w-3 h-3" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                {/* Eligibility notice & Inquiry action */}
                {selectedEligibility.blockReason && (
                  <div className="flex items-start gap-2 text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-2.5">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                    <span>{selectedEligibility.blockReason}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <label className="text-[11px] text-[#4C6771] inline-flex items-center gap-1.5 bg-[#F8FCFC] border border-[#C6DEE6] rounded-lg px-2 py-1.5">
                    Pack qty
                    <select
                      value={detailQty}
                      onChange={(e) => setDetailQty(Number(e.target.value))}
                      className="bg-transparent font-bold text-[#152C37] text-xs focus:outline-none"
                    >
                      {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setCartItems(addToInquiryCart(selectedMedicine, detailQty));
                      setShowCartPanel(true);
                      setSelectedMedicine(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#008B89] bg-[#EAF8F7] text-[#07585E] text-xs font-semibold hover:bg-[#D5F0EE] cursor-pointer"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    Add to Inquiry Cart
                  </button>
                  {selectedEligibility.allowInquiryDraft && onStartInquiry && (
                    <button
                      type="button"
                      onClick={() => {
                        onStartInquiry(selectedMedicine);
                        setSelectedMedicine(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#008B89] text-white text-xs font-semibold hover:bg-[#07585E] cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {selectedMedicine.useClass === 'hospital_use'
                        ? 'Create Hospital Inquiry Draft'
                        : 'Request Pharmacy Availability'}
                    </button>
                  )}
                  <span className="inline-flex items-center text-[10px] text-[#55747F]">
                    Updated: {selectedMedicine.lastUpdatedAt}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
