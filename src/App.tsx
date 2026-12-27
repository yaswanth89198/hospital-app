import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ORGAN_MAP, validateAnatomyDataset, type SearchResultItem } from './anatomy';
import {
  BODY_SYSTEMS_DETAIL_DATA,
  mapLayerToSystemId,
  mapRegionToSystemId,
  type BodySystemDetailId,
} from './data/bodySystemsData';
import { OrganDetailView } from './components/OrganDetailView';
import { SystemDetailView } from './components/SystemDetailView';
import { STRINGS } from './locales/strings';
import { AppHeader } from './components/AppHeader';
import { BottomNav, type TabId } from './components/BottomNav';
import { SearchModal } from './components/SearchModal';
import { NoticesDrawer } from './components/NoticesDrawer';
import { HealthCalendarDrawer } from './components/HealthCalendarDrawer';
import { OfflineIndicator } from './components/PWAInstallButton';
import { WelcomeScreen } from './components/WelcomeScreen';
import { PageBackdrop, resolvePageBackgroundKey } from './components/PageBackdrop';
import { HomeScreen } from './screens/HomeScreen';
import { mapRegionToHomePartId } from './data/homeBodyRegions';
import { PrescriptionScannerScreen } from './screens/PrescriptionScannerScreen';
import { CareGuideScreen } from './screens/CareGuideScreen';
import { PharmacyScreen } from './screens/PharmacyScreen';
import { ScanScreen } from './screens/ScanScreen';
import { ReportScannerScreen } from './screens/ReportScannerScreen';
import { BodyIndexScreen } from './screens/BodyIndexScreen';
import { AlertTriangle, Bell, Lock, PhoneCall, X } from 'lucide-react';
import { MyOpScreen } from './screens/MyOpScreen';
import { CreateOpScreen } from './screens/CreateOpScreen';
import { NearbyHospitalsScreen } from './screens/NearbyHospitalsScreen';
import { HospitalDetailScreen } from './screens/HospitalDetailScreen';
import { BookOpScreen } from './screens/BookOpScreen';
import { OpTicketScreen } from './screens/OpTicketScreen';
import { EmergencySosScreen } from './screens/EmergencySosScreen';
import { SkinCareGuideScreen } from './screens/SkinCareGuideScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import {
  findSampleOpCard,
  loadOpAppointments,
  OP_STORAGE_KEY,
  SAMPLE_OP_PREVIEW,
  saveOpAppointments,
} from './services/hospitalsData';
import {
  applyAppearanceToDocument,
  DEFAULT_SETTINGS,
  hashPasscode,
  loadSettings,
  saveSettings,
  SETTINGS_STORAGE_KEY,
  type AppSettings,
} from './services/settingsStore';
import { INITIAL_NOTICES } from './services/noticesData';
import {
  createLoginAlert,
  createOpAlert,
  createSymptomAlert,
  createTestAlert,
  getNotificationPermission,
  isWithinQuietHours,
  loadNotices,
  NOTICES_STORAGE_KEY,
  requestNotificationPermission,
  saveNotices,
  sendSystemNotification,
  type BrowserNotificationPermission,
} from './services/notificationsService';
import {
  CALENDAR_STORAGE_KEY,
  loadCalendarEvents,
  saveCalendarEvents,
  type HealthCalendarEvent,
} from './services/calendarStore';
import type {
  AppNotice,
  HospitalItem,
  NestedRoute,
  OpAppointment,
  ScanToOpContext,
  SettingsSection,
} from './services/types';

interface NavSnapshot {
  tab: TabId;
  selectedHomePartId: string;
  nestedRoute: NestedRoute;
}

