import { INITIAL_NOTICES } from './noticesData';
import type { NotificationPrefs } from './settingsStore';
import type { AppNotice, NoticeCategory, OpAppointment } from './types';

export const NOTICES_STORAGE_KEY = 'anatoscan_notices_v2';
const MAX_NOTICES = 60;

export function loadNotices(): AppNotice[] {
  try {
    const raw = localStorage.getItem(NOTICES_STORAGE_KEY);
    if (!raw) return INITIAL_NOTICES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return INITIAL_NOTICES;
    return parsed
      .filter((n): n is AppNotice => Boolean(n && typeof n.id === 'string' && typeof n.title === 'string'))
      .map((n) => ({
        ...n,
        category: normalizeCategory(n.category as string),
        createdAt: typeof n.createdAt === 'string' ? n.createdAt : new Date().toISOString(),
        read: Boolean(n.read),
        dismissed: Boolean(n.dismissed),
      }))
      .slice(0, MAX_NOTICES);
  } catch {
    return INITIAL_NOTICES;
  }
}

export function saveNotices(notices: AppNotice[]): void {
  try {
    localStorage.setItem(NOTICES_STORAGE_KEY, JSON.stringify(notices.slice(0, MAX_NOTICES)));
  } catch {
    // Ignore storage quota restrictions
  }
}

function normalizeCategory(raw: string): NoticeCategory {
  if (raw === 'emergency' || raw === 'safety') return 'emergency';
  if (raw === 'security') return 'security';
  if (raw === 'op' || raw === 'booking') return 'op';
  return 'update';
}

export function formatNoticeTimestamp(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Recently';
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24 && date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function parseMinutes(hhmm: string): number | null {
  const m = hhmm.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

/**
 * Checks whether the current local time lies within user-configured quiet hours.
 * Correctly handles overnight spans such as 22:00 -> 07:00.
 */
export function isWithinQuietHours(
  prefs: Pick<NotificationPrefs, 'quietHoursEnabled' | 'quietHoursStart' | 'quietHoursEnd'>,
  now: Date = new Date()
): boolean {
  if (!prefs.quietHoursEnabled) return false;
  const start = parseMinutes(prefs.quietHoursStart);
  const end = parseMinutes(prefs.quietHoursEnd);
  if (start === null || end === null || start === end) return false;
  const current = now.getHours() * 60 + now.getMinutes();
  if (start < end) {
    return current >= start && current < end;
  }
  // Overnight span (e.g., 22:00 to 07:00)
  return current >= start || current < end;
}

export type BrowserNotificationPermission = 'granted' | 'denied' | 'default' | 'unsupported';

export function getNotificationPermission(): BrowserNotificationPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<BrowserNotificationPermission> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return Notification.permission ?? 'denied';
  }
}

/**
 * Synthesizes a subtle Web Audio API chime when permitted & outside quiet hours.
 * Fails silently if the browser blocks autoplay audio.
 */
export function playAlertSound(
  category: NoticeCategory,
  prefs: NotificationPrefs
): void {
  if (!prefs.soundEnabled) return;
  if (category !== 'emergency' && isWithinQuietHours(prefs)) return;
  if (typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (category === 'emergency') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.setValueAtTime(880, now + 0.14);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.start(now);
      osc.stop(now + 0.35);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(category === 'security' ? 523.25 : 587.33, now);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.24);
    }
    osc.onended = () => {
      ctx.close().catch(() => undefined);
    };
  } catch {
    // Ignore audio context autoplay blocks
  }
}

export function triggerVibration(
  urgent: boolean,
  prefs: NotificationPrefs
): void {
  if (!prefs.vibrationEnabled) return;
  if (!urgent && isWithinQuietHours(prefs)) return;
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(urgent ? [180, 90, 180] : [80]);
    } catch {
      // Ignore vibration blocks
    }
  }
}

export interface DeliveryResult {
  deliveredVia: 'sw' | 'notification' | 'fallback';
  reason?: string;
}

/**
 * Attempts Service Worker showNotification first, then browser Notification API.
 * Always reports structured delivery status so the UI can show an in-app fallback toast.
 */
