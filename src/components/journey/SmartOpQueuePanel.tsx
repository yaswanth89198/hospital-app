import React, { useState } from 'react';
import { Clock, Info, Plus, Trash2, CheckCircle2, AlertTriangle } from 'lucide-react';
import {
  filterByProfile,
  makeId,
  makeMeta,
} from '../../services/patientJourneyStore';
import type {
  OpQueueRecord,
  PatientJourneyDatabase,
} from '../../services/patientJourneyTypes';
import type { OpAppointment } from '../../services/types';

interface SmartOpQueuePanelProps {
  db: PatientJourneyDatabase;
  activeProfileId: string;
  appointments: OpAppointment[];
  onMutate: (updater: (prev: PatientJourneyDatabase) => PatientJourneyDatabase) => Promise<unknown>;
}

const STATUS_LABELS: Record<OpQueueRecord['status'], { label: string; cls: string }> = {
  scheduled: { label: 'Scheduled', cls: 'bg-[#EAF6FB] text-[#07585E] border-[#CFE4EC]' },
  checked_in: { label: 'Checked In', cls: 'bg-sky-50 text-sky-900 border-sky-200' },
  waiting: { label: 'Waiting', cls: 'bg-amber-50 text-amber-900 border-amber-200' },
  called: { label: 'Token Called', cls: 'bg-emerald-50 text-emerald-900 border-emerald-200' },
  in_consultation: { label: 'In Consultation', cls: 'bg-[#DFF3F2] text-[#07585E] border-[#008B89]/30' },
  completed: { label: 'Completed', cls: 'bg-emerald-50 text-emerald-900 border-emerald-200' },
  missed: { label: 'Missed', cls: 'bg-red-50 text-red-900 border-red-200' },
  cancelled: { label: 'Cancelled', cls: 'bg-slate-100 text-slate-700 border-slate-300' },
};

