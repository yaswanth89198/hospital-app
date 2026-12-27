import {
  SUPPORTED_LANGUAGES,
  VALID_LOCALES,
  type AppLocale,
} from '../locales/strings';

export type ThemeMode =
  | 'light'
  | 'dark'
  | 'system'
  | 'ocean'
  | 'mint'
  | 'high_contrast';

export type FontScale = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export const BLOOD_GROUP_OPTIONS = [
  'Unknown',
  'A+',
  'A-',
  'B+',
  'B-',
  'AB+',
  'AB-',
  'O+',
  'O-',
] as const;

export type BloodGroup = (typeof BLOOD_GROUP_OPTIONS)[number];

export interface UserProfilePrefs {
  photoDataUrl: string;
  displayName: string;
  username: string;
  bio: string;
  email: string;
  phone: string;
  age: string;
  bloodGroup: BloodGroup;
  preferredRegion: string;
  distanceUnit: 'km' | 'mi';
}

export interface LocalAccountRecord {
  id: string;
  displayName: string;
  username: string;
  email: string;
  phone: string;
  photoDataUrl: string;
  createdAt: string;
}

export interface SecurityAlertItem {
  id: string;
  event: string;
  timestamp: string;
}

export interface AccountPrefs {
  signedIn: boolean;
  activeAccountId: string;
  accounts: LocalAccountRecord[];
  passcodeHash: string | null;
  twoStepPreference: boolean;
  securityAlerts: SecurityAlertItem[];
}

export interface PrivacyPrefs {
  profileVisibility: 'private' | 'local_only';
  appLockEnabled: boolean;
  scanPhotoConsent: boolean;
  locationPrivacy: 'ask_every_time' | 'approximate_only';
  saveRecentSearches: boolean;
  confirmBeforeDialing: boolean;
  voiceAssistOptIn: boolean;
}

export interface AppearancePrefs {
  theme: ThemeMode;
  fontScale: FontScale;
  highContrast: boolean;
  reduceMotion: boolean;
  largeButtons?: boolean;
  simpleLanguage?: boolean;
  voiceReadAloud?: boolean;
  mobilityNote?: string;
}

export interface NotificationPrefs {
  opConfirmation: boolean;
  appointmentReminders: boolean;
  appointmentChanges: boolean;
  educationalAlerts: boolean;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  privacySafePreviews: boolean;
}

export interface AppSettings {
  profile: UserProfilePrefs;
  account: AccountPrefs;
  privacy: PrivacyPrefs;
  appearance: AppearancePrefs;
  language: AppLocale;
  notifications: NotificationPrefs;
}

export const SETTINGS_STORAGE_KEY = 'anatoscan_settings_v2';

export const DEFAULT_SETTINGS: AppSettings = {
  profile: {
    photoDataUrl: '',
    displayName: '',
    username: '',
    bio: '',
    email: '',
    phone: '',
    age: '',
    bloodGroup: 'Unknown',
    preferredRegion: 'India (112)',
    distanceUnit: 'km',
  },
  account: {
    signedIn: false,
    activeAccountId: '',
    accounts: [],
    passcodeHash: null,
    twoStepPreference: false,
    securityAlerts: [],
  },
  privacy: {
    profileVisibility: 'private',
    appLockEnabled: false,
    scanPhotoConsent: false,
    locationPrivacy: 'ask_every_time',
    saveRecentSearches: true,
    confirmBeforeDialing: true,
    voiceAssistOptIn: false,
  },
  appearance: {
    theme: 'light',
    fontScale: 'md',
    highContrast: false,
    reduceMotion: false,
    largeButtons: false,
    simpleLanguage: false,
    voiceReadAloud: false,
    mobilityNote: '',
  },
  language: 'en',
  notifications: {
    opConfirmation: true,
    appointmentReminders: true,
    appointmentChanges: true,
    educationalAlerts: false,
    soundEnabled: true,
    vibrationEnabled: true,
    quietHoursEnabled: false,
    quietHoursStart: '22:00',
    quietHoursEnd: '07:00',
    privacySafePreviews: true,
  },
};

export interface VerifiedHelpline {
  id: string;
  region: string;
  name: string;
  number: string;
  description: string;
  sourceUrl: string;
  sourceLabel: string;
}

/**
 * Strictly verified public national emergency helplines with official references.
 * Never invent unverified hospital desk or private hotline numbers.
 */
