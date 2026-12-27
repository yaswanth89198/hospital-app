import React, { useState } from 'react';
import { CheckSquare, ExternalLink, Plus, ShieldCheck, Square, Trash2 } from 'lucide-react';
import { formatMinorMoney, maskIdentifier, parseMoneyToMinor } from '../../services/journeyCalculations';
import { filterByProfile, makeId, makeMeta } from '../../services/patientJourneyStore';
import type {
  InsuranceClaimRecord,
  InsuranceClaimStatus,
  PatientJourneyDatabase,
} from '../../services/patientJourneyTypes';

interface InsuranceClaimTrackerPanelProps {
  db: PatientJourneyDatabase;
  activeProfileId: string;
  onMutate: (updater: (prev: PatientJourneyDatabase) => PatientJourneyDatabase) => Promise<unknown>;
}

const CLAIM_STATUS_LABELS: Record<InsuranceClaimStatus, string> = {
  preparing: 'Preparing Documents',
  pre_auth_submitted: 'Pre-auth Submitted',
  submitted: 'Claim Submitted',
  query_raised: 'Query Raised',
  approved: 'Approved',
  partially_approved: 'Partially Approved',
  rejected: 'Rejected',
  settled: 'Settled',
};

export const InsuranceClaimTrackerPanel: React.FC<InsuranceClaimTrackerPanelProps> = ({
  db,
  activeProfileId,
  onMutate,
}) => {
  const claims = filterByProfile(db.insuranceClaims, activeProfileId);
  const [showForm, setShowForm] = useState(false);
  const [scheme, setScheme] = useState('');
  const [isGovt, setIsGovt] = useState(false);
  const [rawPolicy, setRawPolicy] = useState('');
  const [claimRef, setClaimRef] = useState('');
  const [hospital, setHospital] = useState('');
  const [claimedAmt, setClaimedAmt] = useState('');
  const [approvedAmt, setApprovedAmt] = useState('');
  const [queryNotes, setQueryNotes] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheme.trim()) return;
    const rec: InsuranceClaimRecord = {
      ...makeMeta('local_user', activeProfileId, {
        id: makeId('claim'),
        source: 'user_manual',
        verificationStatus: 'user_confirmed',
        consentStatus: 'granted',
      }),
      schemeOrInsurer: scheme.trim(),
      isGovtScheme: isGovt,
      // Always mask immediately so full policy/Aadhaar numbers are never stored in browser storage.
      policyNumberMasked: maskIdentifier(rawPolicy, 4),
      claimRef: claimRef.trim(),
      hospitalName: hospital.trim(),
      claimedAmountMinor: parseMoneyToMinor(claimedAmt),
      approvedAmountMinor: parseMoneyToMinor(approvedAmt),
      currency: 'INR',
      status: 'preparing',
      checklist: {
        dischargeSummary: false,
        finalBill: false,
        paymentReceipts: false,
        labReports: false,
        prescriptions: false,
        idProofConfirmed: false,
      },
      queryNotes: queryNotes.trim(),
    };
    await onMutate((prev) => ({ ...prev, insuranceClaims: [rec, ...prev.insuranceClaims] }));
    setScheme('');
    setRawPolicy('');
    setClaimRef('');
    setHospital('');
    setClaimedAmt('');
    setApprovedAmt('');
    setQueryNotes('');
    setShowForm(false);
  };

  const toggleCheck = async (
    id: string,
    key: keyof InsuranceClaimRecord['checklist']
  ) => {
    await onMutate((prev) => ({
      ...prev,
      insuranceClaims: prev.insuranceClaims.map((c) =>
        c.id === id
          ? {
              ...c,
              checklist: { ...c.checklist, [key]: !c.checklist[key] },
              updatedAt: new Date().toISOString(),
            }
          : c
      ),
    }));
  };

  const updateStatus = async (id: string, status: InsuranceClaimStatus) => {
    await onMutate((prev) => ({
      ...prev,
      insuranceClaims: prev.insuranceClaims.map((c) =>
        c.id === id ? { ...c, status, updatedAt: new Date().toISOString() } : c
      ),
    }));
  };

  const removeClaim = async (id: string) => {
    await onMutate((prev) => ({
      ...prev,
      insuranceClaims: prev.insuranceClaims.filter((c) => c.id !== id),
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold text-[#152C37]">Insurance Claim Tracker</h3>
          <p className="text-xs text-[#4C6771]">
            Policy numbers are automatically masked (last 4 digits kept) — full policy or Aadhaar numbers are never saved. Eligibility and approval are always confirmed only by your insurer or official government portal.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="min-h-[42px] px-3.5 rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Close' : 'Add Claim'}</span>
        </button>
      </div>

      {/* Official Scheme Links */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
        <a
          href="https://pmjay.gov.in/"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-xl bg-[#F3FAFD] border border-[#CFE4EC] hover:border-[#008B89] p-3 flex items-center justify-between gap-2"
        >
          <div>
            <div className="font-extrabold text-[#152C37]">Ayushman Bharat PM-JAY</div>
            <div className="text-[11px] text-[#4C6771]">Verify eligibility &amp; empaneled hospitals</div>
          </div>
          <ExternalLink className="w-4 h-4 text-[#008B89] shrink-0" />
        </a>
        <a
          href="https://abdm.gov.in/"
          target="_blank"
          rel="noopener noreferrer"
          className="rounded-xl bg-[#F3FAFD] border border-[#CFE4EC] hover:border-[#008B89] p-3 flex items-center justify-between gap-2"
        >
          <div>
            <div className="font-extrabold text-[#152C37]">ABDM / ABHA Digital Health</div>
            <div className="text-[11px] text-[#4C6771]">Official consent-based health ID portal</div>
          </div>
          <ExternalLink className="w-4 h-4 text-[#008B89] shrink-0" />
        </a>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="rounded-2xl bg-white border border-[#008B89]/35 p-4 space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Insurer / Govt scheme *</span>
              <input
                type="text"
                required
                value={scheme}
                onChange={(e) => setScheme(e.target.value)}
                placeholder="e.g., PM-JAY / Star Health / Aarogyasri"
                className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Policy / card ID (masked automatically)</span>
              <input
                type="text"
                value={rawPolicy}
                onChange={(e) => setRawPolicy(e.target.value)}
                placeholder="Only last 4 chars will be kept"
                className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Hospital name</span>
              <input
                type="text"
                value={hospital}
                onChange={(e) => setHospital(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Claim reference</span>
              <input
                type="text"
                value={claimRef}
                onChange={(e) => setClaimRef(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Claimed amount (INR)</span>
              <input
                type="text"
                inputMode="decimal"
                value={claimedAmt}
                onChange={(e) => setClaimedAmt(e.target.value)}
                placeholder="0.00"
                className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Approved amount (if confirmed)</span>
              <input
                type="text"
                inputMode="decimal"
                value={approvedAmt}
                onChange={(e) => setApprovedAmt(e.target.value)}
                placeholder="0.00"
                className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3"
              />
            </label>
          </div>
          <label className="inline-flex items-center gap-2 font-semibold text-[#152C37] cursor-pointer">
            <input
              type="checkbox"
              checked={isGovt}
              onChange={(e) => setIsGovt(e.target.checked)}
              className="accent-[#008B89]"
            />
            <span>Government health scheme (e.g., PM-JAY / State scheme)</span>
          </label>
          <button
            type="submit"
            className="block min-h-[44px] px-5 rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white text-xs font-bold cursor-pointer"
          >
            Save Claim Tracker
          </button>
        </form>
      )}

      {claims.length === 0 ? (
        <div className="rounded-2xl bg-white border border-dashed border-[#CBE4EB] p-6 text-center text-xs text-[#4C6771] space-y-1">
          <ShieldCheck className="w-6 h-6 text-[#008B89] mx-auto" />
          <p className="font-bold text-[#152C37]">No insurance claims tracked</p>
          <p>Keep your submission checklist and insurer query notes organized safely in manual mode.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {claims.map((c) => {
            const items: Array<{ key: keyof InsuranceClaimRecord['checklist']; label: string }> = [
              { key: 'dischargeSummary', label: 'Discharge summary' },
              { key: 'finalBill', label: 'Final itemized bill' },
              { key: 'paymentReceipts', label: 'Payment receipts' },
              { key: 'labReports', label: 'Lab & scan reports' },
              { key: 'prescriptions', label: 'Doctor prescriptions' },
              { key: 'idProofConfirmed', label: 'ID proof ready (not stored here)' },
            ];
            return (
              <article key={c.id} className="rounded-2xl bg-white border border-[#D2E8EE] p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm font-extrabold text-[#152C37]">{c.schemeOrInsurer}</h4>
                      {c.isGovtScheme && (
                        <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-800">
                          Govt Scheme
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#4C6771] mt-0.5">
                      {c.policyNumberMasked ? `Masked ID: ${c.policyNumberMasked}` : 'ID not entered'}
                      {c.claimRef ? ` · Ref: ${c.claimRef}` : ''}
                      {c.hospitalName ? ` · ${c.hospitalName}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={c.status}
                      onChange={(e) => void updateStatus(c.id, e.target.value as InsuranceClaimStatus)}
                      className="min-h-[34px] rounded-lg bg-[#F3FAFD] border border-[#D2E8EE] px-2 text-xs font-bold text-[#07585E]"
                    >
                      {(Object.keys(CLAIM_STATUS_LABELS) as InsuranceClaimStatus[]).map((s) => (
                        <option key={s} value={s}>{CLAIM_STATUS_LABELS[s]}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => void removeClaim(c.id)}
                      className="w-8 h-8 rounded-lg hover:bg-red-50 text-red-600 flex items-center justify-center cursor-pointer"
                      aria-label="Delete claim"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-xl bg-[#F3FAFD] border border-[#DCEBF0] p-2.5">
                    <div className="text-[10px] font-bold uppercase text-[#5B7580]">Claimed</div>
                    <div className="font-extrabold text-[#152C37] tabular-nums">
                      {formatMinorMoney(c.claimedAmountMinor, c.currency)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#E3F5F4] border border-[#008B89]/30 p-2.5">
                    <div className="text-[10px] font-bold uppercase text-[#07585E]">Approved (Manual Entry)</div>
                    <div className="font-extrabold text-[#07585E] tabular-nums">
                      {formatMinorMoney(c.approvedAmountMinor, c.currency)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                  {items.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => void toggleCheck(c.id, item.key)}
                      className="rounded-lg bg-[#F9FCFE] border border-[#DCEBF0] px-2.5 py-2 flex items-center gap-2 text-left cursor-pointer"
                    >
                      {c.checklist[item.key] ? (
                        <CheckSquare className="w-4 h-4 text-[#008B89] shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-[#8FA1A8] shrink-0" />
                      )}
                      <span className={c.checklist[item.key] ? 'line-through text-[#647C86]' : 'text-[#152C37]'}>
                        {item.label}
                      </span>
                    </button>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
