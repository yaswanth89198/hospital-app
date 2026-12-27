import type { BodySystemDetailId } from '../data/bodySystemsData';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface PlacePhotoAttribution {
  displayName: string;
  uri: string | null;
}

export interface PlacePhotoItem {
  url: string;
  photoName?: string;
  attributions: PlacePhotoAttribution[];
}

export interface HospitalItem {
  id: string;
  name: string;
  address: string;
  location: LatLngPoint;
  phone: string | null;
  phoneLabel: string;
  website: string | null;
  openNow: boolean | null;
  openingHoursText: string[];
  rating: number | null;
  userRatingCount: number | null;
  googleMapsUri: string | null;
  photos: PlacePhotoItem[];
  specialties?: string[];
  sourceLabel: string;
  lastCheckedLabel: string;
  straightLineKm: number | null;
  detailsLoaded: boolean;
}

/**
 * Saved OP appointment record.
 * External/self-entered portal reminders and sample previews are strictly distinguished
 * from API-confirmed reservations (never fabricate confirmation statuses).
 */
export type OpStatus =
  | 'draft'
  | 'request_submitted'
  | 'awaiting_confirmation'
  | 'confirmed'
  | 'cancelled'
  | 'completed'
  | 'sample';

export interface ScanToOpContext {
  regionId: string;
  regionName: string;
  reportedSymptoms: string;
  scanSummaryRef: string;
  observableSummary?: string;
  suggestedDepartment?: string;
  isUrgent?: boolean;
  consentToSave: boolean;
  createdAt: string;
}

export interface OpAppointment {
  id: string;
  referenceNumber: string;
  hospitalId: string;
  hospitalName: string;
  hospitalAddress: string;
  hospitalPhone: string | null;
  portalUrl: string | null;
  department: string;
  doctorName: string;
  patientName: string;
  concern?: string;
  selectedRegionId?: string;
  selectedRegionName?: string;
  scanSummaryRef?: string;
  appointmentPreference?: string;
  patientPhone?: string;
  patientAge?: string;
  bloodGroup?: string;
  visitDate: string;
  slot: string;
  notes: string;
  createdAt: string;
  updatedAt?: string;
  source: 'external_portal' | 'api_confirmed' | 'sample_preview';
  status: OpStatus;
  isSample?: boolean;
  departmentSuggested?: boolean;
  confirmationReference?: string;
}

export type NoticeCategory = 'emergency' | 'security' | 'op' | 'update';

export interface AppNotice {
  id: string;
  title: string;
  body: string;
  category: NoticeCategory;
  severity?: 'info' | 'warning' | 'urgent';
  read: boolean;
  dismissed?: boolean;
  createdAt: string;
  timeLabel: string;
  sourceEvent?: 'symptom_report' | 'login_event' | 'op_update' | 'reminder' | 'system_test' | 'info';
  actionLabel?: string;
  actionType?: 'sos' | 'hospitals' | 'skin_care' | 'care_guide' | 'scan' | 'op_ticket' | 'settings_security' | 'call_112';
  actionPayload?: string;
}

export type SettingsSection =
  | 'menu'
  | 'profile'
  | 'account'
  | 'privacy'
  | 'permissions'
  | 'appearance'
  | 'language'
  | 'notifications'
  | 'storage'
  | 'system_updates'
  | 'helplines'
  | 'help';

export type NestedRoute =
  | null
  | { screen: 'organ_detail'; organId: string }
  | { screen: 'system_detail'; systemId: BodySystemDetailId }
  | { screen: 'hospitals' }
  | { screen: 'hospital_detail'; hospitalId: string }
  | { screen: 'book_op'; hospitalId: string; editId?: string }
  | { screen: 'create_op'; hospitalId?: string; editId?: string }
  | { screen: 'op_ticket'; appointmentId: string; isSamplePreview?: boolean }
  | { screen: 'sos' }
  | { screen: 'skin_care'; regionId?: string }
  | { screen: 'care_guide'; regionId?: string }
  | { screen: 'settings'; section: SettingsSection };
