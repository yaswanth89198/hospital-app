import React, { useMemo, useState } from 'react';
import {
  CalendarCheck,
  CalendarPlus,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  Info,
  MapPin,
  Pencil,
  PhoneCall,
  ShieldAlert,
} from 'lucide-react';
import {
  DEMO_SAMPLE_OP_CARDS,
  OP_STATUS_META,
  sanitizeExternalUrl,
  SAMPLE_OP_PREVIEW,
} from '../services/hospitalsData';
import type { OpAppointment } from '../services/types';
import { usePatientJourneyState } from '../services/patientJourneyStore';
import { PatientProfileBar } from '../components/journey/PatientProfileBar';
import { SmartOpQueuePanel } from '../components/journey/SmartOpQueuePanel';
import { HospitalJourneyTracker } from '../components/journey/HospitalJourneyTracker';
import { DischargeCompanionPanel } from '../components/journey/DischargeCompanionPanel';
import { HospitalBillDecoderPanel } from '../components/journey/HospitalBillDecoderPanel';
import { InsuranceClaimTrackerPanel } from '../components/journey/InsuranceClaimTrackerPanel';
import { DoctorReferralTrackerPanel } from '../components/journey/DoctorReferralTrackerPanel';
import { MedicalCertificateOrganizerPanel } from '../components/journey/MedicalCertificateOrganizerPanel';

interface MyOpScreenProps {
  appointments: OpAppointment[];
  onCreateOp: () => void;
  onFindHospitals: () => void;
  onOpenTicket: (appointmentId: string) => void;
  onPreviewSample: (sampleId?: string) => void;
  onEditAppointment: (appointment: OpAppointment) => void;
  onAddCalendarEvent?: (ev: {
    title: string;
    date: string;
    time?: string;
    category: 'followup' | 'appointment' | 'report_date' | 'test_prep';
    notes?: string;
  }) => void;
}

type JourneyHubTab =
  | 'queue'
  | 'journey'
  | 'discharge'
  | 'bill'
  | 'insurance'
  | 'referrals'
  | 'certificates';

type FilterMode = 'all' | 'upcoming' | 'past';

