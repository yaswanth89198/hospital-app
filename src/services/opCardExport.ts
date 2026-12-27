import type { OpAppointment } from './types';

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.length > 0 ? lines : ['—'];
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function renderOpCardToCanvas(appt: OpAppointment): HTMLCanvasElement {
  const W = 1200;
  const H = 760;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const isSample = Boolean(appt.isSample || appt.source === 'sample_preview');
  const isCancelled = appt.status === 'cancelled';

  // Background
  ctx.fillStyle = '#EAF6FB';
  ctx.fillRect(0, 0, W, H);

  // Outer Card
  drawRoundedRect(ctx, 40, 36, W - 80, H - 72, 32);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = isSample ? '#D97706' : '#CFE5EC';
  ctx.stroke();

  // Header band
  ctx.save();
  drawRoundedRect(ctx, 40, 36, W - 80, 178, 32);
  ctx.clip();
  const grad = ctx.createLinearGradient(40, 36, W - 40, 214);
  if (isSample) {
    grad.addColorStop(0, '#B45309');
    grad.addColorStop(1, '#92400E');
  } else if (isCancelled) {
    grad.addColorStop(0, '#475569');
    grad.addColorStop(1, '#334155');
  } else {
    grad.addColorStop(0, '#008B89');
    grad.addColorStop(1, '#07585E');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(40, 36, W - 80, 180);
  ctx.restore();

  // Brand title
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('ANATOSCAN AI  •  OUTPATIENT (OP) CARD', 84, 86);

  // Status pill top-right
  const statusLabelMap: Record<string, string> = {
    draft: 'DRAFT • NOT CONFIRMED',
    request_submitted: 'REQUEST SUBMITTED',
    awaiting_confirmation: 'AWAITING CONFIRMATION',
    confirmed: 'CONFIRMED',
    cancelled: 'CANCELLED',
    completed: 'COMPLETED',
    sample: 'SAMPLE • NOT BOOKED',
  };
  const badgeText = isSample
    ? 'SAMPLE • NOT BOOKED'
    : appt.source === 'api_confirmed'
    ? 'API CONFIRMED'
    : statusLabelMap[appt.status] || 'DRAFT • NOT CONFIRMED';
  ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
  const badgeW = ctx.measureText(badgeText).width + 38;
  drawRoundedRect(ctx, W - 84 - badgeW, 60, badgeW, 42, 21);
  ctx.fillStyle = isSample ? '#FEF3C7' : 'rgba(255,255,255,0.22)';
  ctx.fill();
  ctx.fillStyle = isSample ? '#92400E' : '#FFFFFF';
  ctx.fillText(badgeText, W - 84 - badgeW + 19, 88);

  // Hospital name & reference
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 38px system-ui, -apple-system, sans-serif';
  ctx.fillText(appt.hospitalName.slice(0, 42), 84, 146);

  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  const refLabel = appt.referenceNumber || 'Pending hospital confirmation';
  ctx.fillText(`Reference: ${refLabel}`, 84, 186);

  // Grid details
  const drawField = (
    label: string,
    value: string,
    x: number,
    y: number,
    maxWidth = 490
  ) => {
    ctx.fillStyle = '#5B7680';
    ctx.font = 'bold 16px system-ui, -apple-system, sans-serif';
    ctx.fillText(label.toUpperCase(), x, y);
    ctx.fillStyle = '#152C37';
    ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
    const lines = wrapText(ctx, value || 'Not provided', maxWidth).slice(0, 2);
    lines.forEach((ln, idx) => ctx.fillText(ln, x, y + 34 + idx * 32));
  };

  drawField('Patient Name', appt.patientName || 'Not specified', 84, 272);
  drawField('Department', appt.department || 'General', 620, 272);

  drawField('Date & Preferred Slot', `${appt.visitDate || 'TBD'}${appt.slot ? `  •  ${appt.slot}` : ''}`, 84, 372);
  drawField('Doctor (when known)', appt.doctorName || 'Assigned by hospital', 620, 372);

  drawField('Concern / Symptoms', appt.concern || appt.notes || 'Not specified', 84, 472, 1020);

  // Address row
  ctx.strokeStyle = '#DCEBF0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(84, 578);
  ctx.lineTo(W - 84, 578);
  ctx.stroke();

  ctx.fillStyle = '#4C6771';
  ctx.font = '600 19px system-ui, -apple-system, sans-serif';
  const addrLines = wrapText(ctx, appt.hospitalAddress || '', 1020).slice(0, 2);
  addrLines.forEach((ln, idx) => ctx.fillText(ln, 84, 616 + idx * 26));

  // Footer safety notice
  ctx.fillStyle = isSample ? '#B45309' : '#647C86';
  ctx.font = '600 17px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    isSample
      ? 'PREVIEW ONLY — SAMPLE CARD (NOT A REAL BOOKING). Confirm directly with the official hospital portal or phone.'
      : 'Personal OP reference generated by AnatoScan AI. Always confirm actual slot and ticket directly with the hospital.',
    84,
    696
  );

  // Subtle diagonal watermark for sample cards
  if (isSample) {
    ctx.save();
    ctx.translate(W / 2, H / 2 + 40);
    ctx.rotate(-0.22);
    ctx.fillStyle = 'rgba(217, 119, 6, 0.11)';
    ctx.font = 'bold 92px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SAMPLE • NOT BOOKED', 0, 0);
    ctx.restore();
  }

  return canvas;
}

