import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellRing,
  CalendarCheck,
  Check,
  CheckCheck,
  PhoneCall,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { AppNotice, NoticeCategory } from '../services/types';
import {
  formatNoticeTimestamp,
  type BrowserNotificationPermission,
} from '../services/notificationsService';
import { ALERT_BACKGROUNDS } from './PageBackdrop';

interface NoticesDrawerProps {
  open: boolean;
  notices: AppNotice[];
  permission: BrowserNotificationPermission;
  quietHoursActive: boolean;
  pushStatusNote: string | null;
  onClose: () => void;
  onMarkAllRead: () => void;
  onMarkRead: (id: string) => void;
  onDismiss: (id: string) => void;
  onAction: (notice: AppNotice) => void;
  onRequestPermission: () => void;
  onSendTestNotification: () => void;
}

type FilterTab = 'all' | 'emergency' | 'security' | 'op';

export const NoticesDrawer: React.FC<NoticesDrawerProps> = ({
  open,
  notices,
  permission,
  quietHoursActive,
  pushStatusNote,
  onClose,
  onMarkAllRead,
  onMarkRead,
  onDismiss,
  onAction,
  onRequestPermission,
  onSendTestNotification,
}) => {
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');

  const visibleNotices = useMemo(
    () => notices.filter((n) => !n.dismissed),
    [notices]
  );

  const filtered = useMemo(() => {
    if (activeFilter === 'all') return visibleNotices;
    return visibleNotices.filter((n) => n.category === activeFilter);
  }, [visibleNotices, activeFilter]);

  const counts = useMemo(() => {
    const countUnread = (cat?: NoticeCategory) =>
      visibleNotices.filter((n) => !n.read && (!cat || n.category === cat)).length;
    return {
      all: countUnread(),
      emergency: countUnread('emergency'),
      security: countUnread('security'),
      op: countUnread('op'),
    };
  }, [visibleNotices]);

  if (!open) return null;

  const tabs: { id: FilterTab; label: string; unread: number }[] = [
    { id: 'all', label: 'All', unread: counts.all },
    { id: 'emergency', label: 'Emergency', unread: counts.emergency },
    { id: 'security', label: 'Security', unread: counts.security },
    { id: 'op', label: 'OP', unread: counts.op },
  ];

  const categoryBadge = (category: NoticeCategory) => {
    if (category === 'emergency') {
      return { label: 'Emergency', cls: 'bg-red-100 text-red-800', icon: AlertTriangle, iconCls: 'bg-red-50 text-red-600' };
    }
    if (category === 'security') {
      return { label: 'Security', cls: 'bg-amber-100 text-amber-900', icon: ShieldAlert, iconCls: 'bg-amber-50 text-amber-700' };
    }
    if (category === 'op') {
      return { label: 'OP Update', cls: 'bg-[#DFF3F2] text-[#07585E]', icon: CalendarCheck, iconCls: 'bg-[#DFF3F2] text-[#008B89]' };
    }
    return { label: 'Alert', cls: 'bg-[#EAF6FB] text-[#07585E]', icon: Sparkles, iconCls: 'bg-[#EAF6FB] text-[#008B89]' };
  };

  const activeBg = ALERT_BACKGROUNDS[activeFilter];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Smart Alerts & Notifications"
      className="fixed inset-0 z-50 flex justify-end bg-[#152C37]/45 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white h-full shadow-2xl border-l border-[#D2E8EE] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#DCEBF0]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#EAF6FB] text-[#008B89] flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-[#152C37] leading-tight">
                Smart Alerts
              </h2>
              <p className="text-[11px] text-[#4C6771]">
                {counts.all > 0 ? `${counts.all} unread` : 'All caught up'}
                {quietHoursActive ? ' · Quiet hours active' : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {counts.all > 0 && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="min-h-[38px] px-2.5 rounded-lg text-xs font-bold text-[#008B89] hover:bg-[#EAF6FB] inline-flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Read all</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="w-10 h-10 rounded-xl flex items-center justify-center text-[#4C6771] hover:bg-[#EAF6FB] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Permission & Test Controls */}
        <div className="px-4 py-3 bg-[#F3FAFD] border-b border-[#DCEBF0] space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {permission !== 'granted' && permission !== 'unsupported' ? (
              <button
                type="button"
                onClick={onRequestPermission}
                className="min-h-[36px] px-3 rounded-lg bg-[#008B89] hover:bg-[#07585E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>Enable browser alerts</span>
              </button>
            ) : (
              <span className="text-[11px] font-bold text-[#07585E] inline-flex items-center gap-1">
                <BellRing className="w-3.5 h-3.5 text-[#008B89]" />
                <span>
                  {permission === 'granted'
                    ? 'Browser notifications allowed'
                    : 'In-app alerts only (browser unsupported)'}
                </span>
              </span>
            )}
            <button
              type="button"
              onClick={onSendTestNotification}
              className="min-h-[36px] px-3 rounded-lg bg-white border border-[#008B89]/35 text-[#07585E] text-xs font-bold hover:bg-[#DFF3F2] cursor-pointer ml-auto"
            >
              Send test alert
            </button>
          </div>

          <p className="text-[10.5px] text-[#4C6771] leading-snug">
            {permission === 'denied'
              ? 'OS notifications are blocked in browser settings. To re-enable, open site settings in your browser address bar and allow Notifications — in-app alerts remain active.'
              : pushStatusNote ||
                'Alerts fire only from real events (reported red-flag symptoms, OP updates, document failures, or security activity). Not a guaranteed emergency monitor.'}
          </p>
        </div>

        {/* Filter Tabs: All, Emergency, Security, OP */}
        <div className="grid grid-cols-4 gap-1 px-3 py-2 border-b border-[#DCEBF0] bg-white">
          {tabs.map((t) => {
            const active = activeFilter === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveFilter(t.id)}
                className={`min-h-[36px] px-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1 whitespace-nowrap ${
                  active
                    ? t.id === 'emergency'
                      ? 'bg-red-600 text-white'
                      : 'bg-[#008B89] text-white'
                    : 'bg-[#F3FAFD] text-[#4C6771] hover:bg-[#EAF6FB] hover:text-[#152C37]'
                }`}
              >
                <span>{t.label}</span>
                {t.unread > 0 && (
                  <span
                    className={`min-w-[16px] h-4 px-1 rounded-full text-[9.5px] font-extrabold inline-flex items-center justify-center ${
                      active ? 'bg-white/25 text-white' : 'bg-[#07585E] text-white'
                    }`}
                  >
                    {t.unread}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Alert List with Category-Specific Background */}
        <div
          className="relative flex-1 overflow-y-auto"
          style={{ backgroundColor: activeBg.fallbackColor }}
        >
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <img
              src={activeBg.src}
              alt=""
              className="w-full h-full object-cover object-center"
            />
            <div className={`absolute inset-0 ${activeBg.overlayClass}`} />
          </div>
          <div className="relative z-10 p-3.5 space-y-2.5">
          {filtered.length === 0 ? (
            <div className="rounded-2xl bg-white/95 backdrop-blur-sm border border-[#DCEBF0] p-6 text-center text-sm text-[#4C6771]">
              No {activeFilter === 'all' ? '' : `${activeFilter} `}alerts right now.
            </div>
          ) : (
            filtered.map((notice) => {
              const meta = categoryBadge(notice.category);
              const Icon = meta.icon;
              return (
                <div
                  key={notice.id}
                  className={`rounded-2xl bg-white border p-3.5 space-y-2 transition-colors ${
                    !notice.read
                      ? notice.category === 'emergency'
                        ? 'border-red-300 shadow-xs'
                        : 'border-[#008B89]/40 shadow-2xs'
                      : 'border-[#DCEBF0]'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${meta.iconCls}`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded text-[9.5px] font-extrabold uppercase tracking-wider mb-1 ${meta.cls}`}
                          >
                            {meta.label}
                          </span>
                          <p className="text-sm font-bold text-[#152C37] leading-snug">
                            {notice.title}
                          </p>
                        </div>
                        <span className="text-[10.5px] font-medium text-[#647C86] whitespace-nowrap shrink-0 mt-0.5">
                          {formatNoticeTimestamp(notice.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-[#4C6771] leading-relaxed mt-1">
                        {notice.body}
                      </p>
                    </div>
                  </div>

                  {/* Actions Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EEF5F8]">
                    <div className="flex flex-wrap items-center gap-2">
                      {notice.category === 'emergency' && (
                        <a
                          href="tel:112"
                          className="min-h-[34px] px-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1"
                        >
                          <PhoneCall className="w-3 h-3" />
                          <span>Call 112</span>
                        </a>
                      )}
                      {notice.actionLabel && notice.actionType && (
                        <button
                          type="button"
                          onClick={() => {
                            onAction(notice);
                            onClose();
                          }}
                          className="min-h-[34px] px-2.5 rounded-lg bg-[#EAF6FB] hover:bg-[#DFF3F2] text-[#07585E] text-[11px] font-bold cursor-pointer"
                        >
                          {notice.actionLabel}
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      {!notice.read && (
                        <button
                          type="button"
                          onClick={() => onMarkRead(notice.id)}
                          aria-label="Mark alert as read"
                          title="Mark as read"
                          className="min-w-[34px] min-h-[34px] rounded-lg text-[#008B89] hover:bg-[#EAF6FB] flex items-center justify-center cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDismiss(notice.id)}
                        aria-label="Dismiss alert"
                        title="Dismiss"
                        className="min-w-[34px] min-h-[34px] rounded-lg text-[#647C86] hover:bg-red-50 hover:text-red-600 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
          </div>
        </div>
      </div>
    </div>
  );
};
