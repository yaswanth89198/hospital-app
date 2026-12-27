import React, { useCallback, useEffect, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
} from '@vis.gl/react-google-maps';
import {
  AlertCircle,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Navigation,
  Phone,
  Search,
} from 'lucide-react';
import type { NearbyPharmacyFilter, NearbyPharmacyPlace } from '../../services/pharmacyTypes';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
const DEFAULT_CENTER = { lat: 17.385, lng: 78.4867 };

const FILTERS: { id: NearbyPharmacyFilter; label: string }[] = [
  { id: 'all', label: 'All pharmacies' },
  { id: 'retail', label: 'Retail pharmacies' },
  { id: 'hospital', label: 'Hospital pharmacies' },
  { id: 'jan_aushadhi', label: 'Jan Aushadhi Kendras' },
  { id: 'verified_24h', label: 'Verified 24-hour pharmacies' },
];

interface NearbyPharmaciesPanelProps {
  onSelectForInquiry?: (pharmacy: NearbyPharmacyPlace) => void;
  compactEmergencyMode?: boolean;
}

export const NearbyPharmaciesPanel: React.FC<NearbyPharmaciesPanelProps> = ({
  onSelectForInquiry,
  compactEmergencyMode = false,
}) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<NearbyPharmacyFilter>(
    compactEmergencyMode ? 'verified_24h' : 'all'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [places, setPlaces] = useState<NearbyPharmacyPlace[]>([]);
  const [anchor, setAnchor] = useState<{ lat: number; lng: number }>(DEFAULT_CENTER);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const runSearch = useCallback(
    async (opts: { queryText?: string; coords?: { lat: number; lng: number }; nextFilter?: NearbyPharmacyFilter }) => {
      const useFilter = opts.nextFilter ?? filter;
      const q = (opts.queryText ?? query).trim();
      if (!q && !opts.coords) {
        setError('Enter a town, city, or pincode, or tap Use My Location.');
        return;
      }
      setLoading(true);
      setError(null);
      setHasSearched(true);
      try {
        const params = new URLSearchParams();
        if (q) params.set('query', q);
        if (opts.coords) {
          params.set('lat', String(opts.coords.lat));
          params.set('lng', String(opts.coords.lng));
        }
        params.set('filter', useFilter);
        params.set('radius', '6000');

        const resp = await fetch(`/api/pharmacy/nearby?${params.toString()}`);
        const data = (await resp.json()) as {
          pharmacies?: NearbyPharmacyPlace[];
          anchor?: { lat: number; lng: number } | null;
          error?: string;
        };
        if (!resp.ok) {
          setPlaces([]);
          setError(data.error || 'Unable to reach live pharmacy directory right now.');
          return;
        }
        setPlaces(Array.isArray(data.pharmacies) ? data.pharmacies : []);
        if (data.anchor && Number.isFinite(data.anchor.lat) && Number.isFinite(data.anchor.lng)) {
          setAnchor(data.anchor);
        }
      } catch {
        setError('Network error while checking nearby pharmacies. Please retry.');
      } finally {
        setLoading(false);
      }
    },
    [filter, query]
  );

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setError('Location services are unavailable in this browser. Search by area name instead.');
      return;
    }
    setLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setAnchor(coords);
        void runSearch({ coords, queryText: '' });
      },
      () => {
        setLoading(false);
        setError('Location permission denied. Enter your town, locality, or pincode manually.');
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  useEffect(() => {
    if (compactEmergencyMode && !hasSearched && navigator.geolocation) {
      // Do NOT auto-request GPS without consent; let user tap explicitly.
    }
  }, [compactEmergencyMode, hasSearched]);

  const selectedPlace = places.find((p) => p.id === selectedId) || null;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#D2E8EE] bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#4C6771] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void runSearch({ queryText: query });
              }}
              placeholder="Search town, locality, or pincode (e.g. Banjara Hills, Hyderabad)…"
              aria-label="Search nearby pharmacies by location"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#C6DEE6] bg-[#F8FCFC] text-sm text-[#152C37] focus:outline-none focus:ring-2 focus:ring-[#008B89]"
            />
          </div>
          <button
            type="button"
            onClick={() => void runSearch({ queryText: query })}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#008B89] text-white text-sm font-semibold hover:bg-[#07585E] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Search
          </button>
          <button
            type="button"
            onClick={handleUseLocation}
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#008B89] text-[#07585E] bg-white text-sm font-semibold hover:bg-[#EAF8F7] transition-colors disabled:opacity-60 cursor-pointer"
          >
            <Navigation className="w-4 h-4" />
            Use My Location
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  setFilter(f.id);
                  if (hasSearched) {
                    void runSearch({ nextFilter: f.id, coords: query.trim() ? undefined : anchor });
                  }
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#008B89] text-white border-[#008B89]'
                    : 'bg-[#F4FAFA] text-[#284852] border-[#CDE4EA] hover:bg-[#E4F4F4]'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-[#4C6771]">
          Live listings come strictly from Google Places when configured. Opening hours, stock, and Jan Aushadhi status should be confirmed directly by calling the pharmacy. No pharmacy listings are fabricated.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5 flex items-start gap-2.5 text-sm text-amber-900">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
          <div>
            <p className="font-semibold">Directory notice</p>
            <p className="text-xs mt-0.5">{error}</p>
          </div>
        </div>
      )}

      {MAPS_API_KEY && places.length > 0 && (
        <div className="rounded-2xl overflow-hidden border border-[#D2E8EE] h-72 bg-[#EDF5F6]">
          <APIProvider apiKey={MAPS_API_KEY}>
            <GoogleMap
              defaultCenter={anchor}
              center={anchor}
              defaultZoom={13}
              mapId="anatoscan_pharmacy_map"
              gestureHandling="greedy"
              disableDefaultUI={false}
              className="w-full h-full"
            >
              {places.map((p) => (
                <AdvancedMarker
                  key={p.id}
                  position={p.location}
                  onClick={() => setSelectedId(p.id)}
                  title={p.name}
                />
              ))}
              {selectedPlace && (
                <InfoWindow
                  position={selectedPlace.location}
                  onCloseClick={() => setSelectedId(null)}
                >
                  <div className="max-w-[220px] p-1 space-y-1 text-[#152C37]">
                    <p className="font-bold text-xs leading-snug">{selectedPlace.name}</p>
                    <p className="text-[11px] text-[#4C6771]">{selectedPlace.address}</p>
                    {selectedPlace.phone && (
                      <p className="text-[11px] font-medium">{selectedPlace.phone}</p>
                    )}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {selectedPlace.googleMapsUri && (
                        <a
                          href={selectedPlace.googleMapsUri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] font-semibold text-[#008B89] underline"
                        >
                          Directions
                        </a>
                      )}
                      {onSelectForInquiry && (
                        <button
                          type="button"
                          onClick={() => onSelectForInquiry(selectedPlace)}
                          className="text-[11px] font-semibold text-[#07585E] underline cursor-pointer"
                        >
                          Request Availability
                        </button>
                      )}
                    </div>
                  </div>
                </InfoWindow>
              )}
            </GoogleMap>
          </APIProvider>
        </div>
      )}

      {!loading && hasSearched && places.length === 0 && !error && (
        <div className="rounded-2xl border border-[#D2E8EE] bg-white p-6 text-center text-sm text-[#4C6771]">
          No verified pharmacies matched this search and filter. Try switching to “All pharmacies” or broadening your location query.
        </div>
      )}

      {places.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {places.map((p) => (
            <article
              key={p.id}
              className="rounded-2xl border border-[#D2E8EE] bg-white overflow-hidden shadow-xs flex flex-col"
            >
              {p.photoUrl ? (
                <img
                  src={p.photoUrl}
                  alt={p.name}
                  className="w-full h-36 object-cover bg-[#EAF3F5]"
                  loading="lazy"
                />
              ) : (
                <div className="w-full h-24 bg-[#F1F8F9] flex items-center justify-center text-xs text-[#55747F] gap-1.5">
                  <MapPin className="w-4 h-4 text-[#008B89]" />
                  <span>Verified pharmacy photo unavailable</span>
                </div>
              )}

              <div className="p-3.5 flex-1 flex flex-col gap-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-[#152C37] leading-snug">{p.name}</h4>
                    <p className="text-[11px] text-[#07585E] font-medium mt-0.5 capitalize">
                      {p.category === 'jan_aushadhi'
                        ? 'Jan Aushadhi Kendra'
                        : p.category === 'verified_24h'
                          ? '24-hour pharmacy (listed)'
                          : p.category === 'hospital'
                            ? 'Hospital pharmacy'
                            : 'Retail pharmacy'}
                      {p.straightLineKm !== null ? ` · ~${p.straightLineKm} km` : ''}
                    </p>
                  </div>
                  {p.openNow !== null && (
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-lg shrink-0 ${
                        p.openNow
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      {p.openNow ? 'Open now' : 'Closed'}
                    </span>
                  )}
                </div>

                <p className="text-xs text-[#4C6771] leading-relaxed">{p.address}</p>

                {p.openingHoursText.length > 0 && (
                  <p className="text-[11px] text-[#4C6771] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#008B89] shrink-0" />
                    <span className="truncate">{p.openingHoursText[0]}</span>
                  </p>
                )}

                <div className="mt-auto pt-2 flex flex-wrap gap-2">
                  {p.phone && (
                    <a
                      href={`tel:${p.phone}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#C6DEE6] text-xs font-semibold text-[#152C37] hover:bg-[#F3FAFA]"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#008B89]" />
                      {p.phone}
                    </a>
                  )}
                  {p.googleMapsUri && (
                    <a
                      href={p.googleMapsUri}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EAF8F7] text-xs font-semibold text-[#07585E] hover:bg-[#D5F0EE]"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Directions
                    </a>
                  )}
                  {onSelectForInquiry && (
                    <button
                      type="button"
                      onClick={() => onSelectForInquiry(p)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#008B89] text-xs font-semibold text-white hover:bg-[#07585E] cursor-pointer"
                    >
                      Contact Pharmacy
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
