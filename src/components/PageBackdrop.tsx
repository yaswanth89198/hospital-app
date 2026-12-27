import React from 'react';
import type { TabId } from './BottomNav';
import type { NestedRoute } from '../services/types';

export type PageBgKey =
  | 'home'
  | 'anatomy'
  | 'prescription_scan'
  | 'care_guide'
  | 'scan'
  | 'report_scan'
  | 'index'
  | 'my_op'
  | 'sos'
  | 'hospitals'
  | 'alerts_all'
  | 'alerts_security'
  | 'alerts_op';

export interface BgMeta {
  src: string;
  alt: string;
  overlayClass: string;
  objectPositionClass: string;
  fallbackColor: string;
}

/**
 * Centralized manifest of 13 bright, natural, vivid real-world photorealistic backgrounds.
 * Excessive white washes removed so photography remains crisp and clearly visible across all screens.
 */
export const PAGE_BACKGROUNDS: Record<PageBgKey, BgMeta> = {
  home: {
    src: '/src/assets/images/bg_home_consultation_1798125447229.jpg',
    alt: 'Welcoming modern hospital consultation room with healthcare staff',
    overlayClass: 'bg-gradient-to-b from-white/30 via-white/10 to-[#EAF6FB]/40',
    objectPositionClass: 'object-center',
    fallbackColor: '#EAF6FB',
  },
  anatomy: {
    src: '/src/assets/images/bg_anatomy_lab_1798125447023.jpg',
    alt: 'Advanced medical teaching anatomy laboratory',
    overlayClass: 'bg-gradient-to-b from-white/25 via-transparent to-[#E9F5FA]/35',
    objectPositionClass: 'object-center',
    fallbackColor: '#E9F5FA',
  },
  prescription_scan: {
    src: '/src/assets/images/bg_rx_desk_1798126398149.jpg',
    alt: 'Clean doctor prescription desk with stethoscope and notepad',
    overlayClass: 'bg-gradient-to-b from-white/20 via-transparent to-[#EBF5FA]/30',
    objectPositionClass: 'object-center',
    fallbackColor: '#ECF4F8',
  },
  care_guide: {
    src: '/src/assets/images/bg_care_pharmacy_1798125446329.jpg',
    alt: 'Clinical hospital pharmacy and patient care counter',
    overlayClass: 'bg-gradient-to-b from-white/28 via-white/10 to-[#EAF6FB]/35',
    objectPositionClass: 'object-center',
    fallbackColor: '#EAF6FB',
  },
  scan: {
    src: '/src/assets/images/bg_scan_exam_1798125447811.jpg',
    alt: 'Modern medical examination room with smartphone',
    overlayClass: 'bg-gradient-to-b from-white/25 via-transparent to-[#EBF6FA]/35',
    objectPositionClass: 'object-center',
    fallbackColor: '#EBF6FA',
  },
  report_scan: {
    src: '/src/assets/images/bg_report_lab_1798126399074.jpg',
    alt: 'Modern medical testing laboratory with precision microscope',
    overlayClass: 'bg-gradient-to-b from-white/20 via-transparent to-[#EAF6FB]/30',
    objectPositionClass: 'object-center',
    fallbackColor: '#E6F2F7',
  },
  index: {
    src: '/src/assets/images/bg_body_index_books_1798125448446.jpg',
    alt: 'Medical anatomy reference books and educational models on desk',
    overlayClass: 'bg-gradient-to-b from-white/28 via-white/10 to-[#EAF5FA]/38',
    objectPositionClass: 'object-center',
    fallbackColor: '#EAF5FA',
  },
  my_op: {
    src: '/src/assets/images/bg_my_op_reception_1798125449778.jpg',
    alt: 'Modern hospital outpatient reception and registration desk',
    overlayClass: 'bg-gradient-to-b from-white/25 via-white/8 to-[#EAF6FB]/35',
    objectPositionClass: 'object-center',
    fallbackColor: '#EAF6FB',
  },
  hospitals: {
    src: '/src/assets/images/bg_hospitals_exterior_1798126399318.jpg',
    alt: 'Modern multispecialty hospital exterior in morning sunlight',
    overlayClass: 'bg-gradient-to-b from-white/22 via-transparent to-[#EAF5FA]/35',
    objectPositionClass: 'object-center',
    fallbackColor: '#EAF5FA',
  },
  sos: {
    src: '/src/assets/images/bg_emergency_ambulance_1798125449417.jpg',
    alt: 'Modern hospital emergency entrance canopy with ambulance',
    overlayClass: 'bg-gradient-to-b from-[#1F0B0D]/42 via-[#2E1114]/22 to-[#19090B]/52',
    objectPositionClass: 'object-center',
    fallbackColor: '#1F0B0D',
  },
  alerts_all: {
    src: '/src/assets/images/bg_alerts_smartphone_1798126399017.jpg',
    alt: 'Healthcare notifications on a modern smartphone',
    overlayClass: 'bg-gradient-to-b from-white/25 via-white/10 to-[#E7F4F9]/35',
    objectPositionClass: 'object-center',
    fallbackColor: '#EDF6FA',
  },
  alerts_security: {
    src: '/src/assets/images/bg_security_privacy_1798126399448.jpg',
    alt: 'Medical data security and patient privacy hardware',
    overlayClass: 'bg-gradient-to-b from-white/25 via-white/10 to-[#E4EEF4]/38',
    objectPositionClass: 'object-center',
    fallbackColor: '#E8F1F6',
  },
  alerts_op: {
    src: '/src/assets/images/bg_op_alerts_1798126399721.jpg',
    alt: 'Modern hospital appointment and registration environment',
    overlayClass: 'bg-gradient-to-b from-white/25 via-white/10 to-[#E8F3F8]/35',
    objectPositionClass: 'object-center',
    fallbackColor: '#EDF4F7',
  },
};

