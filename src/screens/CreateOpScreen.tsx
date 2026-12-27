import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookmarkPlus,
  ExternalLink,
  Info,
  MapPin,
  PhoneCall,
  RefreshCw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  generateOpReferenceId,
  OP_DEPARTMENT_OPTIONS,
  OP_STATUS_META,
  sanitizeExternalUrl,
  sanitizePhoneHref,
  suggestDepartmentForConcern,
} from '../services/hospitalsData';
import { buildOpRecordFromContext } from '../services/verifiedPrescriptionStore';
import type { UserProfilePrefs } from '../services/settingsStore';
import type { HospitalItem, OpAppointment, OpStatus, ScanToOpContext } from '../services/types';

interface CreateOpScreenProps {
  profile: UserProfilePrefs;
  liveHospitals: HospitalItem[];
  initialHospitalId?: string;
  selectedHospitalOverride?: HospitalItem | null;
  scanContext?: ScanToOpContext | null;
  initialAppointment?: OpAppointment;
  onBack: () => void;
  onFindHospitals: () => void;
  onSaveAppointment: (appointment: OpAppointment) => void;
  onPreviewSample: () => void;
}

const SLOT_SUGGESTIONS = [
  'Morning (09:00 AM – 12:00 PM)',
  'Afternoon (12:00 PM – 04:00 PM)',
  'Evening (04:00 PM – 08:00 PM)',
];

const USER_EDITABLE_STATUSES: OpStatus[] = [
  'draft',
  'request_submitted',
  'awaiting_confirmation',
  'confirmed',
  'cancelled',
  'completed',
];