export default function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [tab, setTab] = useState<TabId>('home');
  const [selectedHomePartId, setSelectedHomePartId] = useState<string>('head');
  const [nestedRoute, setNestedRoute] = useState<NestedRoute>(null);
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [calendarOpen, setCalendarOpen] = useState<boolean>(false);
  const [noticesOpen, setNoticesOpen] = useState<boolean>(false);
  const [history, setHistory] = useState<NavSnapshot[]>([]);

  const [appointments, setAppointments] = useState<OpAppointment[]>(() =>
    loadOpAppointments()
  );
  const [calendarEvents, setCalendarEvents] = useState<HealthCalendarEvent[]>(() =>
    loadCalendarEvents()
  );
  const [liveHospitalsCache, setLiveHospitalsCache] = useState<HospitalItem[]>([]);
  const [pendingScanContext, setPendingScanContext] = useState<ScanToOpContext | null>(null);
  const [pendingHospitalOverride, setPendingHospitalOverride] = useState<HospitalItem | null>(null);
  const [pendingPharmacyQuery, setPendingPharmacyQuery] = useState<string>('');
  const [notices, setNotices] = useState<AppNotice[]>(() => loadNotices());
  const [notifPermission, setNotifPermission] = useState<BrowserNotificationPermission>(() =>
    getNotificationPermission()
  );
  const [pushStatusNote, setPushStatusNote] = useState<string | null>(null);
  const [toastAlert, setToastAlert] = useState<{ notice: AppNotice; reason?: string } | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const homeScrollRef = useRef<number>(0);
  const lastSecurityAlertIdRef = useRef<string | null>(
    settings.account.securityAlerts[0]?.id ?? null
  );
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [mapsAuthError, setMapsAuthError] = useState(false);
  const [showWelcome, setShowWelcome] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const search = window.location.search.toLowerCase();
    const hash = window.location.hash.toLowerCase();
    // Keep urgent-action deep links immediately accessible without welcome-screen delay
    const isUrgentDeepLink =
      search.includes('open=sos') ||
      search.includes('open=hospitals') ||
      search.includes('open=notices') ||
      hash.includes('sos') ||
      hash.includes('emergency');
    if (isUrgentDeepLink) return false;
    try {
      return window.sessionStorage.getItem('anatoscan_welcome_seen') !== '1';
    } catch {
      return true;
    }
  });

  // Optional local App Lock session state
  const [sessionUnlocked, setSessionUnlocked] = useState<boolean>(
    () => !(settings.privacy.appLockEnabled && settings.account.passcodeHash)
  );
  const [lockInput, setLockInput] = useState('');
  const [lockError, setLockError] = useState<string | null>(null);

  const locale = settings.language;
  const strings = useMemo(() => STRINGS[locale] || STRINGS.en, [locale]);
  const unreadCount = useMemo(
    () => notices.filter((n) => !n.read && !n.dismissed).length,
    [notices]
  );
  const quietHoursActive = useMemo(
    () => isWithinQuietHours(settings.notifications),
    [settings.notifications]
  );

  // Persist settings & apply real Theme / Font / Contrast / Motion / Language & RTL preferences
  useEffect(() => {
    saveSettings(settings);
    applyAppearanceToDocument(settings.appearance, settings.language);
  }, [settings]);

  // Listen to OS color scheme changes when theme is set to 'system'
  useEffect(() => {
    if (settings.appearance.theme !== 'system' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyAppearanceToDocument(settings.appearance, settings.language);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [settings.appearance, settings.language]);

  useEffect(() => {
    const check = validateAnatomyDataset();
    if (!check.valid) {
      console.error('Anatomy dataset validation issues:', check.errors);
    }
  }, []);

  useEffect(() => {
    const onQuota = () => setQuotaExceeded(true);
    const onAuth = () => setMapsAuthError(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    window.addEventListener('gmp-auth-error', onAuth);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', onQuota);
      window.removeEventListener('gmp-auth-error', onAuth);
    };
  }, []);

  useEffect(() => {
    saveOpAppointments(appointments);
  }, [appointments]);

  useEffect(() => {
    saveCalendarEvents(calendarEvents);
  }, [calendarEvents]);

  useEffect(() => {
    saveNotices(notices);
  }, [notices]);

  const showToastFallback = useCallback((notice: AppNotice, reason?: string) => {
    setToastAlert({ notice, reason });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastAlert(null);
    }, notice.category === 'emergency' ? 9000 : 5500);
  }, []);

  const dispatchSmartAlert = useCallback(
    (notice: AppNotice) => {
      setNotices((prev) => [notice, ...prev].slice(0, 60));
      sendSystemNotification(notice, settings.notifications).then((result) => {
        if (result.deliveredVia === 'fallback' || notice.category === 'emergency') {
          showToastFallback(notice, result.reason);
        }
      });
    },
    [settings.notifications, showToastFallback]
  );

  // Listen for genuine account/security login events appended in Settings
  useEffect(() => {
    const latest = settings.account.securityAlerts[0];
    if (!latest || latest.id === lastSecurityAlertIdRef.current) return;
    lastSecurityAlertIdRef.current = latest.id;
    dispatchSmartAlert(createLoginAlert(latest.event));
  }, [settings.account.securityAlerts, dispatchSmartAlert]);

  // Open urgent deep links (?open=sos, ?open=hospitals, ?open=notices) immediately
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const search = window.location.search.toLowerCase();
    const hash = window.location.hash.toLowerCase();
    if (search.includes('open=notices')) {
      setNoticesOpen(true);
    } else if (search.includes('open=sos') || hash.includes('sos') || hash.includes('emergency')) {
      setNestedRoute({ screen: 'sos' });
    } else if (search.includes('open=hospitals')) {
      setNestedRoute({ screen: 'hospitals' });
    }
    if (!('serviceWorker' in navigator)) return;
    const onSwMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'ANATOSCAN_OPEN_NOTICES') {
        setNoticesOpen(true);
      }
    };
    navigator.serviceWorker.addEventListener('message', onSwMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onSwMessage);
  }, []);

  // Quietly inspect server Web Push capability status (never fake guaranteed delivery)
  useEffect(() => {
    fetch('/api/push/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { note?: string } | null) => {
        if (data?.note) setPushStatusNote(data.note);
      })
      .catch(() => undefined);
  }, []);

  // Quietly check backend System Updates and notify ONLY on real failures or meaningful changes
  useEffect(() => {
    fetch('/api/system-updates/status')
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            history?: {
              id: string;
              overallStatus: 'ok' | 'degraded' | 'failed';
              meaningfulChange: boolean;
              changeNote?: string;
            }[];
          } | null
        ) => {
          const latest = data?.history?.[0];
          if (!latest || (!latest.meaningfulChange && latest.overallStatus !== 'failed')) return;
          try {
            const seenId = window.localStorage.getItem('anatoscan_last_update_notice_id');
            if (seenId === latest.id) return;
            window.localStorage.setItem('anatoscan_last_update_notice_id', latest.id);
          } catch {
            // Continue in restricted sandboxes
          }
          dispatchSmartAlert({
            id: `sysupd_${latest.id}`,
            title:
              latest.overallStatus === 'failed'
                ? 'System Updates check failed'
                : 'System Updates: Review available',
            body:
              latest.changeNote ||
              'A scheduled daily check flagged an item for review in Settings → System Updates.',
            category: 'update',
            severity: latest.overallStatus === 'failed' ? 'warning' : 'info',
            read: false,
            createdAt: new Date().toISOString(),
            timeLabel: 'Just now',
            sourceEvent: 'info',
          });
        }
      )
      .catch(() => undefined);
  }, [dispatchSmartAlert]);

  const handleDismissWelcome = useCallback(() => {
    try {
      window.sessionStorage.setItem('anatoscan_welcome_seen', '1');
    } catch {
      // Ignore storage errors
    }
    setShowWelcome(false);
  }, []);

  const findHospitalForRoute = useCallback(
    (hospitalId: string): HospitalItem | null => {
      const live = liveHospitalsCache.find((h) => h.id === hospitalId);
      if (live) return live;
      const fromAppt = appointments.find((a) => a.hospitalId === hospitalId);
      if (fromAppt) {
        return {
          id: fromAppt.hospitalId,
          name: fromAppt.hospitalName,
          address: fromAppt.hospitalAddress,
          location: { lat: 0, lng: 0 },
          phone: fromAppt.hospitalPhone,
          phoneLabel: fromAppt.hospitalPhone || 'Phone not listed',
          website: fromAppt.portalUrl,
          openNow: null,
          openingHoursText: [],
          rating: null,
          userRatingCount: null,
          googleMapsUri: null,
          photos: [],
          sourceLabel: 'Saved Appointment Reference',
          lastCheckedLabel: 'From My OP',
          straightLineKm: null,
          detailsLoaded: true,
        };
      }
      return null;
    },
    [liveHospitalsCache, appointments]
  );

  const pushSnapshot = useCallback(() => {
    setHistory((prev) => [
      ...prev.slice(-18),
      { tab, selectedHomePartId, nestedRoute },
    ]);
  }, [tab, selectedHomePartId, nestedRoute]);

  const navigateTo = useCallback(
    (next: Partial<NavSnapshot>) => {
      pushSnapshot();
      if (next.tab !== undefined) setTab(next.tab);
      if (next.selectedHomePartId !== undefined) setSelectedHomePartId(next.selectedHomePartId);
      if (next.nestedRoute !== undefined) setNestedRoute(next.nestedRoute);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [pushSnapshot]
  );

  const handleBack = useCallback(() => {
    if (history.length === 0) {
      setNestedRoute(null);
      setTab('home');
      return;
    }
    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setTab(last.tab);
    setSelectedHomePartId(last.selectedHomePartId);
    setNestedRoute(last.nestedRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [history]);

  const openOrganDirect = useCallback(
    (organId: string) => {
      if (!ORGAN_MAP[organId]) return;
      if (tab === 'home' && nestedRoute === null) {
        homeScrollRef.current = window.scrollY;
      }
      navigateTo({
        tab: 'home',
        nestedRoute: { screen: 'organ_detail', organId },
      });
    },
    [tab, nestedRoute, navigateTo]
  );

  const openSystemDirect = useCallback(
    (systemId: BodySystemDetailId) => {
      if (!BODY_SYSTEMS_DETAIL_DATA[systemId]) return;
      if (tab === 'home' && nestedRoute === null) {
        homeScrollRef.current = window.scrollY;
      }
      navigateTo({
        tab: 'home',
        nestedRoute: { screen: 'system_detail', systemId },
      });
    },
    [tab, nestedRoute, navigateTo]
  );

  const returnToHomePreservingScroll = useCallback(() => {
    const savedY = homeScrollRef.current;
    setHistory([]);
    setTab('home');
    setNestedRoute(null);
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: savedY, behavior: 'auto' });
    });
  }, []);

  const handleSelectSearchResult = useCallback(
    (item: SearchResultItem) => {
      if (item.organId && ORGAN_MAP[item.organId]) {
        openOrganDirect(item.organId);
        return;
      }
      const sysFromLayer = mapLayerToSystemId(item.layer);
      const sysFromRegion = mapRegionToSystemId(item.regionId);
      const targetSys = sysFromRegion ?? sysFromLayer;
      if (targetSys) {
        openSystemDirect(targetSys);
        return;
      }
      navigateTo({
        tab: 'home',
        selectedHomePartId: mapRegionToHomePartId(item.regionId),
        nestedRoute: null,
      });
    },
    [navigateTo, openOrganDirect, openSystemDirect]
  );

  const handleUpdateHospital = useCallback((updated: HospitalItem) => {
    setLiveHospitalsCache((prev) =>
      prev.map((h) => (h.id === updated.id ? updated : h))
    );
  }, []);

  const handleSaveAppointment = useCallback(
    (appointment: OpAppointment) => {
      let isEdit = false;
      setAppointments((prev) => {
        const exists = prev.some((a) => a.id === appointment.id);
        isEdit = exists;
        if (exists) {
          return prev.map((a) => (a.id === appointment.id ? appointment : a));
        }
        return [appointment, ...prev];
      });
      if (
        settings.notifications.appointmentReminders ||
        settings.notifications.opConfirmation
      ) {
        dispatchSmartAlert(
          createOpAlert(
            isEdit ? 'updated' : 'created',
            appointment,
            settings.notifications.privacySafePreviews
          )
        );
      }
      setPendingScanContext(null);
      setPendingHospitalOverride(null);
      navigateTo({
        tab: 'my_op',
        nestedRoute: { screen: 'op_ticket', appointmentId: appointment.id },
      });
    },
    [
      navigateTo,
      dispatchSmartAlert,
      settings.notifications.appointmentReminders,
      settings.notifications.opConfirmation,
      settings.notifications.privacySafePreviews,
    ]
  );

  const handleUpdateAppointmentStatus = useCallback(
    (id: string, status: OpAppointment['status']) => {
      let updatedTarget: OpAppointment | null = null;
      setAppointments((prev) =>
        prev.map((a) => {
          if (a.id === id) {
            updatedTarget = { ...a, status, updatedAt: new Date().toISOString() };
            return updatedTarget;
          }
          return a;
        })
      );
      if (settings.notifications.appointmentChanges && updatedTarget) {
        dispatchSmartAlert(
          createOpAlert('status_changed', updatedTarget, settings.notifications.privacySafePreviews)
        );
      }
    },
    [settings.notifications.appointmentChanges, settings.notifications.privacySafePreviews, dispatchSmartAlert]
  );

  const handleDeleteAppointment = useCallback(
    (id: string) => {
      setAppointments((prev) => prev.filter((a) => a.id !== id));
      navigateTo({ tab: 'my_op', nestedRoute: null });
    },
    [navigateTo]
  );

  const handleClearAppointments = useCallback(() => {
    setAppointments([]);
    try {
      localStorage.removeItem(OP_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const handleResetAllData = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    setAppointments([]);
    setCalendarEvents([]);
    setNotices(INITIAL_NOTICES);
    try {
      localStorage.removeItem(SETTINGS_STORAGE_KEY);
      localStorage.removeItem('anatoscan_settings_v1');
      localStorage.removeItem(OP_STORAGE_KEY);
      localStorage.removeItem(CALENDAR_STORAGE_KEY);
      localStorage.removeItem(NOTICES_STORAGE_KEY);
      localStorage.removeItem('anatoscan_demo_op_bookings');
    } catch {
      // Ignore
    }
    setSessionUnlocked(true);
  }, []);

  const handleNoticeAction = useCallback(
    (notice: AppNotice) => {
      setNotices((prev) =>
        prev.map((n) => (n.id === notice.id ? { ...n, read: true } : n))
      );
      if (notice.actionType === 'sos') {
        navigateTo({ nestedRoute: { screen: 'sos' } });
      } else if (notice.actionType === 'hospitals') {
        navigateTo({ nestedRoute: { screen: 'hospitals' } });
      } else if (notice.actionType === 'skin_care') {
        navigateTo({ nestedRoute: { screen: 'skin_care' } });
      } else if (notice.actionType === 'care_guide') {
        navigateTo({ nestedRoute: { screen: 'care_guide' } });
      } else if (notice.actionType === 'scan') {
        navigateTo({ tab: 'scan', nestedRoute: null });
      } else if (notice.actionType === 'settings_security') {
        navigateTo({ nestedRoute: { screen: 'settings', section: 'account' } });
      } else if (notice.actionType === 'op_ticket' && notice.actionPayload) {
        navigateTo({
          tab: 'my_op',
          nestedRoute: { screen: 'op_ticket', appointmentId: notice.actionPayload },
        });
      }
    },
    [navigateTo]
  );

  const handleRequestNotifPermission = useCallback(async () => {
    const res = await requestNotificationPermission();
    setNotifPermission(res);
  }, []);

  const handleSendTestNotification = useCallback(() => {
    dispatchSmartAlert(createTestAlert());
  }, [dispatchSmartAlert]);

  const openHospitals = useCallback(
    () => navigateTo({ nestedRoute: { screen: 'hospitals' } }),
    [navigateTo]
  );
  const openSos = useCallback(
    () => navigateTo({ nestedRoute: { screen: 'sos' } }),
    [navigateTo]
  );
  const openSkinCare = useCallback(
    (regionId?: string) =>
      navigateTo({ nestedRoute: { screen: 'skin_care', regionId } }),
    [navigateTo]
  );
  const openSettings = useCallback(
    (section: SettingsSection) =>
      navigateTo({ nestedRoute: { screen: 'settings', section } }),
    [navigateTo]
  );

  const canGoBack =
    nestedRoute !== null || (history.length > 0 && tab !== 'home');

  const renderMainContent = () => {
    if (nestedRoute?.screen === 'organ_detail') {
      const organ = ORGAN_MAP[nestedRoute.organId];
      if (organ) {
        return (
          <OrganDetailView
            organ={organ}
            onBack={returnToHomePreservingScroll}
            onSelectOrgan={(nextId) => {
              if (ORGAN_MAP[nextId]) {
                setNestedRoute({ screen: 'organ_detail', organId: nextId });
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          />
        );
      }
    }

    if (nestedRoute?.screen === 'system_detail') {
      const system = BODY_SYSTEMS_DETAIL_DATA[nestedRoute.systemId];
      if (system) {
        return (
          <SystemDetailView
            system={system}
            onBack={returnToHomePreservingScroll}
            onSelectSystem={(nextSysId) => {
              setNestedRoute({ screen: 'system_detail', systemId: nextSysId });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        );
      }
    }

    if (nestedRoute?.screen === 'settings') {
      return (
        <SettingsScreen
          section={nestedRoute.section}
          settings={settings}
          appointments={appointments}
          onChangeSection={(nextSection) =>
            setNestedRoute({ screen: 'settings', section: nextSection })
          }
          onUpdateSettings={setSettings}
          onClearAppointments={handleClearAppointments}
          onClearNotices={() => setNotices([])}
          onResetAllData={handleResetAllData}
          onOpenMyOp={() => navigateTo({ tab: 'my_op', nestedRoute: null })}
          onOpenHospitals={openHospitals}
          onBack={handleBack}
        />
      );
    }

    if (nestedRoute?.screen === 'hospitals') {
      return (
        <NearbyHospitalsScreen
          distanceUnit={settings.profile.distanceUnit}
          confirmBeforeDialing={settings.privacy.confirmBeforeDialing}
          mobilityNote={settings.appearance.mobilityNote}
          scanContext={pendingScanContext}
          onBack={handleBack}
          onOpenDetail={(hospital) =>
            navigateTo({
              nestedRoute: { screen: 'hospital_detail', hospitalId: hospital.id },
            })
          }
          onBookOp={(hospital) => {
            setPendingHospitalOverride(hospital);
            navigateTo({
              tab: 'my_op',
              nestedRoute: { screen: 'create_op', hospitalId: hospital.id },
            });
          }}
          onOpenSos={openSos}
          liveHospitalsCache={liveHospitalsCache}
          onUpdateLiveHospitals={setLiveHospitalsCache}
        />
      );
    }

    if (nestedRoute?.screen === 'hospital_detail') {
      const h = findHospitalForRoute(nestedRoute.hospitalId);
      if (!h) {
        return (
          <NearbyHospitalsScreen
            distanceUnit={settings.profile.distanceUnit}
            confirmBeforeDialing={settings.privacy.confirmBeforeDialing}
            onBack={handleBack}
            onOpenDetail={(hospital) =>
              navigateTo({
                nestedRoute: { screen: 'hospital_detail', hospitalId: hospital.id },
              })
            }
            onBookOp={(hospital) =>
              navigateTo({
                nestedRoute: { screen: 'book_op', hospitalId: hospital.id },
              })
            }
            onOpenSos={openSos}
            liveHospitalsCache={liveHospitalsCache}
            onUpdateLiveHospitals={setLiveHospitalsCache}
          />
        );
      }
      return (
        <HospitalDetailScreen
          hospital={h}
          distanceUnit={settings.profile.distanceUnit}
          onBack={handleBack}
          onBookOp={(hospital) =>
            navigateTo({
              nestedRoute: { screen: 'book_op', hospitalId: hospital.id },
            })
          }
          onUpdateHospital={handleUpdateHospital}
          onOpenSos={openSos}
        />
      );
    }

    if (nestedRoute?.screen === 'book_op') {
      const h = findHospitalForRoute(nestedRoute.hospitalId);
      const existingAppointment = nestedRoute.editId
        ? appointments.find((a) => a.id === nestedRoute.editId)
        : undefined;
      if (!h) {
        return (
          <NearbyHospitalsScreen
            distanceUnit={settings.profile.distanceUnit}
            confirmBeforeDialing={settings.privacy.confirmBeforeDialing}
            onBack={handleBack}
            onOpenDetail={(hospital) =>
              navigateTo({
                nestedRoute: { screen: 'hospital_detail', hospitalId: hospital.id },
              })
            }
            onBookOp={(hospital) =>
              navigateTo({
                nestedRoute: { screen: 'book_op', hospitalId: hospital.id },
              })
            }
            onOpenSos={openSos}
            liveHospitalsCache={liveHospitalsCache}
            onUpdateLiveHospitals={setLiveHospitalsCache}
          />
        );
      }
      return (
        <BookOpScreen
          hospital={h}
          profile={settings.profile}
          existingAppointment={existingAppointment}
          onBack={handleBack}
          onSaveAppointment={handleSaveAppointment}
        />
      );
    }

    if (nestedRoute?.screen === 'create_op') {
      const editAppt = nestedRoute.editId
        ? appointments.find((a) => a.id === nestedRoute.editId)
        : undefined;
      return (
        <CreateOpScreen
          profile={settings.profile}
          liveHospitals={liveHospitalsCache}
          initialHospitalId={nestedRoute.hospitalId}
          selectedHospitalOverride={pendingHospitalOverride}
          scanContext={editAppt ? null : pendingScanContext}
          initialAppointment={editAppt}
          onBack={() => {
            setPendingScanContext(null);
            setPendingHospitalOverride(null);
            navigateTo({ tab: 'my_op', nestedRoute: null });
          }}
          onFindHospitals={openHospitals}
          onSaveAppointment={handleSaveAppointment}
          onPreviewSample={() =>
            navigateTo({
              tab: 'my_op',
              nestedRoute: {
                screen: 'op_ticket',
                appointmentId: SAMPLE_OP_PREVIEW.id,
                isSamplePreview: true,
              },
            })
          }
        />
      );
    }

    if (nestedRoute?.screen === 'op_ticket') {
      const appt = nestedRoute.isSamplePreview
        ? findSampleOpCard(nestedRoute.appointmentId) ?? SAMPLE_OP_PREVIEW
        : appointments.find((a) => a.id === nestedRoute.appointmentId) ??
          findSampleOpCard(nestedRoute.appointmentId);
      if (!appt) {
        return (
          <MyOpScreen
            appointments={appointments}
            onCreateOp={() =>
              navigateTo({ tab: 'my_op', nestedRoute: { screen: 'create_op' } })
            }
            onFindHospitals={openHospitals}
            onOpenTicket={(appointmentId) =>
              navigateTo({
                tab: 'my_op',
                nestedRoute: { screen: 'op_ticket', appointmentId },
              })
            }
            onPreviewSample={(sampleId) =>
              navigateTo({
                tab: 'my_op',
                nestedRoute: {
                  screen: 'op_ticket',
                  appointmentId: sampleId || SAMPLE_OP_PREVIEW.id,
                  isSamplePreview: true,
                },
              })
            }
            onEditAppointment={(a) =>
              navigateTo({
                tab: 'my_op',
                nestedRoute: { screen: 'create_op', editId: a.id },
              })
            }
          />
        );
      }
      return (
        <OpTicketScreen
          appointment={appt}
          onBack={() => navigateTo({ tab: 'my_op', nestedRoute: null })}
          onEdit={(a) =>
            navigateTo({
              tab: 'my_op',
              nestedRoute: { screen: 'create_op', editId: a.id },
            })
          }
          onCreateOwn={() =>
            navigateTo({ tab: 'my_op', nestedRoute: { screen: 'create_op' } })
          }
          onUpdateStatus={handleUpdateAppointmentStatus}
          onDelete={handleDeleteAppointment}
        />
      );
    }

    if (nestedRoute?.screen === 'sos') {
      return (
        <EmergencySosScreen
          onOpenHospitals={openHospitals}
          onOpenSkinCare={() => openSkinCare()}
        />
      );
    }

    if (nestedRoute?.screen === 'skin_care') {
      return (
        <SkinCareGuideScreen
          regionId={nestedRoute.regionId}
          onOpenScan={() =>
            navigateTo({
              tab: 'scan',
              nestedRoute: null,
            })
          }
          onOpenSos={openSos}
        />
      );
    }

    if (nestedRoute?.screen === 'care_guide') {
      return (
        <CareGuideScreen
          initialRegionId={nestedRoute.regionId || 'knee_right'}
          onExploreRegion={(regionId) =>
            navigateTo({
              tab: 'home',
              selectedHomePartId: mapRegionToHomePartId(regionId),
              nestedRoute: null,
            })
          }
          onOpenHospitals={openHospitals}
          onOpenSos={openSos}
          onCreateOp={() =>
            navigateTo({ tab: 'my_op', nestedRoute: { screen: 'create_op' } })
          }
          onTriggerAlert={({ regionName, isUrgent, summary }) => {
            dispatchSmartAlert(
              createSymptomAlert({
                regionName,
                isUrgent,
                summary,
                source: 'care_guide',
              })
            );
          }}
          onAddCalendarEvent={(ev) => {
            setCalendarEvents((prev) => [
              {
                id: `cal_pj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                title: ev.title,
                date: ev.date,
                time: ev.time,
                category: ev.category,
                notes: ev.notes,
                createdAt: new Date().toISOString(),
              },
              ...prev,
            ]);
          }}
        />
      );
    }

    return (
      <>
        {tab === 'home' && (
          <HomeScreen
            strings={strings}
            locale={locale}
            selectedPartId={selectedHomePartId}
            onSelectPart={setSelectedHomePartId}
            onOpenOrgan={openOrganDirect}
            onOpenSystem={openSystemDirect}
            onOpenScan={() =>
              navigateTo({
                tab: 'scan',
                nestedRoute: null,
              })
            }
            onOpenIndex={() =>
              navigateTo({
                tab: 'index',
                nestedRoute: null,
              })
            }
            onOpenSkinCare={() => openSkinCare()}
          />
        )}

        {tab === 'prescription_scan' && (
          <PrescriptionScannerScreen
            onOpenHospitals={openHospitals}
            onAddCalendarReminder={({ title, date, time, notes }) => {
              setCalendarEvents((prev) => [
                {
                  id: `cal_rx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                  title,
                  date,
                  time,
                  notes,
                  category: 'prescription_reminder',
                  userVerifiedPrescription: true,
                  createdAt: new Date().toISOString(),
                },
                ...prev,
              ]);
            }}
            onDocumentError={(title, body) => {
              dispatchSmartAlert({
                id: `doc_err_${Date.now()}`,
                category: 'security',
                title,
                body,
                timeLabel: 'Just now',
                createdAt: new Date().toISOString(),
                read: false,
                dismissed: false,
              });
            }}
          />
        )}

        {tab === 'pharmacy' && (
          <PharmacyScreen
            strings={strings}
            initialSearchQuery={pendingPharmacyQuery}
            onOpenPrescriptionScanner={() =>
              navigateTo({ tab: 'prescription_scan', nestedRoute: null })
            }
            onOpenCareGuide={(regionId) =>
              navigateTo({ nestedRoute: { screen: 'care_guide', regionId } })
            }
            onExploreBodySystem={(regionId) =>
              navigateTo({
                tab: 'home',
                selectedHomePartId: mapRegionToHomePartId(regionId),
                nestedRoute: null,
              })
            }
            onOpenSos={openSos}
          />
        )}

        {tab === 'scan' && (
          <ScanScreen
            strings={strings}
            locale={locale}
            onChangeLanguage={(nextLocale) =>
              setSettings((prev) => ({ ...prev, language: nextLocale }))
            }
            onOpenPrescriptionScanner={() =>
              navigateTo({ tab: 'prescription_scan', nestedRoute: null })
            }
            onViewInPharmacy={(medicineName) => {
              setPendingPharmacyQuery(medicineName);
              navigateTo({ tab: 'pharmacy', nestedRoute: null });
            }}
            onExploreRegion={(regionId) =>
              navigateTo({
                tab: 'home',
                selectedHomePartId: mapRegionToHomePartId(regionId),
                nestedRoute: null,
              })
            }
            onOpenSos={openSos}
            onOpenSkinCare={() => openSkinCare()}
            onFindHospitals={openHospitals}
            onFindHospitalsWithContext={(ctx) => {
              setPendingScanContext(ctx);
              navigateTo({ nestedRoute: { screen: 'hospitals' } });
            }}
            onCreateQuickOp={(ctx) => {
              if (ctx) setPendingScanContext(ctx);
              navigateTo({ tab: 'my_op', nestedRoute: { screen: 'create_op' } });
            }}
            onReportEmergency={(regionName, flagLabel) => {
              dispatchSmartAlert(
                createSymptomAlert({
                  regionName,
                  isUrgent: true,
                  summary: `Reported red flag: ${flagLabel}.`,
                  source: 'scan',
                })
              );
            }}
          />
        )}

        {tab === 'report_scan' && (
          <ReportScannerScreen
            onOpenHospitals={openHospitals}
            onAddCalendarEvent={(ev) => {
              setCalendarEvents((prev) => [
                {
                  id: `cal_rpt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                  title: ev.title,
                  date: ev.date,
                  time: ev.time,
                  category: ev.category,
                  notes: ev.notes,
                  createdAt: new Date().toISOString(),
                },
                ...prev,
              ]);
            }}
            onDocumentError={(title, body) => {
              dispatchSmartAlert({
                id: `rpt_err_${Date.now()}`,
                category: 'security',
                title,
                body,
                timeLabel: 'Just now',
                createdAt: new Date().toISOString(),
                read: false,
                dismissed: false,
              });
            }}
          />
        )}

        {tab === 'index' && (
          <BodyIndexScreen
            onSelectResult={handleSelectSearchResult}
            onOpenLayer={(nextLayer) => {
              const targetSys = mapLayerToSystemId(nextLayer);
              if (targetSys) {
                openSystemDirect(targetSys);
                return;
              }
              if (nextLayer === 'organs') {
                openOrganDirect('heart');
                return;
              }
              returnToHomePreservingScroll();
            }}
          />
        )}

        {tab === 'my_op' && (
          <MyOpScreen
            appointments={appointments}
            onCreateOp={() =>
              navigateTo({ tab: 'my_op', nestedRoute: { screen: 'create_op' } })
            }
            onFindHospitals={openHospitals}
            onOpenTicket={(appointmentId) =>
              navigateTo({
                tab: 'my_op',
                nestedRoute: { screen: 'op_ticket', appointmentId },
              })
            }
            onPreviewSample={(sampleId) =>
              navigateTo({
                tab: 'my_op',
                nestedRoute: {
                  screen: 'op_ticket',
                  appointmentId: sampleId || SAMPLE_OP_PREVIEW.id,
                  isSamplePreview: true,
                },
              })
            }
            onEditAppointment={(a) =>
              navigateTo({
                tab: 'my_op',
                nestedRoute: { screen: 'create_op', editId: a.id },
              })
            }
            onAddCalendarEvent={(ev) => {
              setCalendarEvents((prev) => [
                {
                  id: `cal_op_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                  title: ev.title,
                  date: ev.date,
                  time: ev.time,
                  category: ev.category,
                  notes: ev.notes,
                  createdAt: new Date().toISOString(),
                },
                ...prev,
              ]);
            }}
          />
        )}
      </>
    );
  };

  if (showWelcome) {
    return <WelcomeScreen onGetStarted={handleDismissWelcome} />;
  }

  const pageBgKey = resolvePageBackgroundKey(tab, nestedRoute);

  return (
    <div className="relative min-h-screen text-[#152C37] flex flex-col isolate">
      <PageBackdrop pageKey={pageBgKey} />
      {quotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-50 bg-amber-50 border-b border-amber-300 text-amber-900 px-4 py-2.5 text-center text-xs sm:text-sm font-medium flex flex-wrap items-center justify-center gap-x-2 gap-y-1"
        >
          <span>
            Google Maps quota reached or rate-limited. Check Cloud billing/quota settings or open live hospital search directly in Google Maps.
          </span>
          <a
            href="https://www.google.com/maps/search/?api=1&query=hospitals+near+me"
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-bold"
          >
            Open in Google Maps
          </a>
          <button
            type="button"
            onClick={() => setQuotaExceeded(false)}
            className="ml-1 underline text-amber-800 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {!quotaExceeded && mapsAuthError && (
        <div
          role="alert"
          className="sticky top-0 z-50 bg-amber-50 border-b border-amber-300 text-amber-900 px-4 py-2.5 text-center text-xs sm:text-sm font-medium flex flex-wrap items-center justify-center gap-x-2 gap-y-1"
        >
          <span>
            Google Maps authentication or billing check failed. Verify API key restrictions and enabled APIs (Maps JS &amp; Places New).
          </span>
          <a
            href="https://www.google.com/maps/search/?api=1&query=hospitals+near+me"
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-bold"
          >
            Open in Google Maps
          </a>
          <button
            type="button"
            onClick={() => setMapsAuthError(false)}
            className="ml-1 underline text-amber-800 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <AppHeader
        strings={strings}
        locale={locale}
        onChangeLanguage={(nextLocale) =>
          setSettings((prev) => ({ ...prev, language: nextLocale }))
        }
        canGoBack={canGoBack}
        unreadCount={unreadCount}
        onBack={handleBack}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenCalendar={() => setCalendarOpen(true)}
        onOpenSos={openSos}
        onOpenNotices={() => setNoticesOpen(true)}
        onOpenHospitals={openHospitals}
        onOpenSettings={openSettings}
        onBrandClick={() =>
          navigateTo({
            tab: 'home',
            nestedRoute: null,
          })
        }
      />

      <main className="flex-1 w-full mx-auto max-w-5xl px-3.5 sm:px-5 pt-3.5 pb-24">
        {renderMainContent()}
      </main>

      <OfflineIndicator />

      <BottomNav
        activeTab={tab}
        strings={strings}
        onSelectTab={(nextTab) => {
          if (nextTab === tab && nestedRoute === null) return;
          navigateTo({
            tab: nextTab,
            nestedRoute: null,
          });
        }}
      />

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectResult={handleSelectSearchResult}
        placeholder={strings.searchPlaceholder}
      />

      <HealthCalendarDrawer
        open={calendarOpen}
        events={calendarEvents}
        appointments={appointments}
        onClose={() => setCalendarOpen(false)}
        onAddEvent={(event) => {
          setCalendarEvents((prev) => [
            {
              ...event,
              id: `cal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              createdAt: new Date().toISOString(),
            },
            ...prev,
          ]);
        }}
        onUpdateEvent={(id, patch) => {
          setCalendarEvents((prev) =>
            prev.map((ev) => (ev.id === id ? { ...ev, ...patch } : ev))
          );
        }}
        onDeleteEvent={(id) => {
          setCalendarEvents((prev) => prev.filter((ev) => ev.id !== id));
        }}
        onOpenMyOp={(appointmentId) =>
          navigateTo({
            tab: 'my_op',
            nestedRoute: { screen: 'op_ticket', appointmentId },
          })
        }
      />

      <NoticesDrawer
        open={noticesOpen}
        notices={notices}
        permission={notifPermission}
        quietHoursActive={quietHoursActive}
        pushStatusNote={pushStatusNote}
        onClose={() => setNoticesOpen(false)}
        onMarkAllRead={() =>
          setNotices((prev) => prev.map((n) => ({ ...n, read: true })))
        }
        onMarkRead={(id) =>
          setNotices((prev) =>
            prev.map((n) => (n.id === id ? { ...n, read: true } : n))
          )
        }
        onDismiss={(id) =>
          setNotices((prev) =>
            prev.map((n) => (n.id === id ? { ...n, read: true, dismissed: true } : n))
          )
        }
        onAction={handleNoticeAction}
        onRequestPermission={handleRequestNotifPermission}
        onSendTestNotification={handleSendTestNotification}
      />

      {/* In-app fallback toast banner (ensures alerts are visible even when OS permission is blocked) */}
      {toastAlert && (
        <div
          role={toastAlert.notice.category === 'emergency' ? 'alert' : 'status'}
          className={`fixed bottom-20 left-3 right-3 sm:left-auto sm:right-4 sm:max-w-sm z-50 rounded-2xl shadow-xl border p-3.5 text-left ${
            toastAlert.notice.category === 'emergency'
              ? 'bg-[#991B1B] border-red-400 text-white'
              : 'bg-[#152C37] border-[#008B89]/50 text-white'
          }`}
        >
          <div className="flex items-start gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0 mt-0.5">
              {toastAlert.notice.category === 'emergency' ? (
                <AlertTriangle className="w-4 h-4 text-amber-300" />
              ) : (
                <Bell className="w-4 h-4 text-[#5EEAD4]" />
              )}
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="text-xs font-extrabold leading-snug">{toastAlert.notice.title}</p>
              <p className="text-[11px] text-white/85 leading-snug line-clamp-2">
                {toastAlert.notice.body}
              </p>
              {toastAlert.reason && (
                <p className="text-[10px] text-amber-200/95 leading-snug">
                  {toastAlert.reason}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {toastAlert.notice.category === 'emergency' && (
                  <a
                    href="tel:112"
                    className="px-2.5 py-1 rounded-lg bg-white text-[#991B1B] text-[11px] font-extrabold inline-flex items-center gap-1"
                  >
                    <PhoneCall className="w-3 h-3" />
                    <span>Call 112</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setNoticesOpen(true);
                    setToastAlert(null);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold cursor-pointer"
                >
                  Open Alerts
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setToastAlert(null)}
              aria-label="Dismiss toast"
              className="p-1 text-white/75 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {settings.privacy.appLockEnabled &&
        settings.account.passcodeHash &&
        !sessionUnlocked && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="applock-title"
            className="fixed inset-0 z-50 bg-[#0B1B24]/90 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const hashed = await hashPasscode(lockInput);
                if (hashed === settings.account.passcodeHash) {
                  setSessionUnlocked(true);
                  setLockInput('');
                  setLockError(null);
                } else {
                  setLockError('Incorrect passcode. Try again.');
                }
              }}
              className="w-full max-w-xs rounded-2xl bg-white p-6 space-y-4 shadow-2xl border border-[#D2E8EE] text-center"
            >
              <span className="w-12 h-12 rounded-2xl bg-[#EAF6FB] text-[#008B89] flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </span>
              <div>
                <h2 id="applock-title" className="text-lg font-extrabold text-[#152C37]">
                  AnatoScan AI Locked
                </h2>
                <p className="text-xs text-[#4C6771] mt-1">
                  Enter your local passcode to unlock your saved profile &amp; OP cards.
                </p>
              </div>
              <input
                type="password"
                autoFocus
                value={lockInput}
                onChange={(e) => setLockInput(e.target.value)}
                placeholder="Passcode"
                className="w-full min-h-[46px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 text-center text-sm font-bold text-[#152C37]"
              />
              {lockError && (
                <p className="text-xs font-semibold text-red-600">{lockError}</p>
              )}
              <button
                type="submit"
                className="w-full min-h-[46px] rounded-xl bg-[#008B89] text-white text-sm font-bold hover:bg-[#07585E] cursor-pointer"
              >
                Unlock
              </button>
            </form>
          </div>
        )}
    </div>
  );
}
