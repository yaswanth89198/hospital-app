import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarPlus,
  ExternalLink,
  LocateFixed,
  Navigation,
  Phone,
  RefreshCw,
  Search,
  ShieldAlert,
  Star,
} from 'lucide-react';
import { HOSPITALS_EXTERIOR_BG } from '../anatomy/assetManifest';
import { HospitalPhoto } from '../components/HospitalPhoto';
import { VillageToHospitalAndHelpDesk } from '../components/journey/VillageToHospitalAndHelpDesk';
import {
  buildDirectionsUrl,
  buildGoogleMapsHospitalSearchUrl,
  classifyHospitalOwnership,
  formatDistance,
  formatPlaceSpecialties,
  getOwnershipLabel,
  haversineKm,
  isHumanHospitalPlace,
  sanitizeExternalUrl,
  sanitizePhoneHref,
  type HospitalOwnership,
} from '../services/hospitalsData';
import type {
  HospitalItem,
  LatLngPoint,
  PlacePhotoItem,
  ScanToOpContext,
} from '../services/types';

interface NearbyHospitalsScreenProps {
  distanceUnit?: 'km' | 'mi';
  confirmBeforeDialing?: boolean;
  onBack: () => void;
  onOpenDetail: (hospital: HospitalItem) => void;
  onBookOp: (hospital: HospitalItem) => void;
  onOpenSos: () => void;
  liveHospitalsCache: HospitalItem[];
  onUpdateLiveHospitals: (items: HospitalItem[]) => void;
  mobilityNote?: string;
  scanContext?: ScanToOpContext | null;
}

const DEFAULT_MAP_CENTER: LatLngPoint = { lat: 17.385, lng: 78.4867 };
const RADIUS_OPTIONS = [2000, 5000, 10000, 25000, 50000] as const;
const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

function isQuotaError(err: unknown): boolean {
  const s = String(err ?? '');
  return (
    s.includes('429') ||
    s.includes('RESOURCE_EXHAUSTED') ||
    s.includes('OVER_QUERY_LIMIT') ||
    s.includes('OverQuotaMapError') ||
    s.includes('QUOTA_EXCEEDED')
  );
}

function isAuthOrBillingError(err: unknown): boolean {
  const s = String(err ?? '');
  return (
    s.includes('ApiNotActivated') ||
    s.includes('REQUEST_DENIED') ||
    s.includes('PERMISSION_DENIED') ||
    s.includes('InvalidKey') ||
    s.includes('RefererNotAllowed') ||
    s.includes('BillingNotEnabled') ||
    s.includes('AUTH_DENIED') ||
    s.includes('403')
  );
}

function isRetryableTransientError(err: unknown): boolean {
  if (isQuotaError(err) || isAuthOrBillingError(err)) return false;
  const s = String(err ?? '').toLowerCase();
  return (
    s.includes('network') ||
    s.includes('timeout') ||
    s.includes('unavailable') ||
    s.includes('internal') ||
    s.includes('503') ||
    s.includes('500') ||
    s.includes('fetch')
  );
}

async function runWithTransientRetry<T>(fn: () => Promise<T>, maxRetries = 1): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err) {
      if (attempt >= maxRetries || !isRetryableTransientError(err)) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600));
      attempt += 1;
    }
  }
}

interface SearchRequestState {
  id: number;
  kind: 'nearby' | 'locality';
  center?: LatLngPoint;
  radiusMeters: number;
  query?: string;
  forceRefresh?: boolean;
}

function mapPlacePhotos(photos: google.maps.places.Photo[] | undefined, maxCount = 1): PlacePhotoItem[] {
  if (!photos || photos.length === 0) return [];
  const mapped: PlacePhotoItem[] = [];
  for (const ph of photos.slice(0, maxCount)) {
    try {
      const rawName = (ph as unknown as { name?: string }).name;
      const photoName =
        typeof rawName === 'string' && /^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/.test(rawName)
          ? rawName
          : undefined;
      const url = photoName
        ? `/api/places/photo?name=${encodeURIComponent(photoName)}&maxWidth=800&maxHeight=520`
        : ph.getURI({ maxWidth: 800, maxHeight: 520 });
      if (!url) continue;
      mapped.push({
        url,
        photoName,
        attributions: (ph.authorAttributions || [])
          .filter((a) => Boolean(a.displayName))
          .map((a) => ({
            displayName: a.displayName,
            uri: sanitizeExternalUrl(a.uri),
          })),
      });
    } catch {
      // Skip malformed photo handles
    }
  }
  return mapped;
}

function ownershipBadgeStyle(ownership: HospitalOwnership): string {
  if (ownership === 'government') {
    return 'bg-[#E6F7F0] text-[#065F46] border-[#A7F3D0]';
  }
  if (ownership === 'private') {
    return 'bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE]';
  }
  return 'bg-[#F3F4F6] text-[#4B5563] border-[#E5E7EB]';
}

interface InnerHospitalMapProps {
  defaultCenter: LatLngPoint;
  searchCenter: LatLngPoint | null;
  radiusMeters: number;
  searchRequest: SearchRequestState | null;
  useClientFallback: boolean;
  hospitals: HospitalItem[];
  selectedId: string | null;
  distanceUnit: 'km' | 'mi';
  onMapTapPoint: (pt: LatLngPoint) => void;
  onSelectHospital: (id: string | null) => void;
  onSelectHospitalForOp: (hospital: HospitalItem) => void;
  onFallbackResults: (items: HospitalItem[], centerUsed: LatLngPoint, label: string, excluded: number) => void;
  onFallbackError: (msg: string | null, isSetupError?: boolean) => void;
  onFallbackLoading: (loading: boolean) => void;
}

