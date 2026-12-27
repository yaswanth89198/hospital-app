import React, { useMemo, useState } from 'react';
import { AlertTriangle, FlaskConical, LineChart, Plus, Trash2 } from 'lucide-react';
import { compareCompatibleLabResults } from '../../services/journeyCalculations';
import {
  createDemoHemoglobinEntries,
  filterByProfile,
  makeId,
  makeMeta,
  usePatientJourneyState,
} from '../../services/patientJourneyStore';
import type { MedicalReportComparisonEntry } from '../../services/patientJourneyTypes';

export const MedicalReportTimelinePanel: React.FC = () => {
  const { db, activeProfileId, mutate } = usePatientJourneyState();
  const profileEntries = filterByProfile(db.reportTimeline, activeProfileId);

  const testNames = useMemo(
    () => Array.from(new Set(profileEntries.map((e) => e.testName))).sort(),
    [profileEntries]
  );

  const [selectedTest, setSelectedTest] = useState<string>('');
  const activeTest = testNames.includes(selectedTest) ? selectedTest : testNames[0] || '';

  const comparison = useMemo(
    () => compareCompatibleLabResults(profileEntries, activeProfileId, activeTest),
    [profileEntries, activeProfileId, activeTest]
  );

  // Add entry form
  const [testName, setTestName] = useState('');
  const [valStr, setValStr] = useState('');
  const [unit, setUnit] = useState('');
  const [method, setMethod] = useState('');
  const [labName, setLabName] = useState('');
  const [reportDate, setReportDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [refText, setRefText] = useState('');

  const handleLoadDemo = async () => {
    const demoEntries = createDemoHemoglobinEntries('local_user', activeProfileId);
    await mutate((prev) => ({
      ...prev,
      reportTimeline: [...demoEntries, ...prev.reportTimeline],
    }));
    setSelectedTest('Hemoglobin');
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(valStr);
    if (!testName.trim() || !Number.isFinite(num) || !unit.trim()) return;
    const entry: MedicalReportComparisonEntry = {
      ...makeMeta('local_user', activeProfileId, {
        id: makeId('rpt'),
        source: 'user_manual',
        verificationStatus: 'user_confirmed',
        consentStatus: 'granted',
      }),
      testName: testName.trim(),
      valueNumeric: num,
      valueText: valStr.trim(),
      unit: unit.trim(),
      methodOrSample: method.trim() || 'Not stated',
      labName: labName.trim() || 'Not stated',
      reportDate,
      refRangeText: refText.trim() || undefined,
    };
    await mutate((prev) => ({
      ...prev,
      reportTimeline: [...prev.reportTimeline, entry],
    }));
    setSelectedTest(entry.testName);
    setValStr('');
  };

  const handleDeleteEntry = async (id: string) => {
    await mutate((prev) => ({
      ...prev,
      reportTimeline: prev.reportTimeline.filter((e) => e.id !== id),
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold text-[#152C37] flex items-center gap-2">
            <LineChart className="w-5 h-5 text-[#008B89]" />
            <span>Medical Report Timeline (Compare Reports)</span>
          </h3>
          <p className="text-xs text-[#4C6771]">
            Charts trends <strong>only when test name, unit, lab, and method match</strong> for the same patient profile. Incompatible units are split into separate tables — reference ranges are shown only if printed on your report.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleLoadDemo()}
          className="min-h-[38px] px-3 rounded-xl bg-[#EAF6FB] border border-[#CFE4EC] text-[#07585E] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <FlaskConical className="w-3.5 h-3.5" />
          <span>Load Hemoglobin demo</span>
        </button>
      </div>

      {/* Add Report Result */}
      <form onSubmit={handleAdd} className="rounded-2xl bg-white border border-[#D2E8EE] p-4 grid grid-cols-2 sm:grid-cols-6 gap-2.5 text-xs items-end">
        <label className="space-y-1 col-span-2 sm:col-span-2">
          <span className="font-bold text-[#152C37]">Test name *</span>
          <input type="text" required value={testName} onChange={(e) => setTestName(e.target.value)} placeholder="e.g., Hemoglobin" className="w-full min-h-[38px] rounded-lg bg-[#F3FAFD] border border-[#D2E8EE] px-2.5" />
        </label>
        <label className="space-y-1">
          <span className="font-bold text-[#152C37]">Value *</span>
          <input type="number" step="any" required value={valStr} onChange={(e) => setValStr(e.target.value)} placeholder="12.4" className="w-full min-h-[38px] rounded-lg bg-[#F3FAFD] border border-[#D2E8EE] px-2.5" />
        </label>
        <label className="space-y-1">
          <span className="font-bold text-[#152C37]">Unit *</span>
          <input type="text" required value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="g/dL" className="w-full min-h-[38px] rounded-lg bg-[#F3FAFD] border border-[#D2E8EE] px-2.5" />
        </label>
        <label className="space-y-1">
          <span className="font-bold text-[#152C37]">Report date</span>
          <input type="date" value={reportDate} onChange={(e) => setReportDate(e.target.value)} className="w-full min-h-[38px] rounded-lg bg-[#F3FAFD] border border-[#D2E8EE] px-2" />
        </label>
        <button type="submit" className="min-h-[38px] rounded-lg bg-[#008B89] text-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer">
          <Plus className="w-4 h-4" />
          <span>Add</span>
        </button>
        <input type="text" value={labName} onChange={(e) => setLabName(e.target.value)} placeholder="Lab name (optional)" className="col-span-2 min-h-[36px] rounded-lg bg-[#F8FCFE] border border-[#D2E8EE] px-2.5" />
        <input type="text" value={method} onChange={(e) => setMethod(e.target.value)} placeholder="Method / sample (optional)" className="col-span-2 min-h-[36px] rounded-lg bg-[#F8FCFE] border border-[#D2E8EE] px-2.5" />
        <input type="text" value={refText} onChange={(e) => setRefText(e.target.value)} placeholder="Printed lab range (optional)" className="col-span-2 min-h-[36px] rounded-lg bg-[#F8FCFE] border border-[#D2E8EE] px-2.5" />
      </form>

      {testNames.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {testNames.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSelectedTest(t)}
              className={`min-h-[34px] px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                activeTest === t
                  ? 'bg-[#008B89] text-white border-[#008B89]'
                  : 'bg-white text-[#152C37] border-[#D2E8EE]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      )}

      {comparison.warningNote && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-950 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{comparison.warningNote}</span>
        </div>
      )}

      {comparison.compatibleGroups.length === 0 ? (
        <div className="rounded-2xl bg-white border border-dashed border-[#CBE4EB] p-6 text-center text-xs text-[#4C6771]">
          Add 2 or more results for the same test, or tap &ldquo;Load Hemoglobin demo&rdquo; to preview the fictional illustrative timeline.
        </div>
      ) : (
        comparison.compatibleGroups.map((group) => {
          const vals = group.points.map((p) => p.valueNumeric);
          const minV = Math.min(...vals);
          const maxV = Math.max(...vals);
          const span = maxV - minV || 1;
          const W = 420;
          const H = 140;
          const pad = 28;
          const coords = group.points.map((p, idx) => {
            const x =
              group.points.length === 1
                ? W / 2
                : pad + (idx / (group.points.length - 1)) * (W - pad * 2);
            const y = H - pad - ((p.valueNumeric - minV) / span) * (H - pad * 2);
            return { x, y, p };
          });
          const hasDemo = group.points.some((p) => p.isDemo);

          return (
            <div key={group.key} className="rounded-2xl bg-white border border-[#D2E8EE] p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  {hasDemo && (
                    <span className="inline-block mb-1 px-2 py-0.5 rounded bg-amber-100 border border-amber-300 text-[10px] font-extrabold text-amber-950 uppercase">
                      Fictional Illustrative Demo Data
                    </span>
                  )}
                  <h4 className="text-sm font-extrabold text-[#152C37]">
                    {activeTest} ({group.unit})
                  </h4>
                  <p className="text-xs text-[#4C6771]">
                    Lab: {group.labName} · Method: {group.methodOrSample}
                  </p>
                </div>
                {group.delta !== null && (
                  <span className="px-2.5 py-1 rounded-lg bg-[#E3F5F4] border border-[#008B89]/30 text-xs font-extrabold text-[#07585E]">
                    Change: {group.delta > 0 ? '+' : ''}
                    {group.delta} {group.unit} ({group.deltaPercent !== null && group.deltaPercent > 0 ? '+' : ''}
                    {group.deltaPercent}%)
                  </span>
                )}
              </div>

              {group.chartEligible && (
                <div className="rounded-xl bg-[#F8FCFE] border border-[#DCEBF0] p-3 overflow-x-auto">
                  <svg
                    viewBox={`0 0 ${W} ${H}`}
                    className="w-full max-w-lg h-36 mx-auto"
                    role="img"
                    aria-label={`${activeTest} trend chart in ${group.unit}`}
                  >
                    <line x1={pad} y1={H - pad} x2={W - pad} y2={H - pad} stroke="#CBD5E1" strokeWidth="1.5" />
                    <polyline
                      fill="none"
                      stroke="#008B89"
                      strokeWidth="3"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      points={coords.map((c) => `${c.x},${c.y}`).join(' ')}
                    />
                    {coords.map(({ x, y, p }) => (
                      <g key={p.id}>
                        <circle cx={x} cy={y} r="5" fill="#008B89" stroke="#FFFFFF" strokeWidth="2" />
                        <text x={x} y={y - 10} textAnchor="middle" fontSize="11" fontWeight="700" fill="#07585E">
                          {p.valueText}
                        </text>
                        <text x={x} y={H - 8} textAnchor="middle" fontSize="10" fill="#4C6771">
                          {p.reportDate.slice(5)}
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#D2E8EE] text-[#4C6771]">
                      <th className="py-1.5 pr-2">Date</th>
                      <th className="py-1.5 pr-2">Value</th>
                      <th className="py-1.5 pr-2">Printed Lab Range</th>
                      <th className="py-1.5 w-8" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF5F8]">
                    {group.points.map((p) => (
                      <tr key={p.id}>
                        <td className="py-1.5 pr-2 font-semibold text-[#152C37]">{p.reportDate}</td>
                        <td className="py-1.5 pr-2 font-extrabold text-[#07585E] tabular-nums">
                          {p.valueText} {p.unit}
                        </td>
                        <td className="py-1.5 pr-2 text-[#4C6771]">{p.refRangeText || 'Not printed / not entered'}</td>
                        <td className="py-1.5 text-right">
                          <button
                            type="button"
                            onClick={() => void handleDeleteEntry(p.id)}
                            className="text-red-500 hover:text-red-700 cursor-pointer"
                            aria-label="Delete report entry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};
