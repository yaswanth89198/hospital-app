import React, { useState } from 'react';
import { ArrowRightLeft, CalendarPlus, Plus, Trash2 } from 'lucide-react';
import { filterByProfile, makeId, makeMeta } from '../../services/patientJourneyStore';
import type {
  DoctorReferralRecord,
  PatientJourneyDatabase,
  ReferralStatus,
} from '../../services/patientJourneyTypes';

interface DoctorReferralTrackerPanelProps {
  db: PatientJourneyDatabase;
  activeProfileId: string;
  onMutate: (updater: (prev: PatientJourneyDatabase) => PatientJourneyDatabase) => Promise<unknown>;
  onAddCalendarEvent?: (ev: {
    title: string;
    date: string;
    category: 'followup' | 'appointment' | 'report_date' | 'test_prep';
    notes?: string;
  }) => void;
}

const REF_STATUS_LABEL: Record<ReferralStatus, string> = {
  pending_appointment: 'Pending Booking',
  appointment_scheduled: 'Scheduled',
  visited: 'Visited',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export const DoctorReferralTrackerPanel: React.FC<DoctorReferralTrackerPanelProps> = ({
  db,
  activeProfileId,
  onMutate,
  onAddCalendarEvent,
}) => {
  const referrals = filterByProfile(db.referrals, activeProfileId);
  const [showForm, setShowForm] = useState(false);
  const [fromDoctor, setFromDoctor] = useState('');
  const [fromHospital, setFromHospital] = useState('');
  const [toSpecialty, setToSpecialty] = useState('');
  const [toDoctor, setToDoctor] = useState('');
  const [toHospital, setToHospital] = useState('');
  const [reason, setReason] = useState('');
  const [urgencyNote, setUrgencyNote] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!toSpecialty.trim() && !toHospital.trim()) return;
    const rec: DoctorReferralRecord = {
      ...makeMeta('local_user', activeProfileId, {
        id: makeId('ref'),
        source: 'user_manual',
        verificationStatus: 'user_confirmed',
        consentStatus: 'granted',
      }),
      referringDoctor: fromDoctor.trim(),
      referringHospital: fromHospital.trim(),
      referredToSpecialty: toSpecialty.trim(),
      referredToDoctor: toDoctor.trim(),
      referredToHospital: toHospital.trim(),
      referralDate: new Date().toISOString().slice(0, 10),
      reason: reason.trim(),
      urgencyNote: urgencyNote.trim(),
      status: 'pending_appointment',
      followUpDate: followUpDate || undefined,
    };
    await onMutate((prev) => ({ ...prev, referrals: [rec, ...prev.referrals] }));
    setFromDoctor('');
    setFromHospital('');
    setToSpecialty('');
    setToDoctor('');
    setToHospital('');
    setReason('');
    setUrgencyNote('');
    setFollowUpDate('');
    setShowForm(false);
  };

  const updateStatus = async (id: string, status: ReferralStatus) => {
    await onMutate((prev) => ({
      ...prev,
      referrals: prev.referrals.map((r) =>
        r.id === id ? { ...r, status, updatedAt: new Date().toISOString() } : r
      ),
    }));
  };

  const removeReferral = async (id: string) => {
    await onMutate((prev) => ({
      ...prev,
      referrals: prev.referrals.filter((r) => r.id !== id),
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold text-[#152C37]">Doctor Referral Tracker</h3>
          <p className="text-xs text-[#4C6771]">
            Keep track of referrals between clinics and specialists. AnatoScan AI never invents doctor names or urgency levels.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="min-h-[42px] px-3.5 rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Close' : 'Add Referral'}</span>
        </button>
      </div>

      {toast && (
        <div role="status" className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-900">
          {toast}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleAdd} className="rounded-2xl bg-white border border-[#008B89]/35 p-4 space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Referring doctor</span>
              <input type="text" value={fromDoctor} onChange={(e) => setFromDoctor(e.target.value)} className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Referring clinic / hospital</span>
              <input type="text" value={fromHospital} onChange={(e) => setFromHospital(e.target.value)} className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Referred specialty *</span>
              <input type="text" required value={toSpecialty} onChange={(e) => setToSpecialty(e.target.value)} placeholder="e.g., Cardiology, Orthopedics" className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Referred hospital / specialist</span>
              <input type="text" value={toHospital} onChange={(e) => setToHospital(e.target.value)} className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Reason on referral letter</span>
              <input type="text" value={reason} onChange={(e) => setReason(e.target.value)} className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Target visit date (if stated)</span>
              <input type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="font-bold text-[#152C37]">Urgency note written by clinician (verbatim only)</span>
            <input type="text" value={urgencyNote} onChange={(e) => setUrgencyNote(e.target.value)} placeholder="Leave blank if not printed on slip" className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
          </label>
          <button type="submit" className="min-h-[44px] px-5 rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white text-xs font-bold cursor-pointer">
            Save Referral
          </button>
        </form>
      )}

      {referrals.length === 0 ? (
        <div className="rounded-2xl bg-white border border-dashed border-[#CBE4EB] p-6 text-center text-xs text-[#4C6771] space-y-1">
          <ArrowRightLeft className="w-6 h-6 text-[#008B89] mx-auto" />
          <p className="font-bold text-[#152C37]">No referrals recorded</p>
          <p>Log specialist referrals so you do not lose referral slips between visits.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {referrals.map((r) => (
            <article key={r.id} className="rounded-2xl bg-white border border-[#D2E8EE] p-4 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-extrabold text-[#152C37]">
                    {r.referredToSpecialty || 'Specialist Referral'}
                    {r.referredToHospital ? ` — ${r.referredToHospital}` : ''}
                  </h4>
                  <p className="text-[#4C6771] mt-0.5">
                    From: {[r.referringDoctor && `Dr. ${r.referringDoctor}`, r.referringHospital].filter(Boolean).join(', ') || 'Not specified'} · {r.referralDate}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={r.status}
                    onChange={(e) => void updateStatus(r.id, e.target.value as ReferralStatus)}
                    className="min-h-[34px] rounded-lg bg-[#F3FAFD] border border-[#D2E8EE] px-2 font-bold text-[#07585E]"
                  >
                    {(Object.keys(REF_STATUS_LABEL) as ReferralStatus[]).map((s) => (
                      <option key={s} value={s}>{REF_STATUS_LABEL[s]}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => void removeReferral(r.id)}
                    className="w-8 h-8 rounded-lg hover:bg-red-50 text-red-600 flex items-center justify-center cursor-pointer"
                    aria-label="Delete referral"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              {r.reason && <p className="text-[#152C37]"><strong>Reason:</strong> {r.reason}</p>}
              {r.urgencyNote && (
                <p className="text-amber-950 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                  <strong>Clinician note:</strong> {r.urgencyNote}
                </p>
              )}
              {r.followUpDate && onAddCalendarEvent && (
                <button
                  type="button"
                  onClick={() => {
                    onAddCalendarEvent({
                      title: `Referral Visit: ${r.referredToSpecialty || r.referredToHospital}`,
                      date: r.followUpDate!,
                      category: 'followup',
                      notes: r.reason || 'Confirm appointment with specialist hospital.',
                    });
                    setToast(`Added referral reminder for ${r.followUpDate}.`);
                    setTimeout(() => setToast(null), 3500);
                  }}
                  className="min-h-[36px] px-3 rounded-lg bg-[#EAF6FB] text-[#07585E] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  <span>Add {r.followUpDate} to Calendar</span>
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
