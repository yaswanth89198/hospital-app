import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  CALENDAR_CATEGORY_META,
  normalizeVisitDateKey,
  toLocalDateKey,
  type CalendarEventCategory,
  type HealthCalendarEvent,
} from '../services/calendarStore';
import type { OpAppointment } from '../services/types';

interface HealthCalendarDrawerProps {
  open: boolean;
  events: HealthCalendarEvent[];
  appointments: OpAppointment[];
  onClose: () => void;
  onAddEvent: (event: Omit<HealthCalendarEvent, 'id' | 'createdAt'>) => void;
  onUpdateEvent: (id: string, patch: Omit<HealthCalendarEvent, 'id' | 'createdAt'>) => void;
  onDeleteEvent: (id: string) => void;
  onOpenMyOp?: (appointmentId: string) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const HealthCalendarDrawer: React.FC<HealthCalendarDrawerProps> = ({
  open,
  events,
  appointments,
  onClose,
  onAddEvent,
  onUpdateEvent,
  onDeleteEvent,
  onOpenMyOp,
}) => {
  const todayKey = toLocalDateKey(new Date());
  const [viewDate, setViewDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<string>(todayKey);

  // Add / Edit form state
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CalendarEventCategory>('followup');
  const [dateInput, setDateInput] = useState(todayKey);
  const [timeInput, setTimeInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [rxVerified, setRxVerified] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Merge user-managed events with read-only confirmed OP appointments (never samples/drafts)
  const mergedEvents = useMemo<HealthCalendarEvent[]>(() => {
    const linkedFromOp: HealthCalendarEvent[] = [];
    for (const appt of appointments) {
      if (appt.isSample || appt.source === 'sample_preview') continue;
      if (appt.status !== 'confirmed') continue;
      const dateKey = normalizeVisitDateKey(appt.visitDate);
      if (!dateKey) continue;
      linkedFromOp.push({
        id: `op_link_${appt.id}`,
        date: dateKey,
        time: appt.slot || undefined,
        title: `${appt.department || 'OP Visit'} — ${appt.hospitalName}`,
        category: 'appointment',
        notes: `OP Ref: ${appt.referenceNumber}${appt.doctorName ? ` · ${appt.doctorName}` : ''}`,
        linkedOpId: appt.id,
        readOnly: true,
        createdAt: appt.createdAt,
      });
    }
    return [...linkedFromOp, ...events].sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return (a.time || '').localeCompare(b.time || '');
    });
  }, [appointments, events]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, HealthCalendarEvent[]>();
    for (const ev of mergedEvents) {
      const list = map.get(ev.date) ?? [];
      list.push(ev);
      map.set(ev.date, list);
    }
    return map;
  }, [mergedEvents]);