export const VERIFIED_HELPLINES: VerifiedHelpline[] = [
  {
    id: 'india_112',
    region: 'India',
    name: 'National Emergency Number (ERSS)',
    number: '112',
    description:
      'Single pan-India emergency response for police, fire, and medical emergencies — works from any phone even without balance.',
    sourceUrl: 'https://112.gov.in',
    sourceLabel: 'Official ERSS (112.gov.in)',
  },
  {
    id: 'india_108',
    region: 'India (select states)',
    name: 'Emergency Ambulance Service',
    number: '108',
    description:
      'Public emergency ambulance dispatch operated across participating Indian states and union territories.',
    sourceUrl: 'https://nhm.gov.in',
    sourceLabel: 'National Health Mission (nhm.gov.in)',
  },
  {
    id: 'india_102',
    region: 'India (select states)',
    name: 'Maternal & Infant Transport',
    number: '102',
    description:
      'Free public transport helpline for pregnant women and sick infants in participating states.',
    sourceUrl: 'https://nhm.gov.in',
    sourceLabel: 'National Health Mission (nhm.gov.in)',
  },
  {
    id: 'us_911',
    region: 'United States & Canada',
    name: 'Emergency Services',
    number: '911',
    description:
      'Official emergency dispatch for police, fire, and EMS across the United States and Canada.',
    sourceUrl: 'https://www.911.gov',
    sourceLabel: 'Official 911.gov',
  },
  {
    id: 'uk_999',
    region: 'United Kingdom',
    name: 'Emergency Services',
    number: '999',
    description:
      'Official UK emergency number for ambulance, police, and fire services (112 also connects).',
    sourceUrl: 'https://www.gov.uk/guidance/999-and-112-the-uks-national-emergency-numbers',
    sourceLabel: 'GOV.UK',
  },
];

export async function hashPasscode(raw: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = new TextEncoder().encode(`anatoscan_lock_v1:${raw}`);
    const digest = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Simple fallback if SubtleCrypto unavailable in insecure dev context
  let h = 0;
  for (let i = 0; i < raw.length; i++) {
    h = (Math.imul(31, h) + raw.charCodeAt(i)) | 0;
  }
  return `fb_${h >>> 0}`;
}

export function appendSecurityAlert(
  prev: AccountPrefs,
  event: string
): AccountPrefs {
  const entry: SecurityAlertItem = {
    id: `sec_${Date.now()}`,
    event,
    timestamp: new Date().toLocaleString([], {
      dateStyle: 'medium',
      timeStyle: 'short',
    }),
  };
  return {
    ...prev,
    securityAlerts: [entry, ...prev.securityAlerts].slice(0, 12),
  };
}

export function loadSettings(): AppSettings {
  try {
    const raw =
      localStorage.getItem(SETTINGS_STORAGE_KEY) ||
      localStorage.getItem('anatoscan_settings_v1');
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    const langCandidate = parsed.language as AppLocale | undefined;
    const validLanguage: AppLocale =
      langCandidate && VALID_LOCALES.has(langCandidate) ? langCandidate : 'en';
    const rawBlood = (parsed.profile as Partial<UserProfilePrefs> | undefined)?.bloodGroup;
    const validBlood: BloodGroup = BLOOD_GROUP_OPTIONS.includes(rawBlood as BloodGroup)
      ? (rawBlood as BloodGroup)
      : 'Unknown';

    return {
      profile: {
        ...DEFAULT_SETTINGS.profile,
        ...(parsed.profile ?? {}),
        bloodGroup: validBlood,
      },
      account: {
        ...DEFAULT_SETTINGS.account,
        ...(parsed.account ?? {}),
        accounts: Array.isArray(parsed.account?.accounts)
          ? parsed.account!.accounts
          : [],
        securityAlerts: Array.isArray(parsed.account?.securityAlerts)
          ? parsed.account!.securityAlerts
          : [],
      },
      privacy: {
        ...DEFAULT_SETTINGS.privacy,
        ...(parsed.privacy ?? {}),
      },
      appearance: {
        ...DEFAULT_SETTINGS.appearance,
        ...(parsed.appearance ?? {}),
      },
      language: validLanguage,
      notifications: {
        ...DEFAULT_SETTINGS.notifications,
        ...(parsed.notifications ?? {}),
      },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota restrictions
  }
}

export function getResolvedTheme(theme: ThemeMode): Exclude<ThemeMode, 'system'> {
  if (theme === 'system') {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    return 'light';
  }
  return theme;
}

export function applyAppearanceToDocument(
  appearance: AppearancePrefs,
  language?: AppLocale
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const resolved = getResolvedTheme(appearance.theme);

  root.classList.toggle('dark', resolved === 'dark');
  root.classList.toggle('high-contrast', resolved === 'high_contrast' || appearance.highContrast);
  root.classList.toggle('reduce-motion-pref', appearance.reduceMotion);
  root.classList.toggle('large-buttons-pref', Boolean(appearance.largeButtons));
  root.dataset.theme = resolved;
  root.dataset.fontScale = appearance.fontScale;
  root.dataset.simpleLanguage = appearance.simpleLanguage ? 'true' : 'false';

  if (language) {
    const meta = SUPPORTED_LANGUAGES.find((l) => l.code === language);
    root.lang = language;
    root.dir = meta?.rtl ? 'rtl' : 'ltr';
  }
}

export function computeLocalStorageBytes(): {
  totalBytes: number;
  keys: { key: string; bytes: number }[];
} {
  if (typeof localStorage === 'undefined') {
    return { totalBytes: 0, keys: [] };
  }
  const keys: { key: string; bytes: number }[] = [];
  let totalBytes = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key) continue;
      const val = localStorage.getItem(key) || '';
      const bytes = (key.length + val.length) * 2;
      keys.push({ key, bytes });
      totalBytes += bytes;
    }
  } catch {
    // Ignore sandbox storage errors
  }
  return { totalBytes, keys: keys.sort((a, b) => b.bytes - a.bytes) };
}
