import React, { useState } from 'react';
import { Download, FileCheck2, FileEdit, Plus, Trash2 } from 'lucide-react';
import { buildLeaveApplicationDraft, downloadTextFile } from '../../services/journeyCalculations';
import {
  filterByProfile,
  makeId,
  makeMeta,
  saveLocalDocumentBlob,
} from '../../services/patientJourneyStore';
import type {
  CertificateKind,
  MedicalCertificateRecord,
  PatientJourneyDatabase,
} from '../../services/patientJourneyTypes';

interface MedicalCertificateOrganizerPanelProps {
  db: PatientJourneyDatabase;
  activeProfileId: string;
  defaultPatientName?: string;
  onMutate: (updater: (prev: PatientJourneyDatabase) => PatientJourneyDatabase) => Promise<unknown>;
}

const KIND_LABELS: Record<CertificateKind, { label: string; isDraft: boolean }> = {
  medical_certificate_official: { label: 'Official Medical Certificate (Uploaded Copy)', isDraft: false },
  fitness_certificate_official: { label: 'Official Fitness Certificate (Uploaded Copy)', isDraft: false },
  leave_application_draft: { label: 'Leave Application Draft (User-Generated)', isDraft: true },
  travel_concession_draft: { label: 'Travel Concession Request Draft (User-Generated)', isDraft: true },
};