export const ALERT_BACKGROUNDS: Record<'all' | 'emergency' | 'security' | 'op', BgMeta> = {
  all: PAGE_BACKGROUNDS.alerts_all,
  emergency: PAGE_BACKGROUNDS.sos,
  security: PAGE_BACKGROUNDS.alerts_security,
  op: PAGE_BACKGROUNDS.alerts_op,
};

export function resolvePageBackgroundKey(tab: TabId, nestedRoute: NestedRoute): PageBgKey {
  if (nestedRoute?.screen === 'sos') return 'sos';
  if (
    nestedRoute?.screen === 'hospitals' ||
    nestedRoute?.screen === 'hospital_detail'
  ) {
    return 'hospitals';
  }
  if (
    nestedRoute?.screen === 'create_op' ||
    nestedRoute?.screen === 'book_op' ||
    nestedRoute?.screen === 'op_ticket'
  ) {
    return 'my_op';
  }
  if (nestedRoute?.screen === 'organ_detail' || nestedRoute?.screen === 'system_detail') {
    return 'anatomy';
  }
  if (nestedRoute?.screen === 'skin_care' || nestedRoute?.screen === 'care_guide') return 'care_guide';
  if (tab === 'prescription_scan') return 'prescription_scan';
  if (tab === 'pharmacy') return 'care_guide';
  if (tab === 'scan') return 'scan';
  if (tab === 'report_scan') return 'report_scan';
  if (tab === 'index') return 'index';
  if (tab === 'my_op') return 'my_op';
  return 'home';
}

interface PageBackdropProps {
  pageKey: PageBgKey;
}

export const PageBackdrop: React.FC<PageBackdropProps> = ({ pageKey }) => {
  const meta = PAGE_BACKGROUNDS[pageKey];
  return (
    <div
      className="fixed inset-0 -z-10 pointer-events-none select-none overflow-hidden"
      style={{ backgroundColor: meta.fallbackColor }}
      aria-hidden="true"
    >
      <img
        src={meta.src}
        alt=""
        loading={pageKey === 'home' || pageKey === 'sos' ? 'eager' : 'lazy'}
        decoding="async"
        className={`w-full h-full object-cover ${meta.objectPositionClass} transition-opacity duration-300`}
      />
      <div className={`absolute inset-0 ${meta.overlayClass}`} />
    </div>
  );
};