export async function sendSystemNotification(
  notice: AppNotice,
  prefs: NotificationPrefs
): Promise<DeliveryResult> {
  const isEmergency = notice.category === 'emergency' && notice.severity === 'urgent';
  playAlertSound(notice.category, prefs);
  triggerVibration(isEmergency, prefs);

  if (!isEmergency && isWithinQuietHours(prefs)) {
    return { deliveredVia: 'fallback', reason: 'Quiet hours active — shown in app only.' };
  }

  const perm = getNotificationPermission();
  if (perm === 'unsupported') {
    return { deliveredVia: 'fallback', reason: 'Browser notifications are not supported here.' };
  }
  if (perm !== 'granted') {
    return {
      deliveredVia: 'fallback',
      reason:
        perm === 'denied'
          ? 'Browser notifications are blocked in site settings. Showing in-app alert.'
          : 'Enable browser notifications for system alerts. Showing in-app alert.',
    };
  }

  const title = notice.title;
  const body = prefs.privacySafePreviews && notice.category === 'op'
    ? 'You have an outpatient (OP) update. Open AnatoScan AI to view details.'
    : notice.body;

  const options: NotificationOptions = {
    body,
    icon: '/icon.svg',
    badge: '/icon.svg',
    tag: notice.id,
    data: { noticeId: notice.id, url: '/?open=notices' },
    requireInteraction: isEmergency,
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200)),
      ]);
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options);
        return { deliveredVia: 'sw' };
      }
    }
  } catch {
    // Fall back to Notification constructor below
  }

  try {
    new Notification(title, options);
    return { deliveredVia: 'notification' };
  } catch {
    return {
      deliveredVia: 'fallback',
      reason: 'Could not display OS banner in this frame. Showing in-app alert.',
    };
  }
}

export function createSymptomAlert(params: {
  regionName: string;
  isUrgent: boolean;
  summary: string;
  source: 'care_guide' | 'scan';
}): AppNotice {
  const now = new Date().toISOString();
  return {
    id: `notice_sym_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: params.isUrgent
      ? `Urgent warning signs reported (${params.regionName})`
      : `Symptom check saved (${params.regionName})`,
    body: params.isUrgent
      ? `${params.summary} Seek urgent medical evaluation or call 112 (India) immediately.`
      : `${params.summary} Review care guidance and consult a clinician if symptoms worsen.`,
    category: params.isUrgent ? 'emergency' : 'update',
    severity: params.isUrgent ? 'urgent' : 'warning',
    read: false,
    dismissed: false,
    createdAt: now,
    timeLabel: 'Just now',
    sourceEvent: 'symptom_report',
    actionLabel: params.isUrgent ? 'Call 112 / SOS' : 'Open Care Guide',
    actionType: params.isUrgent ? 'sos' : params.source,
  };
}

export function createOpAlert(
  action: 'created' | 'updated' | 'status_changed',
  appt: OpAppointment,
  privacySafe = true
): AppNotice {
  const now = new Date().toISOString();
  const title =
    action === 'created'
      ? 'OP card saved'
      : action === 'updated'
      ? 'OP card updated'
      : 'OP status changed';
  const body = privacySafe
    ? action === 'status_changed'
      ? `An outpatient card status changed to ${appt.status.replace('_', ' ')}. Open My OP to view.`
      : `Ref ${appt.referenceNumber} was ${action} for ${appt.visitDate}. Confirm directly with the hospital.`
    : action === 'status_changed'
    ? `${appt.hospitalName} (${appt.department}) status updated to ${appt.status.replace('_', ' ')}.`
    : `${appt.hospitalName} (${appt.department}) · Ref ${appt.referenceNumber} on ${appt.visitDate}${
        appt.slot ? ` at ${appt.slot}` : ''
      }. Confirm directly with the hospital portal.`;

  return {
    id: `notice_op_${appt.id}_${Date.now()}`,
    title,
    body,
    category: 'op',
    severity: 'info',
    read: false,
    dismissed: false,
    createdAt: now,
    timeLabel: 'Just now',
    sourceEvent: 'op_update',
    actionLabel: 'Open in My OP',
    actionType: 'op_ticket',
    actionPayload: appt.id,
  };
}

export function createLoginAlert(eventText: string): AppNotice {
  const now = new Date().toISOString();
  return {
    id: `notice_sec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: 'Account & security activity',
    body: `${eventText}. If this was not you, review your passcode and local accounts in Settings.`,
    category: 'security',
    severity: 'warning',
    read: false,
    dismissed: false,
    createdAt: now,
    timeLabel: 'Just now',
    sourceEvent: 'login_event',
    actionLabel: 'Review security',
    actionType: 'settings_security',
  };
}

export function createTestAlert(): AppNotice {
  const now = new Date().toISOString();
  return {
    id: `notice_test_${Date.now()}`,
    title: 'Test notification — AnatoScan AI',
    body: 'Smart Alerts are active on this device. Real alerts only fire for reported red-flag symptoms, OP card updates, or account security events.',
    category: 'update',
    severity: 'info',
    read: false,
    dismissed: false,
    createdAt: now,
    timeLabel: 'Just now',
    sourceEvent: 'system_test',
    actionLabel: 'Open Care Guide',
    actionType: 'care_guide',
  };
}