export const SmartOpQueuePanel: React.FC<SmartOpQueuePanelProps> = ({
  db,
  activeProfileId,
  appointments,
  onMutate,
}) => {
  const queues = filterByProfile(db.opQueues, activeProfileId);
  const [showForm, setShowForm] = useState(false);
  const [hospitalName, setHospitalName] = useState('');
  const [department, setDepartment] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [tokenNumber, setTokenNumber] = useState('');
  const [servingToken, setServingToken] = useState('');
  const [waitNote, setWaitNote] = useState('');
  const [visitDate, setVisitDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [linkedOpId, setLinkedOpId] = useState('');

  const realOps = appointments.filter((a) => !a.isSample && a.source !== 'sample_preview');

  const handlePrefillFromOp = (opId: string) => {
    setLinkedOpId(opId);
    const op = realOps.find((o) => o.id === opId);
    if (!op) return;
    setHospitalName(op.hospitalName || '');
    setDepartment(op.department || '');
    setDoctorName(op.doctorName || '');
    setVisitDate(/^\d{4}-\d{2}-\d{2}$/.test(op.visitDate) ? op.visitDate : new Date().toISOString().slice(0, 10));
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hospitalName.trim() && !tokenNumber.trim()) return;
    const record: OpQueueRecord = {
      ...makeMeta('local_user', activeProfileId, {
        id: makeId('queue'),
        source: 'user_manual',
        verificationStatus: 'user_confirmed',
        consentStatus: 'granted',
      }),
      linkedOpId: linkedOpId || undefined,
      hospitalName: hospitalName.trim() || 'Hospital (user entry)',
      department: department.trim(),
      doctorName: doctorName.trim(),
      tokenNumber: tokenNumber.trim(),
      visitDate,
      mode: 'manual',
      status: tokenNumber.trim() ? 'waiting' : 'scheduled',
      currentlyServingToken: servingToken.trim(),
      estimatedWaitNote: waitNote.trim(),
      notes: '',
    };
    await onMutate((prev) => ({ ...prev, opQueues: [record, ...prev.opQueues] }));
    setHospitalName('');
    setDepartment('');
    setDoctorName('');
    setTokenNumber('');
    setServingToken('');
    setWaitNote('');
    setLinkedOpId('');
    setShowForm(false);
  };

  const updateQueue = async (id: string, patch: Partial<OpQueueRecord>) => {
    await onMutate((prev) => ({
      ...prev,
      opQueues: prev.opQueues.map((q) =>
        q.id === id ? { ...q, ...patch, updatedAt: new Date().toISOString() } : q
      ),
    }));
  };

  const deleteQueue = async (id: string) => {
    await onMutate((prev) => ({
      ...prev,
      opQueues: prev.opQueues.filter((q) => q.id !== id),
    }));
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-950 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold">Manual Queue Mode — Live HMS Integration Unavailable</p>
          <p className="leading-relaxed">
            AnatoScan AI is not connected to a live hospital queue server. Enter only the token number and wait time stated at the hospital counter. No token positions or wait times are generated automatically.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold text-[#152C37]">Smart OP Queue Tracker</h3>
          <p className="text-xs text-[#4C6771]">Track your physical token slip and counter updates privately on this device.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="min-h-[42px] px-3.5 rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Close form' : 'Add token'}</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} className="rounded-2xl bg-white border border-[#008B89]/35 p-4 space-y-3 shadow-xs">
          {realOps.length > 0 && (
            <label className="block text-xs space-y-1">
              <span className="font-bold text-[#152C37]">Link from saved OP card (optional)</span>
              <select
                value={linkedOpId}
                onChange={(e) => handlePrefillFromOp(e.target.value)}
                className="w-full min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-xs text-[#152C37]"
              >
                <option value="">Enter manually</option>
                {realOps.map((op) => (
                  <option key={op.id} value={op.id}>
                    {op.referenceNumber} — {op.hospitalName} ({op.department || 'OP'})
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Hospital name *</span>
              <input
                type="text"
                required
                value={hospitalName}
                onChange={(e) => setHospitalName(e.target.value)}
                placeholder="From your OP slip"
                className="w-full min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-[#152C37]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Department</span>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g., General Medicine"
                className="w-full min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-[#152C37]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Your token number</span>
              <input
                type="text"
                value={tokenNumber}
                onChange={(e) => setTokenNumber(e.target.value)}
                placeholder="Printed on hospital slip"
                className="w-full min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-[#152C37]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Currently serving (if announced)</span>
              <input
                type="text"
                value={servingToken}
                onChange={(e) => setServingToken(e.target.value)}
                placeholder="Leave blank if unknown"
                className="w-full min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-[#152C37]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Visit date</span>
              <input
                type="date"
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                className="w-full min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-[#152C37]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Wait time stated by counter</span>
              <input
                type="text"
                value={waitNote}
                onChange={(e) => setWaitNote(e.target.value)}
                placeholder="e.g., Staff said ~20 min"
                className="w-full min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-[#152C37]"
              />
            </label>
          </div>

          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white text-xs font-bold cursor-pointer"
          >
            Save manual queue entry
          </button>
        </form>
      )}

      {queues.length === 0 ? (
        <div className="rounded-2xl bg-white border border-dashed border-[#CBE4EB] p-6 text-center text-xs text-[#4C6771] space-y-1">
          <Clock className="w-6 h-6 text-[#008B89] mx-auto" />
          <p className="font-bold text-[#152C37]">No active queue entries</p>
          <p>Tap &ldquo;Add token&rdquo; after receiving your printed slip at the hospital registration desk.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {queues.map((q) => {
            const meta = STATUS_LABELS[q.status];
            return (
              <article key={q.id} className="rounded-2xl bg-white border border-[#D2E8EE] p-4 space-y-3 shadow-2xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-md border text-[10.5px] font-bold ${meta.cls}`}>
                        {meta.label}
                      </span>
                      <span className="text-[10.5px] font-semibold text-[#5B7580]">
                        Manual entry · {q.visitDate}
                      </span>
                    </div>
                    <h4 className="text-sm font-extrabold text-[#152C37] mt-1">{q.hospitalName}</h4>
                    <p className="text-xs text-[#4C6771]">
                      {[q.department, q.doctorName].filter(Boolean).join(' · ') || 'Department not specified'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteQueue(q.id)}
                    aria-label="Delete queue entry"
                    className="w-9 h-9 rounded-xl hover:bg-red-50 text-red-600 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  <div className="rounded-xl bg-[#F3FAFD] border border-[#DCEBF0] p-2.5">
                    <div className="text-[10px] font-bold uppercase text-[#5B7580]">Your Token</div>
                    <div className="text-base font-extrabold text-[#07585E] mt-0.5">
                      {q.tokenNumber || 'Not entered'}
                    </div>
                  </div>
                  <label className="rounded-xl bg-[#F3FAFD] border border-[#DCEBF0] p-2.5 block">
                    <span className="text-[10px] font-bold uppercase text-[#5B7580]">Now Serving (manual)</span>
                    <input
                      type="text"
                      value={q.currentlyServingToken}
                      onChange={(e) => void updateQueue(q.id, { currentlyServingToken: e.target.value })}
                      placeholder="Update from display"
                      className="mt-1 w-full bg-white border border-[#D2E8EE] rounded-lg px-2 py-1 text-xs font-bold text-[#152C37]"
                    />
                  </label>
                  <label className="rounded-xl bg-[#F3FAFD] border border-[#DCEBF0] p-2.5 block">
                    <span className="text-[10px] font-bold uppercase text-[#5B7580]">Status</span>
                    <select
                      value={q.status}
                      onChange={(e) =>
                        void updateQueue(q.id, { status: e.target.value as OpQueueRecord['status'] })
                      }
                      className="mt-1 w-full bg-white border border-[#D2E8EE] rounded-lg px-2 py-1 text-xs font-bold text-[#152C37]"
                    >
                      {(Object.keys(STATUS_LABELS) as OpQueueRecord['status'][]).map((s) => (
                        <option key={s} value={s}>
                          {STATUS_LABELS[s].label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {q.estimatedWaitNote && (
                  <p className="text-xs text-[#4C6771] inline-flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>Counter note: {q.estimatedWaitNote}</span>
                  </p>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => void updateQueue(q.id, { status: 'checked_in', checkedInAt: new Date().toISOString() })}
                    className="min-h-[36px] px-3 rounded-lg bg-[#EAF6FB] text-[#07585E] text-[11px] font-bold cursor-pointer"
                  >
                    Mark Checked In
                  </button>
                  <button
                    type="button"
                    onClick={() => void updateQueue(q.id, { status: 'completed' })}
                    className="min-h-[36px] px-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Completed</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
