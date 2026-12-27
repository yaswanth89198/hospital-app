import React, { useState } from 'react';
import { CalendarPlus, CheckCircle2, ClipboardCheck, Plus } from 'lucide-react';
import { filterByProfile, makeId, makeMeta } from '../../services/patientJourneyStore';
import type { DischargeRecord } from '../../services/patientJourneyTypes';
import { usePatientJourneyState } from '../../services/patientJourneyStore';

interface RecoveryRoadmapPanelProps {
  onAddCalendarEvent?: (ev: {
    title: string;
    date: string;
    category: 'followup' | 'appointment' | 'report_date' | 'test_prep';
    notes?: string;
  }) => void;
}

export const RecoveryRoadmapPanel: React.FC<RecoveryRoadmapPanelProps> = ({
  onAddCalendarEvent,
}) => {
  const { db, activeProfileId, mutate } = usePatientJourneyState();
  const discharges = filterByProfile(db.discharges, activeProfileId);
  const [title, setTitle] = useState('');
  const [stepLine, setStepLine] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const handleQuickCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !stepLine.trim()) return;
    const rec: DischargeRecord = {
      ...makeMeta('local_user', activeProfileId, {
        id: makeId('road'),
        source: 'user_manual',
        verificationStatus: 'user_confirmed',
        consentStatus: 'granted',
      }),
      hospitalName: title.trim(),
      dischargeDate: new Date().toISOString().slice(0, 10),
      doctorName: '',
      department: '',
      rawSummaryText: stepLine.trim(),
      redFlagsDocumented: '',
      followUpDate: followUpDate || undefined,
      followUpNotes: '',
      checklist: stepLine
        .split(/\n+/)
        .map((l) => l.trim())
        .filter(Boolean)
        .map((text) => ({
          id: makeId('rstep'),
          text,
          category: 'other' as const,
          confirmedByPatient: true,
          completed: false,
        })),
    };
    await mutate((prev) => ({ ...prev, discharges: [rec, ...prev.discharges] }));
    setTitle('');
    setStepLine('');
    setFollowUpDate('');
  };

  const toggleStep = async (recordId: string, stepId: string) => {
    await mutate((prev) => ({
      ...prev,
      discharges: prev.discharges.map((d) =>
        d.id === recordId
          ? {
              ...d,
              checklist: d.checklist.map((c) =>
                c.id === stepId ? { ...c, completed: !c.completed } : c
              ),
              updatedAt: new Date().toISOString(),
            }
          : d
      ),
    }));
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-extrabold text-[#152C37] flex items-center gap-2">
          <ClipboardCheck className="w-5 h-5 text-[#008B89]" />
          <span>Recovery Roadmap</span>
        </h2>
        <p className="text-xs text-[#4C6771] mt-0.5">
          Shows only clinician-documented instructions you copied from your discharge sheet or doctor note. Never generates unverified diet, exercise, or medication schedules.
        </p>
      </div>

      {notice && (
        <div role="status" className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-900">
          {notice}
        </div>
      )}

      <form onSubmit={handleQuickCreate} className="rounded-2xl bg-white border border-[#D2E8EE] p-4 space-y-2.5 text-xs">
        <div className="font-bold text-[#152C37]">Add Documented Recovery Checklist</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title / Hospital name"
            className="min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3"
          />
          <input
            type="date"
            value={followUpDate}
            onChange={(e) => setFollowUpDate(e.target.value)}
            className="min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3"
          />
        </div>
        <textarea
          rows={3}
          required
          value={stepLine}
          onChange={(e) => setStepLine(e.target.value)}
          placeholder="One doctor-documented instruction per line..."
          className="w-full rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] p-3"
        />
        <button
          type="submit"
          className="min-h-[42px] px-4 rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Save Roadmap</span>
        </button>
      </form>

      {discharges.length === 0 ? (
        <div className="rounded-2xl bg-white border border-dashed border-[#CBE4EB] p-6 text-center text-xs text-[#4C6771]">
          No recovery checklists saved yet. Add instructions from your discharge summary here or in My OP → Discharge Companion.
        </div>
      ) : (
        <div className="space-y-3">
          {discharges.map((d) => {
            const done = d.checklist.filter((c) => c.completed).length;
            const total = d.checklist.length;
            return (
              <article key={d.id} className="rounded-2xl bg-white border border-[#D2E8EE] p-4 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#152C37]">{d.hospitalName}</h3>
                    <p className="text-[#4C6771]">
                      Date: {d.dischargeDate} · {done}/{total} completed
                    </p>
                  </div>
                  {d.followUpDate && onAddCalendarEvent && (
                    <button
                      type="button"
                      onClick={() => {
                        onAddCalendarEvent({
                          title: `Recovery Follow-up: ${d.hospitalName}`,
                          date: d.followUpDate!,
                          category: 'followup',
                          notes: 'Confirmed from documented recovery checklist.',
                        });
                        setNotice(`Reminder added to Health Calendar for ${d.followUpDate}.`);
                        setTimeout(() => setNotice(null), 3500);
                      }}
                      className="min-h-[36px] px-3 rounded-lg bg-[#EAF6FB] text-[#07585E] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      <span>Remind {d.followUpDate}</span>
                    </button>
                  )}
                </div>

                <div className="space-y-1.5">
                  {d.checklist.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => void toggleStep(d.id, item.id)}
                      className="w-full rounded-xl bg-[#F8FCFE] border border-[#DCEBF0] px-3 py-2 flex items-start gap-2 text-left cursor-pointer"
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
