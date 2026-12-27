import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Calendar,
  ChevronRight,
  Database,
  Globe,
  HelpCircle,
  Lock,
  MapPin,
  MoreVertical,
  Palette,
  PhoneCall,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  Sliders,
  User,
  UserCheck,
} from 'lucide-react';
import type { AppLocale, LocalizedStrings } from '../locales/strings';
import type { SettingsSection } from '../services/types';
import { LanguageSwitcher } from './LanguageSwitcher';

interface AppHeaderProps {
  strings: LocalizedStrings;
  locale: AppLocale;
  onChangeLanguage: (next: AppLocale) => void;
  canGoBack: boolean;
  unreadCount: number;
  onBack: () => void;
  onOpenSearch: () => void;
  onOpenCalendar: () => void;
  onOpenSos: () => void;
  onOpenNotices: () => void;
  onOpenHospitals: () => void;
  onOpenSettings: (section: SettingsSection) => void;
  onBrandClick: () => void;
}

const OVERFLOW_ITEMS: {
  section: SettingsSection;
  label: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { section: 'profile', label: 'Profile', Icon: User },
  { section: 'account', label: 'Account', Icon: UserCheck },
  { section: 'privacy', label: 'Privacy', Icon: Lock },
  { section: 'permissions', label: 'Permissions', Icon: Shield },
  { section: 'appearance', label: 'Appearance & Theme', Icon: Palette },
  { section: 'language', label: 'App Language', Icon: Globe },
  { section: 'notifications', label: 'Notifications', Icon: Bell },
  { section: 'storage', label: 'Storage & Data', Icon: Database },
  { section: 'system_updates', label: 'System Updates', Icon: RefreshCw },
  { section: 'helplines', label: 'Verified Helplines', Icon: PhoneCall },
  { section: 'help', label: 'Help Center', Icon: HelpCircle },
];

export const AppHeader: React.FC<AppHeaderProps> = ({
  strings,
  locale,
  onChangeLanguage,
  canGoBack,
  unreadCount,
  onBack,
  onOpenSearch,
  onOpenCalendar,
  onOpenSos,
  onOpenNotices,
  onOpenHospitals,
  onOpenSettings,
  onBrandClick,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (ev: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(ev.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-30 bg-[#EAF6FB]/95 backdrop-blur-md border-b border-[#D2E8EE]/80 pt-safe">
      <div className="mx-auto max-w-5xl h-14 px-2.5 sm:px-5 flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1 min-w-0">
          {canGoBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="min-w-[40px] min-h-[44px] -ml-1.5 flex items-center justify-center rounded-xl text-[#152C37] hover:bg-white/70 active:scale-95 transition cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <button
            type="button"
            onClick={onBrandClick}
            className="flex items-center gap-1.5 sm:gap-2 min-w-0 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#008B89] rounded-lg"
            aria-label="AnatoScan AI home"
          >
            <svg
              viewBox="0 0 36 36"
              className="w-7 h-7 sm:w-8 sm:h-8 shrink-0"
              aria-hidden="true"
            >
              <path
                d="M3 19 H10 L13.5 9 L18 28 L22.5 13 L25.5 19 H33"
                fill="none"
                stroke="#008B89"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="min-w-0 leading-tight">
              <div className="text-[14px] sm:text-[17px] font-bold tracking-tight text-[#152C37] truncate font-display">
                {strings.appName}
              </div>
              <div className="hidden xs:block text-[10px] sm:text-[11px] font-medium text-[#4C6771] truncate">
                {strings.tagline}
              </div>
            </div>
          </button>
        </div>

        {/* Compact language switcher + existing required header icon order */}
        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0 -mr-1" ref={menuRef}>
          <LanguageSwitcher
            locale={locale}
            onChange={onChangeLanguage}
            compact
            ariaLabel="Change app language"
          />
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search anatomy index"
            title="Search"
            className="min-w-[34px] sm:min-w-[38px] min-h-[42px] inline-flex items-center justify-center rounded-xl text-[#07585E] hover:bg-white/80 active:scale-95 transition cursor-pointer"
          >
            <Search className="w-[18px] h-[18px] sm:w-[19px] sm:h-[19px]" />
          </button>

          <button
            type="button"
            onClick={onOpenCalendar}
            aria-label="Health Calendar"
            title="Health Calendar"
            className="min-w-[34px] sm:min-w-[38px] min-h-[42px] inline-flex items-center justify-center rounded-xl text-[#07585E] hover:bg-white/80 active:scale-95 transition cursor-pointer"
          >
            <Calendar className="w-[18px] h-[18px] sm:w-[19px] sm:h-[19px]" />
          </button>

          <button
            type="button"
            onClick={onOpenSos}
            aria-label="Emergency SOS (112)"
            title="Emergency SOS"
            className="min-w-[34px] sm:min-w-[38px] min-h-[42px] inline-flex items-center justify-center rounded-xl bg-[#DC2626] text-white hover:bg-[#B91C1C] active:scale-95 shadow-xs transition cursor-pointer"
          >
            <ShieldAlert className="w-[18px] h-[18px] sm:w-[19px] sm:h-[19px]" />
          </button>

          <button
            type="button"
            onClick={onOpenNotices}
            aria-label={
              unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'
            }
            title="Notifications"
            className="relative min-w-[34px] sm:min-w-[38px] min-h-[42px] inline-flex items-center justify-center rounded-xl text-[#152C37] hover:bg-white/80 active:scale-95 transition cursor-pointer"
          >
            <Bell className="w-[18px] h-[18px] sm:w-[19px] sm:h-[19px]" />
            {unreadCount > 0 && (
              <span
                aria-hidden="true"
                className="absolute top-2 right-1.5 sm:right-2 w-2.5 h-2.5 rounded-full bg-red-600 ring-2 ring-[#EAF6FB]"
              />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenHospitals}
            aria-label="Nearby hospitals map"
            title="Nearby Hospitals"
            className="min-w-[34px] sm:min-w-[38px] min-h-[42px] inline-flex items-center justify-center rounded-xl text-[#008B89] bg-white/70 hover:bg-white border border-[#008B89]/25 active:scale-95 transition cursor-pointer"
          >
            <MapPin className="w-[18px] h-[18px] sm:w-[19px] sm:h-[19px] text-[#008B89]" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Open Settings menu"
              title="Settings"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              className="min-w-[32px] sm:min-w-[36px] min-h-[42px] inline-flex items-center justify-center rounded-xl text-[#152C37] hover:bg-white/80 active:scale-95 transition cursor-pointer"
            >
              <MoreVertical className="w-[18px] h-[18px] sm:w-[19px] sm:h-[19px]" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                aria-label="AnatoScan AI settings menu"
                className="absolute right-0 mt-1.5 w-64 max-h-[75vh] overflow-y-auto rounded-2xl bg-white border border-[#D2E8EE] shadow-xl py-1.5 z-50"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenSettings('menu');
                  }}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between text-left text-xs font-extrabold uppercase tracking-wider text-[#07585E] hover:bg-[#EAF6FB] border-b border-[#EEF5F8] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Sliders className="w-3.5 h-3.5" />
                    <span>All Settings</span>
                  </span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                {OVERFLOW_ITEMS.map(({ section, label, Icon }) => (
                  <button
                    key={section}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenSettings(section);
                    }}
                    className="w-full min-h-[42px] px-3.5 py-2 flex items-center gap-2.5 text-left text-sm font-medium text-[#152C37] hover:bg-[#EAF6FB] cursor-pointer"
                  >
                    <Icon className="w-4 h-4 text-[#008B89] shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
