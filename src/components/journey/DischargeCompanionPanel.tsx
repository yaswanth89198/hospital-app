import React, { useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  FileText,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  filterByProfile,
  makeId,
  makeMeta,
  saveLocalDocumentBlob,
} from '../../services/patientJourneyStore';
import type {
  DischargeChecklistItem,
  DischargeRecord,
  PatientJourneyDatabase,
} from '../../services/patientJourneyTypes';

interface DischargeCompanionPanelProps {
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

export const DischargeCompanionPanel: React.FC<DischargeCompanionPanelProps> = ({
  db,
  activeProfileId,
  onMutate,
  onAddCalendarEvent,
}) => {
  const discharges = filterByProfile(db.discharges, activeProfileId);
  const [showForm, setShowForm] = useState(false);
  const [hospitalName, setHospitalName] = useState('');
  const [dischargeDate, setDischargeDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [doctorName, setDoctorName] = useState('');
  const [rawSummary, setRawSummary] = useState('');
  const [redFlags, setRedFlags] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpNotes, setFollowUpNotes] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [newTaskText, setNewTaskText] = useState<Record<string, string>>({});
  const [reminderNotice, setReminderNotice] = useState<string | null>(null);

  const handleSaveDischarge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hospitalName.trim()) return;

    let blobId: string | undefined;
    let fileName: string | undefined;
    if (selectedFile) {
      const meta = await saveLocalDocumentBlob(selectedFile, {
        ownerId: 'local_user',
        patientProfileId: activeProfileId,
        fileName: selectedFile.name,
        mimeType: selectedFile.type || 'application/octet-stream',
        category: 'discharge',
      });
      blobId = meta.id;
      fileName = meta.fileName;
    }

    const lines = rawSummary
      .split(/\n+/)
      .map((l) => l.trim())
      .filter((l) => l.length >= 4)
      .slice(0, 8);

    const checklist: DischargeChecklistItem[] = lines.map((line) => ({
      id: makeId('dchk'),
      text: line,
      sourceQuote: line,
      category: 'other',
      confirmedByPatient: false,
      completed: false,
    }));

    const rec: DischargeRecord = {
      ...makeMeta('local_user', activeProfileId, {
        id: makeId('disch'),
        source: 'user_manual',
        verificationStatus: 'unverified',
        consentStatus: 'granted',
      }),
      hospitalName: hospitalName.trim(),
      dischargeDate,
      doctorName: doctorName.trim(),
      department: '',
      rawSummaryText: rawSummary.trim(),
      redFlagsDocumented: redFlags.trim(),
      followUpDate: followUpDate || undefined,
      followUpNotes: followUpNotes.trim(),
      checklist,
      attachedBlobId: blobId,
      attachedFileName: fileName,
    };

