import React, { useState } from 'react';
import {
  Accessibility,
  CheckSquare,
  ExternalLink,
  Headphones,
  Info,
  Navigation,
  PhoneCall,
  Square,
} from 'lucide-react';
import { sanitizePhoneHref } from '../../services/hospitalsData';
import type { HospitalItem } from '../../services/types';

interface VillageToHospitalAndHelpDeskProps {
  hospitals: HospitalItem[];
  mobilityNote?: string;
}

const TRAVEL_CHECKLIST = [
  'OP card / hospital slip & past prescriptions',
  'Recent blood test & scan reports (originals + copies)',
  'Government ID & insurance / PM-JAY card (keep originals safe)',
  'Current medicines list & known allergies note',
  'Drinking water, phone charger & caretaker contact',
];

export const VillageToHospitalAndHelpDesk: React.FC<VillageToHospitalAndHelpDeskProps> = ({
  hospitals,
  mobilityNote = '',
}) => {
  const [origin, setOrigin] = useState('');
  const [destName, setDestName] = useState('');
  const [department, setDepartment] = useState('');
  const [transportNote, setTransportNote] = useState('');
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [helpdeskHospital, setHelpdeskHospital] = useState('');
  const [helpdeskMsg, setHelpdeskMsg] = useState<string | null>(null);
  const [helpdeskLoading, setHelpdeskLoading] = useState(false);

  const selectedHospital = hospitals.find((h) => h.name === destName) || null;

  const directionsUrl = destName.trim()
    ? `https://www.google.com/maps/dir/?api=1&${new URLSearchParams({
        ...(origin.trim() ? { origin: origin.trim() } : {}),
        destination: selectedHospital
          ? `${selectedHospital.name}, ${selectedHospital.address}`
          : destName.trim(),
      }).toString()}`
    : '';

  const handleCheckHelpDesk = async () => {
    const target = helpdeskHospital.trim() || destName.trim();
    if (!target) return;
    setHelpdeskLoading(true);
    try {
      const resp = await fetch(
        `/api/hospitals/helpdesk?hospital=${encodeURIComponent(target)}`
      );
      const data = await resp.json().catch(() => ({}));
      setHelpdeskMsg(
        data.message ||
          'Direct internal extensions and live bed counts are unavailable. Use the verified main hospital phone number or call 112 for emergencies.'
      );
    } catch {
      setHelpdeskMsg(
        'Could not reach help desk lookup. Use the hospital’s verified main phone number or call 112 in emergencies.'
      );
    } finally {
      setHelpdeskLoading(false);
    }
  };

  return (
    <section className="space-y-4 pt-3 border-t border-[#D2E8EE]">
      {/* Village-to-Hospital Planner */}
      <div className="rounded-2xl bg-white border border-[#D2E8EE] p-4 sm:p-5 space-y-3 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#152C37] flex items-center gap-2">
              <Navigation className="w-5 h-5 text-[#008B89]" />
              <span>Village-to-Hospital Visit Planner</span>
            </h2>
            <p className="text-xs text-[#4C6771] mt-0.5">
              Plan rural travel, open turn-by-turn Google Maps directions, and check documents before leaving home.
            </p>
          </div>
          {mobilityNote && (
            <span className="px-2.5 py-1 rounded-lg bg-[#EAF6FB] border border-[#CFE4EC] text-[10.5px] font-bold text-[#07585E] inline-flex items-center gap-1">
              <Accessibility className="w-3.5 h-3.5 text-[#008B89]" />
              <span>Mobility note: {mobilityNote}</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <label className="space-y-1">
            <span className="font-bold text-[#152C37]">Starting village / town</span>
            <input
              type="text"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="e.g., Kanigiri, Andhra Pradesh"
              className="w-full min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-[#152C37]">Destination hospital</span>
            <input
              list="hospital-planner-options"
              type="text"
              value={destName}
              onChange={(e) => setDestName(e.target.value)}
              placeholder="Type or select from search results"
              className="w-full min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3"
            />
            <datalist id="hospital-planner-options">
              {hospitals.map((h) => (
                <option key={h.id} value={h.name} />
              ))}
            </datalist>
          </label>
          <label className="space-y-1">
            <span className="font-bold text-[#152C37]">Target department (optional)</span>
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g., General Medicine / Orthopedics"
              className="w-full min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3"
            />
          </label>
          <label className="space-y-1">
            <span className="font-bold text-[#152C37]">Transport notes (manual)</span>
            <input
              type="text"
              value={transportNote}
              onChange={(e) => setTransportNote(e.target.value)}
              placeholder="e.g., Bus timing / auto / caretaker"
              className="w-full min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          {directionsUrl && (
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-4 rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Navigation className="w-4 h-4" />
              <span>Open Google Maps Route</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
          {selectedHospital?.phone && sanitizePhoneHref(selectedHospital.phone) && (
            <a
              href={sanitizePhoneHref(selectedHospital.phone)!}
              className="min-h-[42px] px-4 rounded-xl bg-[#EAF6FB] border border-[#CFE4EC] text-[#07585E] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <PhoneCall className="w-4 h-4" />
              <span>Call Hospital ({selectedHospital.phone})</span>
            </a>
          )}
        </div>

        <div className="pt-2 border-t border-[#EEF5F8] space-y-1.5">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#07585E]">
            Before You Travel Checklist
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
            {TRAVEL_CHECKLIST.map((item, idx) => (
              <button
                key={item}
                type="button"
                onClick={() => setChecked((p) => ({ ...p, [idx]: !p[idx] }))}
                className="rounded-lg bg-[#F8FCFE] border border-[#DCEBF0] px-2.5 py-2 flex items-start gap-2 text-left cursor-pointer"
              >
                {checked[idx] ? (
                  <CheckSquare className="w-4 h-4 text-[#008B89] shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-4 h-4 text-[#8FA1A8] shrink-0 mt-0.5" />
                )}
                <span className={checked[idx] ? 'line-through text-[#647C86]' : 'text-[#152C37]'}>
                  {item}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Hospital Help Desk */}
      <div className="rounded-2xl bg-white border border-[#D2E8EE] p-4 sm:p-5 space-y-3 shadow-xs">
        <div>
          <h2 className="text-base font-extrabold text-[#152C37] flex items-center gap-2">
            <Headphones className="w-5 h-5 text-[#008B89]" />
            <span>Hospital Help Desk</span>
          </h2>
          <p className="text-xs text-[#4C6771] mt-0.5">
            Shows verified public contact channels only. Unverified internal desk extensions, live bed counts, and doctor duty rosters are never fabricated.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <input
            type="text"
            value={helpdeskHospital}
            onChange={(e) => setHelpdeskHospital(e.target.value)}
            placeholder="Hospital name to check"
            className="flex-1 min-w-[200px] min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3"
          />
          <button
            type="button"
            disabled={helpdeskLoading}
            onClick={() => void handleCheckHelpDesk()}
            className="min-h-[40px] px-4 rounded-xl bg-[#EAF6FB] border border-[#CFE4EC] text-[#07585E] font-bold cursor-pointer"
          >
            {helpdeskLoading ? 'Checking…' : 'Check Help Desk Info'}
          </button>
        </div>

        {helpdeskMsg && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-950 flex items-start gap-2">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>{helpdeskMsg}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-2 text-xs">
          <a
            href="tel:112"
            className="min-h-[38px] px-3.5 rounded-xl bg-[#DC2626] text-white font-bold inline-flex items-center gap-1.5"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>Emergency 112</span>
          </a>
          <a
            href="tel:108"
            className="min-h-[38px] px-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 font-bold inline-flex items-center gap-1.5"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>Ambulance 108 (India)</span>
          </a>
        </div>
      </div>
    </section>
  );
};
