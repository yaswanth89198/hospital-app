import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Database,
  ExternalLink,
  Fingerprint,
  Globe,
  HelpCircle,
  KeyRound,
  Lock,
  LogOut,
  MapPin,
  Mic,
  Monitor,
  Moon,
  Palette,
  PhoneCall,
  RefreshCw,
  Search,
  Shield,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  User,
  UserCheck,
  UserPlus,
  Vibrate,
  Waves,
  Leaf,
  Contrast,
} from 'lucide-react';
import { ALL_ATTRIBUTIONS } from '../anatomy/assetManifest';
import { DatabaseStatusCard } from '../components/DatabaseStatusCard';
import { SUPPORTED_LANGUAGES, type AppLocale } from '../locales/strings';
import {
  appendSecurityAlert,
  BLOOD_GROUP_OPTIONS,
  computeLocalStorageBytes,
  hashPasscode,
  VERIFIED_HELPLINES,
  type AppSettings,
  type BloodGroup,
  type FontScale,
  type LocalAccountRecord,
  type ThemeMode,
} from '../services/settingsStore';
import { sanitizePhoneHref } from '../services/hospitalsData';
import { SystemUpdatesSection } from '../components/SystemUpdatesSection';
import { PatientAssistanceSettingsPanel } from '../components/journey/PatientAssistanceSettingsPanel';
import type { OpAppointment, SettingsSection } from '../services/types';

interface SettingsScreenProps {
  section: SettingsSection;
  settings: AppSettings;
  appointments: OpAppointment[];
  onChangeSection: (section: SettingsSection) => void;
  onUpdateSettings: React.Dispatch<React.SetStateAction<AppSettings>>;
  onClearAppointments: () => void;
  onClearNotices: () => void;
  onResetAllData: () => void;
  onOpenMyOp?: () => void;
  onOpenHospitals?: () => void;
  onBack: () => void;
}

const HELP_BANNER_SRC = '/src/assets/images/help_support_banner_1797785469014.jpg';

const SECTION_TITLES: Record<SettingsSection, string> = {
  menu: 'Settings',
  profile: 'Profile',
  account: 'Account',
  privacy: 'Privacy',
  permissions: 'Permissions',
  appearance: 'Appearance & Theme',
  language: 'App Language',
  notifications: 'Notifications',
  storage: 'Storage & Data',
  system_updates: 'System Updates',
  helplines: 'Verified Helplines',
  help: 'Help Center',
};

const SETTINGS_GROUPS: {
  heading: string;
  items: {
    id: SettingsSection;
    title: string;
    subtitle: string;
    Icon: React.FC<{ className?: string }>;
  }[];
}[] = [
  {
    heading: 'Account & Identity',
    items: [
      { id: 'profile', title: 'Profile', subtitle: 'Photo, name, bio, contact & blood group', Icon: User },
      { id: 'account', title: 'Account', subtitle: 'Switch account, passcode, passkeys & alerts', Icon: UserCheck },
    ],
  },
  {
    heading: 'Privacy & Safety',
    items: [
      { id: 'privacy', title: 'Privacy', subtitle: 'Privacy checkup, app lock & history controls', Icon: Lock },
      { id: 'permissions', title: 'Permissions', subtitle: 'Camera, mic, files, location & sensors', Icon: Shield },
    ],
  },
  {
    heading: 'Preferences',
    items: [
      { id: 'appearance', title: 'Appearance & Theme', subtitle: '6 themes, 5 font sizes & live preview', Icon: Palette },
      { id: 'language', title: 'App Language', subtitle: '23 languages including all Indian scripts', Icon: Globe },
      { id: 'notifications', title: 'Notifications', subtitle: 'OP reminders, sound, vibration & quiet hours', Icon: Bell },
    ],
  },
  {
    heading: 'Data & Maintenance',
    items: [
      { id: 'storage', title: 'Storage & Data', subtitle: 'Local storage usage & data clearing', Icon: Database },
      { id: 'system_updates', title: 'System Updates', subtitle: 'Daily health checks, review queue & history', Icon: RefreshCw },
    ],
  },
  {
    heading: 'Support',
    items: [
      { id: 'helplines', title: 'Verified Helplines', subtitle: 'Official national emergency numbers', Icon: PhoneCall },
      { id: 'help', title: 'Help Center', subtitle: 'FAQs, OP assistance & technical support', Icon: HelpCircle },
    ],
  },
];

const THEME_OPTIONS: {
  id: ThemeMode;
  label: string;
  desc: string;
  swatch: string;
  Icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'light', label: 'Light', desc: 'Bright clinical blue', swatch: 'bg-[#EAF6FB] border-[#CBE4EB]', Icon: Sun },
  { id: 'dark', label: 'Dark', desc: 'Low-glare navy mode', swatch: 'bg-[#0C1924] border-[#264155]', Icon: Moon },
  { id: 'system', label: 'System', desc: 'Match device theme', swatch: 'bg-gradient-to-r from-[#EAF6FB] to-[#0C1924] border-[#7EA5B5]', Icon: Monitor },
  { id: 'ocean', label: 'Ocean', desc: 'Deep coastal cyan', swatch: 'bg-[#E1F3F9] border-[#0E7490]', Icon: Waves },
  { id: 'mint', label: 'Mint', desc: 'Soft botanical teal', swatch: 'bg-[#E8F7F2] border-[#0D9488]', Icon: Leaf },
  { id: 'high_contrast', label: 'High Contrast', desc: 'Maximum legibility', swatch: 'bg-white border-black', Icon: Contrast },
];

const FONT_SCALE_OPTIONS: { id: FontScale; label: string; sample: string }[] = [
  { id: 'xs', label: 'Very Small', sample: '13.5px' },
  { id: 'sm', label: 'Small', sample: '14.5px' },
  { id: 'md', label: 'Medium', sample: '16px' },
  { id: 'lg', label: 'Large', sample: '17.5px' },
  { id: 'xl', label: 'Very Large', sample: '19px' },
];