    await onMutate((prev) => ({ ...prev, discharges: [rec, ...prev.discharges] }));
    setHospitalName('');
    setDoctorName('');
    setRawSummary('');
    setRedFlags('');
    setFollowUpDate('');
    setFollowUpNotes('');
    setSelectedFile(null);
    setShowForm(false);
  };

  const toggleItem = async (
    dischargeId: string,
    itemId: string,
    field: 'completed' | 'confirmedByPatient'
  ) => {
    await onMutate((prev) => ({
      ...prev,
      discharges: prev.discharges.map((d) =>
        d.id === dischargeId
          ? {
              ...d,
              checklist: d.checklist.map((item) =>
                item.id === itemId ? { ...item, [field]: !item[field] } : item
              ),
              updatedAt: new Date().toISOString(),
            }
          : d
      ),
    }));
  };

  const addChecklistItem = async (dischargeId: string) => {
    const text = (newTaskText[dischargeId] || '').trim();
    if (!text) return;
    await onMutate((prev) => ({
      ...prev,
      discharges: prev.discharges.map((d) =>
        d.id === dischargeId
          ? {
              ...d,
              checklist: [
                ...d.checklist,
                {
                  id: makeId('dchk'),
                  text,
                  category: 'other',
                  confirmedByPatient: true,
                  completed: false,
                },
              ],
              updatedAt: new Date().toISOString(),
            }
          : d
      ),
    }));
    setNewTaskText((prev) => ({ ...prev, [dischargeId]: '' }));
  };

  const removeDischarge = async (id: string) => {
    await onMutate((prev) => ({
      ...prev,
      discharges: prev.discharges.filter((d) => d.id !== id),
    }));
  };

  const handleScheduleFollowUp = (d: DischargeRecord) => {
    if (!d.followUpDate || !onAddCalendarEvent) return;
    onAddCalendarEvent({
      title: `Follow-up — ${d.hospitalName}`,
      date: d.followUpDate,
      category: 'followup',
      notes: d.followUpNotes || `From discharge summary (${d.dischargeDate}). Confirm with hospital.`,
    });
    setReminderNotice(`Added follow-up reminder for ${d.followUpDate} to Health Calendar.`);
    setTimeout(() => setReminderNotice(null), 4000);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold text-[#152C37]">Discharge Companion</h3>
          <p className="text-xs text-[#4C6771]">
            Store your hospital discharge sheet privately on this device (IndexedDB) and turn documented instructions into a checklist. Never invents diagnoses or medicines.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="min-h-[42px] px-3.5 rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Close' : 'Add discharge summary'}</span>
        </button>
      </div>

      {reminderNotice && (
        <div role="status" className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-900">
          {reminderNotice}
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSaveDischarge} className="rounded-2xl bg-white border border-[#008B89]/35 p-4 space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Hospital name *</span>
              <input
                type="text"
                required
                value={hospitalName}
                onChange={(e) => setHospitalName(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Discharge date *</span>
              <input
                type="date"
                required
                value={dischargeDate}
                onChange={(e) => setDischargeDate(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Doctor (from sheet)</span>
              <input
                type="text"
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3"
              />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="font-bold text-[#152C37]">
              Documented instructions (one line per checklist item — copied verbatim from sheet)
            </span>
            <textarea
              rows={4}
              value={rawSummary}
              onChange={(e) => setRawSummary(e.target.value)}
              placeholder="Paste exact instructions printed on your discharge sheet..."
              className="w-full rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] p-3"
            />
          </label>

          <label className="block space-y-1">
            <span className="font-bold text-[#152C37]">
              Warning signs listed by doctor (verbatim only)
            </span>
            <input
              type="text"
              value={redFlags}
              onChange={(e) => setRedFlags(e.target.value)}
              placeholder="e.g., Return if fever, severe pain, or bleeding"
              className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Follow-up date (if printed)</span>
              <input
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Attach discharge PDF/image (stored locally)</span>
              <input
                type="file"
                accept="application/pdf,image/*"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-2.5 py-1.5"
              />
            </label>
          </div>

          <button
            type="submit"
            className="min-h-[44px] px-5 rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white text-xs font-bold cursor-pointer"
          >
            Save Discharge Companion
          </button>
        </form>
      )}

      {discharges.length === 0 ? (
        <div className="rounded-2xl bg-white border border-dashed border-[#CBE4EB] p-6 text-center text-xs text-[#4C6771] space-y-1">
          <FileText className="w-6 h-6 text-[#008B89] mx-auto" />
          <p className="font-bold text-[#152C37]">No discharge summaries saved</p>
          <p>Add your discharge instructions to keep follow-ups and checklists organized.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {discharges.map((d) => (
            <article key={d.id} className="rounded-2xl bg-white border border-[#D2E8EE] p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-extrabold text-[#152C37]">{d.hospitalName}</h4>
                  <p className="text-xs text-[#4C6771]">
                    Discharged: {d.dischargeDate}
                    {d.doctorName ? ` · Dr. ${d.doctorName}` : ''}
                    {d.attachedFileName ? ` · Local file: ${d.attachedFileName}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void removeDischarge(d.id)}
                  className="w-8 h-8 rounded-lg hover:bg-red-50 text-red-600 flex items-center justify-center cursor-pointer"
                  aria-label="Delete discharge record"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {d.redFlagsDocumented && (
                <div className="rounded-xl bg-red-50 border border-red-200 p-2.5 text-xs text-red-900 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    <strong>Warning signs listed on your sheet:</strong> {d.redFlagsDocumented}
                  </span>
                </div>
              )}

              <div className="space-y-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#07585E]">
                  Documented Recovery Checklist ({d.checklist.filter((c) => c.completed).length}/{d.checklist.length})
                </div>
                {d.checklist.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl bg-[#F8FCFE] border border-[#DCEBF0] p-2.5 flex items-start justify-between gap-2 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => void toggleItem(d.id, item.id, 'completed')}
                      className="flex items-start gap-2 text-left flex-1 cursor-pointer"
                    >
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          item.completed ? 'text-emerald-600' : 'text-[#94A3B8]'
                        }`}
                      />
                      <span className={item.completed ? 'line-through text-[#647C86]' : 'text-[#152C37]'}>
                        {item.text}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleItem(d.id, item.id, 'confirmedByPatient')}
                      className={`px-2 py-1 rounded-md border text-[10px] font-bold shrink-0 cursor-pointer ${
                        item.confirmedByPatient
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {item.confirmedByPatient ? 'Confirmed' : 'Confirm'}
                    </button>
                  </div>
                ))}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newTaskText[d.id] || ''}
                    onChange={(e) => setNewTaskText((prev) => ({ ...prev, [d.id]: e.target.value }))}
                    placeholder="Add documented instruction..."
                    className="flex-1 min-h-[38px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => void addChecklistItem(d.id)}
                    className="min-h-[38px] px-3 rounded-xl bg-[#EAF6FB] text-[#07585E] text-xs font-bold cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>

              {d.followUpDate && onAddCalendarEvent && (
                <button
                  type="button"
                  onClick={() => handleScheduleFollowUp(d)}
                  className="min-h-[38px] px-3.5 rounded-xl bg-[#008B89] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CalendarPlus className="w-4 h-4" />
                  <span>Add Follow-up ({d.followUpDate}) to Calendar</span>
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
