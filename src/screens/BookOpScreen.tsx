import React, { useState } from 'react';
import {
  ArrowLeft,
  BookmarkPlus,
  Calendar,
  ExternalLink,
  Globe,
  Info,
  Navigation,
  Phone,
} from 'lucide-react';
import {
  buildDirectionsUrl,
  OP_DEPARTMENT_OPTIONS,
  sanitizeExternalUrl,
  sanitizePhoneHref,
} from '../services/hospitalsData';
import type { UserProfilePrefs } from '../services/settingsStore';
import type { HospitalItem, OpAppointment } from '../services/types';

interface BookOpScreenProps {
  hospital: HospitalItem;
  profile?: UserProfilePrefs;
  existingAppointment?: OpAppointment;
  onBack: () => void;
  onSaveAppointment: (appointment: OpAppointment) => void;
}

export const BookOpScreen: React.FC<BookOpScreenProps> = ({
  hospital,
  profile,
  existingAppointment,
  onBack,
  onSaveAppointment,
}) => {
  const today = new Date().toISOString().split('T')[0];
  const isEditing = Boolean(existingAppointment);

  const [referenceNumber, setReferenceNumber] = useState(
    existingAppointment?.referenceNumber || ''
  );
  const [department, setDepartment] = useState(existingAppointment?.department || '');
  const [doctorName, setDoctorName] = useState(existingAppointment?.doctorName || '');
  const [patientName, setPatientName] = useState(
    existingAppointment?.patientName || profile?.displayName || ''
  );
  const [concern, setConcern] = useState(existingAppointment?.concern || '');
  const [visitDate, setVisitDate] = useState(existingAppointment?.visitDate || today);
  const [slot, setSlot] = useState(existingAppointment?.slot || '');
  const [notes, setNotes] = useState(existingAppointment?.notes || '');
  const [acknowledged, setAcknowledged] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const portalUrl = sanitizeExternalUrl(existingAppointment?.portalUrl || hospital.website);
  const telHref = sanitizePhoneHref(existingAppointment?.hospitalPhone || hospital.phone);
  const directionsHref =
    hospital.googleMapsUri || buildDirectionsUrl(hospital.location, hospital.name, hospital.id);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!department.trim()) {
      setFormError('Enter the department name confirmed by the hospital.');
      return;
    }
    if (!acknowledged) {
      setFormError(
        'Please confirm this is a personal tracker entry for an appointment booked directly with the hospital.'
      );
      return;
    }
    setFormError(null);
    const nowIso = new Date().toISOString();
    const record: OpAppointment = existingAppointment
      ? {
          ...existingAppointment,
          referenceNumber: referenceNumber.trim(),
          department: department.trim(),
          doctorName: doctorName.trim(),
          patientName: patientName.trim(),
          concern: concern.trim(),
          patientPhone: existingAppointment.patientPhone || profile?.phone || '',
          patientAge: existingAppointment.patientAge || profile?.age || '',
          bloodGroup: existingAppointment.bloodGroup || profile?.bloodGroup || 'Unknown',
          visitDate,
          slot: slot.trim(),
          notes: notes.trim(),
          updatedAt: nowIso,
          status: referenceNumber.trim() ? 'awaiting_confirmation' : 'draft',
        }
      : {
          id: `op_${Date.now()}`,
          referenceNumber: referenceNumber.trim(),
          hospitalId: hospital.id,
          hospitalName: hospital.name,
          hospitalAddress: hospital.address,
          hospitalPhone: hospital.phone,
          portalUrl,
          department: department.trim(),
          doctorName: doctorName.trim(),
          patientName: patientName.trim(),
          concern: concern.trim(),
          patientPhone: profile?.phone || '',
          patientAge: profile?.age || '',
          bloodGroup: profile?.bloodGroup || 'Unknown',
          visitDate,
          slot: slot.trim(),
          notes: notes.trim(),
          createdAt: nowIso,
          source: 'external_portal',
          status: referenceNumber.trim() ? 'awaiting_confirmation' : 'draft',
        };
    onSaveAppointment(record);
  };

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 min-h-[44px] px-3 -ml-2 rounded-xl text-sm font-semibold text-[#07585E] hover:bg-white/80 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back</span>
      </button>

      <div>
        <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight text-[#152C37]">
          {isEditing ? 'Update OP Reminder' : 'Book OP via Official Portal'}
        </h1>
        <p className="text-sm text-[#4C6771] mt-0.5">{hospital.name}</p>
        <p className="text-xs text-[#4C6771]">{hospital.address}</p>
      </div>

      {/* Honest API integration notice */}
      <div className="rounded-2xl bg-[#EAF6FB] border border-[#008B89]/25 p-4 space-y-3">
        <div className="flex items-start gap-2.5 text-xs text-[#152C37] leading-relaxed">
          <Info className="w-4 h-4 text-[#008B89] shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">Direct hospital booking API is not connected for {hospital.name}.</p>
            <p className="text-[#4C6771] mt-0.5">
              To view real departments, live doctor rosters, available dates, and receive a valid
              hospital-issued OP ticket, book directly on the hospital’s official website or by phone.
              AnatoScan AI never invents doctors, time slots, or fake confirmations.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {portalUrl ? (
            <a
              href={portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 rounded-xl bg-[#008B89] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 hover:bg-[#07585E]"
            >
              <Globe className="w-4 h-4" />
              <span>Open official hospital portal</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : (
            <span className="min-h-[44px] px-3.5 rounded-xl bg-white border border-[#D2E8EE] text-[#4C6771] text-xs font-medium inline-flex items-center gap-1.5">
              <Globe className="w-4 h-4 opacity-60" />
              No official website listed on Google Places
            </span>
          )}

          {telHref ? (
            <a
              href={telHref}
              className="min-h-[44px] px-4 rounded-xl bg-white border border-[#008B89]/40 text-[#07585E] text-xs sm:text-sm font-bold inline-flex items-center gap-2 hover:bg-[#DFF3F2]"
            >
              <Phone className="w-4 h-4" />
              <span>Call {hospital.phone}</span>
            </a>
          ) : (
            <span className="min-h-[44px] px-3.5 rounded-xl bg-white border border-[#D2E8EE] text-[#6B858F] text-xs font-medium inline-flex items-center gap-1.5">
              <Phone className="w-4 h-4 opacity-60" />
              Phone not listed
            </span>
          )}

          <a
            href={directionsHref}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-3.5 rounded-xl bg-white border border-[#D2E8EE] text-[#152C37] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#F3FAFD]"
          >
            <Navigation className="w-4 h-4 text-[#008B89]" />
            <span>Directions</span>
          </a>
        </div>
      </div>

      {/* Personal External OP Record Tracker */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-white border border-[#D2E8EE] shadow-xs p-4 sm:p-5 space-y-4"
      >
        <div>
          <h2 className="text-base font-bold text-[#152C37]">
            {isEditing ? 'Edit saved booking details' : 'Save your confirmed portal booking in My OP'}
          </h2>
          <p className="text-xs text-[#4C6771] mt-0.5">
            After booking directly with the hospital, save your reference details locally on this
            device so you can access them quickly from the <strong>My OP</strong> tab.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="op-dept" className="block text-xs font-bold text-[#152C37] mb-1.5">
              Department (required)
            </label>
            <input
              id="op-dept"
              type="text"
              list="book-op-dept-list"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g. Nephrology, Orthopedics"
              className="w-full min-h-[46px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
            />
            <datalist id="book-op-dept-list">
              {OP_DEPARTMENT_OPTIONS.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
          </div>

          <div>
            <label htmlFor="op-doctor" className="block text-xs font-bold text-[#152C37] mb-1.5">
              Doctor name (as confirmed, optional)
            </label>
            <input
              id="op-doctor"
              type="text"
              value={doctorName}
              onChange={(e) => setDoctorName(e.target.value)}
              placeholder="Enter doctor name from hospital ticket"
              className="w-full min-h-[46px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="op-ref" className="block text-xs font-bold text-[#152C37] mb-1.5">
              Hospital OP / Booking ID (optional)
            </label>
            <input
              id="op-ref"
              type="text"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder="Official confirmation number"
              className="w-full min-h-[46px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
            />
          </div>
          <div>
            <label htmlFor="op-patient" className="block text-xs font-bold text-[#152C37] mb-1.5">
              Patient name (optional)
            </label>
            <input
              id="op-patient"
              type="text"
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              placeholder="Name on appointment"
              className="w-full min-h-[46px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="op-date" className="block text-xs font-bold text-[#152C37] mb-1.5">
              Appointment date
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-[#008B89] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="op-date"
                type="date"
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                className="w-full min-h-[46px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
              />
            </div>
          </div>
          <div>
            <label htmlFor="op-slot" className="block text-xs font-bold text-[#152C37] mb-1.5">
              Confirmed time (optional)
            </label>
            <input
              id="op-slot"
              type="text"
              value={slot}
              onChange={(e) => setSlot(e.target.value)}
              placeholder="e.g. 10:30 AM"
              className="w-full min-h-[46px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
            />
          </div>
        </div>

        <div>
          <label htmlFor="op-concern" className="block text-xs font-bold text-[#152C37] mb-1.5">
            Concern / symptoms (optional)
          </label>
          <input
            id="op-concern"
            type="text"
            value={concern}
            onChange={(e) => setConcern(e.target.value)}
            placeholder="e.g. kidney discomfort, routine follow-up"
            className="w-full min-h-[46px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
          />
        </div>

        <div>
          <label htmlFor="op-notes" className="block text-xs font-bold text-[#152C37] mb-1.5">
            Personal notes (optional, stored locally)
          </label>
          <textarea
            id="op-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Bring prior prescriptions, ID proof, reporting desk instructions…"
            className="w-full rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] p-3 text-sm text-[#152C37]"
          />
        </div>

        <label className="flex items-start gap-2.5 rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] p-3 cursor-pointer">
          <input
            type="checkbox"
            checked={acknowledged}
            onChange={(e) => setAcknowledged(e.target.checked)}
            className="mt-0.5 w-4 h-4 accent-[#008B89] shrink-0"
          />
          <span className="text-xs text-[#152C37] leading-relaxed">
            I understand this saves a personal reminder locally on my device only. Actual
            appointment confirmation must come directly from {hospital.name}.
          </span>
        </label>

        {formError && (
          <p className="text-xs font-semibold text-[#DC2626]" role="alert">
            {formError}
          </p>
        )}

        <button
          type="submit"
          className="w-full min-h-[48px] rounded-xl bg-[#008B89] text-white text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-[#07585E] transition cursor-pointer"
        >
          <BookmarkPlus className="w-4 h-4" />
          <span>{isEditing ? 'Save updated reminder' : 'Save to My OP'}</span>
        </button>
      </form>
    </div>
  );
};
