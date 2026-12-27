import React, { useEffect, useRef, useState } from 'react';
import { APIProvider, useMapsLibrary } from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarPlus,
  ExternalLink,
  Globe,
  Navigation,
  Phone,
  ShieldAlert,
  Star,
} from 'lucide-react';
import {
  buildDirectionsUrl,
  formatDistance,
  formatPlaceSpecialties,
  sanitizeExternalUrl,
  sanitizePhoneHref,
} from '../services/hospitalsData';
import { HospitalPhoto } from '../components/HospitalPhoto';
import type { HospitalItem, PlacePhotoItem } from '../services/types';

interface HospitalDetailScreenProps {
  hospital: HospitalItem;
  distanceUnit?: 'km' | 'mi';
  onBack: () => void;
  onBookOp: (hospital: HospitalItem) => void;
  onUpdateHospital: (updated: HospitalItem) => void;
  onOpenSos: () => void;
}

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

const PlaceDetailsFetcher: React.FC<{
  hospital: HospitalItem;
  onUpdate: (h: HospitalItem) => void;
  onError: (msg: string) => void;
}> = ({ hospital, onUpdate, onError }) => {
  const placesLib = useMapsLibrary('places');
  const fetchedRef = useRef<string>('');
  const onUpdateRef = useRef(onUpdate);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onUpdateRef.current = onUpdate;
    onErrorRef.current = onError;
  });

  useEffect(() => {
    if (!placesLib || hospital.detailsLoaded) return;
    if (fetchedRef.current === hospital.id) return;
    fetchedRef.current = hospital.id;

    let cancelled = false;
    const place = new placesLib.Place({ id: hospital.id });
    place
      .fetchFields({
        fields: [
          'displayName',
          'formattedAddress',
          'nationalPhoneNumber',
          'internationalPhoneNumber',
          'websiteURI',
          'regularOpeningHours',
          'rating',
          'userRatingCount',
          'googleMapsURI',
          'photos',
          'types',
          'primaryTypeDisplayName',
        ],
      })
      .then(({ place: p }) => {
        if (cancelled) return;
        const phone = p.internationalPhoneNumber || p.nationalPhoneNumber || hospital.phone || null;
        const photos: PlacePhotoItem[] = (p.photos || []).slice(0, 6).flatMap((ph) => {
          try {
            const rawName = (ph as unknown as { name?: string }).name;
            const photoName =
              typeof rawName === 'string' && /^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/.test(rawName)
                ? rawName
                : undefined;
            const url = photoName
              ? `/api/places/photo?name=${encodeURIComponent(photoName)}&maxWidth=800&maxHeight=520`
              : ph.getURI({ maxWidth: 800, maxHeight: 520 });
            if (!url) return [];
            return [
              {
                url,
                photoName,
                attributions: (ph.authorAttributions || [])
                  .filter((a) => Boolean(a.displayName))
                  .map((a) => ({
                    displayName: a.displayName,
                    uri: sanitizeExternalUrl(a.uri),
                  })),
              },
            ];
          } catch {
            return [];
          }
        });

        onUpdateRef.current({
          ...hospital,
          name: p.displayName || hospital.name,
          address: p.formattedAddress || hospital.address,
          phone,
          phoneLabel: phone ? phone : 'Phone not listed',
          website: sanitizeExternalUrl(p.websiteURI) || hospital.website,
          openingHoursText: p.regularOpeningHours?.weekdayDescriptions || [],
          rating: typeof p.rating === 'number' ? p.rating : hospital.rating,
          userRatingCount:
            typeof p.userRatingCount === 'number'
              ? p.userRatingCount
              : hospital.userRatingCount,
          googleMapsUri: sanitizeExternalUrl(p.googleMapsURI) || hospital.googleMapsUri,
          photos: photos.length > 0 ? photos : hospital.photos,
          specialties: (() => {
            const next = formatPlaceSpecialties(p.primaryTypeDisplayName, p.types);
            return next.length > 0 ? next : hospital.specialties;
          })(),
          lastCheckedLabel: `Updated ${new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}`,
          detailsLoaded: true,
        });
      })
      .catch((err) => {
        if (cancelled) return;
        const s = String(err ?? '');
        if (s.includes('429') || s.includes('RESOURCE_EXHAUSTED') || s.includes('OVER_QUERY_LIMIT')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
          onErrorRef.current(
            'Google Maps quota reached or rate-limited. Showing previously loaded hospital fields.'
          );
        } else if (
          s.includes('ApiNotActivated') ||
          s.includes('REQUEST_DENIED') ||
          s.includes('PERMISSION_DENIED') ||
          s.includes('InvalidKey') ||
          s.includes('403')
        ) {
          window.dispatchEvent(new CustomEvent('gmp-auth-error'));
          onErrorRef.current(
            'Google Places API (New) denied Place Details access. Check key restrictions and billing.'
          );
        } else {
          onErrorRef.current(
            'Unable to refresh full Place Details right now. Showing last fetched Google Places fields.'
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, hospital]);

  return null;
};

export const HospitalDetailScreen: React.FC<HospitalDetailScreenProps> = ({
  hospital,
  distanceUnit = 'km',
  onBack,
  onBookOp,
  onUpdateHospital,
  onOpenSos,
}) => {
  const [confirmCall, setConfirmCall] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const distText = formatDistance(hospital.straightLineKm, distanceUnit);
  const telHref = sanitizePhoneHref(hospital.phone);
  const directionsHref =
    hospital.googleMapsUri || buildDirectionsUrl(hospital.location, hospital.name, hospital.id);

  return (
    <div className="space-y-4">
      {MAPS_API_KEY && !hospital.detailsLoaded && (
        <APIProvider apiKey={MAPS_API_KEY} language="en" region="IN">
          <PlaceDetailsFetcher
            hospital={hospital}
            onUpdate={onUpdateHospital}
            onError={setDetailsError}
          />
        </APIProvider>
      )}

      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-3 -ml-2 rounded-xl text-sm font-semibold text-[#07585E] hover:bg-white/80 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to hospitals</span>
        </button>

        <button
          type="button"
          onClick={onOpenSos}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-3 rounded-xl bg-[#DC2626] text-white text-xs font-bold cursor-pointer"
        >
          <ShieldAlert className="w-4 h-4" />
          <span>SOS 112</span>
        </button>
      </div>

      {detailsError && (
        <div className="rounded-xl bg-[#FEF3C7] border border-[#F59E0B]/40 px-3.5 py-2.5 text-xs text-[#78350F] flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{detailsError}</span>
        </div>
      )}

      <div className="rounded-2xl bg-white border border-[#D2E8EE] shadow-xs overflow-hidden">
        {/* Real Place Photos Gallery with server proxy, retry & required Google attribution */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar p-3 bg-[#F3FAFD] border-b border-[#EEF5F8]">
          {hospital.photos.length > 0 ? (
            hospital.photos.map((photo, idx) => (
              <HospitalPhoto
                key={`${photo.photoName || photo.url}_${idx}`}
                placeId={hospital.id}
                hospitalName={`${hospital.name} (${idx + 1})`}
                photo={photo}
                googleMapsUrl={directionsHref}
                className="shrink-0 w-72 sm:w-80 rounded-xl border border-[#D2E8EE]"
                imgClassName="w-full h-44 object-cover"
              />
            ))
          ) : (
            <HospitalPhoto
              placeId={hospital.id}
              hospitalName={hospital.name}
              photo={null}
              googleMapsUrl={directionsHref}
              className="w-full rounded-xl border border-[#D2E8EE]"
              imgClassName="w-full h-48 object-cover"
            />
          )}
        </div>

        <div className="p-5 space-y-4">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#4C6771]">
              <span>
                {hospital.sourceLabel} · {hospital.lastCheckedLabel}
              </span>
              {hospital.rating !== null && (
                <span className="inline-flex items-center gap-1 font-bold text-[#152C37]">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                  <span>{hospital.rating.toFixed(1)}</span>
                  {hospital.userRatingCount !== null && (
                    <span className="text-[#4C6771] font-normal">
                      ({hospital.userRatingCount} reviews)
                    </span>
                  )}
                </span>
              )}
            </div>
            <h1 className="mt-1 text-2xl font-extrabold text-[#152C37] leading-tight">
              {hospital.name}
            </h1>
            <p className="mt-1.5 text-sm text-[#4C6771] leading-relaxed">{hospital.address}</p>
            {distText && (
              <p className="mt-1 text-xs font-semibold text-[#008B89] tabular-nums">
                {distText} straight-line distance from selected map point
              </p>
            )}
            {hospital.specialties && hospital.specialties.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {hospital.specialties.map((spec) => (
                  <span
                    key={spec}
                    className="px-2.5 py-0.5 rounded-md bg-[#EAF6FB] border border-[#CFE4EC] text-[#07585E] text-[11px] font-semibold"
                  >
                    {spec}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#EEF5F8] text-sm">
            <div>
              <div className="text-xs font-bold text-[#152C37]">Listed phone number</div>
              <div className="text-[#4C6771] mt-0.5 font-medium">
                {hospital.phone ? hospital.phone : 'Phone not listed'}
              </div>
              <div className="text-[11px] text-[#6B858F] mt-0.5">
                General hospital contact — for emergencies in India, call 112.
              </div>
            </div>
            <div>
              <div className="text-xs font-bold text-[#152C37]">Official website / portal</div>
              {hospital.website ? (
                <a
                  href={hospital.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-[#008B89] font-semibold mt-0.5 break-all hover:underline"
                >
                  <Globe className="w-4 h-4 shrink-0" />
                  <span>Open official website</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              ) : (
                <div className="text-[#4C6771] mt-0.5">No website listed on Google Places</div>
              )}
            </div>
          </div>

          {hospital.openingHoursText.length > 0 && (
            <div className="pt-2 border-t border-[#EEF5F8]">
              <div className="text-xs font-bold text-[#152C37] mb-1.5">Public opening hours</div>
              <ul className="space-y-1 text-xs text-[#4C6771]">
                {hospital.openingHoursText.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="pt-2 border-t border-[#EEF5F8] text-xs text-[#4C6771]">
            Live bed counts, ER wait times, and real-time ambulance dispatch status are not supplied by Google Places.
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
            {telHref ? (
              <button
                type="button"
                onClick={() => setConfirmCall(true)}
                className="min-h-[46px] px-4 rounded-xl border border-[#D2E8EE] text-[#152C37] text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-[#F3FAFD] cursor-pointer"
              >
                <Phone className="w-4 h-4 text-[#008B89]" />
                <span>Call hospital</span>
              </button>
            ) : (
              <button
                type="button"
                disabled
                className="min-h-[46px] px-4 rounded-xl bg-[#F1F5F7] text-[#8FA1A8] text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-not-allowed"
              >
                <Phone className="w-4 h-4" />
                <span>Phone unavailable</span>
              </button>
            )}

            <a
              href={directionsHref}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[46px] px-4 rounded-xl bg-[#EAF6FB] text-[#07585E] text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-[#DFF3F2]"
            >
              <Navigation className="w-4 h-4" />
              <span>Directions</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={() => onBookOp(hospital)}
              className="min-h-[46px] px-4 rounded-xl bg-[#008B89] text-white text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-[#07585E] cursor-pointer"
            >
              <CalendarPlus className="w-4 h-4" />
              <span>Book OP</span>
            </button>
          </div>
        </div>
      </div>

      {confirmCall && telHref && hospital.phone && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl border border-[#D2E8EE] space-y-3">
            <h3 className="text-base font-bold text-[#152C37]">Open phone dialer?</h3>
            <p className="text-xs text-[#4C6771]">
              Calls {hospital.name}’s general contact ({hospital.phone}). For emergencies in India, call <strong>112</strong> instead.
            </p>
            <a
              href={telHref}
              onClick={() => setConfirmCall(false)}
              className="w-full min-h-[44px] rounded-xl bg-[#008B89] text-white text-sm font-bold flex items-center justify-center gap-2"
            >
              <Phone className="w-4 h-4" />
              <span>Call {hospital.phone}</span>
            </a>
            <button
              type="button"
              onClick={() => setConfirmCall(false)}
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
