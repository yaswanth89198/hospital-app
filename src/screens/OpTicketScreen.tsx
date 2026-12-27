import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CalendarClock,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileDown,
  Globe,
  Hospital,
  Phone,
  Share2,
  Stethoscope,
  Trash2,
  User,
  XCircle,
} from 'lucide-react';
import { OP_STATUS_META, sanitizeExternalUrl, sanitizePhoneHref } from '../services/hospitalsData';
import {
  downloadOpCardPdf,
  downloadOpCardPng,
  shareOpCard,
} from '../services/opCardExport';
import type { OpAppointment } from '../services/types';

interface OpTicketScreenProps {
  appointment: OpAppointment;
  onBack: () => void;
  onEdit: (appointment: OpAppointment) => void;
  onCreateOwn?: () => void;
  onUpdateStatus: (id: string, status: OpAppointment['status']) => void;
  onDelete: (id: string) => void;
}

export const OpTicketScreen: React.FC<OpTicketScreenProps> = ({
  appointment,
  onBack,
  onEdit,
  onCreateOwn,
  onUpdateStatus,
  onDelete,
}) => {
  const isSample = Boolean(appointment.isSample || appointment.source === 'sample_preview');
  const isCancelled = appointment.status === 'cancelled';
  const isCompleted = appointment.status === 'completed';
  const statusMeta = OP_STATUS_META[appointment.status] ?? OP_STATUS_META.draft;
  const portalUrl = sanitizeExternalUrl(appointment.portalUrl);
  const telHref = sanitizePhoneHref(appointment.hospitalPhone);

  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState<'png' | 'pdf' | 'share' | null>(null);

  const handleDownloadPng = async () => {
    setBusy('png');
    setExportStatus(null);
    try {
      await downloadOpCardPng(appointment);
      setExportStatus('PNG OP card downloaded.');
    } catch {
      setExportStatus('Unable to export PNG in this browser.');
    } finally {
      setBusy(null);
    }
  };

  const handleDownloadPdf = async () => {
    setBusy('pdf');
    setExportStatus(null);
    try {
      await downloadOpCardPdf(appointment);
      setExportStatus('PDF OP card downloaded.');
    } catch {
      setExportStatus('Unable to export PDF in this browser.');
    } finally {
      setBusy(null);
    }
  };

  const handleShare = async () => {
    setBusy('share');
    setExportStatus(null);
    try {
      const outcome = await shareOpCard(appointment);
      setExportStatus(
        outcome === 'shared' ? 'OP card summary shared.' : 'OP card summary copied to clipboard.'
      );
    } catch {
      setExportStatus('Unable to share OP card right now.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="space-y-4 max-w-lg mx-auto">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 min-h-[44px] px-3 -ml-2 rounded-xl text-sm font-semibold text-[#07585E] hover:bg-white/80 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back to My OP</span>
      </button>

      {isSample && (
        <div className="rounded-xl bg-[#FEF3C7] border border-[#F59E0B] px-3.5 py-2.5 text-xs text-[#92400E] flex items-start gap-2 font-medium">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            <strong>SAMPLE / NOT BOOKED</strong> — Preview-only example card for layout testing. No appointment exists at {appointment.hospitalName}.
          </span>
        </div>
      )}

      <div className="relative rounded-3xl bg-white border border-[#D2E8EE] shadow-md overflow-hidden">
        {isSample && (
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute inset-0 flex items-center justify-center z-10 overflow-hidden"
          >
            <span className="-rotate-20 text-3xl sm:text-4xl font-black tracking-widest text-amber-600/15 uppercase whitespace-nowrap">
              SAMPLE • NOT BOOKED
            </span>
          </div>
        )}

        <div
          className={`p-5 text-white ${
            isSample
              ? 'bg-gradient-to-r from-[#B45309] to-[#92400E]'
              : isCancelled
              ? 'bg-[#64748B]'
              : isCompleted
              ? 'bg-[#07585E]'
              : 'bg-gradient-to-r from-[#008B89] to-[#07585E]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white/95">
              {isSample ? (
                <>
                  <AlertTriangle className="w-4 h-4" />
                  <span>SAMPLE / NOT BOOKED</span>
                </>
              ) : isCancelled ? (
                <>
                  <XCircle className="w-4 h-4" />
                  <span>Cancelled</span>
                </>
              ) : isCompleted ? (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Completed</span>
                </>
              ) : (
                <>
                  <Clock className="w-4 h-4" />
                  <span>{statusMeta.label}</span>
                </>
              )}
            </span>
            <span className="text-[11px] font-bold bg-white/20 px-2 py-0.5 rounded-md">
              {isSample
                ? 'Preview'
                : appointment.status === 'confirmed'
                ? 'Confirmed'
                : 'Local Request'}
            </span>
          </div>

          <div className="mt-4 flex items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs text-white/80">Hospital reference ID</div>
              <div className="text-xl sm:text-2xl font-extrabold tracking-tight tabular-nums break-all">
                {appointment.referenceNumber || 'Pending hospital confirmation'}
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-xs text-white/80">Department</div>
              <div className="text-sm font-bold">{appointment.department}</div>
            </div>
          </div>
        </div>

        <div className="p-5 space-y-3 text-sm relative z-20">
          <div className="flex items-start gap-2.5">
            <Hospital className="w-4 h-4 text-[#008B89] shrink-0 mt-0.5" />
            <div>
              <div className="font-bold text-[#152C37]">{appointment.hospitalName}</div>
              <div className="text-xs text-[#4C6771]">{appointment.hospitalAddress}</div>
            </div>
          </div>

          <div className="flex items-start gap-2.5 pt-2 border-t border-[#EEF5F8]">
            <User className="w-4 h-4 text-[#008B89] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-[11px] text-[#4C6771]">Patient</div>
              <div className="font-bold text-[#152C37]">
                {appointment.patientName || 'Not specified'}
              </div>
              {(appointment.patientAge ||
                (appointment.bloodGroup && appointment.bloodGroup !== 'Unknown') ||
                appointment.patientPhone) && (
                <div className="text-xs text-[#4C6771] mt-0.5">
                  {[
                    appointment.patientAge ? `Age ${appointment.patientAge}` : '',
                    appointment.bloodGroup && appointment.bloodGroup !== 'Unknown'
                      ? `Blood ${appointment.bloodGroup}`
                      : '',
                    appointment.patientPhone || '',
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              )}
            </div>
          </div>

          {appointment.concern && (
            <div className="pt-2 border-t border-[#EEF5F8]">
              <div className="text-[11px] text-[#4C6771]">Concern / Symptoms</div>
              <div className="font-bold text-[#152C37]">{appointment.concern}</div>
            </div>
          )}

          {(appointment.selectedRegionName || appointment.scanSummaryRef || appointment.appointmentPreference) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#EEF5F8] text-xs">
              {appointment.selectedRegionName && (
                <div>
                  <div className="text-[11px] text-[#4C6771]">Anatomical region</div>
                  <div className="font-bold text-[#152C37]">{appointment.selectedRegionName}</div>
                </div>
              )}
              {appointment.scanSummaryRef && (
                <div>
                  <div className="text-[11px] text-[#4C6771]">Scan summary ref</div>
                  <div className="font-mono font-bold text-[#07585E]">{appointment.scanSummaryRef}</div>
                </div>
              )}
              {appointment.appointmentPreference && (
                <div className="sm:col-span-2">
                  <div className="text-[11px] text-[#4C6771]">Appointment preference</div>
                  <div className="font-semibold text-[#152C37]">{appointment.appointmentPreference}</div>
                </div>
              )}
            </div>
          )}

          <div className="flex items-start gap-2.5 pt-2 border-t border-[#EEF5F8]">
            <Stethoscope className="w-4 h-4 text-[#008B89] shrink-0 mt-0.5" />
            <div>
              <div className="text-[11px] text-[#4C6771]">Doctor</div>
              <div className="font-bold text-[#152C37]">
                {appointment.doctorName || 'Assigned by hospital'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#EEF5F8]">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#008B89] shrink-0" />
              <div>
                <div className="text-[11px] text-[#4C6771]">Date</div>
                <div className="font-bold text-[#152C37] tabular-nums">{appointment.visitDate}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#008B89] shrink-0" />
              <div>
                <div className="text-[11px] text-[#4C6771]">Slot</div>
                <div className="font-bold text-[#152C37] tabular-nums">
                  {appointment.slot || 'Not specified'}
                </div>
              </div>
            </div>
          </div>

          {appointment.notes && (
            <div className="pt-2 border-t border-[#EEF5F8]">
              <div className="text-[11px] text-[#4C6771]">Notes</div>
              <div className="text-xs text-[#152C37] mt-0.5 leading-relaxed">{appointment.notes}</div>
            </div>
          )}

          <p className="pt-2 border-t border-[#EEF5F8] text-[11px] text-[#4C6771] leading-relaxed">
            {isSample
              ? 'Preview-only example. Real appointments must be booked through the hospital’s official website or phone desk.'
              : 'Stored locally on this device for personal reference. Always confirm your slot and present the hospital’s official SMS, email, or printed OP slip at the desk.'}
          </p>

          {(portalUrl || telHref) && (
            <div className="flex flex-wrap gap-2 pt-1">
              {portalUrl && (
                <a
                  href={portalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] px-3 rounded-xl bg-[#EAF6FB] text-[#07585E] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#DFF3F2]"
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>Hospital portal</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
              {telHref && (
                <a
                  href={telHref}
                  className="min-h-[40px] px-3 rounded-xl bg-[#EAF6FB] text-[#07585E] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#DFF3F2]"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call {appointment.hospitalPhone}</span>
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Real Download PNG / PDF & Share Actions */}
      <div className="rounded-2xl bg-white border border-[#D2E8EE] p-3.5 space-y-2.5">
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            disabled={busy !== null}
            onClick={handleDownloadPng}
            className="min-h-[44px] px-2.5 rounded-xl bg-[#EAF6FB] text-[#07585E] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#DFF3F2] cursor-pointer disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{busy === 'png' ? 'Saving…' : 'PNG'}</span>
          </button>

          <button
            type="button"
            disabled={busy !== null}
            onClick={handleDownloadPdf}
            className="min-h-[44px] px-2.5 rounded-xl bg-[#EAF6FB] text-[#07585E] text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#DFF3F2] cursor-pointer disabled:opacity-60"
          >
            <FileDown className="w-3.5 h-3.5" />
            <span>{busy === 'pdf' ? 'Saving…' : 'PDF'}</span>
          </button>

          <button
            type="button"
            disabled={busy !== null}
            onClick={handleShare}
            className="min-h-[44px] px-2.5 rounded-xl bg-[#008B89] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#07585E] cursor-pointer disabled:opacity-60"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>{busy === 'share' ? 'Sharing…' : 'Share'}</span>
          </button>
        </div>
        {exportStatus && (
          <p className="text-xs font-semibold text-[#07585E] text-center" role="status">
            {exportStatus}
          </p>
        )}
      </div>

      {/* Record management actions */}
      {isSample ? (
        onCreateOwn && (
          <button
            type="button"
            onClick={onCreateOwn}
            className="w-full min-h-[48px] px-4 rounded-xl bg-[#008B89] text-white text-sm font-bold inline-flex items-center justify-center gap-2 hover:bg-[#07585E] cursor-pointer"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>Create your own OP card</span>
          </button>
        )
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {(appointment.status === 'draft' ||
            appointment.status === 'request_submitted' ||
            appointment.status === 'awaiting_confirmation' ||
            appointment.status === 'confirmed') && (
            <>
              <button
                type="button"
                onClick={() => onEdit(appointment)}
                className="min-h-[46px] px-4 rounded-xl bg-[#008B89] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#07585E] cursor-pointer"
              >
                <CalendarClock className="w-4 h-4" />
                <span>Edit / Reschedule</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateStatus(appointment.id, 'completed')}
                className="min-h-[46px] px-4 rounded-xl bg-white border border-[#008B89] text-[#07585E] text-sm font-bold inline-flex items-center justify-center gap-1.5 hover:bg-[#EAF6FB] cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Mark completed</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateStatus(appointment.id, 'cancelled')}
                className="min-h-[46px] px-4 rounded-xl bg-white border border-[#DC2626]/35 text-[#B91C1C] text-sm font-bold hover:bg-[#FEE2E2] cursor-pointer"
              >
                Mark cancelled
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => onDelete(appointment.id)}
            className="min-h-[46px] px-4 rounded-xl bg-white border border-[#D2E8EE] text-[#4C6771] text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#FEE2E2] hover:text-[#B91C1C] cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete record</span>
          </button>
        </div>
      )}
    </div>
  );
};
