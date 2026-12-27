import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardList,
  FileText,
  Lock,
  Phone,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import {
  buildNoSubstitutionRxLine,
  inferCategoryFromDosageForm,
  isHospitalUseCategory,
  loadPharmacyOrders,
  savePharmacyOrderDraft,
} from '../../services/pharmacyStore';
import type {
  NearbyPharmacyPlace,
  PharmacyMedicineRecord,
  PharmacyOrderDraft,
  PharmacyUseClass,
} from '../../services/pharmacyTypes';
import { useSavedPrescriptions } from '../../services/verifiedPrescriptionStore';

interface PharmacyOrdersAndContactProps {
  selectedPharmacy: NearbyPharmacyPlace | null;
  draftMedicine: PharmacyMedicineRecord | null;
  onOpenPrescriptionScanner: () => void;
  onOpenSos: () => void;
  onClearDraftContext?: () => void;
}

export const PharmacyOrdersAndContact: React.FC<PharmacyOrdersAndContactProps> = ({
  selectedPharmacy,
  draftMedicine,
  onOpenPrescriptionScanner,
  onOpenSos,
  onClearDraftContext,
}) => {
  const { prescriptions } = useSavedPrescriptions();
  const [orders, setOrders] = useState<PharmacyOrderDraft[]>(() => loadPharmacyOrders());
  const [selectedRxId, setSelectedRxId] = useState<string>(prescriptions[0]?.id || '');
  const [fulfillmentMode, setFulfillmentMode] = useState<'pickup' | 'delivery' | 'hospital_inquiry'>('pickup');
  const [patientNote, setPatientNote] = useState('');
  const [consentChecked, setConsentChecked] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedRx = prescriptions.find((r) => r.id === selectedRxId) || prescriptions[0] || null;

  const handleSubmitInquiryDraft = () => {
    setErrorMessage(null);
    setStatusMessage(null);
    if (!consentChecked) {
      setErrorMessage('Please confirm explicit consent before creating a pharmacist availability inquiry.');
      return;
    }

    const items: PharmacyOrderDraft['items'] = [];
    if (draftMedicine) {
      const rxLine = buildNoSubstitutionRxLine({
        medicineName: draftMedicine.brandName || draftMedicine.genericName,
        genericName: draftMedicine.genericName,
        strength: draftMedicine.productStrength,
        dosageForm: draftMedicine.dosageForm,
        useClass: draftMedicine.useClass,
      });
      items.push({
        medicineName: rxLine.prescribedOriginalName,
        genericName: rxLine.genericName,
        productStrength: rxLine.productStrength,
        dosageForm: rxLine.dosageForm,
        packQuantity: draftMedicine.packQuantity,
        quantity: 1,
        useClass: rxLine.useClass,
        prescribedOriginalName: rxLine.prescribedOriginalName,
        substitutionRequested: false,
      });
    } else if (selectedRx && selectedRx.items.length > 0) {
      selectedRx.items.forEach((m) => {
        const cat = inferCategoryFromDosageForm(m.dosageForm, m.medicineName);
        const useClass: PharmacyUseClass = isHospitalUseCategory(cat)
          ? 'hospital_use'
          : 'prescription_only';
        const rxLine = buildNoSubstitutionRxLine({
          medicineName: m.brandName || m.medicineName,
          genericName: m.genericName,
          strength: m.strength,
          dosageForm: m.dosageForm,
          useClass,
        });
        items.push({
          medicineName: rxLine.prescribedOriginalName,
          genericName: rxLine.genericName,
          productStrength: rxLine.productStrength,
          dosageForm: rxLine.dosageForm,
          quantity: 1,
          useClass: rxLine.useClass,
          prescribedOriginalName: rxLine.prescribedOriginalName,
          substitutionRequested: false,
        });
      });
    } else {
      setErrorMessage('Upload a prescription or select a medicine from the catalog first.');
      return;
    }

    const hasHospitalOnly = items.some((i) => i.useClass === 'hospital_use');
    const finalMode: PharmacyOrderDraft['fulfillmentMode'] = hasHospitalOnly
      ? 'hospital_inquiry'
      : fulfillmentMode;

    const draft: PharmacyOrderDraft = {
      id: `inq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString(),
      partnerName: selectedPharmacy?.name || 'No licensed partner assigned — call local pharmacy directly',
      partnerAddress: selectedPharmacy?.address,
      partnerPhone: selectedPharmacy?.phone ?? null,
      fulfillmentMode: finalMode,
      items,
      status: hasHospitalOnly ? 'pharmacist_review_required' : 'inquiry_draft',
      paymentStatus: 'not_applicable_inquiry',
      prescriptionRef: selectedRx?.id,
      consentGranted: true,
      patientNote: patientNote.trim().slice(0, 400),
    };

    const res = savePharmacyOrderDraft(draft);
    if (!res.saved) {
      setErrorMessage(res.error || 'Could not save inquiry draft.');
      return;
    }
    setOrders(loadPharmacyOrders());
    setStatusMessage(
      'Saved locally as an UNCONFIRMED inquiry draft. No order was placed and no payment was processed — call or visit a licensed pharmacy to confirm stock and dispensing.'
    );
    setPatientNote('');
    setConsentChecked(false);
    onClearDraftContext?.();
  };

  return (
    <div className="space-y-4">
      {/* Emergency Pharmacy Assistance — Always prioritizes 112 */}
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-bold text-rose-950">Emergency Pharmacy Assistance</h3>
            <p className="text-xs text-rose-900 mt-0.5">
              Never treat a medical emergency as medicine shopping. Severe chest pain, breathing trouble, heavy bleeding, or sudden allergy requires urgent emergency care.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <a
            href="tel:112"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-700 text-white text-xs font-bold hover:bg-rose-800"
          >
            <Phone className="w-3.5 h-3.5" /> Call 112
          </a>
          <button
            type="button"
            onClick={onOpenSos}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-300 bg-white text-rose-900 text-xs font-bold hover:bg-rose-100 cursor-pointer"
          >
            Emergency SOS
          </button>
        </div>
      </div>

      {/* Connected Prescription Scanner Handoff */}
      <section className="rounded-2xl border border-[#D2E8EE] bg-white p-4 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#152C37] flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-[#008B89]" />
              Prescription Verification & Pharmacist Inquiry
            </h3>
            <p className="text-xs text-[#4C6771] mt-0.5">
              Upload Prescription → Extract Exact Medicine Names → Review Matches → Pharmacist Confirmation. Zero auto-substitution.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenPrescriptionScanner}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#008B89] text-white text-xs font-semibold hover:bg-[#07585E] cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Upload Prescription
          </button>
        </div>

        {prescriptions.length > 0 && (
          <div className="space-y-1.5">
            <label htmlFor="rx-select" className="text-xs font-semibold text-[#152C37]">
              Select saved prescription metadata (zero raw photos stored locally)
            </label>
            <select
              id="rx-select"
              value={selectedRx?.id || ''}
              onChange={(e) => setSelectedRxId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#C6DEE6] bg-[#F8FCFC] text-xs text-[#152C37]"
            >
              {prescriptions.map((rx) => (
                <option key={rx.id} value={rx.id}>
                  {rx.fileName} — {rx.items.length} medicine(s) ({rx.verificationStatus.replace(/_/g, ' ')})
                </option>
              ))}
            </select>
          </div>
        )}

        {draftMedicine && (
          <div className="rounded-xl bg-[#EAF8F7] border border-[#BFE6E3] p-3 text-xs text-[#07585E]">
            <strong>Selected product for inquiry:</strong> {draftMedicine.brandName || draftMedicine.genericName} ({draftMedicine.productStrength}, {draftMedicine.dosageForm})
            {draftMedicine.useClass === 'hospital_use' && (
              <span className="ml-2 inline-flex items-center gap-1 font-bold text-rose-700">
                <Lock className="w-3 h-3" /> Hospital-use inquiry only
              </span>
            )}
          </div>
        )}

        {selectedPharmacy && (
          <div className="rounded-xl bg-[#F4FAFA] border border-[#D2E8EE] p-3 text-xs text-[#152C37]">
            <strong>Selected pharmacy:</strong> {selectedPharmacy.name}
            {selectedPharmacy.phone ? ` · ${selectedPharmacy.phone}` : ''}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'pickup', label: 'Pharmacy Pickup Inquiry' },
              { id: 'delivery', label: 'Delivery Availability Check' },
              { id: 'hospital_inquiry', label: 'Hospital Pharmacy Inquiry' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setFulfillmentMode(mode.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                fulfillmentMode === mode.id
                  ? 'bg-[#008B89] text-white border-[#008B89]'
                  : 'bg-white text-[#284852] border-[#CDE4EA]'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <textarea
          value={patientNote}
          onChange={(e) => setPatientNote(e.target.value)}
          rows={2}
          placeholder="Optional note for pharmacist (e.g. allergy check or preferred pickup time)…"
          className="w-full px-3 py-2 rounded-xl border border-[#C6DEE6] bg-[#F8FCFC] text-xs text-[#152C37]"
        />

        <label className="flex items-start gap-2 text-xs text-[#3C5863] cursor-pointer">
          <input
            type="checkbox"
            checked={consentChecked}
            onChange={(e) => setConsentChecked(e.target.checked)}
            className="mt-0.5 rounded border-[#C6DEE6] text-[#008B89]"
          />
          <span>
            I explicitly consent to saving this availability inquiry locally. I understand live partner ordering and payments are not connected, and no cheaper medicine substitution occurs without doctor/pharmacist confirmation.
          </span>
        </label>

        {errorMessage && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 flex items-start gap-2 text-xs text-amber-900">
            <AlertCircle className="w-4 h-4 shrink-0 text-amber-700" />
            <span>{errorMessage}</span>
          </div>
        )}
        {statusMessage && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5 flex items-start gap-2 text-xs text-emerald-900">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" />
            <span>{statusMessage}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleSubmitInquiryDraft}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#008B89] text-white text-xs font-bold hover:bg-[#07585E] cursor-pointer"
        >
          <ClipboardList className="w-4 h-4" />
          Save Pharmacist Inquiry Draft (No Payment)
        </button>
      </section>

      {/* Saved Unconfirmed Inquiry / Order Drafts */}
      <section className="rounded-2xl border border-[#D2E8EE] bg-white p-4 space-y-3 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-[#152C37]">My Prescription Orders & Inquiries</h3>
          <span className="text-[11px] font-semibold text-[#55747F]">
            Partner checkout: not connected
          </span>
        </div>

        {orders.length === 0 ? (
          <p className="text-xs text-[#4C6771]">
            No inquiry drafts saved yet. Authorized pharmacy fulfillment integrations are pending, so AnatoScan AI never shows fake confirmed orders or payment receipts.
          </p>
        ) : (
          <div className="space-y-2.5">
            {orders.map((order) => (
              <div key={order.id} className="rounded-xl border border-[#DDEBEF] bg-[#F8FCFC] p-3 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#152C37]">{order.partnerName}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                    {order.status.replace(/_/g, ' ')}
                  </span>
                </div>
                <p className="text-[11px] text-[#4C6771]">
                  {order.items.length} item(s) · {order.fulfillmentMode.replace(/_/g, ' ')} · Payment: not processed
                </p>
                <ul className="text-[11px] text-[#284852] list-disc pl-4 space-y-0.5">
                  {order.items.map((it, idx) => (
                    <li key={idx}>
                      <strong>{it.medicineName}</strong> ({it.productStrength}, {it.dosageForm}) — No auto-substitution
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