  const calendarCells = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ key: string; day: number | null }> = [];
    for (let i = 0; i < firstDay; i++) {
      cells.push({ key: `pad_${i}`, day: null });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({
        key: `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        day,
      });
    }
    return cells;
  }, [viewDate]);

  if (!open) return null;

  const selectedDayEvents = eventsByDate.get(selectedDate) ?? [];

  const startNewEvent = () => {
    setEditingId(null);
    setTitle('');
    setCategory('followup');
    setDateInput(selectedDate);
    setTimeInput('');
    setNotesInput('');
    setRxVerified(false);
    setFormError(null);
    setFormOpen(true);
  };

  const startEditEvent = (ev: HealthCalendarEvent) => {
    if (ev.readOnly) return;
    setEditingId(ev.id);
    setTitle(ev.title);
    setCategory(ev.category);
    setDateInput(ev.date);
    setTimeInput(ev.time || '');
    setNotesInput(ev.notes || '');
    setRxVerified(Boolean(ev.userVerifiedPrescription));
    setFormError(null);
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError('Please enter a title for this calendar entry.');
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
      setFormError('Please select a valid date.');
      return;
    }
    if (category === 'prescription_reminder' && !rxVerified) {
      setFormError(
        'Prescription reminders require your confirmation that the medicine and schedule were verified by a doctor or pharmacist.'
      );
      return;
    }

    const payload: Omit<HealthCalendarEvent, 'id' | 'createdAt'> = {
      title: cleanTitle,
      category,
      date: dateInput,
      time: timeInput.trim() || undefined,
      notes: notesInput.trim() || undefined,
      userVerifiedPrescription: category === 'prescription_reminder' ? rxVerified : undefined,
      updatedAt: new Date().toISOString(),
    };

    if (editingId) {
      onUpdateEvent(editingId, payload);
    } else {
      onAddEvent(payload);
    }
    setSelectedDate(dateInput);
    setFormOpen(false);
    setEditingId(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B1B24]/55 backdrop-blur-xs flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Health Calendar"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#F5FBFD] h-full shadow-2xl border-l border-[#CFE4EC] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-white border-b border-[#D2E8EE] px-4 py-3.5 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#E3F5F4] text-[#008B89] flex items-center justify-center">
              <CalendarIcon className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[#0B2336] leading-tight">
                Health Calendar
              </h2>
              <p className="text-[11px] text-[#4C6771]">
                Appointments, follow-ups, report dates &amp; verified reminders
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Health Calendar"
            className="w-9 h-9 rounded-xl hover:bg-[#EAF6FB] text-[#35515C] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Month Navigation */}
          <section className="rounded-2xl bg-white border border-[#CFE4EC] p-3.5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() =>
                  setViewDate((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))
                }
                aria-label="Previous month"
                className="w-9 h-9 rounded-xl bg-[#F3FAFD] hover:bg-[#EAF6FB] border border-[#D2E8EE] flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 text-[#0B2336]" />
              </button>
              <div className="text-center">
                <h3 className="text-sm font-extrabold text-[#0B2336]">
                  {MONTH_NAMES[viewDate.getMonth()]} {viewDate.getFullYear()}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const now = new Date();
                    setViewDate(new Date(now.getFullYear(), now.getMonth(), 1));
                    setSelectedDate(todayKey);
                  }}
                  className="text-[10.5px] font-bold text-[#008B89] hover:underline cursor-pointer"
                >
                  Jump to today
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  setViewDate((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))
                }
                aria-label="Next month"
                className="w-9 h-9 rounded-xl bg-[#F3FAFD] hover:bg-[#EAF6FB] border border-[#D2E8EE] flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-4 h-4 text-[#0B2336]" />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[10.5px] font-bold text-[#5B7580]">
              {WEEKDAYS.map((w) => (
                <div key={w} className="py-1">
                  {w}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarCells.map((cell) => {
                if (!cell.day) return <div key={cell.key} className="h-11" />;
                const dayEvents = eventsByDate.get(cell.key) ?? [];
                const isSelected = cell.key === selectedDate;
                const isToday = cell.key === todayKey;
                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => setSelectedDate(cell.key)}
                    className={`h-11 rounded-xl flex flex-col items-center justify-center gap-0.5 border transition cursor-pointer ${
                      isSelected
                        ? 'bg-[#008B89] text-white border-[#008B89] shadow-xs'
                        : isToday
                          ? 'bg-[#E3F5F4] text-[#07585E] border-[#008B89]/40 font-extrabold'
                          : 'bg-[#F8FCFE] text-[#152C37] border-transparent hover:border-[#CFE4EC]'
                    }`}
                  >
                    <span className="text-xs font-bold leading-none">{cell.day}</span>
                    {dayEvents.length > 0 && (
                      <div className="flex items-center gap-0.5">
                        {dayEvents.slice(0, 3).map((ev) => (
                          <span
                            key={ev.id}
                            className={`w-1.5 h-1.5 rounded-full ${
                              isSelected ? 'bg-white' : CALENDAR_CATEGORY_META[ev.category].dotClass
                            }`}
                          />
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Category Legend */}
            <div className="flex flex-wrap gap-x-3 gap-y-1 pt-2 border-t border-[#EEF5F8] text-[10px] text-[#4C6771]">
              {(Object.keys(CALENDAR_CATEGORY_META) as CalendarEventCategory[]).map((cat) => (
                <span key={cat} className="inline-flex items-center gap-1">
                  <span className={`w-2 h-2 rounded-full ${CALENDAR_CATEGORY_META[cat].dotClass}`} />
                  <span>{CALENDAR_CATEGORY_META[cat].shortLabel}</span>
                </span>
              ))}
            </div>
          </section>

          {/* Selected Day Events */}
          <section className="rounded-2xl bg-white border border-[#CFE4EC] p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[#0B2336]">
                  {selectedDate === todayKey ? `Today · ${selectedDate}` : selectedDate}
                </h3>
                <p className="text-[11px] text-[#5B7580]">
                  {selectedDayEvents.length === 0
                    ? 'No entries scheduled for this date.'
                    : `${selectedDayEvents.length} entry${selectedDayEvents.length === 1 ? '' : 'ies'}`}
                </p>
              </div>
              <button
                type="button"
                onClick={startNewEvent}
                className="min-h-[38px] px-3 rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add entry</span>
              </button>
            </div>

            {selectedDayEvents.length > 0 && (
              <div className="space-y-2">
                {selectedDayEvents.map((ev) => {
                  const meta = CALENDAR_CATEGORY_META[ev.category];
                  return (
                    <div
                      key={ev.id}
                      className="rounded-xl border border-[#DCEBF0] bg-[#F9FCFE] p-3 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1 min-w-0">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-md border text-[10px] font-bold ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                          <h4 className="text-xs sm:text-sm font-bold text-[#0B2336] break-words">
                            {ev.title}
                          </h4>
                          {ev.time && (
                            <p className="text-[11px] text-[#35515C] inline-flex items-center gap-1">
                              <Clock className="w-3 h-3 text-[#008B89]" />
                              <span>{ev.time}</span>
                            </p>
                          )}
                          {ev.notes && (
                            <p className="text-[11px] text-[#4C6771] leading-snug">{ev.notes}</p>
                          )}
                        </div>
                        {!ev.readOnly ? (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => startEditEvent(ev)}
                              aria-label="Edit entry"
                              className="w-8 h-8 rounded-lg hover:bg-[#EAF6FB] text-[#35515C] flex items-center justify-center cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteEvent(ev.id)}
                              aria-label="Delete entry"
                              className="w-8 h-8 rounded-lg hover:bg-red-50 text-red-600 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          ev.linkedOpId &&
                          onOpenMyOp && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenMyOp(ev.linkedOpId!);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#EAF6FB] text-[#07585E] text-[10.5px] font-bold hover:bg-[#DCF0F2] cursor-pointer shrink-0"
                            >
                              View OP
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Inline Add / Edit Form */}
          {formOpen && (
            <form
              onSubmit={handleSave}
              className="rounded-2xl bg-white border-2 border-[#008B89]/40 p-4 shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-[#0B2336]">
                  {editingId ? 'Edit calendar entry' : 'Add calendar entry'}
                </h3>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="text-xs font-bold text-[#4C6771] hover:text-[#0B2336] cursor-pointer"
                >
                  Cancel
                </button>
              </div>

              <div className="space-y-2.5 text-xs">
                <label className="block space-y-1">
                  <span className="font-bold text-[#35515C]">Category</span>
                  <select
                    value={category}
                    onChange={(e) => {
                      const next = e.target.value as CalendarEventCategory;
                      setCategory(next);
                      if (next !== 'prescription_reminder') setRxVerified(false);
                    }}
                    className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#CFE4EC] px-3 text-[#152C37] font-medium"
                  >
                    <option value="followup">Follow-up reminder</option>
                    <option value="appointment">Doctor-confirmed appointment</option>
                    <option value="prescription_reminder">
                      Prescription reminder (user-verified only)
                    </option>
                    <option value="report_date">Medical report date</option>
                    <option value="test_prep">Test preparation (confirmed instructions)</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="font-bold text-[#35515C]">Title *</span>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Follow-up with Dr. / CBC lab test"
                    className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#CFE4EC] px-3 text-[#152C37]"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="font-bold text-[#35515C]">Date *</span>
                    <input
                      type="date"
                      value={dateInput}
                      onChange={(e) => setDateInput(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#CFE4EC] px-2.5 text-[#152C37]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="font-bold text-[#35515C]">Time (optional)</span>
                    <input
                      type="time"
                      value={timeInput}
                      onChange={(e) => setTimeInput(e.target.value)}
                      className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#CFE4EC] px-2.5 text-[#152C37]"
                    />
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="font-bold text-[#35515C]">Notes (optional)</span>
                  <textarea
                    rows={2}
                    value={notesInput}
                    onChange={(e) => setNotesInput(e.target.value)}
                    placeholder="Clinic room, fasting instructions from doctor, or report label"
                    className="w-full rounded-xl bg-[#F3FAFD] border border-[#CFE4EC] p-2.5 text-[#152C37]"
                  />
                </label>

                {category === 'prescription_reminder' && (
                  <label className="flex items-start gap-2 rounded-xl bg-violet-50 border border-violet-200 p-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rxVerified}
                      onChange={(e) => setRxVerified(e.target.checked)}
                      className="mt-0.5 accent-violet-700"
                    />
                    <span className="text-[11px] text-violet-950 leading-snug">
                      I confirm this medicine name, dose, and schedule were directly verified by my doctor or pharmacist. AnatoScan AI does not auto-create medication schedules.
                    </span>
                  </label>
                )}

                {formError && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-[11px] text-red-800 flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[42px] rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white text-xs font-extrabold cursor-pointer"
                >
                  {editingId ? 'Save changes' : 'Add to calendar'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Honest local storage disclosure */}
        <div className="bg-white border-t border-[#D2E8EE] px-4 py-2.5 text-[10.5px] text-[#5B7580] shrink-0">
          Confirmed Pending Reports, Test Prep &amp; Discharge Follow-ups added from Report Scan, Care Guide, or My OP appear on this calendar. Stored locally in this browser only.
        </div>
      </div>
    </div>
  );
};