export const MedicalCertificateOrganizerPanel: React.FC<MedicalCertificateOrganizerPanelProps> = ({
  db,
  activeProfileId,
  defaultPatientName = '',
  onMutate,
}) => {
  const certs = filterByProfile(db.certificates, activeProfileId);
  const [kind, setKind] = useState<CertificateKind>('leave_application_draft');
  const [title, setTitle] = useState('');
  const [patientName, setPatientName] = useState(defaultPatientName);
  const [issuerOrRecipient, setIssuerOrRecipient] = useState('');
  const [validFrom, setValidFrom] = useState('');
  const [validTo, setValidTo] = useState('');
  const [reason, setReason] = useState('');
  const [refNo, setRefNo] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [showForm, setShowForm] = useState(false);

  const isDraftKind = KIND_LABELS[kind].isDraft;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    let blobId: string | undefined;
    let fileName: string | undefined;
    if (!isDraftKind && selectedFile) {
      const meta = await saveLocalDocumentBlob(selectedFile, {
        ownerId: 'local_user',
        patientProfileId: activeProfileId,
        fileName: selectedFile.name,
        mimeType: selectedFile.type || 'application/octet-stream',
        category: 'certificate',
      });
      blobId = meta.id;
      fileName = meta.fileName;
    }

    const bodyText = isDraftKind
      ? buildLeaveApplicationDraft({
          patientName: patientName || defaultPatientName,
          recipientTitle: issuerOrRecipient,
          fromDate: validFrom,
          toDate: validTo,
          reasonShort: reason,
          kind: kind === 'travel_concession_draft' ? 'travel_concession_draft' : 'leave_application_draft',
        })
      : reason.trim();

    const rec: MedicalCertificateRecord = {
      ...makeMeta('local_user', activeProfileId, {
        id: makeId('cert'),
        source: 'user_manual',
        verificationStatus: isDraftKind ? 'unverified' : 'user_confirmed',
        consentStatus: 'granted',
      }),
      kind,
      title: title.trim() || KIND_LABELS[kind].label,
      issuerOrRecipient: issuerOrRecipient.trim(),
      issueDate: new Date().toISOString().slice(0, 10),
      validFrom: validFrom || undefined,
      validTo: validTo || undefined,
      referenceNumber: refNo.trim() || undefined,
      bodyText,
      isOfficialSignedDocument: !isDraftKind,
      attachedBlobId: blobId,
      attachedFileName: fileName,
    };

    await onMutate((prev) => ({ ...prev, certificates: [rec, ...prev.certificates] }));
    setTitle('');
    setIssuerOrRecipient('');
    setValidFrom('');
    setValidTo('');
    setReason('');
    setRefNo('');
    setSelectedFile(null);
    setShowForm(false);
  };

  const updateBody = async (id: string, bodyText: string) => {
    await onMutate((prev) => ({
      ...prev,
      certificates: prev.certificates.map((c) =>
        c.id === id ? { ...c, bodyText, updatedAt: new Date().toISOString() } : c
      ),
    }));
  };

  const removeCert = async (id: string) => {
    await onMutate((prev) => ({
      ...prev,
      certificates: prev.certificates.filter((c) => c.id !== id),
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-extrabold text-[#152C37]">Medical Certificate Organizer</h3>
          <p className="text-xs text-[#4C6771]">
            Store scans of official doctor-signed certificates locally, OR prepare editable leave/concession request drafts. This app NEVER creates fake doctor signatures, stamps, or official certificates.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="min-h-[42px] px-3.5 rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? 'Close' : 'Add / Draft'}</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="rounded-2xl bg-white border border-[#008B89]/35 p-4 space-y-3 text-xs">
          <label className="block space-y-1">
            <span className="font-bold text-[#152C37]">Document type</span>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as CertificateKind)}
              className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3 font-semibold"
            >
              {(Object.keys(KIND_LABELS) as CertificateKind[]).map((k) => (
                <option key={k} value={k}>{KIND_LABELS[k].label}</option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">Title</span>
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={isDraftKind ? 'e.g., Medical leave request' : 'e.g., Hospital fitness cert'} className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">
                {isDraftKind ? 'Recipient (Manager / Principal / Authority)' : 'Issuing doctor / hospital'}
              </span>
              <input type="text" value={issuerOrRecipient} onChange={(e) => setIssuerOrRecipient(e.target.value)} className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
            </label>
            {isDraftKind && (
              <label className="space-y-1 sm:col-span-2">
                <span className="font-bold text-[#152C37]">Applicant / Patient name</span>
                <input type="text" value={patientName} onChange={(e) => setPatientName(e.target.value)} className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
              </label>
            )}
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">From date</span>
              <input type="date" value={validFrom} onChange={(e) => setValidFrom(e.target.value)} className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-[#152C37]">To date</span>
              <input type="date" value={validTo} onChange={(e) => setValidTo(e.target.value)} className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
            </label>
          </div>

          <label className="block space-y-1">
            <span className="font-bold text-[#152C37]">
              {isDraftKind ? 'Brief reason (user note)' : 'Certificate notes / summary'}
            </span>
            <input type="text" value={reason} onChange={(e) => setReason(e.target.value)} className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
          </label>

          {!isDraftKind && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span className="font-bold text-[#152C37]">Certificate ref no.</span>
                <input type="text" value={refNo} onChange={(e) => setRefNo(e.target.value)} className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-3" />
              </label>
              <label className="space-y-1">
                <span className="font-bold text-[#152C37]">Upload signed copy (stored locally)</span>
                <input type="file" accept="application/pdf,image/*" onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} className="w-full min-h-[40px] rounded-xl bg-[#F3FAFD] border border-[#D2E8EE] px-2 py-1.5" />
              </label>
            </div>
          )}

          <button type="submit" className="min-h-[44px] px-5 rounded-xl bg-[#008B89] hover:bg-[#07585E] text-white text-xs font-bold cursor-pointer">
            {isDraftKind ? 'Generate Editable Draft' : 'Save Official Copy Record'}
          </button>
        </form>
      )}

      {certs.length === 0 ? (
        <div className="rounded-2xl bg-white border border-dashed border-[#CBE4EB] p-6 text-center text-xs text-[#4C6771] space-y-1">
          <FileCheck2 className="w-6 h-6 text-[#008B89] mx-auto" />
          <p className="font-bold text-[#152C37]">No certificates or drafts stored</p>
          <p>Organize doctor-signed certificates or draft a plain leave application letter.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {certs.map((c) => {
            const isOfficial = c.isOfficialSignedDocument;
            return (
              <article key={c.id} className="rounded-2xl bg-white border border-[#D2E8EE] p-4 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-extrabold uppercase ${
                        isOfficial
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-amber-50 border-amber-300 text-amber-950'
                      }`}
                    >
                      {isOfficial ? <FileCheck2 className="w-3 h-3" /> : <FileEdit className="w-3 h-3" />}
                      <span>{isOfficial ? 'Uploaded Official Copy' : 'User-Generated Draft — Not Official Certificate'}</span>
                    </span>
                    <h4 className="text-sm font-extrabold text-[#152C37] mt-1">{c.title}</h4>
                    <p className="text-[#4C6771]">
                      {c.issuerOrRecipient || '—'} · {c.issueDate}
                      {c.attachedFileName ? ` · File: ${c.attachedFileName}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {c.bodyText && (
                      <button
                        type="button"
                        onClick={() => downloadTextFile(`${c.id}.txt`, c.bodyText)}
                        className="min-h-[34px] px-2.5 rounded-lg bg-[#EAF6FB] text-[#07585E] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Export</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void removeCert(c.id)}
                      className="w-8 h-8 rounded-lg hover:bg-red-50 text-red-600 flex items-center justify-center cursor-pointer"
                      aria-label="Delete certificate record"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {!isOfficial && (
                  <textarea
                    rows={6}
                    value={c.bodyText}
                    onChange={(e) => void updateBody(c.id, e.target.value)}
                    className="w-full rounded-xl bg-[#F8FCFE] border border-[#D2E8EE] p-3 font-mono text-[11px] leading-relaxed"
                  />
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