export async function downloadOpCardPng(appt: OpAppointment): Promise<void> {
  const canvas = renderOpCardToCanvas(appt);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png')
  );
  if (!blob) throw new Error('Unable to generate PNG');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = (appt.hospitalName || 'op-card').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32);
  a.href = url;
  a.download = `anatoscan-op-${slug}${appt.isSample ? '-sample' : ''}.png`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Generates a valid single-page PDF embedding the crisp rendered JPEG OP card.
 * Works fully offline inside sandboxes without window.open / popup blockers.
 */
function buildSingleImagePdfBytes(
  jpegBytes: Uint8Array,
  imgWidth: number,
  imgHeight: number
): Uint8Array<ArrayBuffer> {
  const pageW = 842; // A4 landscape pt
  const pageH = 595;
  const margin = 32;
  const maxW = pageW - margin * 2;
  const maxH = pageH - margin * 2;
  const scale = Math.min(maxW / imgWidth, maxH / imgHeight);
  const drawW = (imgWidth * scale).toFixed(2);
  const drawH = (imgHeight * scale).toFixed(2);
  const offsetX = ((pageW - imgWidth * scale) / 2).toFixed(2);
  const offsetY = ((pageH - imgHeight * scale) / 2).toFixed(2);

  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets: number[] = [0];
  let cursor = 0;

  const pushStr = (s: string) => {
    const b = enc.encode(s);
    chunks.push(b);
    cursor += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(b);
    cursor += b.length;
  };

  pushStr('%PDF-1.3\n%\xE2\xE3\xCF\xD3\n');

  offsets.push(cursor);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  offsets.push(cursor);
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  offsets.push(cursor);
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /XObject << /Im0 4 0 R >> >> /MediaBox [0 0 ${pageW} ${pageH}] /Contents 5 0 R >>\nendobj\n`
  );

  offsets.push(cursor);
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgWidth} /Height ${imgHeight} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  const contentStream = `q\n${drawW} 0 0 ${drawH} ${offsetX} ${offsetY} cm\n/Im0 Do\nQ\n`;
  offsets.push(cursor);
  pushStr(`5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);

  const xrefOffset = cursor;
  pushStr(`xref\n0 ${offsets.length}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
  );

  const out = new Uint8Array(cursor);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.length;
  }
  return out;
}

export async function downloadOpCardPdf(appt: OpAppointment): Promise<void> {
  const canvas = renderOpCardToCanvas(appt);
  const jpegBlob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.92)
  );
  if (!jpegBlob) throw new Error('Unable to generate PDF');
  const buf = await jpegBlob.arrayBuffer();
  const pdfBytes = buildSingleImagePdfBytes(new Uint8Array(buf), canvas.width, canvas.height);
  const pdfBlob = new Blob([pdfBytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(pdfBlob);
  const a = document.createElement('a');
  const slug = (appt.hospitalName || 'op-card').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32);
  a.href = url;
  a.download = `anatoscan-op-${slug}${appt.isSample ? '-sample' : ''}.pdf`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function shareOpCard(appt: OpAppointment): Promise<'shared' | 'copied'> {
  const label = appt.isSample ? 'SAMPLE OP CARD (NOT BOOKED)' : 'AnatoScan AI OP Record';
  const summary = [
    label,
    `Patient: ${appt.patientName || 'Not specified'}`,
    `Hospital: ${appt.hospitalName}`,
    `Department: ${appt.department}`,
    appt.concern ? `Concern: ${appt.concern}` : '',
    `Date: ${appt.visitDate}${appt.slot ? ` · ${appt.slot}` : ''}`,
    appt.doctorName ? `Doctor: ${appt.doctorName}` : '',
    appt.referenceNumber ? `Reference: ${appt.referenceNumber}` : '',
    appt.portalUrl ? `Portal: ${appt.portalUrl}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  if (typeof navigator !== 'undefined' && 'share' in navigator) {
    try {
      await navigator.share({
        title: `${label} — ${appt.hospitalName}`,
        text: summary,
      });
      return 'shared';
    } catch {
      // User cancelled or fallback to clipboard
    }
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    await navigator.clipboard.writeText(summary);
  }
  return 'copied';
}