export const MyOpScreen: React.FC<MyOpScreenProps> = ({
  appointments,
  onCreateOp,
  onFindHospitals,
  onOpenTicket,
  onPreviewSample,
  onEditAppointment,
  onAddCalendarEvent,
}) => {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [journeyTab, setJourneyTab] = useState<JourneyHubTab>('queue');
  const { db, activeProfileId, mutate, exportJson } = usePatientJourneyState();

  const filtered = useMemo(() => {
    const sorted = [...appointments].sort((a, b) =>
      b.visitDate.localeCompare(a.visitDate)
    );
    if (filter === 'upcoming') {
      return sorted.filter(
        (a) =>
          a.status === 'draft' ||
          a.status === 'request_submitted' ||
          a.status === 'awaiting_confirmation' ||
          a.status === 'confirmed'
      );
    }
    if (filter === 'past') {
      return sorted.filter(
        (a) => a.status === 'completed' || a.status === 'cancelled'
      );
    }
    return sorted;
  }, [appointments, filter]);

  const upcomingCount = appointments.filter(
    (a) =>
      a.status === 'draft' ||
      a.status === 'request_submitted' ||
      a.status === 'awaiting_confirmation' ||
      a.status === 'confirmed'
  ).length;
  const pastCount = appointments.filter(
    (a) => a.status === 'completed' || a.status === 'cancelled'
  ).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight text-[#152C37]">
            My OP
          </h1>
          <p className="text-xs sm:text-sm text-[#4C6771] mt-0.5">
            Create OP cards, track hospital visits, and download PNG/PDF references.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCreateOp}
            className="min-h-[44px] px-4 rounded-xl bg-[#008B89] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 hover:bg-[#07585E] cursor-pointer whitespace-nowrap"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>Create OP</span>
          </button>

          <button
            type="button"
            onClick={onFindHospitals}
            className="min-h-[44px] px-4 rounded-xl bg-white border border-[#008B89]/40 text-[#07585E] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 hover:bg-[#DFF3F2] cursor-pointer whitespace-nowrap"
          >
            <MapPin className="w-4 h-4" />
            <span>Find Hospitals</span>
          </button>
        </div>
      </div>

      {/* Emergency priority strip */}
      <div className="rounded-2xl bg-[#FEE2E2] border border-[#DC2626]/40 px-3.5 py-2.5 text-xs text-[#7F1D1D] flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <ShieldAlert className="w-4 h-4 text-[#DC2626] shrink-0" />
          <span>Medical emergency? Skip OP forms — call 112 or go to the nearest hospital.</span>
        </span>
        <div className="flex items-center gap-2">
          <a
            href="tel:112"
            className="min-h-[34px] px-3 rounded-lg bg-[#DC2626] text-white font-bold inline-flex items-center gap-1 hover:bg-[#B91C1C]"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>Call 112</span>
          </a>
          <button
            type="button"
            onClick={onFindHospitals}
            className="min-h-[34px] px-3 rounded-lg bg-white border border-[#DC2626]/35 text-[#991B1B] font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Directions</span>
          </button>
        </div>
      </div>

      {/* Honest status banner */}
      <div className="rounded-xl bg-[#EAF6FB] border border-[#008B89]/25 px-3.5 py-2.5 text-xs text-[#152C37] flex items-start gap-2">
        <Info className="w-4 h-4 text-[#008B89] shrink-0 mt-0.5" />
        <span>
          Online OP booking uses each hospital’s authorized official portal or phone number. Unconfirmed
          cards saved here are clearly marked <strong>Draft · Not Confirmed</strong>.
        </span>
      </div>

      {/* Preview-only Sample OP Cards (never saved as booked appointments) */}
      <section className="rounded-2xl bg-[#FFFBEB] border border-[#F59E0B]/45 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#B45309]">
              Sample / Not Booked — Preview Layouts Only
            </span>
            <p className="text-xs text-[#4C6771] mt-0.5">
              Fictional demonstration cards to preview PNG/PDF download &amp; sharing. No real appointments exist.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onPreviewSample(SAMPLE_OP_PREVIEW.id)}
            className="min-h-[34px] px-3 rounded-lg bg-white border border-[#F59E0B]/50 text-[#92400E] text-[11px] font-bold hover:bg-[#FEF3C7] cursor-pointer whitespace-nowrap"
          >
            Preview {SAMPLE_OP_PREVIEW.hospitalName.split(' ')[0]} Example
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {DEMO_SAMPLE_OP_CARDS.map((card) => (
            <div
              key={card.id}
              className="rounded-xl bg-white border border-[#F59E0B]/40 p-3 flex flex-col justify-between gap-2"
            >
              <div className="space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold text-[#B45309] tabular-nums">
                    {card.referenceNumber}
                  </span>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-100 text-amber-900">
                    SAMPLE / NOT BOOKED
                  </span>
                </div>
                <h3 className="text-xs sm:text-sm font-extrabold text-[#152C37] leading-snug">
                  {card.hospitalName}
                </h3>
                <p className="text-[11px] text-[#4C6771]">
                  {card.patientName} · {card.department} · {card.visitDate}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onPreviewSample(card.id)}
                className="min-h-[36px] px-3 rounded-lg bg-[#D97706] hover:bg-[#B45309] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview / Export {card.referenceNumber}</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Filter buttons */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'all' as FilterMode, label: `All (${appointments.length})` },
          { id: 'upcoming' as FilterMode, label: `Upcoming / Pending (${upcomingCount})` },
          { id: 'past' as FilterMode, label: `Past / Cancelled (${pastCount})` },
        ].map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`min-h-[38px] px-3 rounded-xl text-xs font-bold border cursor-pointer transition whitespace-nowrap ${
                active
                  ? 'bg-[#008B89] border-[#008B89] text-white'
                  : 'bg-white border-[#D2E8EE] text-[#152C37] hover:bg-[#DFF3F2]'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-[#D2E8EE] p-7 text-center space-y-3">
          <span className="w-12 h-12 rounded-2xl bg-[#EAF6FB] text-[#008B89] flex items-center justify-center mx-auto">
            <CalendarCheck className="w-6 h-6" />
          </span>
          <div>
            <h2 className="text-base font-bold text-[#152C37]">
              No OP appointments saved yet
            </h2>
            <p className="text-xs text-[#4C6771] mt-1 max-w-sm mx-auto leading-relaxed">
              Tap <strong>Create OP</strong> to build a downloadable OP card from your profile, or{' '}
              <strong>Find Hospitals</strong> to search live Google Maps.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onCreateOp}
              className="min-h-[44px] px-4 rounded-xl bg-[#008B89] text-white text-sm font-bold inline-flex items-center gap-1.5 hover:bg-[#07585E] cursor-pointer"
            >
              <CalendarPlus className="w-4 h-4" />
              <span>Create OP</span>
            </button>
            <button
              type="button"
              onClick={onFindHospitals}
              className="min-h-[44px] px-4 rounded-xl bg-[#EAF6FB] text-[#07585E] text-sm font-bold inline-flex items-center gap-1.5 hover:bg-[#DFF3F2] cursor-pointer"
            >
              <MapPin className="w-4 h-4" />
              <span>Find Hospitals</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((appt) => {
            const portalUrl = sanitizeExternalUrl(appt.portalUrl);
            const meta = OP_STATUS_META[appt.status] ?? OP_STATUS_META.draft;
            const statusTone = meta.badgeClass;
            const statusLabel = meta.label;
            return (
              <div
                key={appt.id}
                className="rounded-2xl bg-white border border-[#D2E8EE] shadow-2xs p-4 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold capitalize ${statusTone}`}>
                        {statusLabel}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#F3FAFD] text-[#4C6771] text-[10.5px] font-semibold">
                        {appt.source === 'api_confirmed' ? 'API Confirmed' : 'Personal OP Card'}
                      </span>
                    </div>
                    <h2 className="text-sm sm:text-base font-extrabold text-[#152C37] leading-snug">
                      {appt.hospitalName}
                    </h2>
                    <div className="text-xs text-[#4C6771] mt-0.5">
                      {appt.department}
                      {appt.patientName ? ` · ${appt.patientName}` : ''}
                      {appt.doctorName ? ` · ${appt.doctorName}` : ''}
                    </div>
                    {appt.concern && (
                      <div className="text-xs text-[#152C37] mt-1 font-medium">
                        Concern: {appt.concern}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenTicket(appt.id)}
                    aria-label={`View OP card for ${appt.hospitalName}`}
                    className="min-w-[40px] min-h-[40px] rounded-xl bg-[#EAF6FB] text-[#07585E] flex items-center justify-center hover:bg-[#DFF3F2] cursor-pointer shrink-0"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EEF5F8] text-xs text-[#4C6771]">
                  <div className="inline-flex flex-wrap items-center gap-3 tabular-nums">
                    <span className="font-semibold text-[#152C37]">{appt.visitDate}</span>
                    {appt.slot && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#008B89]" />
                        {appt.slot}
                      </span>
                    )}
                    {appt.referenceNumber && (
                      <span className="font-bold text-[#07585E]">#{appt.referenceNumber}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    {portalUrl && (
                      <a
                        href={portalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#008B89] font-semibold hover:underline"
                      >
                        <span>Portal</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onEditAppointment(appt)}
                      className="inline-flex items-center gap-1 text-[#4C6771] font-bold hover:text-[#152C37] hover:underline cursor-pointer"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenTicket(appt.id)}
                      className="text-[#07585E] font-bold hover:underline cursor-pointer"
                    >
                      View / Export
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Visit Preparation Checklist & Official ORS Link */}
      <section className="rounded-2xl bg-white border border-[#D2E8EE] p-4 space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-[#152C37]">Visit Preparation Checklist</h2>
          <a
            href="https://ors.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-bold text-[#008B89] hover:underline"
          >
            <span>ORS Govt OP Portal</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[#4C6771] list-disc pl-4">
          <li>Government photo ID &amp; ABHA card (if available)</li>
          <li>Prior prescriptions, lab reports &amp; imaging films</li>
          <li>Current medicine list (including allergies)</li>
          <li>Insurance card / PM-JAY card (if applicable)</li>
        </ul>
      </section>

      {/* Complete Patient Journey Assistant Hub */}
      <section className="space-y-4 pt-3 border-t border-[#D2E8EE]">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#008B89]">
            Complete Patient Journey Assistant
          </p>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#152C37] mt-0.5">
            Hospital Visit, Bills, Discharge &amp; Records Hub
          </h2>
          <p className="text-xs text-[#4C6771]">
            All records stay privately on this device in browser IndexedDB (isolated per family profile). Live HMS/insurer feeds are clearly disclosed when unavailable.
          </p>
        </div>

        <PatientProfileBar
          db={db}
          activeProfileId={activeProfileId}
          onMutate={mutate}
          onExportJson={exportJson}
        />

        <div
          className="flex gap-1.5 overflow-x-auto pb-1"
          role="tablist"
          aria-label="Patient Journey tools"
        >
          {(
            [
              { id: 'queue', label: 'Queue Tracker' },
              { id: 'journey', label: 'Journey Compass' },
              { id: 'discharge', label: 'Discharge Companion' },
              { id: 'bill', label: 'Bill Decoder' },
              { id: 'insurance', label: 'Insurance Claims' },
              { id: 'referrals', label: 'Referrals' },
              { id: 'certificates', label: 'Certificates' },
            ] as Array<{ id: JourneyHubTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={journeyTab === t.id}
              onClick={() => setJourneyTab(t.id)}
              className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${
                journeyTab === t.id
                  ? 'bg-[#008B89] border-[#008B89] text-white'
                  : 'bg-white border-[#D2E8EE] text-[#152C37] hover:bg-[#EAF6FB]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="rounded-3xl bg-[#F6FBFD] border border-[#CFE4EC] p-3.5 sm:p-5">
          {journeyTab === 'queue' && (
            <SmartOpQueuePanel
              db={db}
              activeProfileId={activeProfileId}
              appointments={appointments}
              onMutate={mutate}
            />
          )}
          {journeyTab === 'journey' && (
            <HospitalJourneyTracker
              db={db}
              activeProfileId={activeProfileId}
              onMutate={mutate}
            />
          )}
          {journeyTab === 'discharge' && (
            <DischargeCompanionPanel
              db={db}
              activeProfileId={activeProfileId}
              onMutate={mutate}
              onAddCalendarEvent={onAddCalendarEvent}
            />
          )}
          {journeyTab === 'bill' && (
            <HospitalBillDecoderPanel
              db={db}
              activeProfileId={activeProfileId}
              onMutate={mutate}
            />
          )}
          {journeyTab === 'insurance' && (
            <InsuranceClaimTrackerPanel
              db={db}
              activeProfileId={activeProfileId}
              onMutate={mutate}
            />
          )}
          {journeyTab === 'referrals' && (
            <DoctorReferralTrackerPanel
              db={db}
              activeProfileId={activeProfileId}
              onMutate={mutate}
              onAddCalendarEvent={onAddCalendarEvent}
            />
          )}
          {journeyTab === 'certificates' && (
            <MedicalCertificateOrganizerPanel
              db={db}
              activeProfileId={activeProfileId}
              onMutate={mutate}
            />
          )}
        </div>
      </section>

      <blockquote className="rounded-2xl bg-white/85 border border-[#D2E8EE] px-4 py-3.5 text-center text-sm sm:text-base font-semibold italic text-[#07585E]">
        &ldquo;Small steps today, better health tomorrow.&rdquo;
      </blockquote>
    </div>
  );
};