export const CreateOpScreen: React.FC<CreateOpScreenProps> = ({
  profile,
  liveHospitals,
  initialHospitalId,
  selectedHospitalOverride,
  scanContext,
  initialAppointment,
  onBack,
  onFindHospitals,
  onSaveAppointment,
  onPreviewSample,
}) => {
  const isEditing = Boolean(initialAppointment);
  const today = new Date().toISOString().split('T')[0];

  const nearestVerifiedHospital = useMemo(() => {
    if (liveHospitals.length === 0) return null;
    const withDist = [...liveHospitals].sort(
      (a, b) => (a.straightLineKm ?? 9999) - (b.straightLineKm ?? 9999)
    );
    return withDist[0];
  }, [liveHospitals]);

  const preselectedHospital = useMemo(
    () =>
      selectedHospitalOverride ||
      liveHospitals.find(
        (h) => h.id === (initialAppointment?.hospitalId || initialHospitalId)
      ) ||
      nearestVerifiedHospital,
    [selectedHospitalOverride, liveHospitals, initialHospitalId, initialAppointment, nearestVerifiedHospital]
  );

  // Only prefill saved profile info WITH explicit patient consent (when editing, show saved values).
  const [useProfileConsent, setUseProfileConsent] = useState<boolean>(false);

  // THE 3 REQUIRED FIELDS: Patient name, Age, Reported health problem
  const [patientName, setPatientName] = useState<string>(initialAppointment?.patientName ?? '');
  const [patientAge, setPatientAge] = useState<string>(initialAppointment?.patientAge ?? '');
  const [concern, setConcern] = useState<string>(
    initialAppointment?.concern ?? scanContext?.reportedSymptoms ?? ''
  );

  // Prefilled hospital & anatomical scan reference metadata
  const [selectedHospitalId, setSelectedHospitalId] = useState<string>(
    initialAppointment?.hospitalId || preselectedHospital?.id || ''
  );
  const [hospitalName, setHospitalName] = useState<string>(
    initialAppointment?.hospitalName || preselectedHospital?.name || ''
  );
  const [hospitalAddress, setHospitalAddress] = useState<string>(
    initialAppointment?.hospitalAddress || preselectedHospital?.address || ''
  );
  const [selectedRegionName, setSelectedRegionName] = useState<string>(
    initialAppointment?.selectedRegionName || scanContext?.regionName || ''
  );
  const [scanSummaryRef, setScanSummaryRef] = useState<string>(
    initialAppointment?.scanSummaryRef || scanContext?.scanSummaryRef || ''
  );
  const [appointmentPreference, setAppointmentPreference] = useState<string>(
    initialAppointment?.appointmentPreference || 'Morning consultation preferred'
  );

  const matchedSuggestedDept = useMemo(() => {
    if (scanContext?.suggestedDepartment) {
      const exact = OP_DEPARTMENT_OPTIONS.find((opt) =>
        opt.toLowerCase().includes(scanContext.suggestedDepartment!.toLowerCase()) ||
        scanContext.suggestedDepartment!.toLowerCase().includes(opt.toLowerCase())
      );
      if (exact) return exact;
    }
    return suggestDepartmentForConcern(
      initialAppointment?.concern || scanContext?.reportedSymptoms || ''
    );
  }, [scanContext, initialAppointment]);

  const [departmentManual, setDepartmentManual] = useState<boolean>(Boolean(initialAppointment));
  const [department, setDepartment] = useState<string>(
    initialAppointment?.department || matchedSuggestedDept
  );
  const [visitDate, setVisitDate] = useState<string>(initialAppointment?.visitDate || today);
  const [slot, setSlot] = useState<string>(initialAppointment?.slot || SLOT_SUGGESTIONS[0]);
  const [referenceNumber, setReferenceNumber] = useState<string>(
    () => initialAppointment?.referenceNumber || generateOpReferenceId()
  );
  const [status, setStatus] = useState<OpStatus>(
    initialAppointment && initialAppointment.status !== 'sample'
      ? initialAppointment.status
      : 'draft'
  );
  const [confirmationRef, setConfirmationRef] = useState<string>(
    initialAppointment?.confirmationReference || ''
  );
  const [showOptional, setShowOptional] = useState<boolean>(isEditing || Boolean(scanContext));
  const [formError, setFormError] = useState<string | null>(null);

  // Sync when arriving with a newly selected hospital override from the map
  useEffect(() => {
    if (selectedHospitalOverride && !isEditing) {
      setSelectedHospitalId(selectedHospitalOverride.id);
      setHospitalName(selectedHospitalOverride.name);
      setHospitalAddress(selectedHospitalOverride.address);
    }
  }, [selectedHospitalOverride, isEditing]);

  // Auto-suggest navigation department from reported health problem unless manually overridden
  useEffect(() => {
    if (!departmentManual) {
      setDepartment(suggestDepartmentForConcern(concern));
    }
  }, [concern, departmentManual]);

  const handleToggleProfileConsent = (checked: boolean) => {
    setUseProfileConsent(checked);
    if (checked) {
      if (profile.displayName && !patientName.trim()) setPatientName(profile.displayName);
      if (profile.age && !patientAge.trim()) setPatientAge(profile.age);
    }
  };

  const activeHospital = useMemo(
    () =>
      (selectedHospitalOverride?.id === selectedHospitalId ? selectedHospitalOverride : null) ||
      liveHospitals.find((h) => h.id === selectedHospitalId) ||
      null,
    [selectedHospitalOverride, liveHospitals, selectedHospitalId]
  );

  const handleSelectHospital = (id: string) => {
    setSelectedHospitalId(id);
    const match =
      (selectedHospitalOverride?.id === id ? selectedHospitalOverride : null) ||
      liveHospitals.find((h) => h.id === id);
    if (match) {
      setHospitalName(match.name);
      setHospitalAddress(match.address);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveHospital = activeHospital
      ? {
          id: activeHospital.id,
          name: hospitalName.trim() || activeHospital.name,
          address: hospitalAddress.trim() || activeHospital.address,
          phone: activeHospital.phone,
          website: sanitizeExternalUrl(activeHospital.website),
        }
      : hospitalName.trim()
      ? {
          id: selectedHospitalId || initialAppointment?.hospitalId || 'unselected',
          name: hospitalName.trim(),
          address: hospitalAddress.trim() || 'Confirm address before visiting',
          phone: initialAppointment?.hospitalPhone ?? null,
          website: initialAppointment?.portalUrl ?? null,
        }
      : null;

    const effectiveScanCtx: ScanToOpContext | null =
      selectedRegionName.trim() || scanSummaryRef.trim()
        ? {
            regionId: scanContext?.regionId || initialAppointment?.selectedRegionId || 'custom',
            regionName: selectedRegionName.trim(),
            reportedSymptoms: concern.trim(),
            scanSummaryRef: scanSummaryRef.trim(),
            consentToSave: true,
            createdAt: scanContext?.createdAt || new Date().toISOString(),
          }
        : null;

    const built = buildOpRecordFromContext({
      hospital: effectiveHospital,
      scanContext: effectiveScanCtx,
      patientName,
      patientAge,
      concern,
      department,
      visitDate,
      slot,
      referenceNumber: referenceNumber.trim() || generateOpReferenceId(),
      status,
      confirmationReference: confirmationRef,
      appointmentPreference: appointmentPreference.trim(),
      patientPhone: useProfileConsent ? profile.phone || '' : initialAppointment?.patientPhone || '',
      bloodGroup: useProfileConsent ? profile.bloodGroup || 'Unknown' : initialAppointment?.bloodGroup || 'Unknown',
      existing: initialAppointment,
    });

    if (!built.valid || !built.appointment) {
      setFormError(built.error || 'Please review required fields.');
      return;
    }

    setFormError(null);
    onSaveAppointment({
      ...built.appointment,
      departmentSuggested: !departmentManual,
    });
  };

  const hasSavedProfile = Boolean(profile.displayName || profile.age);

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-3 -ml-2 rounded-xl text-sm font-semibold text-[#07585E] hover:bg-white/80 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to My OP</span>
        </button>

        <button
          type="button"
          onClick={onPreviewSample}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-[#FEF3C7] border border-[#F59E0B]/40 text-[#92400E] text-xs font-bold hover:bg-[#FDE68A] cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>View sample card</span>
        </button>
      </div>

      {/* Emergency Priority Strip */}
      <div className="rounded-2xl bg-[#FEE2E2] border border-[#DC2626]/45 p-3.5 text-[#7F1D1D] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
          <p className="text-xs leading-snug">
            <strong>Emergency?</strong> Skip OP forms — call 112 or head to the nearest emergency department immediately.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href="tel:112"
            className="min-h-[38px] px-3 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-bold inline-flex items-center gap-1"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>Call 112</span>
          </a>
          <button
            type="button"
            onClick={onFindHospitals}
            className="min-h-[38px] px-3 rounded-lg bg-white border border-[#DC2626]/35 text-[#991B1B] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Hospitals</span>
          </button>
        </div>
      </div>

      <div>
        <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight text-[#152C37]">
          {isEditing ? 'Update OP Visit Request' : 'Generate OP Visit Request'}
        </h1>
        <p className="text-xs sm:text-sm text-[#4C6771] mt-0.5">
          Only <strong>3 fields</strong> required: Patient name, Age, and Reported health problem. Automatically generates a local reference ID and timestamp.
        </p>
      </div>

      <div className="rounded-2xl bg-[#EAF6FB] border border-[#008B89]/25 p-3.5 text-xs text-[#152C37] flex items-start gap-2.5">
        <Info className="w-4 h-4 text-[#008B89] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Creating a card saves a <strong>Draft OP Visit Request</strong> locally on your device. It does <strong>not</strong> book an appointment or assign a doctor or queue token. Confirm bookings through the hospital’s official website, phone desk, or{' '}
          <a
            href="https://ors.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-bold text-[#008B89] underline"
          >
            ORS portal
          </a>
          .
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-white border border-[#D2E8EE] shadow-xs p-4 sm:p-5 space-y-4"
      >
        {/* Consent-based profile prefill */}
        {!isEditing && hasSavedProfile && (
          <label className="flex items-start gap-2.5 rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={useProfileConsent}
              onChange={(e) => handleToggleProfileConsent(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-[#008B89] shrink-0"
            />
            <span className="text-xs text-[#152C37] leading-relaxed">
              Prefill my saved profile details ({[profile.displayName, profile.age ? `Age ${profile.age}` : ''].filter(Boolean).join(', ')}) with my permission.
            </span>
          </label>
        )}

        {/* THE 3 REQUIRED FIELDS */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8">
            <label htmlFor="create-op-patient" className="block text-xs font-bold text-[#152C37] mb-1">
              Patient name *
            </label>
            <input
              id="create-op-patient"
              type="text"
              required
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              placeholder="Full name as on ID"
              className="w-full min-h-[46px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37] focus:outline-none focus:ring-2 focus:ring-[#008B89]"
            />
          </div>

          <div className="sm:col-span-4">
            <label htmlFor="create-op-age" className="block text-xs font-bold text-[#152C37] mb-1">
              Age *
            </label>
            <input
              id="create-op-age"
              type="number"
              required
              min={0}
              max={120}
              value={patientAge}
              onChange={(e) => setPatientAge(e.target.value)}
              placeholder="Years"
              className="w-full min-h-[46px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37] focus:outline-none focus:ring-2 focus:ring-[#008B89]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="create-op-concern" className="block text-xs font-bold text-[#152C37] mb-1">
            Reported health problem *
          </label>
          <input
            id="create-op-concern"
            type="text"
            required
            value={concern}
            onChange={(e) => setConcern(e.target.value)}
            placeholder="e.g. kidney discomfort, knee pain, fever and cough"
            className="w-full min-h-[46px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37] focus:outline-none focus:ring-2 focus:ring-[#008B89]"
          />
          <p className="text-[11px] text-[#07585E] mt-1">
            Suggested department (navigation only — confirm with hospital): <strong>{department}</strong>
          </p>
        </div>

        {/* Auto-suggested hospital, scan context & reference summary */}
        <div className="rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] p-3.5 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[11px] text-[#4C6771]">Local My OP Draft ID (not a hospital booking number)</span>
              <div className="font-mono font-extrabold text-[#07585E]">{referenceNumber}</div>
            </div>
            <button
              type="button"
              onClick={() => setReferenceNumber(generateOpReferenceId())}
              className="min-h-[32px] px-2.5 rounded-lg bg-white border border-[#D2E8EE] text-[#07585E] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>New ID</span>
            </button>
          </div>
          <div className="flex flex-wrap items-start justify-between gap-2 pt-2 border-t border-[#E2EFF4]">
            <div className="min-w-0 flex-1 space-y-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[#4C6771]">Selected hospital</span>
                {selectedHospitalId && selectedHospitalId !== 'unselected' && (
                  <span className="px-1.5 py-0.5 rounded bg-white border border-[#D2E8EE] text-[10px] font-mono text-[#07585E]">
                    ID: {selectedHospitalId.slice(0, 18)}
                  </span>
                )}
              </div>
              <div className="font-bold text-[#152C37]">
                {hospitalName || 'Not selected yet — choose a verified hospital'}
              </div>
              {hospitalAddress && (
                <div className="text-[11px] text-[#4C6771] leading-snug">{hospitalAddress}</div>
              )}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {activeHospital?.phone && sanitizePhoneHref(activeHospital.phone) && (
                  <a
                    href={sanitizePhoneHref(activeHospital.phone) || undefined}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#008B89] hover:underline"
                  >
                    <PhoneCall className="w-3 h-3" />
                    <span>{activeHospital.phone}</span>
                  </a>
                )}
                {activeHospital?.website && sanitizeExternalUrl(activeHospital.website) && (
                  <a
                    href={sanitizeExternalUrl(activeHospital.website) || undefined}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#008B89] hover:underline"
                  >
                    <span>Official booking website</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={onFindHospitals}
              className="min-h-[32px] px-2.5 rounded-lg bg-[#008B89] text-white font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <MapPin className="w-3 h-3" />
              <span>{hospitalName ? 'Change' : 'Find'}</span>
            </button>
          </div>
          {(selectedRegionName || scanSummaryRef) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#E2EFF4]">
              <div>
                <label htmlFor="create-op-region" className="block text-[10.5px] font-semibold text-[#4C6771]">
                  Anatomical region
                </label>
                <input
                  id="create-op-region"
                  type="text"
                  value={selectedRegionName}
                  onChange={(e) => setSelectedRegionName(e.target.value)}
                  className="w-full mt-0.5 min-h-[36px] rounded-lg bg-white border border-[#D2E8EE] px-2.5 text-xs font-semibold text-[#152C37]"
                />
              </div>
              <div>
                <label htmlFor="create-op-scan-ref" className="block text-[10.5px] font-semibold text-[#4C6771]">
                  Scan summary reference
                </label>
                <input
                  id="create-op-scan-ref"
                  type="text"
                  value={scanSummaryRef}
                  onChange={(e) => setScanSummaryRef(e.target.value)}
                  className="w-full mt-0.5 min-h-[36px] rounded-lg bg-white border border-[#D2E8EE] px-2.5 text-xs font-mono font-bold text-[#07585E]"
                />
              </div>
            </div>
          )}
          <div className="pt-2 border-t border-[#E2EFF4]">
            <label htmlFor="create-op-pref" className="block text-[10.5px] font-semibold text-[#4C6771] mb-0.5">
              Appointment preference
            </label>
            <input
              id="create-op-pref"
              type="text"
              value={appointmentPreference}
              onChange={(e) => setAppointmentPreference(e.target.value)}
              placeholder="e.g. Morning consultation, wheelchair access needed"
              className="w-full min-h-[36px] rounded-lg bg-white border border-[#D2E8EE] px-2.5 text-xs text-[#152C37]"
            />
          </div>
        </div>

        {/* Collapsible Optional / Status Controls */}
        <button
          type="button"
          onClick={() => setShowOptional((v) => !v)}
          className="text-xs font-bold text-[#008B89] hover:underline cursor-pointer"
        >
          {showOptional ? 'Hide optional hospital, department & status details' : 'Customize hospital, department, date or status (optional)'}
        </button>

        {showOptional && (
          <div className="space-y-3 pt-2 border-t border-[#EEF5F8]">
            {liveHospitals.length > 0 && (
              <div>
                <label htmlFor="create-op-live-select" className="block text-xs font-bold text-[#152C37] mb-1">
                  Verified nearby hospital results
                </label>
                <select
                  id="create-op-live-select"
                  value={selectedHospitalId}
                  onChange={(e) => handleSelectHospital(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
                >
                  <option value="">— None selected yet —</option>
                  {liveHospitals.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name}
                      {h.straightLineKm !== null ? ` (${h.straightLineKm.toFixed(1)} km)` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="create-op-hospital" className="block text-xs font-bold text-[#152C37] mb-1">
                  Hospital name
                </label>
                <input
                  id="create-op-hospital"
                  type="text"
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                  placeholder="Confirm hospital name"
                  className="w-full min-h-[44px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
                />
              </div>
              <div>
                <label htmlFor="create-op-dept" className="block text-xs font-bold text-[#152C37] mb-1">
                  Department
                </label>
                <select
                  id="create-op-dept"
                  value={department}
                  onChange={(e) => {
                    setDepartment(e.target.value);
                    setDepartmentManual(true);
                  }}
                  className="w-full min-h-[44px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
                >
                  {OP_DEPARTMENT_OPTIONS.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="create-op-date" className="block text-xs font-bold text-[#152C37] mb-1">
                  Preferred date
                </label>
                <input
                  id="create-op-date"
                  type="date"
                  value={visitDate}
                  onChange={(e) => setVisitDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
                />
              </div>
              <div>
                <label htmlFor="create-op-slot" className="block text-xs font-bold text-[#152C37] mb-1">
                  Preferred time window
                </label>
                <input
                  id="create-op-slot"
                  list="op-slot-list"
                  type="text"
                  value={slot}
                  onChange={(e) => setSlot(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
                />
                <datalist id="op-slot-list">
                  {SLOT_SUGGESTIONS.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </div>
              <div>
                <label htmlFor="create-op-status" className="block text-xs font-bold text-[#152C37] mb-1">
                  Request status
                </label>
                <select
                  id="create-op-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as OpStatus)}
                  className="w-full min-h-[44px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
                >
                  {USER_EDITABLE_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {OP_STATUS_META[st].label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="create-op-conf" className="block text-xs font-bold text-[#152C37] mb-1">
                  Hospital confirmation ref (if received)
                </label>
                <input
                  id="create-op-conf"
                  type="text"
                  value={confirmationRef}
                  onChange={(e) => setConfirmationRef(e.target.value)}
                  placeholder="Only enter real hospital confirmation"
                  className="w-full min-h-[44px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
                />
              </div>
            </div>

            {activeHospital?.website && (
              <a
                href={activeHospital.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#008B89] hover:underline"
              >
                <span>Open {activeHospital.name} official portal</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        )}

        {formError && (
          <p className="text-xs font-semibold text-[#DC2626]" role="alert">
            {formError}
          </p>
        )}

        <button
          type="submit"
          className="w-full min-h-[48px] rounded-xl bg-[#008B89] text-white text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-[#07585E] transition cursor-pointer"
        >
          <BookmarkPlus className="w-4 h-4" />
          <span>{isEditing ? 'Save OP request changes' : 'Generate OP Visit Request Card'}</span>
        </button>
      </form>
    </div>
  );
};
