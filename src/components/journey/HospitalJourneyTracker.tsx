import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Compass,
  MapPin,
  Plus,
  SkipForward,
  Trash2,
} from 'lucide-react';
import {
  createInitialHospitalJourney,
  filterByProfile,
  makeId,
} from '../../services/patientJourneyStore';
import type {
  HospitalJourneyRecord,
  HospitalJourneyStage,
  JourneyStageStatus,
  PatientJourneyDatabase,
} from '../../services/patientJourneyTypes';

interface HospitalJourneyTrackerProps {
  db: PatientJourneyDatabase;
  activeProfileId: string;
  onMutate: (updater: (prev: PatientJourneyDatabase) => PatientJourneyDatabase) => Promise<unknown>;
}

export const HospitalJourneyTracker: React.FC<HospitalJourneyTrackerProps> = ({
  db,
  activeProfileId,
  onMutate,
}) => {
  const journeys = filterByProfile(db.hospitalJourneys, activeProfileId);
  const [selectedId, setSelectedId] = useState<string>('');
  const [newHospital, setNewHospital] = useState('');
  const [newDept, setNewDept] = useState('');
  const [newDate, setNewDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [customStageLabel, setCustomStageLabel] = useState('');

  const activeJourney: HospitalJourneyRecord | null =
    journeys.find((j) => j.id === selectedId) || journeys[0] || null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHospital.trim()) return;
    const journey = createInitialHospitalJourney('local_user', activeProfileId, {
      hospitalName: newHospital.trim(),
      department: newDept.trim(),
      visitDate: newDate,
    });
    await onMutate((prev) => ({
      ...prev,
      hospitalJourneys: [journey, ...prev.hospitalJourneys],
    }));
    setSelectedId(journey.id);
    setNewHospital('');
    setNewDept('');
  };

  const updateStage = async (
    journeyId: string,
    stageId: string,
    patch: Partial<HospitalJourneyStage>
  ) => {
    await onMutate((prev) => ({
      ...prev,
      hospitalJourneys: prev.hospitalJourneys.map((j) => {
        if (j.id !== journeyId) return j;
        const stages = j.stages.map((s) =>
          s.id === stageId ? { ...s, ...patch, updatedAt: new Date().toISOString() } : s
        );
        const nextCurrent =
          patch.status === 'in_progress'
            ? stageId
            : stages.find((s) => s.status === 'in_progress')?.id ||
              stages.find((s) => s.status === 'pending')?.id ||
              j.currentStageId;
        return {
          ...j,
          stages,
          currentStageId: nextCurrent,
          updatedAt: new Date().toISOString(),
        };
      }),
    }));
  };

  const handleAddCustomStage = async () => {
    if (!activeJourney || !customStageLabel.trim()) return;
    const stage: HospitalJourneyStage = {
      id: makeId('stage'),
      label: customStageLabel.trim(),
      status: 'pending',
      custom: true,
    };
    await onMutate((prev) => ({
      ...prev,
      hospitalJourneys: prev.hospitalJourneys.map((j) =>
        j.id === activeJourney.id
          ? { ...j, stages: [...j.stages, stage], updatedAt: new Date().toISOString() }
          : j
      ),
    }));
    setCustomStageLabel('');
  };

  const handleDeleteJourney = async (journeyId: string) => {
    await onMutate((prev) => ({
      ...prev,
      hospitalJourneys: prev.hospitalJourneys.filter((j) => j.id !== journeyId),
    }));
    if (selectedId === journeyId) setSelectedId('');
  };

  const completedCount = activeJourney
    ? activeJourney.stages.filter((s) => s.status === 'completed' || s.status === 'skipped').length
    : 0;
  const totalCount = activeJourney ? activeJourney.stages.length : 0;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold text-[#152C37]">
            Hospital Journey Tracker &amp; Visit Compass
          </h3>
          <p className="text-xs text-[#4C6771]">
            12 customizable stages from pre-visit preparation through follow-up. Save room/floor notes as staff direct you.
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-lg bg-[#EAF6FB] border border-[#CFE4EC] text-[10.5px] font-bold text-[#07585E] inline-flex items-center gap-1">
          <Compass className="w-3.5 h-3.5 text-[#008B89]" />
          <span>Manual Compass (Live indoor map unavailable)</span>
        </span>
      </div>

      {/* Create New Visit Journey */}
      <form
        onSubmit={handleCreate}
        className="rounded-2xl bg-white border border-[#D2E8EE] p-4 grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end"
      >
        <label className="text-xs space-y-1 sm:col-span-2">
          <span className="font-bold text-[#152C37]">Hospital name *</span>
          <input
            type="text"
            required
            value={newHospital}
            onChange={(e) => setNewHospital(e.target.value)}
            placeholder="e.g., Area Hospital / District Hospital"
            className="w-full min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-[#152C37]"
          />
        </label>
        <label className="text-xs space-y-1">
          <span className="font-bold text-[#152C37]">Department</span>
          <input
            type="text"
            value={newDept}
            onChange={(e) => setNewDept(e.target.value)}
            placeholder="e.g., Orthopedics"
            className="w-full min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-[#152C37]"
          />
        </label>
        <button
          type="submit"
          className="min-h-[42px] px-4 rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Start Visit</span>
        </button>
      </form>

      {journeys.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {journeys.map((j) => (
            <button
              key={j.id}
              type="button"
              onClick={() => setSelectedId(j.id)}
              className={`min-h-[36px] px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                activeJourney?.id === j.id
                  ? 'bg-[#008B89] text-white border-[#008B89]'
                  : 'bg-white text-[#152C37] border-[#D2E8EE]'
              }`}
            >
              {j.hospitalName} ({j.visitDate})
            </button>
          ))}
        </div>
      )}

      {!activeJourney ? (
        <div className="rounded-2xl bg-white border border-dashed border-[#CBE4EB] p-6 text-center text-xs text-[#4C6771]">
          Enter a hospital above to launch your 12-stage Hospital Visit Compass.
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-[#D2E8EE] p-4 space-y-4 shadow-2xs">
          <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[#EEF5F8]">
            <div>
              <h4 className="text-sm font-extrabold text-[#152C37]">{activeJourney.title}</h4>
              <p className="text-xs text-[#4C6771]">
                {activeJourney.visitDate} · {completedCount} of {totalCount} steps done ({progressPct}%)
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleDeleteJourney(activeJourney.id)}
              className="min-h-[34px] px-2.5 rounded-lg text-red-600 hover:bg-red-50 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remove</span>
            </button>
          </div>

          {/* Progress Bar */}
          <div className="h-2.5 rounded-full bg-[#EAF6FB] overflow-hidden">
            <div
              className="h-full bg-[#008B89] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Stages List */}
          <ol className="space-y-2.5">
            {activeJourney.stages.map((stage, idx) => {
              const isCurrent = stage.status === 'in_progress';
              const isDone = stage.status === 'completed';
              const isSkipped = stage.status === 'skipped';
              const nextStatus = (status: JourneyStageStatus) =>
                void updateStage(activeJourney.id, stage.id, { status });

              return (
                <li
                  key={stage.id}
                  className={`rounded-xl border p-3 transition ${
                    isCurrent
                      ? 'bg-[#E9F7F6] border-[#008B89]'
                      : isDone
                        ? 'bg-emerald-50/60 border-emerald-200'
                        : isSkipped
                          ? 'bg-slate-50 border-slate-200'
                          : 'bg-[#F9FCFE] border-[#DCEBF0]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-extrabold text-[#07585E] w-5 shrink-0">
                        {idx + 1}.
                      </span>
                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                      ) : isSkipped ? (
                        <SkipForward className="w-4 h-4 text-slate-500 shrink-0" />
                      ) : (
                        <Circle
                          className={`w-4 h-4 shrink-0 ${
                            isCurrent ? 'text-[#008B89] fill-[#008B89]/20' : 'text-[#8FA1A8]'
                          }`}
                        />
                      )}
                      <span className={`text-xs sm:text-sm font-bold ${isSkipped ? 'line-through text-slate-500' : 'text-[#152C37]'}`}>
                        {stage.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => nextStatus('in_progress')}
                        className={`min-h-[32px] px-2.5 rounded-lg text-[10.5px] font-bold cursor-pointer ${
                          isCurrent
                            ? 'bg-[#008B89] text-white'
                            : 'bg-white border border-[#CFE4EC] text-[#07585E]'
                        }`}
                      >
                        Here Now
                      </button>
                      <button
                        type="button"
                        onClick={() => nextStatus('completed')}
                        className={`min-h-[32px] px-2.5 rounded-lg text-[10.5px] font-bold cursor-pointer ${
                          isDone
                            ? 'bg-emerald-700 text-white'
                            : 'bg-white border border-emerald-200 text-emerald-800'
                        }`}
                      >
                        Done
                      </button>
                      <button
                        type="button"
                        onClick={() => nextStatus('skipped')}
                        className="min-h-[32px] px-2.5 rounded-lg bg-white border border-slate-200 text-slate-600 text-[10.5px] font-bold cursor-pointer"
                      >
                        Skip
                      </button>
                    </div>
                  </div>

                  {/* Manual Compass Floor/Room/Counter Note */}
                  <div className="mt-2 pl-7 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="relative">
                      <MapPin className="w-3.5 h-3.5 text-[#008B89] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={stage.locationNote || ''}
                        onChange={(e) =>
                          void updateStage(activeJourney.id, stage.id, {
                            locationNote: e.target.value,
                          })
                        }
                        placeholder="Room / floor / counter (manual)"
                        className="w-full min-h-[34px] pl-8 pr-2.5 rounded-lg bg-white border border-[#DCEBF0] text-xs text-[#152C37]"
                      />
                    </div>
                    <input
                      type="text"
                      value={stage.note || ''}
                      onChange={(e) =>
                        void updateStage(activeJourney.id, stage.id, { note: e.target.value })
                      }
                      placeholder="Short note (e.g., ask staff for slip)"
                      className="w-full min-h-[34px] px-2.5 rounded-lg bg-white border border-[#DCEBF0] text-xs text-[#152C37]"
                    />
                  </div>
                </li>
              );
            })}
          </ol>

          {/* Add Custom Stage */}
          <div className="flex flex-wrap gap-2 pt-2 border-t border-[#EEF5F8]">
            <input
              type="text"
              value={customStageLabel}
              onChange={(e) => setCustomStageLabel(e.target.value)}
              placeholder="Add custom stage (e.g., Physiotherapy desk)"
              className="flex-1 min-w-[200px] min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-xs text-[#152C37]"
            />
            <button
              type="button"
              onClick={() => void handleAddCustomStage()}
              className="min-h-[40px] px-4 rounded-xl bg-[#EAF6FB] border border-[#CFE4EC] text-[#07585E] text-xs font-bold cursor-pointer"
            >
              + Add Stage
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
