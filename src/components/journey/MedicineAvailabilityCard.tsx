import React, { useState } from 'react';
import { Info, Loader2, MapPin, Store } from 'lucide-react';

interface MedicineAvailabilityCardProps {
  medicineName: string;
  strength?: string;
  onOpenHospitals?: () => void;
}

interface AvailabilityResult {
  status: string;
  message: string;
  verifiedStock: number | null;
  verifiedPrice: number | null;
}

export const MedicineAvailabilityCard: React.FC<MedicineAvailabilityCardProps> = ({
  medicineName,
  strength = '',
}) => {
  const [pincode, setPincode] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AvailabilityResult | null>(null);

  const handleCheck = async () => {
    if (!medicineName.trim()) return;
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        medicine: medicineName.trim(),
        ...(strength ? { strength: strength.trim() } : {}),
        ...(pincode.trim() ? { pincode: pincode.trim() } : {}),
      });
      const resp = await fetch(`/api/pharmacy/availability?${qs.toString()}`);
      const data = await resp.json().catch(() => ({}));
      setResult({
        status: data.status || 'integration_unavailable',
        message:
          data.message ||
          'Live pharmacy stock and pricing are unavailable without an authorized partner API. Call a licensed pharmacy directly.',
        verifiedStock: null,
        verifiedPrice: null,
      });
    } catch {
      setResult({
        status: 'network_error',
        message:
          'Unable to reach availability service. Confirm stock and price directly with a licensed local pharmacy.',
        verifiedStock: null,
        verifiedPrice: null,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl bg-[#F8FCFE] border border-[#DCEBF0] p-2.5 space-y-2 text-[11px]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold text-[#07585E] inline-flex items-center gap-1">
          <Store className="w-3.5 h-3.5 text-[#008B89]" />
          <span>Pharmacy Availability Check</span>
        </span>
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={pincode}
            onChange={(e) => setPincode(e.target.value)}
            placeholder="Area / PIN"
            aria-label="Area or PIN code"
            className="w-24 min-h-[28px] rounded-lg bg-white border border-[#CFE4EC] px-2 text-[11px]"
          />
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleCheck()}
            className="min-h-[28px] px-2.5 rounded-lg bg-[#008B89] hover:bg-[#07585E] disabled:opacity-60 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <MapPin className="w-3 h-3" />}
            <span>Check</span>
          </button>
        </div>
      </div>

      {result && (
        <div className="rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-2 text-amber-950 flex items-start gap-1.5">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-700" />
          <div className="space-y-1">
            <p className="font-bold leading-tight">
              Stock &amp; price unavailable (no authorized pharmacy API connected)
            </p>
            <p className="leading-snug">{result.message}</p>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                `pharmacy ${pincode.trim() || 'near me'}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block font-bold text-[#07585E] underline"
            >
              Find licensed pharmacies on Google Maps
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
