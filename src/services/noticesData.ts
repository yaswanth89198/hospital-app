import type { AppNotice } from './types';

export const INITIAL_NOTICES: AppNotice[] = [
  {
    id: 'notice_edu_safety',
    title: 'Educational safety reminder',
    body: 'AnatoScan AI cannot diagnose disease, detect fractures, or assess internal injuries from photos. For urgent warning signs, call 112 (India) or your local emergency number.',
    category: 'emergency',
    severity: 'warning',
    read: false,
    dismissed: false,
    createdAt: new Date().toISOString(),
    timeLabel: 'Now',
    sourceEvent: 'info',
    actionLabel: 'Open Emergency SOS',
    actionType: 'sos',
  },
  {
    id: 'notice_care_guide',
    title: 'Care Guide & Medicine Reference ready',
    body: 'Review region-specific anatomy, warning signs, and verified generic medicine safety info (OTC vs Rx) from the new Care Guide tab.',
    category: 'update',
    severity: 'info',
    read: false,
    dismissed: false,
    createdAt: new Date().toISOString(),
    timeLabel: 'Today',
    sourceEvent: 'info',
    actionLabel: 'Open Care Guide',
    actionType: 'care_guide',
  },
];
