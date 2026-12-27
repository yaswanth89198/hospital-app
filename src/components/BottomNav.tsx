import React from 'react';
import {
  BookOpen,
  CalendarCheck,
  FileHeart,
  FileText,
  Home,
  Pill,
  ScanLine,
} from 'lucide-react';
import type { LocalizedStrings } from '../locales/strings';

export type TabId =
  | 'home'
  | 'prescription_scan'
  | 'pharmacy'
  | 'scan'
  | 'report_scan'
  | 'index'
  | 'my_op';

interface BottomNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  strings: LocalizedStrings;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  strings,
}) => {
  const items: {
    id: TabId;
    label: string;
    mobileLabel: string;
    ariaLabel: string;
    Icon: React.FC<{ className?: string; strokeWidth?: number }>;
  }[] = [
    { id: 'home', label: strings.navHome, mobileLabel: strings.navHome, ariaLabel: 'Home', Icon: Home },
    { id: 'prescription_scan', label: strings.navRxScan, mobileLabel: strings.navRxScan, ariaLabel: 'Prescription Scan', Icon: FileText },
    { id: 'pharmacy', label: strings.navPharmacy, mobileLabel: strings.navPharmacy, ariaLabel: 'Pharmacy', Icon: Pill },
    { id: 'scan', label: strings.navScan, mobileLabel: strings.navScan, ariaLabel: 'Scan', Icon: ScanLine },
    { id: 'report_scan', label: strings.navReportScan, mobileLabel: strings.navReportScan, ariaLabel: 'Medical Report Scanner', Icon: FileHeart },
    { id: 'index', label: strings.navIndex, mobileLabel: strings.navIndex, ariaLabel: 'Body Index', Icon: BookOpen },
    { id: 'my_op', label: strings.navMyOp, mobileLabel: strings.navMyOp, ariaLabel: 'My OP', Icon: CalendarCheck },
  ];

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#D2E8EE] pb-safe"
    >
      <div className="mx-auto max-w-6xl grid grid-cols-7 h-16 px-0.5 sm:px-1">
        {items.map(({ id, label, mobileLabel, ariaLabel, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={active ? 'page' : undefined}
              aria-label={ariaLabel}
              className={`relative flex flex-col items-center justify-center min-w-0 min-h-[44px] px-0.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#008B89] ${
                active ? 'text-[#008B89]' : 'text-[#4C6771] hover:text-[#152C37]'
              }`}
            >
              <span
                className={`flex items-center justify-center w-8 h-6 sm:w-10 sm:h-7 rounded-xl transition-colors ${
                  active ? 'bg-[#DFF3F2]' : 'bg-transparent'
                }`}
              >
                <Icon className="w-[17px] h-[17px] sm:w-[19px] sm:h-[19px]" strokeWidth={active ? 2.3 : 1.8} />
              </span>
              <span
                className={`text-[9px] sm:text-[10.5px] leading-tight mt-0.5 whitespace-nowrap truncate max-w-full ${
                  active ? 'font-bold text-[#07585E]' : 'font-medium'
                }`}
              >
                <span className="sm:hidden">{mobileLabel}</span>
                <span className="hidden sm:inline">{label === 'Prescription Scan' ? 'Rx Scan' : label}</span>
                <span className="sr-only">{label}</span>
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
