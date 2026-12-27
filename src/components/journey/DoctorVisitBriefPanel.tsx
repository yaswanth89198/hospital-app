import React, { useMemo, useState } from 'react';
import {
  ClipboardList,
  Download,
  Mic,
  MicOff,
  Printer,
  Share2,
  X,
} from 'lucide-react';
import { resolveAnatomyAsset } from '../../anatomy/assetManifest';
import { BODY_REGIONS } from '../../anatomy/data/regions';
import { downloadTextFile } from '../../services/journeyCalculations';
import { makeId, makeMeta, usePatientJourneyState } from '../../services/patientJourneyStore';
import type { DoctorVisitBriefRecord } from '../../services/patientJourneyTypes';

interface DoctorVisitBriefPanelProps {
  open: boolean;
  initialRegionId?: string;
  initialSymptoms?: string;
  onClose: () => void;
}

export const DoctorVisitBriefPanel: React.FC<DoctorVisitBriefPanelProps> = ({
  open,
  initialRegionId = 'chest',
  initialSymptoms = '',
  onClose,
}) => {
  const { activeProfileId, mutate } = usePatientJourneyState();
  const [regionId, setRegionId] = useState(initialRegionId || 'chest');
  const [laterality, setLaterality] = useState<DoctorVisitBriefRecord['laterality']>('unspecified');
  const [chiefConcern, setChiefConcern] = useState('');
  const [symptoms, setSymptoms] = useState(initialSymptoms);
  const [onset, setOnset] = useState('');
  const [severity, setSeverity] = useState('');
  const [history, setHistory] = useState('');
  const [allergies, setAllergies] = useState('');
  const [meds, setMeds] = useState('');
  const [reportRefs, setReportRefs] = useState('');
  const [rxRefs, setRxRefs] = useState('');
  const [questionsRaw, setQuestionsRaw] = useState(
    'What could be causing this?\nWhat tests or exams are needed?\nWhen should I return or seek urgent care?'
  );
  const [listening, setListening] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [shareConfirm, setShareConfirm] = useState(false);

  const selectedRegion = useMemo(
    () => BODY_REGIONS.find((r) => r.id === regionId) || BODY_REGIONS[0],
    [regionId]
  );

  const anatomyAsset = useMemo(
    () =>
      resolveAnatomyAsset({
        regionId: selectedRegion?.id || 'chest',
        layer: 'overview',
        orientation: 'front',
      }),
    [selectedRegion]
  );

  if (!open) return null;

  const buildPlainText = () => {
    const qs = questionsRaw
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    return [
      'ANATOSCAN AI — PATIENT DOCTOR VISIT BRIEF',
      'Patient-prepared summary (NOT a diagnosis or medical record)',
      `Generated: ${new Date().toLocaleString()}`,
      '',
      `Body Area: ${selectedRegion?.name || regionId} (${laterality})`,
      `Main Concern: ${chiefConcern || 'Not entered'}`,
      `Symptoms: ${symptoms || 'Not entered'}`,
      `Started / Duration: ${onset || 'Not entered'}`,
      `Severity Note: ${severity || 'Not entered'}`,
      `Medical History: ${history || 'Not entered'}`,
      `Allergies: ${allergies || 'Not confirmed'}`,
      `Current Medicines: ${meds || 'Not entered'}`,
      `Reports to Show: ${reportRefs || 'None listed'}`,
      `Prescriptions to Show: ${rxRefs || 'None listed'}`,
      '',
      'Questions for the Doctor:',
      ...qs.map((q, i) => `${i + 1}. ${q}`),
    ].join('\n');
  };

  const handleVoiceDictate = () => {
    const SR = (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: any }).webkitSpeechRecognition;
    if (!SR) {
      setSavedNotice('Voice dictation is not supported in this browser. Type your notes directly.');
      return;
    }
    try {
      const recog = new SR();
      recog.lang = 'en-IN';
      recog.interimResults = false;
      setListening(true);
      recog.onresult = (ev: any) => {
        const text = ev?.results?.[0]?.[0]?.transcript || '';
        if (text) setSymptoms((prev) => (prev ? `${prev} ${text}` : text));
      };
      recog.onerror = () => setListening(false);
      recog.onend = () => setListening(false);
      recog.start();
    } catch {
      setListening(false);
    }
  };

  const handleSave = async () => {
    const rec: DoctorVisitBriefRecord = {
      ...makeMeta('local_user', activeProfileId, {
        id: makeId('brief'),
        source: 'user_manual',
        verificationStatus: 'user_confirmed',
        consentStatus: 'granted',
      }),
      regionId: selectedRegion?.id || regionId,
      regionName: selectedRegion?.name || regionId,
      laterality,
      chiefConcern: chiefConcern.trim(),
      symptoms: symptoms.trim(),
      onsetAndDuration: onset.trim(),
      severityNote: severity.trim(),
      medicalHistory: history.trim(),
      allergies: allergies.trim(),
      currentMedicines: meds.trim(),
      attachedReportRefs: reportRefs.split(',').map((s) => s.trim()).filter(Boolean),
      attachedPrescriptionRefs: rxRefs.split(',').map((s) => s.trim()).filter(Boolean),
      questionsForDoctor: questionsRaw.split('\n').map((s) => s.trim()).filter(Boolean),
      preferredLanguage: 'en',
    };
    await mutate((prev) => ({ ...prev, visitBriefs: [rec, ...prev.visitBriefs] }));
    setSavedNotice('Saved privately on this device (IndexedDB).');
    setTimeout(() => setSavedNotice(null), 3500);
  };

  const handleShareConfirmed = async () => {
    setShareConfirm(false);
    const text = buildPlainText();
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Doctor Visit Brief', text });
        return;
      } catch {
        // Fall through to download
      }
    }
    downloadTextFile(`doctor-visit-brief-${regionId}.txt`, text);
    setSavedNotice('Downloaded brief as text file for sharing.');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Doctor Visit Brief"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl rounded-2xl bg-white border border-[#D2E8EE] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3.5 bg-[#F3FAFD] border-b border-[#D2E8EE] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#008B89] text-white flex items-center justify-center">
              <ClipboardList className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[#152C37]">Doctor Visit Brief</h2>
              <p className="text-[11px] text-[#4C6771]">
                Patient-prepared summary for your consultation — not a diagnosis
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Doctor Visit Brief"
            className="w-9 h-9 rounded-xl hover:bg-white text-[#152C37] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* LEFT: Editable Brief Form */}
          <div className="lg:col-span-2 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="font-bold text-[#152C37]">Selected body region</span>
                <select
                  value={regionId}
                  onChange={(e) => setRegionId(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 font-semibold"
                >
                  {BODY_REGIONS.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-bold text-[#152C37]">Side / laterality</span>
                <select
                  value={laterality}
                  onChange={(e) => setLaterality(e.target.value as DoctorVisitBriefRecord['laterality'])}
                  className="w-full min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 font-semibold"
                >
                  <option value="unspecified">Not specified</option>
                  <option value="left">Left side</option>
                  <option value="right">Right side</option>
                  <option value="center">Center</option>
                  <option value="bilateral">Both sides</option>
                </select>
              </label>
            </div>

            <label className="block space-y-1">
              <span className="font-bold text-[#152C37]">Main concern</span>
              <input
                type="text"
                value={chiefConcern}
                onChange={(e) => setChiefConcern(e.target.value)}
                placeholder="e.g., Persistent pain when walking"
                className="w-full min-h-[42px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3"
              />
            </label>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#152C37]">Symptoms you noticed</span>
                <button
                  type="button"
                  onClick={handleVoiceDictate}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#008B89] hover:underline cursor-pointer"
                >
                  {listening ? <MicOff className="w-3.5 h-3.5 text-red-600" /> : <Mic className="w-3.5 h-3.5" />}
                  <span>{listening ? 'Listening…' : 'Voice dictate'}</span>
                </button>
              </div>
              <textarea
                rows={3}
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder="Describe symptoms in your own words..."
                className="w-full rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] p-3"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="font-bold text-[#152C37]">When it started / duration</span>
                <input type="text" value={onset} onChange={(e) => setOnset(e.target.value)} placeholder="e.g., 3 days ago" className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-[#152C37]">Severity note</span>
                <input type="text" value={severity} onChange={(e) => setSeverity(e.target.value)} placeholder="e.g., Mild / moderate / worse at night" className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-[#152C37]">Allergies</span>
                <input type="text" value={allergies} onChange={(e) => setAllergies(e.target.value)} placeholder="Medicine/food allergies or None known" className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-[#152C37]">Current medicines</span>
                <input type="text" value={meds} onChange={(e) => setMeds(e.target.value)} placeholder="List medicines you take" className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-[#152C37]">Past medical history</span>
                <input type="text" value={history} onChange={(e) => setHistory(e.target.value)} placeholder="e.g., Diabetes, BP, past surgery" className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-[#152C37]">Report / Rx references to bring</span>
                <input type="text" value={reportRefs} onChange={(e) => setReportRefs(e.target.value)} placeholder="e.g., CBC Nov 2026" className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="font-bold text-[#152C37]">Questions to ask your doctor</span>
              <textarea
                rows={3}
                value={questionsRaw}
                onChange={(e) => setQuestionsRaw(e.target.value)}
                className="w-full rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] p-3"
              />
            </label>
          </div>

          {/* RIGHT: Exact Bright Matching Anatomy Region Visual */}
          <div className="space-y-3">
            <div className="rounded-2xl bg-[#F8FCFE] border border-[#CFE4EC] p-3.5 text-center space-y-2">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#008B89]">
                Reference Region Visual
              </div>
              <div className="h-52 rounded-xl bg-white border border-[#E2EFF4] flex items-center justify-center p-2 overflow-hidden">
                {anatomyAsset.asset?.src ? (
                  <img
                    src={anatomyAsset.asset.src}
                    alt={`${selectedRegion?.name || regionId} reference illustration`}
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <span className="text-xs text-[#4C6771] px-3 text-center">
                    Exact region visual unavailable for {selectedRegion?.name || regionId}
                  </span>
                )}
              </div>
              <div className="text-sm font-extrabold text-[#152C37]">
                {selectedRegion?.name || regionId}
              </div>
              <div className="text-[11px] text-[#4C6771]">
                Educational anatomy reference only — share exact photo separately with your doctor if needed.
              </div>
            </div>

            {savedNotice && (
              <div role="status" className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-900">
                {savedNotice}
              </div>
            )}

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => void handleSave()}
                className="w-full min-h-[44px] rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white text-xs font-bold cursor-pointer"
              >
                Save Brief Locally
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => downloadTextFile(`doctor-visit-brief-${regionId}.txt`, buildPlainText())}
                  className="min-h-[40px] rounded-xl bg-[#EAF6FB] border border-[#CFE4EC] text-[#07585E] text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Text</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[40px] rounded-xl bg-[#EAF6FB] border border-[#CFE4EC] text-[#07585E] text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / PDF</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShareConfirm(true)}
                className="w-full min-h-[40px] rounded-xl border border-[#008B89] text-[#07585E] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Share Brief (Confirm First)</span>
              </button>
            </div>
          </div>
        </div>

        {shareConfirm && (
          <div className="p-4 bg-amber-50 border-t border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-amber-950">
              Confirm you want to share your personal health notes outside this device.
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void handleShareConfirmed()}
                className="min-h-[36px] px-3.5 rounded-lg bg-[#008B89] text-white font-bold cursor-pointer"
              >
                Yes, Share
              </button>
              <button
                type="button"
                onClick={() => setShareConfirm(false)}
                className="min-h-[36px] px-3 rounded-lg bg-white border border-amber-300 text-amber-950 font-bold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
