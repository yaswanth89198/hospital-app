import React, { useState } from 'react';
import { CalendarPlus, Clock, FileClock, FlaskConical, Plus, Trash2 } from 'lucide-react';
import {
  filterByProfile,
  makeId,
  makeMeta,
  usePatientJourneyState,
} from '../../services/patientJourneyStore';
import type {
  PendingReportRecord,
  PendingReportStatus,
  TestPrepRecord,
} from '../../services/patientJourneyTypes';

interface PendingReportsAndPrepPanelProps {
  onAddCalendarEvent?: (ev: {
    title: string;
    date: string;
    time?: string;
    category: 'followup' | 'appointment' | 'report_date' | 'test_prep';
    notes?: string;
  }) => void;
}

const REPORT_STATUS_LABELS: Record<PendingReportStatus, string> = {
  sample_given: 'Sample Given',
  processing: 'Processing',
  expected: 'Expected',
  delayed: 'Delayed',
  ready: 'Ready',
  collected: 'Collected',
};

export const PendingReportsAndPrepPanel: React.FC<PendingReportsAndPrepPanelProps> = ({
  onAddCalendarEvent,
}) => {
  const { db, activeProfileId, mutate } = usePatientJourneyState();
  const pendingReports = filterByProfile(db.pendingReports, activeProfileId);
  const testPreps = filterByProfile(db.testPreps, activeProfileId);

  // Pending Report form
  const [testName, setTestName] = useState('');
  const [labName, setLabName] = useState('');
  const [sampleDate, setSampleDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [expectedDate, setExpectedDate] = useState('');
  const [receiptNo, setReceiptNo] = useState('');

  // Test Prep form
  const [prepTest, setPrepTest] = useState('');
  const [prepDate, setPrepDate] = useState('');
  const [prepTime, setPrepTime] = useState('');
  const [prepLab, setPrepLab] = useState('');
  const [prepInstructions, setPrepInstructions] = useState('');
  const [prepConfirmed, setPrepConfirmed] = useState(false);

  const [notice, setNotice] = useState<string | null>(null);

  const handleAddPending = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testName.trim()) return;
    const rec: PendingReportRecord = {
      ...makeMeta('local_user', activeProfileId, {
        id: makeId('pend'),
        source: 'user_manual',
        verificationStatus: 'user_confirmed',
        consentStatus: 'granted',
      }),
      testName: testName.trim(),
      labOrHospitalName: labName.trim(),
      sampleGivenDate: sampleDate,
      expectedDate: expectedDate || undefined,
      receiptNumber: receiptNo.trim() || undefined,
      status: 'sample_given',
      notes: '',
    };
    await mutate((prev) => ({ ...prev, pendingReports: [rec, ...prev.pendingReports] }));
    setTestName('');
    setLabName('');
    setExpectedDate('');
    setReceiptNo('');
  };

  const handleAddPrep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prepTest.trim() || !prepInstructions.trim()) return;
    const rec: TestPrepRecord = {
      ...makeMeta('local_user', activeProfileId, {
        id: makeId('prep'),
        source: 'user_manual',
        verificationStatus: prepConfirmed ? 'user_confirmed' : 'unverified',
        consentStatus: 'granted',
      }),
      testName: prepTest.trim(),
      scheduledDate: prepDate || undefined,
      scheduledTime: prepTime || undefined,
      labOrHospitalName: prepLab.trim(),
      clinicianInstructionsVerbatim: prepInstructions.trim(),
      instructionConfirmedByUser: prepConfirmed,
      bringDocumentsNote: 'Bring doctor order slip & ID if requested by lab.',
    };
    await mutate((prev) => ({ ...prev, testPreps: [rec, ...prev.testPreps] }));
    setPrepTest('');
    setPrepDate('');
    setPrepTime('');
    setPrepLab('');
    setPrepInstructions('');
    setPrepConfirmed(false);
  };

  return (
    <div className="space-y-5">
      {notice && (
        <div role="status" className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-900">
          {notice}
        </div>
      )}

      {/* Pending Medical Report Tracker */}
      <section className="space-y-3">
        <div>
          <h3 className="text-base font-extrabold text-[#152C37] flex items-center gap-2">
            <FileClock className="w-5 h-5 text-[#008B89]" />
            <span>Pending Medical Report Tracker</span>
          </h3>
          <p className="text-xs text-[#4C6771]">
            Track lab samples manually using dates printed on your receipt. Live lab status feeds are unavailable without partner integration.
          </p>
        </div>

        <form onSubmit={handleAddPending} className="rounded-2xl bg-white border border-[#D2E8EE] p-4 grid grid-cols-1 sm:grid-cols-5 gap-2.5 items-end text-xs">
          <label className="space-y-1 sm:col-span-2">
            <span className="font-bold text-[#152C37]">Test name *</span>
            <input type="text" required value={testName} onChange={(e) => setTestName(e.target.value)} placeholder="e.g., Thyroid Profile / Biopsy" className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-[#152C37]">Lab / Hospital</span>
            <input type="text" value={labName} onChange={(e) => setLabName(e.target.value)} className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-[#152C37]">Expected date (from slip)</span>
            <input type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-2.5" />
          </label>
          <button type="submit" className="min-h-[40px] px-4 rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer">
            <Plus className="w-4 h-4" />
            <span>Track</span>
          </button>
        </form>

        {pendingReports.length === 0 ? (
          <div className="rounded-2xl bg-white border border-dashed border-[#CBE4EB] p-4 text-center text-xs text-[#4C6771]">
            No pending lab reports tracked.
          </div>
        ) : (
          <div className="space-y-2.5">
            {pendingReports.map((r) => (
              <article key={r.id} className="rounded-2xl bg-white border border-[#D2E8EE] p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <h4 className="font-extrabold text-[#152C37] text-sm">{r.testName}</h4>
                  <p className="text-[#4C6771]">
                    {r.labOrHospitalName || 'Lab not stated'} · Sample: {r.sampleGivenDate}
                    {r.expectedDate ? ` · Expected: ${r.expectedDate}` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={r.status}
                    onChange={(e) =>
                      void mutate((prev) => ({
                        ...prev,
                        pendingReports: prev.pendingReports.map((x) =>
                          x.id === r.id ? { ...x, status: e.target.value as PendingReportStatus } : x
                        ),
                      }))
                    }
                    className="min-h-[34px] rounded-lg bg-[#F3FAFD] border border-[#D2E8EE] px-2 font-bold text-[#07585E]"
                  >
                    {(Object.keys(REPORT_STATUS_LABELS) as PendingReportStatus[]).map((s) => (
                      <option key={s} value={s}>{REPORT_STATUS_LABELS[s]}</option>
                    ))}
                  </select>
                  {r.expectedDate && onAddCalendarEvent && (
                    <button
                      type="button"
                      onClick={() => {
                        onAddCalendarEvent({
                          title: `Collect Report: ${r.testName}`,
                          date: r.expectedDate!,
                          category: 'report_date',
                          notes: `Lab: ${r.labOrHospitalName || 'See receipt'}`,
                        });
                        setNotice(`Report collection reminder added for ${r.expectedDate}.`);
                        setTimeout(() => setNotice(null), 3500);
                      }}
                      className="min-h-[34px] px-2.5 rounded-lg bg-[#EAF6FB] text-[#07585E] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      <span>Remind</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      void mutate((prev) => ({
                        ...prev,
                        pendingReports: prev.pendingReports.filter((x) => x.id !== r.id),
                      }))
                    }
                    className="text-red-600 hover:bg-red-50 p-1.5 rounded-lg cursor-pointer"
                    aria-label="Delete pending report"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Test Preparation Assistant */}
      <section className="space-y-3 pt-2 border-t border-[#D2E8EE]">
        <div>
          <h3 className="text-base font-extrabold text-[#152C37] flex items-center gap-2">
            <FlaskConical className="w-5 h-5 text-[#008B89]" />
            <span>Test Preparation Assistant</span>
          </h3>
          <p className="text-xs text-[#4C6771]">
            Saves <strong>only the exact instructions given by your doctor or lab</strong>. Never invents fasting hours, water/diet rules, or medicine-holding advice.
          </p>
        </div>

        <form onSubmit={handleAddPrep} className="rounded-2xl bg-white border border-[#D2E8EE] p-4 space-y-2.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input type="text" required value={prepTest} onChange={(e) => setPrepTest(e.target.value)} placeholder="Test name *" className="min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
            <input type="date" value={prepDate} onChange={(e) => setPrepDate(e.target.value)} className="min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
            <input type="time" value={prepTime} onChange={(e) => setPrepTime(e.target.value)} className="min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
          </div>
          <textarea
            rows={2}
            required
            value={prepInstructions}
            onChange={(e) => setPrepInstructions(e.target.value)}
            placeholder="Copy exact clinician/lab instructions verbatim..."
            className="w-full rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] p-3"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 font-semibold text-[#152C37] cursor-pointer">
              <input
                type="checkbox"
                checked={prepConfirmed}
                onChange={(e) => setPrepConfirmed(e.target.checked)}
                className="accent-[#008B89]"
              />
              <span>Copied directly from doctor/lab instructions</span>
            </label>
            <button type="submit" className="min-h-[40px] px-4 rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white font-bold cursor-pointer">
              Save Prep Note
            </button>
          </div>
        </form>

        {testPreps.map((p) => (
          <article key={p.id} className="rounded-2xl bg-white border border-[#D2E8EE] p-3.5 space-y-1.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-extrabold text-[#152C37] text-sm">{p.testName}</h4>
                <p className="text-[#4C6771] inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#008B89]" />
                  <span>
                    {p.scheduledDate || 'Date not set'}
                    {p.scheduledTime ? ` at ${p.scheduledTime}` : ''}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                {p.scheduledDate && p.instructionConfirmedByUser && onAddCalendarEvent && (
                  <button
                    type="button"
                    onClick={() => {
                      onAddCalendarEvent({
                        title: `Test Prep: ${p.testName}`,
                        date: p.scheduledDate!,
                        time: p.scheduledTime,
                        category: 'test_prep',
                        notes: p.clinicianInstructionsVerbatim,
                      });
                      setNotice(`Confirmed test prep reminder added for ${p.scheduledDate}.`);
                      setTimeout(() => setNotice(null), 3500);
                    }}
                    className="min-h-[34px] px-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    <span>Remind</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    void mutate((prev) => ({
                      ...prev,
                      testPreps: prev.testPreps.filter((x) => x.id !== p.id),
                    }))
                  }
                  className="text-red-600 hover:bg-red-50 p-1.5 rounded-lg cursor-pointer"
                  aria-label="Delete prep note"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            <p className="rounded-lg bg-[#F8FCFE] border border-[#DCEBF0] p-2.5 text-[#152C37]">
              <strong>Clinician instructions (verbatim):</strong> {p.clinicianInstructionsVerbatim}
            </p>
          </article>
        ))}
      </section>
    </div>
  );
};
