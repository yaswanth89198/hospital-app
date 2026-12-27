import React, { useState } from 'react';
import { Download, Plus, Users } from 'lucide-react';
import { downloadTextFile } from '../../services/journeyCalculations';
import { makeId, makeMeta } from '../../services/patientJourneyStore';
import type { PatientJourneyDatabase, PatientProfileRecord } from '../../services/patientJourneyTypes';

interface PatientProfileBarProps {
  db: PatientJourneyDatabase;
  activeProfileId: string;
  onMutate: (updater: (prev: PatientJourneyDatabase) => PatientJourneyDatabase) => Promise<unknown>;
  onExportJson: () => Promise<string>;
}

export const PatientProfileBar: React.FC<PatientProfileBarProps> = ({
  db,
  activeProfileId,
  onMutate,
  onExportJson,
}) => {
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('Family');

  const handleAddProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const id = makeId('profile');
    const profile: PatientProfileRecord = {
      ...makeMeta('local_user', id, {
        id,
        source: 'user_manual',
        verificationStatus: 'user_confirmed',
        consentStatus: 'granted',
      }),
      fullName: name.trim(),
      relationLabel: relation.trim() || 'Family',
      preferredLanguage: 'en',
    };
    await onMutate((prev) => ({
      ...prev,
      activeProfileId: id,
      profiles: [...prev.profiles, profile],
    }));
    setName('');
    setAdding(false);
  };

  const handleExport = async () => {
    const json = await onExportJson();
    downloadTextFile(`anatoscan-patient-journey-${new Date().toISOString().slice(0, 10)}.json`, json, 'application/json');
  };

  return (
    <div className="rounded-2xl bg-white border border-[#CFE4EC] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1 font-extrabold text-[#07585E]">
          <Users className="w-4 h-4 text-[#008B89]" />
          <span>Profile:</span>
        </span>
        <select
          value={activeProfileId}
          aria-label="Select patient profile"
          onChange={(e) =>
            void onMutate((prev) => ({ ...prev, activeProfileId: e.target.value }))
          }
          className="min-h-[34px] rounded-lg bg-[#F3FAFD] border border-[#D2E8EE] px-2.5 font-bold text-[#152C37]"
        >
          {db.profiles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.fullName} ({p.relationLabel})
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="min-h-[34px] px-2.5 rounded-lg bg-[#EAF6FB] text-[#07585E] font-bold inline-flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add family profile</span>
        </button>
      </div>

      <button
        type="button"
        onClick={() => void handleExport()}
        className="min-h-[34px] px-2.5 rounded-lg border border-[#CFE4EC] text-[#07585E] font-bold inline-flex items-center gap-1 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Export JSON</span>
      </button>

      {adding && (
        <form onSubmit={handleAddProfile} className="w-full pt-2 border-t border-[#EEF5F8] flex flex-wrap gap-2">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Family member name"
            className="flex-1 min-w-[160px] min-h-[36px] rounded-lg bg-[#F3FAFD] border border-[#D2E8EE] px-2.5"
          />
          <input
            type="text"
            value={relation}
            onChange={(e) => setRelation(e.target.value)}
            placeholder="Relation (e.g., Mother)"
            className="w-36 min-h-[36px] rounded-lg bg-[#F3FAFD] border border-[#D2E8EE] px-2.5"
          />
          <button
            type="submit"
            className="min-h-[36px] px-3.5 rounded-lg bg-[#008B89] text-white font-bold cursor-pointer"
          >
            Save
          </button>
        </form>
      )}
    </div>
  );
};