const FAQ_ITEMS: { q: string; a: string }[] = [
  {
    q: 'Does AnatoScan AI diagnose fractures, infections, or internal disease from a photo?',
    a: 'No. Ordinary camera images cannot see inside the body, measure pain, or confirm a fracture or cancer. AnatoScan AI is strictly for anatomy education and conservative symptom guidance.',
  },
  {
    q: 'How do I book an outpatient (OP) appointment?',
    a: 'Use Find Hospitals to browse live Google Maps & Places listings, then tap the hospital’s official website or phone button. You can also use Create OP to prepare a personal OP card (saved as PNG/PDF or shared) — actual bookings are only confirmed by the hospital.',
  },
  {
    q: 'Why does the Sample OP card say SAMPLE / NOT BOOKED?',
    a: 'The preview card demonstrates how exported OP cards look without creating fake bookings or unverified hospital references.',
  },
  {
    q: 'Where are my profile, language, and OP card records stored?',
    a: 'All profile details, preferences, local account records, and personal OP cards are stored privately on this device in browser local storage.',
  },
  {
    q: 'Does tapping Call 112 auto-dial or dispatch an ambulance?',
    a: 'No. It opens your phone’s native dialer so you confirm the call directly. Outside India, call your local emergency number such as 911 or 999.',
  },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function ToggleRow({
  label,
  description,
  checked,
  onToggle,
}: {
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-3 border-b border-[#EEF5F8] last:border-b-0">
      <div className="min-w-0">
        <div className="text-sm font-bold text-[#152C37]">{label}</div>
        <p className="text-xs text-[#4C6771] mt-0.5 leading-relaxed">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={onToggle}
        className={`min-w-[50px] min-h-[30px] px-1 rounded-full transition flex items-center shrink-0 cursor-pointer ${
          checked ? 'bg-[#008B89] justify-end' : 'bg-[#CBDCE2] justify-start'
        }`}
      >
        <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
      </button>
    </div>
  );
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  section,
  settings,
  appointments,
  onChangeSection,
  onUpdateSettings,
  onClearAppointments,
  onClearNotices,
  onResetAllData,
  onOpenMyOp,
  onOpenHospitals,
  onBack,
}) => {
  const [toast, setToast] = useState<string | null>(null);
  const [langQuery, setLangQuery] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [showAttributions, setShowAttributions] = useState(false);

  // Profile photo inputs
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Account forms
  const [showAddAccount, setShowAddAccount] = useState(false);
  const [newAccName, setNewAccName] = useState('');
  const [newAccEmail, setNewAccEmail] = useState('');
  const [newAccUsername, setNewAccUsername] = useState('');
  const [newAccPhone, setNewAccPhone] = useState('');
  const [passcodeInput, setPasscodeInput] = useState('');
  const [passcodeConfirm, setPasscodeConfirm] = useState('');
  const [editPhone, setEditPhone] = useState(settings.profile.phone);
  const [editEmail, setEditEmail] = useState(settings.profile.email);
  const [editUsername, setEditUsername] = useState(settings.profile.username);

  useEffect(() => {
    if (section === 'account') {
      setEditPhone(settings.profile.phone);
      setEditEmail(settings.profile.email);
      setEditUsername(settings.profile.username);
    }
  }, [section, settings.profile.phone, settings.profile.email, settings.profile.username]);

  // Permissions state
  const [permStatus, setPermStatus] = useState<Record<string, string>>({
    camera: 'Not checked yet',
    microphone: 'Not checked yet',
    files: 'Available on user selection',
    location: 'Not checked yet',
    notifications:
      typeof Notification === 'undefined' ? 'Not supported' : Notification.permission,
    motion:
      typeof window !== 'undefined' && 'DeviceMotionEvent' in window
        ? 'Available (ask on tap)'
        : 'Not supported on this device',
  });

  const [confirmReset, setConfirmReset] = useState(false);

  const flash = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  };

  const storageInfo = useMemo(() => computeLocalStorageBytes(), [section, appointments, settings]);

  const filteredLanguages = useMemo(() => {
    const q = langQuery.trim().toLowerCase();
    if (!q) return SUPPORTED_LANGUAGES;
    return SUPPORTED_LANGUAGES.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q)
    );
  }, [langQuery]);

  const handlePhotoFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      flash('Please select a valid image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        onUpdateSettings((prev) => ({
          ...prev,
          profile: { ...prev.profile, photoDataUrl: dataUrl },
        }));
        flash('Profile photo updated.');
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings((prev) => {
      const activeId = prev.account.activeAccountId;
      const updatedAccounts = activeId
        ? prev.account.accounts.map((a) =>
            a.id === activeId
              ? {
                  ...a,
                  displayName: prev.profile.displayName,
                  username: prev.profile.username,
                  email: prev.profile.email,
                  phone: prev.profile.phone,
                  photoDataUrl: prev.profile.photoDataUrl,
                }
              : a
          )
        : prev.account.accounts;
      return {
        ...prev,
        account: { ...prev.account, accounts: updatedAccounts },
      };
    });
    flash('Profile details saved locally.');
  };

  const handleCreateOrSwitchAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccName.trim() || (!newAccEmail.trim() && !newAccUsername.trim())) {
      flash('Enter a name and either an email or username.');
      return;
    }
    const id = `acc_${Date.now()}`;
    const newRecord: LocalAccountRecord = {
      id,
      displayName: newAccName.trim(),
      username: newAccUsername.trim().replace(/^@/, ''),
      email: newAccEmail.trim(),
      phone: newAccPhone.trim(),
      photoDataUrl: '',
      createdAt: new Date().toISOString(),
    };
    onUpdateSettings((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        displayName: newRecord.displayName,
        username: newRecord.username,
        email: newRecord.email,
        phone: newRecord.phone,
        photoDataUrl: newRecord.photoDataUrl,
      },
      account: appendSecurityAlert(
        {
          ...prev.account,
          signedIn: true,
          activeAccountId: id,
          accounts: [newRecord, ...prev.account.accounts],
        },
        `Added and signed in as ${newRecord.displayName}`
      ),
    }));
    setEditEmail(newRecord.email);
    setEditPhone(newRecord.phone);
    setEditUsername(newRecord.username);
    setNewAccName('');
    setNewAccEmail('');
    setNewAccUsername('');
    setNewAccPhone('');
    setShowAddAccount(false);
    flash('Local account added and active.');
  };

  const handleSwitchAccount = (acc: LocalAccountRecord) => {
    onUpdateSettings((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        displayName: acc.displayName,
        username: acc.username,
        email: acc.email,
        phone: acc.phone,
        photoDataUrl: acc.photoDataUrl,
      },
      account: appendSecurityAlert(
        {
          ...prev.account,
          signedIn: true,
          activeAccountId: acc.id,
        },
        `Switched account to ${acc.displayName}`
      ),
    }));
    setEditEmail(acc.email);
    setEditPhone(acc.phone);
    setEditUsername(acc.username);
    flash(`Switched to ${acc.displayName}.`);
  };

  const handleSaveAccountContact = () => {
    onUpdateSettings((prev) => {
      const activeId = prev.account.activeAccountId;
      const updatedAccounts = activeId
        ? prev.account.accounts.map((a) =>
            a.id === activeId
              ? {
                  ...a,
                  email: editEmail.trim(),
                  phone: editPhone.trim(),
                  username: editUsername.trim().replace(/^@/, ''),
                }
              : a
          )
        : prev.account.accounts;
      return {
        ...prev,
        profile: {
          ...prev.profile,
          email: editEmail.trim(),
          phone: editPhone.trim(),
          username: editUsername.trim().replace(/^@/, ''),
        },
        account: appendSecurityAlert(
          { ...prev.account, accounts: updatedAccounts },
          'Updated account email, username, or phone'
        ),
      };
    });
    flash('Account contact info updated.');
  };

  const handleSetPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passcodeInput.length < 4) {
      flash('Enter a passcode of at least 4 characters.');
      return;
    }
    if (passcodeInput !== passcodeConfirm) {
      flash('Passcodes do not match.');
      return;
    }
    const hashed = await hashPasscode(passcodeInput);
    onUpdateSettings((prev) => ({
      ...prev,
      account: appendSecurityAlert(
        { ...prev.account, passcodeHash: hashed },
        'App Lock passcode updated'
      ),
    }));
    setPasscodeInput('');
    setPasscodeConfirm('');
    flash('Local App Lock passcode saved (SHA-256 hashed).');
  };

  const handleClearPasscode = () => {
    onUpdateSettings((prev) => ({
      ...prev,
      privacy: { ...prev.privacy, appLockEnabled: false },
      account: appendSecurityAlert(
        { ...prev.account, passcodeHash: null },
        'App Lock passcode removed'
      ),
    }));
    flash('Passcode removed and App Lock turned off.');
  };

  const handleSignOut = () => {
    onUpdateSettings((prev) => ({
      ...prev,
      account: appendSecurityAlert(
        { ...prev.account, signedIn: false },
        'Signed out of local session'
      ),
    }));
    flash('Signed out.');
  };

  const handleCheckPasskeySupport = () => {
    const supported =
      typeof window !== 'undefined' && typeof window.PublicKeyCredential !== 'undefined';
    if (!supported) {
      flash('This browser does not support WebAuthn passkeys.');
      return;
    }
    flash(
      'WebAuthn passkeys are supported by your browser, but enrolling cloud passkeys requires a connected identity server.'
    );
  };

  const requestPermission = async (
    kind: 'camera' | 'microphone' | 'location' | 'notifications' | 'motion'
  ) => {
    if (kind === 'camera') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        stream.getTracks().forEach((t) => t.stop());
        setPermStatus((p) => ({ ...p, camera: 'granted' }));
        flash('Camera permission granted.');
      } catch {
        setPermStatus((p) => ({ ...p, camera: 'denied or unavailable' }));
      }
      return;
    }
    if (kind === 'microphone') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((t) => t.stop());
        setPermStatus((p) => ({ ...p, microphone: 'granted' }));
        flash('Microphone permission granted.');
      } catch {
        setPermStatus((p) => ({ ...p, microphone: 'denied or unavailable' }));
      }
      return;
    }
    if (kind === 'location') {
      if (!navigator.geolocation) {
        setPermStatus((p) => ({ ...p, location: 'Not supported' }));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        () => {
          setPermStatus((p) => ({ ...p, location: 'granted' }));
          flash('Location permission granted.');
        },
        () => setPermStatus((p) => ({ ...p, location: 'denied or unavailable' })),
        { timeout: 8000 }
      );
      return;
    }
    if (kind === 'notifications') {
      if (typeof Notification === 'undefined') {
        setPermStatus((p) => ({ ...p, notifications: 'Not supported' }));
        return;
      }
      const res = await Notification.requestPermission();
      setPermStatus((p) => ({ ...p, notifications: res }));
      flash(`Notification permission: ${res}.`);
      return;
    }
    if (kind === 'motion') {
      const dme = window.DeviceMotionEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof dme?.requestPermission === 'function') {
        try {
          const res = await dme.requestPermission();
          setPermStatus((p) => ({ ...p, motion: res }));
          flash(`Motion sensor permission: ${res}.`);
        } catch {
          setPermStatus((p) => ({ ...p, motion: 'denied or unavailable' }));
        }
      } else if ('DeviceMotionEvent' in window) {
        setPermStatus((p) => ({ ...p, motion: 'available (no prompt required)' }));
        flash('Motion sensors are available on this browser.');
      } else {
        setPermStatus((p) => ({ ...p, motion: 'Not supported on this device' }));
      }
    }
  };

  const handleTestVibration = () => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([120, 60, 120]);
        flash('Test vibration triggered.');
        return;
      } catch {
        // Fall through
      }
    }
    flash('Vibration is unavailable on this browser/device.');
  };

  const privacyChecks = [
    { label: 'App Lock passcode enabled', ok: Boolean(settings.privacy.appLockEnabled && settings.account.passcodeHash) },
    { label: 'Confirm before dialing hospitals', ok: settings.privacy.confirmBeforeDialing },
    { label: 'Privacy-safe notification previews', ok: settings.notifications.privacySafePreviews },
    { label: 'Ask for location each time', ok: settings.privacy.locationPrivacy === 'ask_every_time' },
  ];
  const privacyScore = privacyChecks.filter((c) => c.ok).length;

  const activeAccount =
    settings.account.accounts.find((a) => a.id === settings.account.activeAccountId) || null;

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => (section === 'menu' ? onBack() : onChangeSection('menu'))}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-3 -ml-2 rounded-xl text-sm font-semibold text-[#07585E] hover:bg-white/80 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{section === 'menu' ? 'Back' : 'Settings'}</span>
        </button>

        {toast && (
          <span
            role="status"
            className="text-xs font-semibold text-[#07585E] bg-[#DFF3F2] border border-[#008B89]/25 px-3 py-1.5 rounded-xl"
          >
            {toast}
          </span>
        )}
      </div>

      <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight text-[#152C37]">
        {SECTION_TITLES[section]}
      </h1>

      {/* GROUPED SETTINGS MENU */}
      {section === 'menu' && (
        <div className="space-y-4">
          {/* Compact profile summary banner */}
          <button
            type="button"
            onClick={() => onChangeSection('profile')}
            className="w-full rounded-2xl bg-white border border-[#D2E8EE] p-4 flex items-center gap-3.5 text-left hover:border-[#008B89] transition cursor-pointer shadow-xs"
          >
            <div className="w-14 h-14 rounded-full bg-[#EAF6FB] border-2 border-[#008B89]/30 overflow-hidden flex items-center justify-center shrink-0">
              {settings.profile.photoDataUrl ? (
                <img
                  src={settings.profile.photoDataUrl}
                  alt="Profile avatar"
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-7 h-7 text-[#07585E]" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-base font-extrabold text-[#152C37] truncate">
                {settings.profile.displayName || 'Set up your profile'}
              </div>
              <div className="text-xs text-[#4C6771] truncate mt-0.5">
                {settings.profile.username
                  ? `@${settings.profile.username}`
                  : settings.profile.email || 'Auto-fills your OP cards & preferences'}
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-[#6B858F] shrink-0" />
          </button>

          {SETTINGS_GROUPS.map((group) => (
            <section key={group.heading} className="space-y-1.5">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#4C6771] px-1">
                {group.heading}
              </h2>
              <div className="rounded-2xl bg-white border border-[#D2E8EE] divide-y divide-[#EEF5F8] overflow-hidden shadow-xs">
                {group.items.map(({ id, title, subtitle, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onChangeSection(id)}
                    className="w-full px-4 py-3.5 flex items-center gap-3 text-left hover:bg-[#F3FAFD] transition cursor-pointer"
                  >
                    <span className="w-10 h-10 rounded-xl bg-[#EAF6FB] text-[#07585E] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-bold text-[#152C37]">{title}</div>
                      <div className="text-xs text-[#4C6771] truncate">{subtitle}</div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#6B858F] shrink-0" />
                  </button>
                ))}
              </div>
            </section>
          ))}

          <PatientAssistanceSettingsPanel
            settings={settings}
            onUpdateSettings={onUpdateSettings}
          />
        </div>
      )}

      {/* 1. PROFILE */}
      {section === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl bg-white border border-[#D2E8EE] p-5 space-y-4 shadow-xs"
        >
          {/* Circular photo with Upload + Camera */}
          <div className="flex flex-col sm:flex-row items-center gap-4 pb-4 border-b border-[#EEF5F8]">
            <div className="w-24 h-24 rounded-full bg-[#EAF6FB] border-2 border-[#008B89]/35 overflow-hidden flex items-center justify-center shrink-0">
              {settings.profile.photoDataUrl ? (
                <img
                  src={settings.profile.photoDataUrl}
                  alt="Your profile"
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-10 h-10 text-[#07585E]" />
              )}
            </div>
            <div className="flex flex-col items-center sm:items-start gap-2">
              <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                <button
                  type="button"
                  onClick={() => uploadInputRef.current?.click()}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#008B89] text-white text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#07585E] cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload photo</span>
                </button>
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#EAF6FB] text-[#07585E] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#DFF3F2] cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Camera</span>
                </button>
                {settings.profile.photoDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings((p) => ({
                        ...p,
                        profile: { ...p.profile, photoDataUrl: '' },
                      }))
                    }
                    className="min-h-[40px] px-3 rounded-xl border border-[#D2E8EE] text-[#4C6771] text-xs font-semibold hover:bg-red-50 hover:text-red-700 cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
              <p className="text-[11px] text-[#4C6771]">
                Stored privately on your device only. Auto-cropped to a circle.
              </p>
              <input
                ref={uploadInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handlePhotoFile(e.target.files?.[0])}
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="user"
                className="hidden"
                onChange={(e) => handlePhotoFile(e.target.files?.[0])}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#152C37] mb-1">Full name</label>
              <input
                type="text"
                value={settings.profile.displayName}
                onChange={(e) =>
                  onUpdateSettings((p) => ({
                    ...p,
                    profile: { ...p.profile, displayName: e.target.value },
                  }))
                }
                placeholder="Your full name"
                className="w-full min-h-[46px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#152C37] mb-1">Username</label>
              <input
                type="text"
                value={settings.profile.username}
                onChange={(e) =>
                  onUpdateSettings((p) => ({
                    ...p,
                    profile: { ...p.profile, username: e.target.value.replace(/^@/, '') },
                  }))
                }
                placeholder="username"
                className="w-full min-h-[46px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#152C37] mb-1">Bio</label>
            <textarea
              rows={2}
              value={settings.profile.bio}
              onChange={(e) =>
                onUpdateSettings((p) => ({
                  ...p,
                  profile: { ...p.profile, bio: e.target.value },
                }))
              }
              placeholder="Optional note (e.g., medical student, learner, caregiver)"
              className="w-full rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] p-3 text-sm text-[#152C37]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#152C37] mb-1">Email</label>
              <input
                type="email"
                value={settings.profile.email}
                onChange={(e) =>
                  onUpdateSettings((p) => ({
                    ...p,
                    profile: { ...p.profile, email: e.target.value },
                  }))
                }
                placeholder="you@example.com"
                className="w-full min-h-[46px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#152C37] mb-1">Phone</label>
              <input
                type="tel"
                value={settings.profile.phone}
                onChange={(e) =>
                  onUpdateSettings((p) => ({
                    ...p,
                    profile: { ...p.profile, phone: e.target.value },
                  }))
                }
                placeholder="+91 ..."
                className="w-full min-h-[46px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#152C37] mb-1">Age</label>
              <input
                type="number"
                min={0}
                max={120}
                value={settings.profile.age}
                onChange={(e) =>
                  onUpdateSettings((p) => ({
                    ...p,
                    profile: { ...p.profile, age: e.target.value },
                  }))
                }
                placeholder="Years"
                className="w-full min-h-[46px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#152C37] mb-1">
                Blood group (optional)
              </label>
              <select
                value={settings.profile.bloodGroup}
                onChange={(e) =>
                  onUpdateSettings((p) => ({
                    ...p,
                    profile: { ...p.profile, bloodGroup: e.target.value as BloodGroup },
                  }))
                }
                className="w-full min-h-[46px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
              >
                {BLOOD_GROUP_OPTIONS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#152C37] mb-1">Distance unit</label>
              <div className="grid grid-cols-2 gap-2">
                {(['km', 'mi'] as const).map((unit) => (
                  <button
                    key={unit}
                    type="button"
                    onClick={() =>
                      onUpdateSettings((p) => ({
                        ...p,
                        profile: { ...p.profile, distanceUnit: unit },
                      }))
                    }
                    className={`min-h-[46px] rounded-xl border text-xs font-bold uppercase cursor-pointer ${
                      settings.profile.distanceUnit === unit
                        ? 'bg-[#008B89] border-[#008B89] text-white'
                        : 'bg-[#F3FAFD] border-[#D2E8EE] text-[#152C37]'
                    }`}
                  >
                    {unit}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#152C37] mb-1">Preferred region</label>
              <input
                type="text"
                value={settings.profile.preferredRegion}
                onChange={(e) =>
                  onUpdateSettings((p) => ({
                    ...p,
                    profile: { ...p.profile, preferredRegion: e.target.value },
                  }))
                }
                className="w-full min-h-[46px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[48px] rounded-xl bg-[#008B89] text-white text-sm font-bold hover:bg-[#07585E] cursor-pointer"
          >
            Save profile
          </button>
        </form>
      )}

      {/* 2. ACCOUNT (NO backup/JSON export here!) */}
      {section === 'account' && (
        <div className="space-y-4">
          {/* Active signed-in card */}
          <div className="rounded-2xl bg-white border border-[#D2E8EE] p-5 space-y-3 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#008B89]">
                  {settings.account.signedIn ? 'Signed in (local device session)' : 'Guest session'}
                </div>
                <div className="text-lg font-extrabold text-[#152C37] truncate mt-0.5">
                  {activeAccount?.displayName || settings.profile.displayName || 'Local Learner'}
                </div>
                <div className="text-xs text-[#4C6771] truncate">
                  {[
                    settings.profile.username ? `@${settings.profile.username}` : '',
                    settings.profile.email || 'No email set',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              </div>
              {settings.account.signedIn ? (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="min-h-[40px] px-3.5 rounded-xl border border-red-200 bg-red-50 text-red-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign out</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowAddAccount(true)}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#008B89] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Add account</span>
                </button>
              )}
            </div>

            {/* Switch account list */}
            {settings.account.accounts.length > 0 && (
              <div className="pt-3 border-t border-[#EEF5F8] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#152C37]">Saved accounts</span>
                  <button
                    type="button"
                    onClick={() => setShowAddAccount((v) => !v)}
                    className="text-xs font-bold text-[#008B89] hover:underline cursor-pointer"
                  >
                    + Add account
                  </button>
                </div>
                <div className="space-y-1.5">
                  {settings.account.accounts.map((acc) => {
                    const isCurrent =
                      settings.account.signedIn && settings.account.activeAccountId === acc.id;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => handleSwitchAccount(acc)}
                        className={`w-full rounded-xl px-3 py-2.5 border text-left flex items-center justify-between gap-2 cursor-pointer ${
                          isCurrent
                            ? 'bg-[#EAF6FB] border-[#008B89]'
                            : 'bg-[#F6FBFD] border-[#D2E8EE] hover:bg-[#EAF6FB]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#152C37] truncate">
                            {acc.displayName}
                          </div>
                          <div className="text-[11px] text-[#4C6771] truncate">
                            {acc.email || `@${acc.username}`}
                          </div>
                        </div>
                        {isCurrent && (
                          <span className="text-[11px] font-bold text-[#008B89] shrink-0">Active</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {showAddAccount && (
              <form
                onSubmit={handleCreateOrSwitchAccount}
                className="pt-3 border-t border-[#EEF5F8] space-y-2.5"
              >
                <div className="text-xs font-bold text-[#152C37]">Add local account</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Full name *"
                    value={newAccName}
                    onChange={(e) => setNewAccName(e.target.value)}
                    className="min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-xs text-[#152C37]"
                  />
                  <input
                    type="text"
                    placeholder="Username"
                    value={newAccUsername}
                    onChange={(e) => setNewAccUsername(e.target.value)}
                    className="min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-xs text-[#152C37]"
                  />
                  <input
                    type="email"
                    placeholder="Email address"
                    value={newAccEmail}
                    onChange={(e) => setNewAccEmail(e.target.value)}
                    className="min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-xs text-[#152C37]"
                  />
                  <input
                    type="tel"
                    placeholder="Phone number"
                    value={newAccPhone}
                    onChange={(e) => setNewAccPhone(e.target.value)}
                    className="min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-xs text-[#152C37]"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="min-h-[40px] px-4 rounded-xl bg-[#008B89] text-white text-xs font-bold cursor-pointer"
                  >
                    Create &amp; switch
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddAccount(false)}
                    className="min-h-[40px] px-4 rounded-xl bg-[#EAF6FB] text-[#152C37] text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Email / Username / Change Phone */}
          <div className="rounded-2xl bg-white border border-[#D2E8EE] p-5 space-y-3 shadow-xs">
            <h2 className="text-sm font-bold text-[#152C37]">Email, username &amp; phone</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                placeholder="Email address"
                className="min-h-[44px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
              />
              <input
                type="text"
                value={editUsername}
                onChange={(e) => setEditUsername(e.target.value)}
                placeholder="Username"
                className="min-h-[44px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
              />
              <input
                type="tel"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                placeholder="Phone number"
                className="min-h-[44px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37] sm:col-span-2"
              />
            </div>
            <button
              type="button"
              onClick={handleSaveAccountContact}
              className="min-h-[42px] px-4 rounded-xl bg-[#008B89] text-white text-xs font-bold cursor-pointer"
            >
              Update contact details
            </button>
          </div>

          {/* Local Passcode / Password (SHA-256) */}
          <form
            onSubmit={handleSetPasscode}
            className="rounded-2xl bg-white border border-[#D2E8EE] p-5 space-y-3 shadow-xs"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#008B89]" />
              <h2 className="text-sm font-bold text-[#152C37]">Password / App Lock Passcode</h2>
            </div>
            <p className="text-xs text-[#4C6771]">
              Stored locally as a SHA-256 hash — used when App Lock is turned on in Privacy. Cloud account sync is not connected in this build.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="password"
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="New passcode (min 4 chars)"
                className="min-h-[44px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
              />
              <input
                type="password"
                value={passcodeConfirm}
                onChange={(e) => setPasscodeConfirm(e.target.value)}
                placeholder="Confirm passcode"
                className="min-h-[44px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-sm text-[#152C37]"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-xl bg-[#008B89] text-white text-xs font-bold cursor-pointer"
              >
                {settings.account.passcodeHash ? 'Change passcode' : 'Set passcode'}
              </button>
              {settings.account.passcodeHash && (
                <button
                  type="button"
                  onClick={handleClearPasscode}
                  className="min-h-[42px] px-4 rounded-xl border border-red-200 text-red-700 text-xs font-semibold cursor-pointer"
                >
                  Remove passcode
                </button>
              )}
            </div>
          </form>

          {/* Passkeys & Two-step Verification (Honest disclosure) */}
          <div className="rounded-2xl bg-white border border-[#D2E8EE] p-5 space-y-3 shadow-xs">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#EEF5F8]">
              <div className="flex items-start gap-2.5">
                <Fingerprint className="w-5 h-5 text-[#008B89] shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-bold text-[#152C37]">Passkeys</div>
                  <p className="text-xs text-[#4C6771] mt-0.5">
                    Server-verified WebAuthn passkeys require a connected identity backend. Tap to check your browser support.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCheckPasskeySupport}
                className="min-h-[38px] px-3 rounded-xl bg-[#EAF6FB] text-[#07585E] text-xs font-bold shrink-0 cursor-pointer"
              >
                Check
              </button>
            </div>

            <ToggleRow
              label="Two-step verification preference"
              description="Saves your preference for future cloud login. Real SMS/TOTP codes require a connected authentication server."
              checked={settings.account.twoStepPreference}
              onToggle={() =>
                onUpdateSettings((prev) => ({
                  ...prev,
                  account: appendSecurityAlert(
                    {
                      ...prev.account,
                      twoStepPreference: !prev.account.twoStepPreference,
                    },
                    `Two-step preference ${
                      !prev.account.twoStepPreference ? 'enabled' : 'disabled'
                    }`
                  ),
                }))
              }
            />
          </div>

          {/* Security Alerts Log */}
          <div className="rounded-2xl bg-white border border-[#D2E8EE] p-5 space-y-2.5 shadow-xs">
            <h2 className="text-sm font-bold text-[#152C37]">Recent security alerts</h2>
            {settings.account.securityAlerts.length === 0 ? (
              <p className="text-xs text-[#4C6771]">No security events recorded yet on this device.</p>
            ) : (
              <ul className="divide-y divide-[#EEF5F8]">
                {settings.account.securityAlerts.map((alert) => (
                  <li key={alert.id} className="py-2 text-xs flex items-center justify-between gap-2">
                    <span className="font-medium text-[#152C37]">{alert.event}</span>
                    <span className="text-[#6B858F] shrink-0">{alert.timestamp}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* 3. PRIVACY */}
      {section === 'privacy' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white border border-[#D2E8EE] p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#008B89]" />
                <h2 className="text-sm font-bold text-[#152C37]">Privacy Checkup</h2>
              </div>
              <span className="text-xs font-extrabold text-[#07585E] bg-[#EAF6FB] px-2.5 py-1 rounded-lg">
                {privacyScore}/{privacyChecks.length} recommended
              </span>
            </div>
            <ul className="space-y-1.5">
              {privacyChecks.map((item) => (
                <li key={item.label} className="text-xs flex items-center gap-2 text-[#4C6771]">
                  {item.ok ? (
                    <CheckCircle2 className="w-4 h-4 text-[#008B89] shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                  )}
                  <span className={item.ok ? 'text-[#152C37] font-medium' : ''}>{item.label}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl bg-white border border-[#D2E8EE] px-5 py-2 shadow-xs">
            <div className="py-3 border-b border-[#EEF5F8] flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-[#152C37]">Profile visibility</div>
                <p className="text-xs text-[#4C6771]">Profiles are never publicly indexed or shared online.</p>
              </div>
              <select
                value={settings.privacy.profileVisibility}
                onChange={(e) =>
                  onUpdateSettings((p) => ({
                    ...p,
                    privacy: {
                      ...p.privacy,
                      profileVisibility: e.target.value as 'private' | 'local_only',
                    },
                  }))
                }
                className="min-h-[38px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-2.5 text-xs font-semibold text-[#152C37]"
              >
                <option value="private">Private</option>
                <option value="local_only">Local device only</option>
              </select>
            </div>

            <ToggleRow
              label="App Lock"
              description={
                settings.account.passcodeHash
                  ? 'Require your local passcode when opening AnatoScan AI.'
                  : 'Set a passcode in Settings → Account first to enable App Lock.'
              }
              checked={settings.privacy.appLockEnabled}
              onToggle={() => {
                if (!settings.privacy.appLockEnabled && !settings.account.passcodeHash) {
                  flash('Set a passcode in Account first.');
                  onChangeSection('account');
                  return;
                }
                onUpdateSettings((p) => ({
                  ...p,
                  privacy: { ...p.privacy, appLockEnabled: !p.privacy.appLockEnabled },
                }));
              }}
            />

            <ToggleRow
              label="Scan-photo consent remembered"
              description="Acknowledge that photos stay on-device and cannot diagnose internal injuries."
              checked={settings.privacy.scanPhotoConsent}
              onToggle={() =>
                onUpdateSettings((p) => ({
                  ...p,
                  privacy: { ...p.privacy, scanPhotoConsent: !p.privacy.scanPhotoConsent },
                }))
              }
            />

            <div className="py-3 border-b border-[#EEF5F8] flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-[#152C37]">Location privacy</div>
                <p className="text-xs text-[#4C6771]">Control how Nearby Hospitals uses GPS.</p>
              </div>
              <select
                value={settings.privacy.locationPrivacy}
                onChange={(e) =>
                  onUpdateSettings((p) => ({
                    ...p,
                    privacy: {
                      ...p.privacy,
                      locationPrivacy: e.target.value as 'ask_every_time' | 'approximate_only',
                    },
                  }))
                }
                className="min-h-[38px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-2.5 text-xs font-semibold text-[#152C37]"
              >
                <option value="ask_every_time">Ask every time</option>
                <option value="approximate_only">Approximate only</option>
              </select>
            </div>

            <ToggleRow
              label="Save recent searches"
              description="Keep anatomy search history locally for faster lookup."
              checked={settings.privacy.saveRecentSearches}
              onToggle={() =>
                onUpdateSettings((p) => ({
                  ...p,
                  privacy: { ...p.privacy, saveRecentSearches: !p.privacy.saveRecentSearches },
                }))
              }
            />

            <ToggleRow
              label="Confirm before dialing hospitals"
              description="Show a confirmation dialog before opening the phone dialer for hospital numbers."
              checked={settings.privacy.confirmBeforeDialing}
              onToggle={() =>
                onUpdateSettings((p) => ({
                  ...p,
                  privacy: {
                    ...p.privacy,
                    confirmBeforeDialing: !p.privacy.confirmBeforeDialing,
                  },
                }))
              }
            />
          </div>

          <div className="rounded-2xl bg-white border border-[#D2E8EE] p-5 space-y-2.5 shadow-xs">
            <h2 className="text-sm font-bold text-[#152C37]">History &amp; data deletion</h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearNotices();
                  flash('Notification history cleared.');
                }}
                className="min-h-[42px] px-4 rounded-xl bg-[#EAF6FB] text-[#07585E] text-xs font-bold cursor-pointer"
              >
                Clear notifications
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAppointments();
                  flash('All saved OP records deleted.');
                }}
                className="min-h-[42px] px-4 rounded-xl border border-red-200 text-red-700 text-xs font-bold cursor-pointer"
              >
                Delete OP records
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. PERMISSIONS */}
      {section === 'permissions' && (
        <div className="rounded-2xl bg-white border border-[#D2E8EE] divide-y divide-[#EEF5F8] shadow-xs overflow-hidden">
          {[
            {
              key: 'camera' as const,
              title: 'Camera',
              desc: 'Used only when you take a photo for Profile or Scan.',
              Icon: Camera,
            },
            {
              key: 'microphone' as const,
              title: 'Microphone',
              desc: 'Optional voice commands on the Emergency SOS screen.',
              Icon: Mic,
            },
            {
              key: 'location' as const,
              title: 'Location',
              desc: 'Used only when you tap Use my location on Nearby Hospitals.',
              Icon: MapPin,
            },
            {
              key: 'notifications' as const,
              title: 'Notifications',
              desc: 'Local appointment reminders & safety updates.',
              Icon: Bell,
            },
            {
              key: 'motion' as const,
              title: 'Motion Sensors (optional)',
              desc: 'Foreground-only Shake-to-SOS detection.',
              Icon: Smartphone,
            },
          ].map(({ key, title, desc, Icon }) => (
            <div key={key} className="p-4 flex items-center justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-[#EAF6FB] text-[#07585E] flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#152C37]">{title}</div>
                  <div className="text-xs text-[#4C6771]">{desc}</div>
                  <div className="text-[11px] font-semibold text-[#008B89] mt-0.5 capitalize">
                    Status: {permStatus[key]}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => requestPermission(key)}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#EAF6FB] text-[#07585E] text-xs font-bold hover:bg-[#DFF3F2] cursor-pointer shrink-0"
              >
                Request
              </button>
            </div>
          ))}
          <div className="p-4 flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#EAF6FB] text-[#07585E] flex items-center justify-center shrink-0">
              <Upload className="w-5 h-5" />
            </span>
            <div>
              <div className="text-sm font-bold text-[#152C37]">Photos &amp; Files</div>
              <div className="text-xs text-[#4C6771]">
                Opened via the system picker only when you upload a photo — no background library access.
              </div>
              <div className="text-[11px] font-semibold text-[#008B89] mt-0.5">
                Status: {permStatus.files}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. APPEARANCE (6 Themes + 5 Font Sizes + Live Preview Card) */}
      {section === 'appearance' && (
        <div className="space-y-4">
          <PatientAssistanceSettingsPanel
            settings={settings}
            onUpdateSettings={onUpdateSettings}
          />
          {/* Live Preview Card */}
          <div className="rounded-2xl bg-white border border-[#D2E8EE] p-4 shadow-xs space-y-2">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#008B89]">
              Live preview
            </div>
            <div className="rounded-xl bg-[#EAF6FB] border border-[#CFE4EC] p-3.5">
              <div className="font-extrabold text-[#152C37] text-base">
                AnatoScan AI — Human Anatomy
              </div>
              <p className="text-sm text-[#4C6771] mt-1 leading-relaxed">
                Theme: <strong className="capitalize">{settings.appearance.theme.replace('_', ' ')}</strong> · Text size:{' '}
                <strong>
                  {FONT_SCALE_OPTIONS.find((f) => f.id === settings.appearance.fontScale)?.label}
                </strong>
                . All screens update immediately.
              </p>
            </div>
          </div>

          {/* 6 Themes */}
          <div className="rounded-2xl bg-white border border-[#D2E8EE] p-5 space-y-3 shadow-xs">
            <h2 className="text-sm font-bold text-[#152C37]">Theme (6 options)</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {THEME_OPTIONS.map(({ id, label, desc, swatch, Icon }) => {
                const active = settings.appearance.theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      onUpdateSettings((p) => ({
                        ...p,
                        appearance: {
                          ...p.appearance,
                          theme: id,
                          highContrast: id === 'high_contrast',
                        },
                      }));
                      flash(`Theme set to ${label}.`);
                    }}
                    className={`rounded-xl border-2 p-3 text-left transition cursor-pointer ${
                      active
                        ? 'border-[#008B89] bg-[#EAF6FB]'
                        : 'border-[#D2E8EE] bg-white hover:bg-[#F6FBFD]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className={`w-7 h-7 rounded-lg border ${swatch} inline-flex items-center justify-center`} />
                      <Icon className="w-4 h-4 text-[#07585E]" />
                    </div>
                    <div className="text-xs font-extrabold text-[#152C37]">{label}</div>
                    <div className="text-[11px] text-[#4C6771] mt-0.5">{desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5 Font Sizes */}
          <div className="rounded-2xl bg-white border border-[#D2E8EE] p-5 space-y-3 shadow-xs">
            <h2 className="text-sm font-bold text-[#152C37]">Font size (5 levels)</h2>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {FONT_SCALE_OPTIONS.map((opt) => {
                const active = settings.appearance.fontScale === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onUpdateSettings((p) => ({
                        ...p,
                        appearance: { ...p.appearance, fontScale: opt.id },
                      }));
                      flash(`Text size: ${opt.label}.`);
                    }}
                    className={`min-h-[54px] rounded-xl border px-2 py-2 text-center cursor-pointer transition ${
                      active
                        ? 'bg-[#008B89] border-[#008B89] text-white'
                        : 'bg-[#F3FAFD] border-[#D2E8EE] text-[#152C37] hover:bg-[#EAF6FB]'
                    }`}
                  >
                    <div className="text-xs font-bold leading-tight">{opt.label}</div>
                    <div className={`text-[10px] mt-0.5 ${active ? 'text-white/85' : 'text-[#4C6771]'}`}>
                      {opt.sample}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#D2E8EE] px-5 py-2 shadow-xs">
            <ToggleRow
              label="Reduce motion"
              description="Minimize screen transitions and animated pulses."
              checked={settings.appearance.reduceMotion}
              onToggle={() =>
                onUpdateSettings((p) => ({
                  ...p,
                  appearance: { ...p.appearance, reduceMotion: !p.appearance.reduceMotion },
                }))
              }
            />
          </div>
        </div>
      )}

      {/* 6. APP LANGUAGE (23 Languages, searchable, RTL supported) */}
      {section === 'language' && (
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#008B89] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={langQuery}
              onChange={(e) => setLangQuery(e.target.value)}
              placeholder="Search 23 languages (e.g., Telugu, हिन्दी, Urdu, தமிழ்)…"
              aria-label="Search app language"
              className="w-full min-h-[46px] pl-10 pr-3 rounded-xl bg-white border border-[#D2E8EE] text-sm text-[#152C37]"
            />
          </div>

          <div className="rounded-2xl bg-white border border-[#D2E8EE] divide-y divide-[#EEF5F8] overflow-hidden shadow-xs">
            {filteredLanguages.map((lang) => {
              const active = settings.language === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => {
                    onUpdateSettings((p) => ({ ...p, language: lang.code as AppLocale }));
                    flash(`Language set to ${lang.name}.`);
                  }}
                  className={`w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left transition cursor-pointer ${
                    active ? 'bg-[#EAF6FB]' : 'hover:bg-[#F6FBFD]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#152C37] flex items-center gap-2">
                      <span>{lang.nativeName}</span>
                      {lang.rtl && (
                        <span className="px-1.5 py-0.5 rounded bg-[#EAF6FB] border border-[#CFE4EC] text-[10px] font-bold text-[#07585E]">
                          RTL
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#4C6771]">{lang.name}</div>
                  </div>
                  {active && <Check className="w-5 h-5 text-[#008B89] shrink-0" />}
                </button>
              );
            })}
            {filteredLanguages.length === 0 && (
              <div className="p-6 text-center text-xs text-[#4C6771]">
                No languages match &ldquo;{langQuery}&rdquo;.
              </div>
            )}
          </div>
        </div>
      )}

      {/* 7. NOTIFICATIONS */}
      {section === 'notifications' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white border border-[#D2E8EE] px-5 py-2 shadow-xs">
            <ToggleRow
              label="OP confirmation updates"
              description="Alert when an OP card is saved or updated."
              checked={settings.notifications.opConfirmation}
              onToggle={() =>
                onUpdateSettings((p) => ({
                  ...p,
                  notifications: {
                    ...p.notifications,
                    opConfirmation: !p.notifications.opConfirmation,
                  },
                }))
              }
            />
            <ToggleRow
              label="Appointment reminders"
              description="Add reminder entries in your Notifications drawer."
              checked={settings.notifications.appointmentReminders}
              onToggle={() =>
                onUpdateSettings((p) => ({
                  ...p,
                  notifications: {
                    ...p.notifications,
                    appointmentReminders: !p.notifications.appointmentReminders,
                  },
                }))
              }
            />
            <ToggleRow
              label="Appointment changes"
              description="Alert when you reschedule, complete, or cancel a saved OP record."
              checked={settings.notifications.appointmentChanges}
              onToggle={() =>
                onUpdateSettings((p) => ({
                  ...p,
                  notifications: {
                    ...p.notifications,
                    appointmentChanges: !p.notifications.appointmentChanges,
                  },
                }))
              }
            />
            <ToggleRow
              label="Educational alerts"
              description="Occasional anatomy study tips and skin-care safety reminders."
              checked={settings.notifications.educationalAlerts}
              onToggle={() =>
                onUpdateSettings((p) => ({
                  ...p,
                  notifications: {
                    ...p.notifications,
                    educationalAlerts: !p.notifications.educationalAlerts,
                  },
                }))
              }
            />
          </div>

          <div className="rounded-2xl bg-white border border-[#D2E8EE] px-5 py-2 shadow-xs">
            <ToggleRow
              label="Sound"
              description="Play notification sound when permitted by your browser."
              checked={settings.notifications.soundEnabled}
              onToggle={() =>
                onUpdateSettings((p) => ({
                  ...p,
                  notifications: {
                    ...p.notifications,
                    soundEnabled: !p.notifications.soundEnabled,
                  },
                }))
              }
            />
            <div className="py-3 border-b border-[#EEF5F8] flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-bold text-[#152C37]">Vibration</div>
                <p className="text-xs text-[#4C6771]">Haptic alert on supported mobile devices.</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleTestVibration}
                  className="min-h-[34px] px-2.5 rounded-lg bg-[#EAF6FB] text-[#07585E] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Vibrate className="w-3.5 h-3.5" />
                  <span>Test</span>
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.notifications.vibrationEnabled}
                  aria-label="Vibration"
                  onClick={() =>
                    onUpdateSettings((p) => ({
                      ...p,
                      notifications: {
                        ...p.notifications,
                        vibrationEnabled: !p.notifications.vibrationEnabled,
                      },
                    }))
                  }
                  className={`min-w-[50px] min-h-[30px] px-1 rounded-full transition flex items-center shrink-0 cursor-pointer ${
                    settings.notifications.vibrationEnabled
                      ? 'bg-[#008B89] justify-end'
                      : 'bg-[#CBDCE2] justify-start'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
                </button>
              </div>
            </div>

            <ToggleRow
              label="Quiet hours"
              description="Suppress non-urgent alerts overnight."
              checked={settings.notifications.quietHoursEnabled}
              onToggle={() =>
                onUpdateSettings((p) => ({
                  ...p,
                  notifications: {
                    ...p.notifications,
                    quietHoursEnabled: !p.notifications.quietHoursEnabled,
                  },
                }))
              }
            />
            {settings.notifications.quietHoursEnabled && (
              <div className="grid grid-cols-2 gap-3 py-3 border-b border-[#EEF5F8]">
                <label className="text-xs font-semibold text-[#152C37]">
                  Start time
                  <input
                    type="time"
                    value={settings.notifications.quietHoursStart}
                    onChange={(e) =>
                      onUpdateSettings((p) => ({
                        ...p,
                        notifications: { ...p.notifications, quietHoursStart: e.target.value },
                      }))
                    }
                    className="mt-1 w-full min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-2.5 text-sm"
                  />
                </label>
                <label className="text-xs font-semibold text-[#152C37]">
                  End time
                  <input
                    type="time"
                    value={settings.notifications.quietHoursEnd}
                    onChange={(e) =>
                      onUpdateSettings((p) => ({
                        ...p,
                        notifications: { ...p.notifications, quietHoursEnd: e.target.value },
                      }))
                    }
                    className="mt-1 w-full min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-2.5 text-sm"
                  />
                </label>
              </div>
            )}

            <ToggleRow
              label="Privacy-safe previews"
              description="Hide symptoms and personal details in notification previews."
              checked={settings.notifications.privacySafePreviews}
              onToggle={() =>
                onUpdateSettings((p) => ({
                  ...p,
                  notifications: {
                    ...p.notifications,
                    privacySafePreviews: !p.notifications.privacySafePreviews,
                  },
                }))
              }
            />
          </div>

          <button
            type="button"
            onClick={() => requestPermission('notifications')}
            className="w-full min-h-[44px] rounded-xl bg-[#EAF6FB] border border-[#CFE4EC] text-[#07585E] text-xs font-bold cursor-pointer"
          >
            Check / request browser notification permission
          </button>
        </div>
      )}

      {/* 8. STORAGE & DATA */}
      {section === 'storage' && (
        <div className="space-y-4">
          <DatabaseStatusCard />
          <div className="rounded-2xl bg-white border border-[#D2E8EE] p-5 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#152C37]">Local device usage</h2>
              <span className="text-sm font-extrabold text-[#008B89]">
                {formatBytes(storageInfo.totalBytes)}
              </span>
            </div>
            <p className="text-xs text-[#4C6771]">
              {appointments.length} saved OP card{appointments.length === 1 ? '' : 's'} stored locally on this device.
            </p>
            {storageInfo.keys.length > 0 && (
              <div className="divide-y divide-[#EEF5F8] border-t border-[#EEF5F8]">
                {storageInfo.keys.map((item) => (
                  <div key={item.key} className="py-2 flex items-center justify-between text-xs gap-2">
                    <span className="text-[#4C6771] truncate">{item.key}</span>
                    <span className="font-semibold text-[#152C37] shrink-0">
                      {formatBytes(item.bytes)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-white border border-[#D2E8EE] p-5 space-y-2.5 shadow-xs">
            <h2 className="text-sm font-bold text-[#152C37]">Manage local data</h2>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  onClearNotices();
                  flash('Notifications cleared.');
                }}
                className="min-h-[42px] px-4 rounded-xl bg-[#EAF6FB] text-[#07585E] text-xs font-bold cursor-pointer"
              >
                Clear notices
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAppointments();
                  flash('OP records cleared.');
                }}
                className="min-h-[42px] px-4 rounded-xl bg-[#EAF6FB] text-[#07585E] text-xs font-bold cursor-pointer"
              >
                Clear OP records
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[42px] px-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Reset all app data</span>
              </button>
            </div>
          </div>

          {confirmReset && (
            <div
              role="dialog"
              aria-modal="true"
              className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
            >
              <div className="w-full max-w-sm rounded-2xl bg-white p-5 space-y-3 border border-[#D2E8EE] shadow-xl">
                <h3 className="text-base font-bold text-[#152C37]">Reset all local data?</h3>
                <p className="text-xs text-[#4C6771]">
                  This removes your profile, local accounts, preferences, and saved OP cards from this browser.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetAllData();
                      setConfirmReset(false);
                      flash('All local data reset.');
                    }}
                    className="flex-1 min-h-[42px] rounded-xl bg-[#DC2626] text-white text-xs font-bold cursor-pointer"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="flex-1 min-h-[42px] rounded-xl bg-[#EAF6FB] text-[#152C37] text-xs font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 9. VERIFIED HELPLINES (NO personal emergency contacts) */}
      {section === 'helplines' && (
        <div className="space-y-3">
          <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-xs text-red-900 leading-relaxed">
            Official public emergency numbers verified against government sources. Tapping Call opens your phone dialer — AnatoScan AI never auto-dials or dispatches emergency vehicles.
          </div>

          {VERIFIED_HELPLINES.map((h) => {
            const href = sanitizePhoneHref(h.number);
            return (
              <div
                key={h.id}
                className="rounded-2xl bg-white border border-[#D2E8EE] p-4 space-y-2.5 shadow-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#008B89] uppercase tracking-wider">
                      {h.region}
                    </div>
                    <h2 className="text-base font-extrabold text-[#152C37]">{h.name}</h2>
                  </div>
                  {href && (
                    <a
                      href={href}
                      className="min-h-[42px] px-4 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-extrabold inline-flex items-center gap-1.5 shrink-0"
                    >
                      <PhoneCall className="w-4 h-4" />
                      <span>{h.number}</span>
                    </a>
                  )}
                </div>
                <p className="text-xs text-[#4C6771] leading-relaxed">{h.description}</p>
                <a
                  href={h.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#07585E] hover:underline"
                >
                  <span>Source: {h.sourceLabel}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            );
          })}
        </div>
      )}

      {/* 10. REDESIGNED HELP CENTER (NO prototype/PWA copy!) */}
      {section === 'help' && (
        <div className="space-y-4">
          {/* Realistic support imagery banner */}
          <div className="rounded-2xl bg-white border border-[#D2E8EE] overflow-hidden shadow-xs">
            <div className="relative h-48 sm:h-56 w-full bg-[#152C37] overflow-hidden">
              <img
                src={HELP_BANNER_SRC}
                alt="Healthcare support specialist helping a user in a bright modern lounge"
                className="w-full h-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0B1B24]/85 via-[#0B1B24]/25 to-transparent"
              />
              <div className="absolute bottom-3.5 left-4 right-4 text-white">
                <div className="text-[11px] font-bold uppercase tracking-wider text-teal-200">
                  AnatoScan AI Support
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold font-display leading-tight">
                  How can we help you today?
                </h2>
              </div>
            </div>

            <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-[#EAF6FB] border border-[#CFE4EC] p-3">
                <div className="text-xs font-extrabold text-[#152C37]">Official Helplines</div>
                <p className="text-[11px] text-[#4C6771] mt-1">
                  One-tap verified national emergency numbers with official government sources.
                </p>
              </div>
              <div className="rounded-xl bg-[#EAF6FB] border border-[#CFE4EC] p-3">
                <div className="text-xs font-extrabold text-[#152C37]">OP Card Guidance</div>
                <p className="text-[11px] text-[#4C6771] mt-1">
                  Prepare clean OP reference cards and export PNG or PDF before your hospital visit.
                </p>
              </div>
              <div className="rounded-xl bg-[#EAF6FB] border border-[#CFE4EC] p-3">
                <div className="text-xs font-extrabold text-[#152C37]">Safety-First Info</div>
                <p className="text-[11px] text-[#4C6771] mt-1">
                  Clear educational notices so symptom checks never replace clinical evaluation.
                </p>
              </div>
            </div>
          </div>

          {/* OP Assistance Shortcuts */}
          <div className="rounded-2xl bg-white border border-[#D2E8EE] p-4 space-y-2.5 shadow-xs">
            <h2 className="text-sm font-bold text-[#152C37]">OP Assistance</h2>
            <p className="text-xs text-[#4C6771] leading-relaxed">
              Need to locate a nearby hospital, check official websites, or prepare an outpatient card?
            </p>
            <div className="flex flex-wrap gap-2">
              {onOpenMyOp && (
                <button
                  type="button"
                  onClick={onOpenMyOp}
                  className="min-h-[42px] px-4 rounded-xl bg-[#008B89] text-white text-xs font-bold cursor-pointer"
                >
                  Open My OP
                </button>
              )}
              {onOpenHospitals && (
                <button
                  type="button"
                  onClick={onOpenHospitals}
                  className="min-h-[42px] px-4 rounded-xl bg-[#EAF6FB] text-[#07585E] text-xs font-bold cursor-pointer"
                >
                  Find Hospitals
                </button>
              )}
              <button
                type="button"
                onClick={() => onChangeSection('helplines')}
                className="min-h-[42px] px-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold cursor-pointer"
              >
                Verified Helplines
              </button>
            </div>
          </div>

          {/* Expandable FAQs */}
          <div className="rounded-2xl bg-white border border-[#D2E8EE] overflow-hidden shadow-xs divide-y divide-[#EEF5F8]">
            <div className="px-4 py-3 text-sm font-bold text-[#152C37]">
              Frequently Asked Questions
            </div>
            {FAQ_ITEMS.map((item, idx) => {
              const open = openFaqIdx === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(open ? null : idx)}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#F6FBFD] cursor-pointer"
                  >
                    <span className="text-xs sm:text-sm font-bold text-[#152C37]">{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#07585E] shrink-0 transition-transform ${
                        open ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {open && (
                    <div className="px-4 pb-3.5 text-xs text-[#4C6771] leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Technical Support */}
          <div className="rounded-2xl bg-white border border-[#D2E8EE] p-4 space-y-2 shadow-xs">
            <h2 className="text-sm font-bold text-[#152C37]">Technical Support Checklist</h2>
            <ul className="space-y-1.5 text-xs text-[#4C6771] list-disc pl-4">
              <li>If Nearby Hospitals shows no results, expand the radius (2, 5, or 10 km) or verify location permission.</li>
              <li>If camera or microphone does not open, check your browser site permissions under Settings → Permissions.</li>
              <li>If OP card PNG/PDF download is blocked, retry from a standard mobile or desktop browser tab.</li>
            </ul>
          </div>

          {/* Essential medical safety notice */}
          <div className="rounded-2xl bg-[#FEF3C7] border border-[#F59E0B]/40 p-4 text-xs text-[#78350F] leading-relaxed flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <strong>Medical Safety Notice:</strong> AnatoScan AI is for human anatomy education and general guidance only. It is not a diagnostic medical device. For chest pain, trouble breathing, heavy bleeding, or sudden neurological symptoms, call <strong>112</strong> (or your local emergency number) immediately.
            </span>
          </div>

          {/* Compact Atlas Attributions Accordion */}
          <div className="rounded-2xl bg-white border border-[#D2E8EE] overflow-hidden shadow-xs">
            <button
              type="button"
              onClick={() => setShowAttributions((v) => !v)}
              className="w-full px-4 py-3 flex items-center justify-between text-xs font-bold text-[#07585E] cursor-pointer"
            >
              <span>Anatomy Atlas &amp; Image Credits ({ALL_ATTRIBUTIONS.length})</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${showAttributions ? 'rotate-180' : ''}`}
              />
            </button>
            {showAttributions && (
              <ul className="px-4 pb-4 space-y-1.5 border-t border-[#EEF5F8] pt-3 max-h-60 overflow-y-auto text-[11px] text-[#4C6771]">
                {ALL_ATTRIBUTIONS.map((a) => (
                  <li key={a.id}>
                    <span className="font-semibold text-[#152C37]">{a.title}</span> — {a.source} ({a.license})
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {section === 'system_updates' && (
        <SystemUpdatesSection
          onNotifyFailure={(note) => setToast(`System Updates warning: ${note}`)}
        />
      )}
    </div>
  );
};
