export type CalendarEventCategory =
  | 'appointment'
  | 'followup'
  | 'prescription_reminder'
  | 'report_date'
  | 'test_prep';

export interface HealthCalendarEvent {
  id: string;
  /** YYYY-MM-DD local date key */
  date: string;
  /** Optional HH:MM 24h time */
  time?: string;
  title: string;
  category: CalendarEventCategory;
  notes?: string;
  /** True only when user explicitly confirmed prescription details with a doctor/pharmacist */
  userVerifiedPrescription?: boolean;
  /** Read-only entries linked from confirmed OP cards */
  linkedOpId?: string;
  readOnly?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export const CALENDAR_STORAGE_KEY = 'anatoscan_health_calendar_v1';

export const CALENDAR_CATEGORY_META: Record<
  CalendarEventCategory,
  { label: string; shortLabel: string; dotClass: string; badgeClass: string }
> = {
  appointment: {
    label: 'Doctor-confirmed appointment',
    shortLabel: 'Appointment',
    dotClass: 'bg-[#008B89]',
    badgeClass: 'bg-[#E3F5F4] text-[#07585E] border-[#008B89]/30',
  },
  followup: {
    label: 'Follow-up reminder',
    shortLabel: 'Follow-up',
    dotClass: 'bg-sky-600',
    badgeClass: 'bg-sky-50 text-sky-900 border-sky-200',
  },
  prescription_reminder: {
    label: 'Verified prescription reminder',
    shortLabel: 'Rx Reminder',
    dotClass: 'bg-violet-600',
    badgeClass: 'bg-violet-50 text-violet-900 border-violet-200',
  },
  report_date: {
    label: 'Medical report date',
    shortLabel: 'Report Date',
    dotClass: 'bg-amber-600',
    badgeClass: 'bg-amber-50 text-amber-950 border-amber-200',
  },
  test_prep: {
    label: 'Test preparation (confirmed instructions)',
    shortLabel: 'Test Prep',
    dotClass: 'bg-emerald-600',
    badgeClass: 'bg-emerald-50 text-emerald-900 border-emerald-200',
  },
};

export function toLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function normalizeVisitDateKey(raw: string): string | null {
  const trimmed = String(raw || '').trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const parsed = Date.parse(trimmed);
  if (!Number.isNaN(parsed)) return toLocalDateKey(new Date(parsed));
  return null;
}

export function loadCalendarEvents(): HealthCalendarEvent[] {
  try {
    const raw = window.localStorage.getItem(CALENDAR_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is HealthCalendarEvent =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.date === 'string' &&
        typeof item.title === 'string' &&
        typeof item.category === 'string'
    );
  } catch {
    return [];
  }
}

export function saveCalendarEvents(events: HealthCalendarEvent[]): void {
  try {
    window.localStorage.setItem(CALENDAR_STORAGE_KEY, JSON.stringify(events));
  } catch {
    // Ignore storage quota / restricted iframe errors
  }
}