const InnerHospitalMap: React.FC<InnerHospitalMapProps> = ({
  defaultCenter,
  searchCenter,
  radiusMeters,
  searchRequest,
  useClientFallback,
  hospitals,
  selectedId,
  distanceUnit,
  onMapTapPoint,
  onSelectHospital,
  onSelectHospitalForOp,
  onFallbackResults,
  onFallbackError,
  onFallbackLoading,
}) => {
  const map = useMap();
  const placesLib = useMapsLibrary('places');

  const circleRef = useRef<google.maps.Circle | null>(null);
  const activeReqSeqRef = useRef<number>(0);
  const lastFallbackReqIdRef = useRef<number>(0);
  const onMapTapPointRef = useRef(onMapTapPoint);
  const onResultsRef = useRef(onFallbackResults);
  const onErrorRef = useRef(onFallbackError);
  const onLoadingRef = useRef(onFallbackLoading);

  useEffect(() => {
    onMapTapPointRef.current = onMapTapPoint;
    onResultsRef.current = onFallbackResults;
    onErrorRef.current = onFallbackError;
    onLoadingRef.current = onFallbackLoading;
  });

  // Fit map bounds cleanly whenever server results or search center update
  useEffect(() => {
    if (!map || !searchCenter) return;
    const bounds = new google.maps.LatLngBounds();
    bounds.extend(searchCenter);
    for (const h of hospitals) bounds.extend(h.location);
    if (hospitals.length > 0) {
      map.fitBounds(bounds, 56);
    } else {
      map.panTo(searchCenter);
      map.setZoom(radiusMeters <= 2000 ? 14 : radiusMeters <= 5000 ? 13 : radiusMeters <= 10000 ? 12 : 11);
    }
  }, [map, searchCenter, hospitals, radiusMeters]);

  // Render translucent search-radius circle
  useEffect(() => {
    if (!map) return;
    if (!searchCenter) {
      if (circleRef.current) {
        circleRef.current.setMap(null);
        circleRef.current = null;
      }
      return;
    }

    if (!circleRef.current) {
      circleRef.current = new google.maps.Circle({
        map,
        center: searchCenter,
        radius: radiusMeters,
        strokeColor: '#008B89',
        strokeOpacity: 0.75,
        strokeWeight: 2,
        fillColor: '#008B89',
        fillOpacity: 0.12,
        clickable: false,
      });
    } else {
      circleRef.current.setCenter(searchCenter);
      circleRef.current.setRadius(radiusMeters);
      circleRef.current.setMap(map);
    }

    return () => {
      if (circleRef.current) {
        circleRef.current.setMap(null);
        circleRef.current = null;
      }
    };
  }, [map, searchCenter, radiusMeters]);

  // Client-side multi-query fallback ONLY when /api/hospitals/search returns 503 (no server key)
  useEffect(() => {
    if (!useClientFallback || !placesLib || !searchRequest) return;
    if (lastFallbackReqIdRef.current === searchRequest.id) return;
    lastFallbackReqIdRef.current = searchRequest.id;

    const reqId = searchRequest.id;
    activeReqSeqRef.current = reqId;
    onLoadingRef.current(true);
    onErrorRef.current(null, false);

    const placeFields = [
      'id',
      'displayName',
      'location',
      'formattedAddress',
      'googleMapsURI',
      'nationalPhoneNumber',
      'photos',
      'types',
      'primaryTypeDisplayName',
    ];

    const executeFallback = async () => {
      try {
        let centerPt = searchRequest.center || defaultCenter;
        let labelTown = `${centerPt.lat.toFixed(4)}, ${centerPt.lng.toFixed(4)}`;

        if (searchRequest.kind === 'locality' && searchRequest.query) {
          const { places } = await runWithTransientRetry(() =>
            placesLib.Place.searchByText({
              textQuery: searchRequest.query!,
              fields: ['id', 'displayName', 'location'],
              maxResultCount: 1,
              language: 'en',
              region: 'IN',
            })
          );
          if (activeReqSeqRef.current !== reqId) return;
          const anchor = places?.[0];
          if (!anchor?.location) {
            onResultsRef.current([], centerPt, `No location found for "${searchRequest.query}"`, 0);
            onErrorRef.current(
              `Could not find "${searchRequest.query}". Include town and state name (e.g., Kanigiri, Andhra Pradesh).`,
              false
            );
            return;
          }
          centerPt = { lat: anchor.location.lat(), lng: anchor.location.lng() };
          labelTown = anchor.displayName || searchRequest.query!;
        }

        const safeRadius = Math.min(Math.max(searchRequest.radiusMeters, 1000), 50000);
        const [nearbyRes, govtRes, generalRes] = await Promise.all([
          runWithTransientRetry(() =>
            placesLib.Place.searchNearby({
              fields: placeFields,
              locationRestriction: { center: centerPt, radius: safeRadius },
              includedPrimaryTypes: ['hospital'],
              maxResultCount: 20,
              language: 'en',
            })
          ).catch(() => ({ places: [] as google.maps.places.Place[] })),
          runWithTransientRetry(() =>
            placesLib.Place.searchByText({
              textQuery: `Government Hospital Area Hospital Community Health Centre PHC in ${labelTown}`,
              fields: placeFields,
              locationBias: { center: centerPt, radius: safeRadius },
              maxResultCount: 20,
              language: 'en',
              region: 'IN',
            })
          ).catch(() => ({ places: [] as google.maps.places.Place[] })),
          runWithTransientRetry(() =>
            placesLib.Place.searchByText({
              textQuery: `hospitals emergency in ${labelTown}`,
              fields: placeFields,
              locationBias: { center: centerPt, radius: safeRadius },
              maxResultCount: 20,
              language: 'en',
              region: 'IN',
            })
          ).catch(() => ({ places: [] as google.maps.places.Place[] })),
        ]);
        if (activeReqSeqRef.current !== reqId) return;

        const checkedAt = `Updated ${new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        })}`;

        const maxAllowedKm = Math.max((safeRadius / 1000) * 1.35, safeRadius / 1000 + 2);
        const seenIds = new Set<string>();
        const seenNorm = new Set<string>();
        let excluded = 0;
        const mapped: HospitalItem[] = [];

        for (const p of [
          ...(nearbyRes.places || []),
          ...(govtRes.places || []),
          ...(generalRes.places || []),
        ]) {
          if (!p.id || !p.location || seenIds.has(p.id)) continue;
          const name = (p.displayName || '').trim();
          if (!isHumanHospitalPlace({ name, primaryTypeDisplayName: p.primaryTypeDisplayName, types: p.types })) {
            excluded += 1;
            continue;
          }
          const addr = (p.formattedAddress || 'Address not provided by Google Places').trim();
          const normKey = `${name.toLowerCase().replace(/[^a-z0-9]/g, '')}|${addr.toLowerCase().slice(0, 24).replace(/[^a-z0-9]/g, '')}`;
          if (seenNorm.has(normKey)) continue;

          const loc: LatLngPoint = { lat: p.location.lat(), lng: p.location.lng() };
          const distKm = haversineKm(centerPt, loc);
          if (distKm > maxAllowedKm) continue;

          seenIds.add(p.id);
          seenNorm.add(normKey);

          const phone = p.nationalPhoneNumber || null;
          mapped.push({
            id: p.id,
            name,
            address: addr,
            location: loc,
            phone,
            phoneLabel: phone || 'Phone not listed',
            website: null,
            openNow: null,
            openingHoursText: [],
            rating: null,
            userRatingCount: null,
            googleMapsUri: sanitizeExternalUrl(p.googleMapsURI),
            photos: mapPlacePhotos(p.photos, 1),
            specialties: formatPlaceSpecialties(p.primaryTypeDisplayName, p.types),
            sourceLabel: 'Google Maps Places API (New)',
            lastCheckedLabel: checkedAt,
            straightLineKm: distKm,
            detailsLoaded: false,
          });
        }

        mapped.sort((a, b) => (a.straightLineKm ?? 999) - (b.straightLineKm ?? 999));
        onResultsRef.current(
          mapped,
          centerPt,
          `Hospitals within ${safeRadius / 1000} km of ${labelTown}`,
          excluded
        );
      } catch (err) {
        if (activeReqSeqRef.current !== reqId) return;
        if (isQuotaError(err)) {
          onErrorRef.current(
            'Google Maps quota reached or rate-limited. Wait briefly or open live results directly in Google Maps.',
            true
          );
        } else if (isAuthOrBillingError(err)) {
          onErrorRef.current(
            'Google Places API (New) rejected this request. Verify VITE_GOOGLE_MAPS_API_KEY, enabled APIs, billing, and domain restrictions.',
            true
          );
        } else {
          onErrorRef.current(
            'Temporary error fetching live hospitals from Google Places. You can retry or open Google Maps directly.',
            true
          );
        }
      } finally {
        if (activeReqSeqRef.current === reqId) {
          onLoadingRef.current(false);
        }
      }
    };

    void executeFallback();
  }, [useClientFallback, placesLib, searchRequest, defaultCenter]);

  const activeHospital = hospitals.find((h) => h.id === selectedId) ?? null;

  return (
    <GoogleMap
      defaultCenter={defaultCenter}
      defaultZoom={12}
      mapId="DEMO_MAP_ID"
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      gestureHandling="greedy"
      streetViewControl={false}
      mapTypeControl={false}
      clickableIcons={false}
      onClick={(ev) => {
        const pt = ev.detail?.latLng;
        if (!pt) return;
        onMapTapPointRef.current({ lat: pt.lat, lng: pt.lng });
      }}
      className="w-full h-full"
    >
      {searchCenter && (
        <AdvancedMarker position={searchCenter} title="Selected search point">
          <Pin background="#07585E" borderColor="#FFFFFF" glyphColor="#FFFFFF" />
        </AdvancedMarker>
      )}

      {hospitals.map((h) => {
        const ownership = classifyHospitalOwnership(h.name);
        const pinColor =
          selectedId === h.id
            ? '#DC2626'
            : ownership === 'government'
            ? '#059669'
            : '#008B89';
        return (
          <AdvancedMarker
            key={h.id}
            position={h.location}
            title={h.name}
            onClick={() => onSelectHospital(h.id)}
          >
            <Pin background={pinColor} borderColor="#FFFFFF" glyphColor="#FFFFFF" />
          </AdvancedMarker>
        );
      })}

      {activeHospital && (
        <InfoWindow
          position={activeHospital.location}
          onCloseClick={() => onSelectHospital(null)}
        >
          <div className="p-1 max-w-[235px] text-[#152C37] space-y-1.5">
            <div>
              <div className="text-xs font-bold leading-snug">{activeHospital.name}</div>
              <div className="text-[10.5px] font-semibold text-[#07585E] mt-0.5">
                {getOwnershipLabel(classifyHospitalOwnership(activeHospital.name))}
              </div>
              <div className="text-[11px] text-[#4C6771] mt-0.5 leading-snug">
                {activeHospital.address}
              </div>
              {activeHospital.straightLineKm !== null && (
                <div className="text-[11px] font-semibold text-[#008B89] mt-0.5">
                  {formatDistance(activeHospital.straightLineKm, distanceUnit)} straight-line
                </div>
              )}
            </div>
            <div className="flex items-center gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => onSelectHospitalForOp(activeHospital)}
                className="flex-1 min-h-[32px] px-2.5 rounded-lg bg-[#008B89] hover:bg-[#07585E] text-white text-[11px] font-bold cursor-pointer"
              >
                Select Hospital
              </button>
              <a
                href={activeHospital.googleMapsUri || buildDirectionsUrl(activeHospital.location, activeHospital.name, activeHospital.id)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[32px] px-2.5 rounded-lg bg-[#EAF6FB] text-[#07585E] text-[11px] font-bold inline-flex items-center justify-center"
              >
                Directions
              </a>
            </div>
          </div>
        </InfoWindow>
      )}
    </GoogleMap>
  );
};

export const NearbyHospitalsScreen: React.FC<NearbyHospitalsScreenProps> = ({
  distanceUnit = 'km',
  confirmBeforeDialing = true,
  onBack,
  onOpenDetail,
  onBookOp,
  onOpenSos,
  liveHospitalsCache,
  onUpdateLiveHospitals,
  mobilityNote,
  scanContext,
}) => {
  const reqSeqRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const [initialMapCenter] = useState<LatLngPoint>(
    () => liveHospitalsCache[0]?.location || DEFAULT_MAP_CENTER
  );
  const [searchInput, setSearchInput] = useState('');
  const [radiusMeters, setRadiusMeters] = useState<number>(10000);
  const [searchCenter, setSearchCenter] = useState<LatLngPoint | null>(null);
  const [activeTownQuery, setActiveTownQuery] = useState<string>('');
  const [searchRequest, setSearchRequest] = useState<SearchRequestState | null>(null);
  const [useClientFallback, setUseClientFallback] = useState(false);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [statusLabel, setStatusLabel] = useState<string>(
    'Search any town & state (e.g., Kanigiri, Andhra Pradesh), tap the map, or use GPS.'
  );
  const [excludedCount, setExcludedCount] = useState<number>(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSetupError, setIsSetupError] = useState(false);
  const [callConfirm, setCallConfirm] = useState<HospitalItem | null>(null);
  const [ownershipFilter, setOwnershipFilter] = useState<'all' | 'government' | 'private' | 'unclassified'>('all');
  const [photoRefreshTick, setPhotoRefreshTick] = useState(0);

  // Filter out any stale non-human items that might exist in cache from earlier builds
  const sanitizedHospitals = useMemo(
    () =>
      liveHospitalsCache.filter((h) =>
        isHumanHospitalPlace({ name: h.name, types: h.specialties })
      ),
    [liveHospitalsCache]
  );

  const counts = useMemo(() => {
    let government = 0;
    let privateCount = 0;
    let unclassified = 0;
    for (const h of sanitizedHospitals) {
      const o = classifyHospitalOwnership(h.name);
      if (o === 'government') government += 1;
      else if (o === 'private') privateCount += 1;
      else unclassified += 1;
    }
    return { all: sanitizedHospitals.length, government, private: privateCount, unclassified };
  }, [sanitizedHospitals]);

  const filteredHospitals = useMemo(
    () =>
      ownershipFilter === 'all'
        ? sanitizedHospitals
        : sanitizedHospitals.filter((h) => classifyHospitalOwnership(h.name) === ownershipFilter),
    [sanitizedHospitals, ownershipFilter]
  );

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const externalMapsFallbackUrl = buildGoogleMapsHospitalSearchUrl({
    query: searchInput || activeTownQuery,
    center: searchCenter,
    radiusMeters,
  });

  const executeServerSearch = useCallback(
    async (opts: {
      query?: string;
      center?: LatLngPoint;
      radius: number;
      forceRefresh?: boolean;
    }) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      reqSeqRef.current += 1;
      const mySeq = reqSeqRef.current;

      setLoading(true);
      setErrorMsg(null);
      setIsSetupError(false);
      setSelectedId(null);
      setUseClientFallback(false);

      const params = new URLSearchParams({ radius: String(opts.radius) });
      if (opts.center) {
        params.set('lat', String(opts.center.lat));
        params.set('lng', String(opts.center.lng));
      }
      if (opts.query) {
        params.set('query', opts.query.trim());
      }
      if (opts.forceRefresh) {
        params.set('refresh', '1');
      }

      let delegatedToFallback = false;
      try {
        const resp = await fetch(`/api/hospitals/search?${params.toString()}`, {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (mySeq !== reqSeqRef.current) return;

        const data = (await resp.json().catch(() => ({}))) as {
          error?: string;
          code?: string;
          center?: LatLngPoint;
          label?: string;
          excludedNonHumanCount?: number;
          hospitals?: HospitalItem[];
        };

        if (resp.status === 503 && data.code === 'NO_SERVER_KEY' && MAPS_API_KEY) {
          // Server key absent; delegate to browser Places API (New) multi-query fallback
          delegatedToFallback = true;
          setUseClientFallback(true);
          setSearchRequest({
            id: mySeq,
            kind: opts.query && !opts.center ? 'locality' : 'nearby',
            center: opts.center,
            query: opts.query,
            radiusMeters: opts.radius,
            forceRefresh: opts.forceRefresh,
          });
          return;
        }

        if (!resp.ok) {
          setErrorMsg(data.error || 'Unable to fetch live hospitals from Google Places right now.');
          setIsSetupError(resp.status === 403 || resp.status === 429 || resp.status === 503);
          if (resp.status === 403 || resp.status === 429 || resp.status === 503) {
            onUpdateLiveHospitals([]);
          }
          setLoading(false);
          return;
        }

        const safeList = (data.hospitals || []).filter((h) =>
          isHumanHospitalPlace({ name: h.name, types: h.specialties })
        );
        if (data.center) setSearchCenter(data.center);
        setExcludedCount(data.excludedNonHumanCount || 0);
        setStatusLabel(data.label || `Found ${safeList.length} human hospitals`);
        onUpdateLiveHospitals(safeList);
        if (opts.forceRefresh) {
          setPhotoRefreshTick((t) => t + 1);
        }
        if (safeList.length === 0) {
          setErrorMsg('No human hospitals were returned inside this radius. Try expanding the search radius.');
          setIsSetupError(false);
        }
      } catch (err) {
        if ((err as { name?: string }).name === 'AbortError' || mySeq !== reqSeqRef.current) return;
        setErrorMsg('Network error contacting live hospital search. Please retry or open Google Maps.');
        setIsSetupError(true);
      } finally {
        if (mySeq === reqSeqRef.current && !delegatedToFallback) {
          setLoading(false);
        }
      }
    },
    [onUpdateLiveHospitals]
  );

  const handleMapTapPoint = useCallback(
    (pt: LatLngPoint) => {
      setGeoStatus(null);
      setActiveTownQuery('');
      setSearchCenter(pt);
      void executeServerSearch({ center: pt, radius: radiusMeters });
    },
    [radiusMeters, executeServerSearch]
  );

  const handleUseLocation = () => {
    setGeoStatus(null);
    setErrorMsg(null);
    if (!navigator.geolocation) {
      setGeoStatus('Location services are unavailable in this browser. Tap the map or search a town.');
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const pt = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setActiveTownQuery('');
        setSearchCenter(pt);
        void executeServerSearch({ center: pt, radius: radiusMeters });
      },
      (err) => {
        setLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoStatus('Location permission declined. Tap any point on the map or search a town instead.');
        } else {
          setGeoStatus('Unable to read GPS location right now. Tap the map or search a town.');
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) return;
    setGeoStatus(null);
    setActiveTownQuery(q);
    void executeServerSearch({ query: q, radius: radiusMeters });
  };

  const handleRadiusChange = (nextRadius: number) => {
    setRadiusMeters(nextRadius);
    if (activeTownQuery) {
      void executeServerSearch({ query: activeTownQuery, radius: nextRadius });
    } else if (searchCenter) {
      void executeServerSearch({ center: searchCenter, radius: nextRadius });
    } else if (searchInput.trim()) {
      setActiveTownQuery(searchInput.trim());
      void executeServerSearch({ query: searchInput.trim(), radius: nextRadius });
    }
  };

  const handleRefresh = () => {
    setPhotoRefreshTick((t) => t + 1);
    if (activeTownQuery) {
      void executeServerSearch({ query: activeTownQuery, radius: radiusMeters, forceRefresh: true });
    } else if (searchCenter) {
      void executeServerSearch({ center: searchCenter, radius: radiusMeters, forceRefresh: true });
    } else if (searchInput.trim()) {
      const q = searchInput.trim();
      setActiveTownQuery(q);
      void executeServerSearch({ query: q, radius: radiusMeters, forceRefresh: true });
    }
  };

  const handleExpandRadiusFromEmpty = () => {
    const idx = RADIUS_OPTIONS.indexOf(radiusMeters as (typeof RADIUS_OPTIONS)[number]);
    const next = idx >= 0 && idx < RADIUS_OPTIONS.length - 1 ? RADIUS_OPTIONS[idx + 1] : 50000;
    handleRadiusChange(next);
  };

  const handleFallbackResults = useCallback(
    (items: HospitalItem[], centerUsed: LatLngPoint, label: string, excluded: number) => {
      setSearchCenter(centerUsed);
      onUpdateLiveHospitals(items);
      setExcludedCount(excluded);
      setStatusLabel(label);
      if (items.length === 0) {
        setErrorMsg('No human hospitals were returned inside this radius. Try expanding the radius.');
        setIsSetupError(false);
      }
    },
    [onUpdateLiveHospitals]
  );

  const handleFallbackError = useCallback(
    (msg: string | null, setupFlag = false) => {
      setErrorMsg(msg);
      setIsSetupError(setupFlag);
      if (msg && setupFlag) onUpdateLiveHospitals([]);
    },
    [onUpdateLiveHospitals]
  );

  return (
    <div
      className="rounded-3xl p-3 sm:p-5 space-y-3.5 border border-[#D2E8EE]"
      style={{
        backgroundImage: `linear-gradient(180deg, rgba(255,255,255,0.86) 0%, rgba(246,250,252,0.88) 45%, rgba(242,248,250,0.92) 100%), url(${HOSPITALS_EXTERIOR_BG})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 min-h-[42px] px-3 -ml-1 rounded-xl bg-white/90 border border-[#D2E8EE] text-sm font-semibold text-[#07585E] hover:bg-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-3 rounded-xl bg-white/95 border border-[#D2E8EE] text-[#07585E] text-xs font-bold hover:bg-[#DFF3F2] cursor-pointer disabled:opacity-60"
            aria-label="Refresh hospitals and retry failed photos"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={onOpenSos}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-xl bg-[#DC2626] text-white text-xs font-bold hover:bg-[#B91C1C] transition-colors cursor-pointer whitespace-nowrap"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>Emergency SOS</span>
          </button>
        </div>
      </div>

      <div className="bg-white/90 backdrop-blur-xs rounded-2xl border border-[#D2E8EE] p-4 space-y-3">
        <div>
          <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight text-[#152C37]">
            Nearby Hospitals
          </h1>
          <p className="text-xs sm:text-sm text-[#4C6771] mt-0.5">
            Live Google Maps Places API (New) lookup — human hospitals only (veterinary &amp; animal clinics excluded). For emergencies, call <strong>112</strong> directly.
          </p>
        </div>

        {scanContext && (
          <div className="rounded-xl bg-[#EAF6FB] border border-[#008B89]/30 p-3 text-xs text-[#152C37] flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-extrabold text-[#07585E]">
                Linked from Body Scan · {scanContext.regionName}
              </div>
              <p className="text-[11px] text-[#4C6771] mt-0.5">
                Tap <strong>Select Hospital</strong> on any map marker or card to open a prefilled <strong>My OP Draft</strong> ({scanContext.scanSummaryRef}).
              </p>
            </div>
          </div>
        )}

        {/* Locality Search + GPS */}
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#008B89] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search town & state (e.g., Kanigiri, Andhra Pradesh)…"
              aria-label="Search hospitals by town, locality, or city"
              className="w-full min-h-[46px] pl-10 pr-3 rounded-xl bg-white border border-[#D2E8EE] text-sm text-[#152C37] focus:outline-none focus:ring-2 focus:ring-[#008B89]"
            />
          </div>
          <button
            type="submit"
            className="min-h-[46px] px-4 rounded-xl bg-[#008B89] text-white text-sm font-bold hover:bg-[#07585E] cursor-pointer whitespace-nowrap"
          >
            Search
          </button>
          <button
            type="button"
            onClick={handleUseLocation}
            className="min-h-[46px] px-4 rounded-xl bg-white border border-[#008B89]/40 text-[#07585E] text-sm font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#DFF3F2] cursor-pointer whitespace-nowrap"
          >
            <LocateFixed className="w-4 h-4" />
            <span>Use my location</span>
          </button>
        </form>

        {/* Radius options: 2, 5, 10, 25, 50 km */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4C6771]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-[#152C37]">Radius:</span>
            {RADIUS_OPTIONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => handleRadiusChange(r)}
                className={`min-h-[34px] px-2.5 rounded-lg font-semibold border cursor-pointer transition ${
                  radiusMeters === r
                    ? 'bg-[#008B89] border-[#008B89] text-white'
                    : 'bg-white border-[#D2E8EE] text-[#152C37] hover:bg-[#DFF3F2]'
                }`}
              >
                {r / 1000} km
              </button>
            ))}
          </div>

          <span className="text-[11px] font-medium text-[#4C6771]">
            {statusLabel}
            {excludedCount > 0 ? ` · ${excludedCount} non-human filtered` : ''}
          </span>
        </div>
      </div>

      {geoStatus && (
        <div className="rounded-xl bg-[#FEF3C7] border border-[#F59E0B]/40 px-3.5 py-2.5 text-xs text-[#78350F] flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{geoStatus}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl bg-[#FEF3C7] border border-[#F59E0B]/40 px-3.5 py-3 text-xs text-[#78350F] space-y-2"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">{errorMsg}</p>
              {isSetupError && (
                <p className="text-[11px] leading-relaxed">
                  Setup note: verify Google Maps &amp; Places API (New) key configuration, enabled APIs, billing, and referrer restrictions. No fabricated hospitals are shown.
                </p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-[#78350F] text-white text-xs font-bold hover:bg-[#451A03] cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry live search</span>
            </button>
            <a
              href={externalMapsFallbackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg bg-white border border-[#78350F]/30 text-[#78350F] text-xs font-bold hover:bg-[#FFFBEB]"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open in Google Maps</span>
            </a>
          </div>
        </div>
      )}

      {/* Live Google Maps Viewport */}
      <div className="relative h-[280px] sm:h-[340px] w-full rounded-2xl overflow-hidden border border-[#D2E8EE] shadow-xs bg-[#E5F2F7]">
        {MAPS_API_KEY ? (
          <APIProvider apiKey={MAPS_API_KEY} language="en" region="IN">
            <InnerHospitalMap
              defaultCenter={initialMapCenter}
              searchCenter={searchCenter}
              radiusMeters={radiusMeters}
              searchRequest={searchRequest}
              useClientFallback={useClientFallback}
              hospitals={filteredHospitals}
              selectedId={selectedId}
              distanceUnit={distanceUnit}
              onMapTapPoint={handleMapTapPoint}
              onSelectHospital={setSelectedId}
              onSelectHospitalForOp={onBookOp}
              onFallbackResults={handleFallbackResults}
              onFallbackError={handleFallbackError}
              onFallbackLoading={setLoading}
            />
          </APIProvider>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-3 bg-white">
            <AlertTriangle className="w-8 h-8 text-amber-600" />
            <h2 className="text-base font-bold text-[#152C37]">
              Google Maps display key not configured
            </h2>
            <p className="text-xs text-[#4C6771] max-w-md leading-relaxed">
              The interactive map requires <code>VITE_GOOGLE_MAPS_API_KEY</code>. Server-side search can still query Google Places when a server key is configured.
            </p>
            <a
              href={externalMapsFallbackUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 min-h-[42px] px-4 rounded-xl bg-[#008B89] text-white text-xs font-bold hover:bg-[#07585E]"
            >
              <Navigation className="w-4 h-4" />
              <span>Open in Google Maps</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        {MAPS_API_KEY && !loading && (
          <div className="absolute bottom-3 left-3 z-10 px-2.5 py-1 rounded-lg bg-[#152C37]/85 text-white text-[11px] font-medium pointer-events-none">
            Tap anywhere on map to search nearby hospitals
          </div>
        )}

        {loading && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 rounded-xl bg-white/95 border border-[#D2E8EE] shadow-sm text-xs font-semibold text-[#07585E] inline-flex items-center gap-2">
            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            <span>Searching live Google Places…</span>
          </div>
        )}
      </div>

      {/* Ownership Filters with accurate counts: All | Government | Private | Ownership unverified */}
      {sanitizedHospitals.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white/90 rounded-2xl border border-[#D2E8EE] px-3 py-2.5">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter hospitals by ownership">
            {(
              [
                { id: 'all', label: `All (${counts.all})` },
                { id: 'government', label: `Government (${counts.government})` },
                { id: 'private', label: `Private (${counts.private})` },
                { id: 'unclassified', label: `Ownership unverified (${counts.unclassified})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={ownershipFilter === opt.id}
                onClick={() => setOwnershipFilter(opt.id)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-bold cursor-pointer border transition ${
                  ownershipFilter === opt.id
                    ? 'bg-[#008B89] border-[#008B89] text-white'
                    : 'bg-white border-[#D2E8EE] text-[#4C6771] hover:text-[#152C37]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <span className="text-[10.5px] text-[#4C6771]">
            Ownership inferred from Google Places name; confirm directly.
          </span>
        </div>
      )}

      {/* Hospital Cards: Left = real photo | Right = details & Call / Direct actions */}
      <div className="space-y-3">
        {sanitizedHospitals.length === 0 && !loading ? (
          <div className="rounded-2xl bg-white/95 border border-[#D2E8EE] p-6 text-center text-sm text-[#4C6771]">
            <p className="font-bold text-[#152C37]">No live hospital results shown</p>
            <p className="text-xs mt-1 max-w-md mx-auto">
              Search any town and state (for example <strong>Kanigiri, Andhra Pradesh</strong>), tap the map, or use <strong>Use my location</strong>.
            </p>
          </div>
        ) : ownershipFilter === 'government' && filteredHospitals.length === 0 && !loading ? (
          <div className="rounded-2xl bg-white/95 border border-[#D2E8EE] p-6 text-center space-y-2.5">
            <p className="text-sm font-bold text-[#152C37]">
              No government hospitals found in the current search results.
            </p>
            <p className="text-xs text-[#4C6771] max-w-md mx-auto">
              Some government hospitals may be listed under local names or outside the {radiusMeters / 1000} km radius. Expanding the radius can return additional facilities.
            </p>
            {radiusMeters < 50000 && (
              <button
                type="button"
                onClick={handleExpandRadiusFromEmpty}
                className="min-h-[38px] px-4 rounded-xl bg-[#008B89] text-white text-xs font-bold hover:bg-[#07585E] cursor-pointer"
              >
                Expand search radius
              </button>
            )}
          </div>
        ) : filteredHospitals.length === 0 && !loading ? (
          <div className="rounded-2xl bg-white/95 border border-[#D2E8EE] p-5 text-center text-xs text-[#4C6771]">
            No facilities match the selected filter. Switch to <strong>All ({counts.all})</strong> to view all results.
          </div>
        ) : (
          filteredHospitals.map((h) => {
            const isSelected = selectedId === h.id;
            const photo = h.photos[0];
            const distText = formatDistance(h.straightLineKm, distanceUnit);
            const telHref = sanitizePhoneHref(h.phone);
            const directionsHref = h.googleMapsUri || buildDirectionsUrl(h.location, h.name, h.id);
            const ownership = classifyHospitalOwnership(h.name);

            return (
              <article
                key={h.id}
                className={`rounded-2xl bg-white border shadow-xs overflow-hidden transition ${
                  isSelected ? 'border-[#008B89] ring-1 ring-[#008B89]/25' : 'border-[#D2E8EE]'
                }`}
              >
                <div className="flex flex-col sm:flex-row">
                  {/* LEFT: Real Google Place Photo with independent Retry Photo, attribution & Google Maps fallback */}
                  <HospitalPhoto
                    placeId={h.id}
                    hospitalName={h.name}
                    photo={photo}
                    googleMapsUrl={directionsHref}
                    refreshTick={photoRefreshTick}
                    className="sm:w-48 shrink-0 border-b sm:border-b-0 sm:border-r border-[#EEF5F8]"
                    imgClassName="w-full h-40 sm:h-full object-cover"
                  />

                  {/* RIGHT: Name, ownership classification, address, distance + type, phone, source/updated, Call & Direct */}
                  <div className="flex-1 p-4 space-y-2.5 min-w-0">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[10.5px] font-bold ${ownershipBadgeStyle(ownership)}`}
                        >
                          {getOwnershipLabel(ownership)}
                        </span>
                        {h.rating !== null && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#152C37]">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                            <span>{h.rating.toFixed(1)}</span>
                            {h.userRatingCount !== null && (
                              <span className="text-[#4C6771] font-normal">
                                ({h.userRatingCount})
                              </span>
                            )}
                          </span>
                        )}
                      </div>

                      <h2 className="text-base font-extrabold text-[#152C37] leading-snug">
                        <button
                          type="button"
                          onClick={() => onOpenDetail(h)}
                          className="text-left hover:text-[#008B89] transition-colors cursor-pointer"
                        >
                          {h.name}
                        </button>
                      </h2>

                      <p className="text-xs text-[#4C6771] leading-relaxed">{h.address}</p>

                      <div className="text-xs text-[#4C6771] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        {distText && (
                          <span className="font-semibold text-[#07585E] tabular-nums">
                            {distText} (straight-line)
                          </span>
                        )}
                        {distText && <span aria-hidden="true">·</span>}
                        <span className={h.phone ? 'text-[#152C37] font-semibold' : ''}>
                          {h.phone ? h.phone : 'Phone not listed'}
                        </span>
                      </div>

                      <p className="text-[10.5px] text-[#6B858F]">
                        {h.sourceLabel} · {h.lastCheckedLabel}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onBookOp(h)}
                        className="min-h-[42px] px-3 rounded-xl bg-[#008B89] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 hover:bg-[#07585E] cursor-pointer"
                      >
                        <CalendarPlus className="w-4 h-4" />
                        <span>Select Hospital</span>
                      </button>

                      <a
                        href={directionsHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[42px] px-3 rounded-xl bg-[#EAF6FB] border border-[#BFE4E2] text-[#07585E] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#DFF3F2]"
                      >
                        <Navigation className="w-4 h-4" />
                        <span>Directions</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>

                      {telHref ? (
                        confirmBeforeDialing ? (
                          <button
                            type="button"
                            onClick={() => setCallConfirm(h)}
                            className="min-h-[42px] px-3 rounded-xl bg-white border border-[#D2E8EE] text-[#152C37] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#F3FAFD] cursor-pointer"
                          >
                            <Phone className="w-4 h-4 text-[#008B89]" />
                            <span>Call</span>
                          </button>
                        ) : (
                          <a
                            href={telHref}
                            className="min-h-[42px] px-3 rounded-xl bg-white border border-[#D2E8EE] text-[#152C37] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#F3FAFD]"
                          >
                            <Phone className="w-4 h-4 text-[#008B89]" />
                            <span>Call</span>
                          </a>
                        )
                      ) : (
                        <button
                          type="button"
                          disabled
                          className="min-h-[42px] px-3 rounded-xl bg-[#F1F5F7] text-[#8FA1A8] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-not-allowed"
                        >
                          <Phone className="w-4 h-4" />
                          <span>No phone</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Village-to-Hospital Visit Planner & Honest Hospital Help Desk */}
      <VillageToHospitalAndHelpDesk
        hospitals={sanitizedHospitals}
        mobilityNote={mobilityNote}
      />

      {/* Optional call confirmation dialog */}
      {callConfirm && callConfirm.phone && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="call-dialog-title"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl border border-[#D2E8EE] space-y-3">
            <h3 id="call-dialog-title" className="text-base font-bold text-[#152C37]">
              Open phone dialer?
            </h3>
            <p className="text-xs text-[#4C6771] leading-relaxed">
              This calls <strong className="text-[#152C37]">{callConfirm.name}</strong>’s Google-listed
              phone number ({callConfirm.phone}). For emergencies in India, dial <strong>112</strong>.
            </p>
            <a
              href={sanitizePhoneHref(callConfirm.phone) || undefined}
              onClick={() => setCallConfirm(null)}
              className="w-full min-h-[44px] rounded-xl bg-[#008B89] text-white text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#07585E]"
            >
              <Phone className="w-4 h-4" />
              <span>Call {callConfirm.phone}</span>
            </a>
            <button
              type="button"
              onClick={() => setCallConfirm(null)}
              className="w-full min-h-[42px] rounded-xl bg-[#EAF6FB] text-[#152C37] text-sm font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
