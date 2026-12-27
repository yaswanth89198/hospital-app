import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, ImageOff, RefreshCw } from 'lucide-react';
import type { PlacePhotoItem } from '../services/types';

interface HospitalPhotoProps {
  placeId: string;
  hospitalName: string;
  photo?: PlacePhotoItem | null;
  googleMapsUrl: string;
  refreshTick?: number;
  className?: string;
  imgClassName?: string;
}

/**
 * Renders a real Google Places API (New) hospital photo with:
 * - Loading skeleton while image bytes load
 * - Server-side proxy fallback (/api/places/photos & /api/places/photo) protecting API keys
 * - Manual Retry Photo trigger (and parent Refresh tick support) if loading fails
 * - Required author attribution
 * - Honest "Photo unavailable" + "Open in Google Maps" fallback (never fake hospital photos)
 */
export const HospitalPhoto: React.FC<HospitalPhotoProps> = ({
  placeId,
  hospitalName,
  photo,
  googleMapsUrl,
  refreshTick = 0,
  className = '',
  imgClassName = 'w-full h-36 sm:h-full object-cover',
}) => {
  const initialSrc = photo?.photoName
    ? `/api/places/photo?name=${encodeURIComponent(photo.photoName)}&maxWidth=800&maxHeight=520`
    : photo?.url || null;

  const [resolvedSrc, setResolvedSrc] = useState<string | null>(initialSrc);
  const [attributions, setAttributions] = useState(photo?.attributions || []);
  const [loading, setLoading] = useState<boolean>(Boolean(initialSrc));
  const [failed, setFailed] = useState<boolean>(!initialSrc);
  const [fetchingFallback, setFetchingFallback] = useState<boolean>(false);
  const triedProxyLookupRef = useRef<boolean>(false);
  const triedDirectFallbackRef = useRef<boolean>(false);
  const prevRefreshTickRef = useRef<number>(refreshTick);

  useEffect(() => {
    const nextSrc = photo?.photoName
      ? `/api/places/photo?name=${encodeURIComponent(photo.photoName)}&maxWidth=800&maxHeight=520`
      : photo?.url || null;
    setResolvedSrc(nextSrc);
    setAttributions(photo?.attributions || []);
    setLoading(Boolean(nextSrc));
    setFailed(!nextSrc);
    triedProxyLookupRef.current = false;
    triedDirectFallbackRef.current = false;
  }, [placeId, photo?.photoName, photo?.url]);

  // Retry failed photos when the user triggers the parent Refresh action
  useEffect(() => {
    if (refreshTick !== prevRefreshTickRef.current) {
      prevRefreshTickRef.current = refreshTick;
      if (failed && placeId) {
        triedProxyLookupRef.current = false;
        triedDirectFallbackRef.current = false;
        void tryServerPhotoLookup();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshTick]);

  const tryServerPhotoLookup = async () => {
    if (!placeId || triedProxyLookupRef.current) {
      setLoading(false);
      setFailed(true);
      return;
    }
    triedProxyLookupRef.current = true;
    setFetchingFallback(true);
    setLoading(true);
    setFailed(false);
    try {
      const resp = await fetch(`/api/places/photos?placeId=${encodeURIComponent(placeId)}`, {
        cache: 'no-store',
      });
      if (!resp.ok) throw new Error('proxy lookup failed');
      const data = (await resp.json()) as { photos?: PlacePhotoItem[] };
      const first = data.photos?.[0];
      if (first?.url) {
        setResolvedSrc(first.url);
        if (first.attributions?.length) {
          setAttributions(first.attributions);
        }
        setFailed(false);
      } else {
        setResolvedSrc(null);
        setLoading(false);
        setFailed(true);
      }
    } catch {
      setResolvedSrc(null);
      setLoading(false);
      setFailed(true);
    } finally {
      setFetchingFallback(false);
    }
  };

  const handleImageError = () => {
    if (
      resolvedSrc?.startsWith('/api/places/photo') &&
      photo?.url &&
      !photo.url.startsWith('/api/') &&
      !triedDirectFallbackRef.current
    ) {
      triedDirectFallbackRef.current = true;
      setResolvedSrc(photo.url);
      return;
    }
    setLoading(false);
    setFailed(true);
  };

  const handleRetry = () => {
    triedProxyLookupRef.current = false;
    triedDirectFallbackRef.current = false;
    void tryServerPhotoLookup();
  };

  return (
    <div className={`relative flex flex-col bg-[#F5F4F0] overflow-hidden ${className}`}>
      {resolvedSrc && !failed ? (
        <div className="relative flex-1 min-h-[124px] bg-[#E8ECEE]">
          {loading && (
            <div
              className="absolute inset-0 bg-[#E8ECEE] animate-pulse flex items-center justify-center text-[11px] font-medium text-[#4C6771]"
              aria-hidden="true"
            >
              Loading photo…
            </div>
          )}
          <img
            src={resolvedSrc}
            alt={`Google Places photo of ${hospitalName}`}
            loading="lazy"
            onLoad={() => setLoading(false)}
            onError={handleImageError}
            className={`${imgClassName} transition-opacity duration-200 ${
              loading ? 'opacity-0' : 'opacity-100'
            }`}
          />
        </div>
      ) : (
        <div className="flex-1 min-h-[124px] flex flex-col items-center justify-center gap-1.5 p-3 text-center text-[#5B7680]">
          {fetchingFallback ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin text-[#008B89]" />
              <span className="text-[10.5px] font-semibold">Fetching real photo…</span>
            </>
          ) : (
            <>
              <ImageOff className="w-5 h-5 text-[#7B96A1]" />
              <span className="text-[11px] font-bold text-[#395560]">Photo unavailable</span>
              <div className="flex flex-col items-center justify-center gap-1 mt-0.5">
                {placeId && (
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[#D2E8EE] text-[10.5px] font-bold text-[#07585E] hover:bg-[#DFF3F2] cursor-pointer"
                  >
                    <RefreshCw className="w-2.5 h-2.5" />
                    <span>Retry Photo</span>
                  </button>
                )}
                <a
                  href={googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-[#008B89] hover:underline"
                >
                  <span>Open in Google Maps</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              </div>
            </>
          )}
        </div>
      )}

      {!failed && attributions.length > 0 && (
        <div className="px-2 py-1 bg-white/95 text-[10px] text-[#4C6771] truncate border-t border-[#EEF5F8]">
          Photo:{' '}
          {attributions.map((a, idx) => (
            <React.Fragment key={`${a.displayName}_${idx}`}>
              {idx > 0 && ', '}
              {a.uri ? (
                <a
                  href={a.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-[#07585E]"
                >
                  {a.displayName}
                </a>
              ) : (
                <span>{a.displayName}</span>
              )}
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
};
