import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import { PDFDocument } from 'pdf-lib';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_DOC_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);
const MAX_BASE64_LENGTH = 8 * 1024 * 1024; // ~6MB image (used by legacy observation/label routes)
const MAX_UPLOAD_FILES = 10;
const MAX_SINGLE_FILE_BYTES = 15 * 1024 * 1024; // 15 MB per file (Files API handles >3.5 MB)
const INLINE_DOC_MAX_BYTES = 3.5 * 1024 * 1024; // 3.5 MB threshold -> switch to Files API above
const PDF_PAGES_PER_BATCH = 4;
const MAX_TOTAL_PDF_PAGES = 20;
const OCR_MODEL = 'gemini-3.5-flash-lite';
const OCR_TIMEOUT_MS = 45_000;

const uploadDocMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_SINGLE_FILE_BYTES,
    files: MAX_UPLOAD_FILES,
  },
});

function detectActualMime(buf: Buffer): string | null {
  if (buf.length >= 5 && buf.subarray(0, 5).toString('ascii') === '%PDF-') {
    return 'application/pdf';
  }
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return 'image/png';
  }
  if (
    buf.length >= 12 &&
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

interface PreparedBatch {
  label: string;
  parts: Array<{ mimeType: string; buffer: Buffer; displayName: string }>;
}

async function prepareDocumentBatches(
  files: Express.Multer.File[]
): Promise<
  | { ok: true; batches: PreparedBatch[]; totalPages: number }
  | { ok: false; status: number; error: string }
> {
  if (!files || files.length === 0) {
    return { ok: false, status: 400, error: 'Please attach at least one prescription or report file.' };
  }

  let totalPages = 0;
  const batches: PreparedBatch[] = [];
  let pendingImageParts: Array<{ mimeType: string; buffer: Buffer; displayName: string }> = [];

  const flushImages = () => {
    if (pendingImageParts.length === 0) return;
    batches.push({
      label: `Image batch (${pendingImageParts.length} page${pendingImageParts.length > 1 ? 's' : ''})`,
      parts: pendingImageParts,
    });
    pendingImageParts = [];
  };

  for (let i = 0; i < files.length; i += 1) {
    const file = files[i];
    if (!file.buffer || file.buffer.length === 0) {
      return {
        ok: false,
        status: 400,
        error: `File "${file.originalname}" is empty.`,
      };
    }
    const detected = detectActualMime(file.buffer);
    if (!detected || !ALLOWED_DOC_MIMES.has(detected)) {
      return {
        ok: false,
        status: 400,
        error: `Unsupported or corrupted file "${file.originalname}". Only valid PDF, JPG, JPEG, PNG, and WebP files are accepted.`,
      };
    }

    if (detected === 'application/pdf') {
      flushImages();
      let pdfDoc: PDFDocument;
      let pageCount = 0;
      try {
        pdfDoc = await PDFDocument.load(file.buffer, { ignoreEncryption: false });
        pageCount = pdfDoc.getPageCount();
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        const encrypted = /encrypt/i.test(msg);
        return {
          ok: false,
          status: 400,
          error: encrypted
            ? `The PDF "${file.originalname}" is password-protected. Please unlock it before uploading.`
            : `The PDF "${file.originalname}" appears to be damaged, truncated, or invalid.`,
        };
      }
      if (!Number.isFinite(pageCount) || pageCount === 0) {
        return {
          ok: false,
          status: 400,
          error: `The PDF "${file.originalname}" contains no readable pages.`,
        };
      }
      totalPages += pageCount;
      if (totalPages > MAX_TOTAL_PDF_PAGES) {
        return {
          ok: false,
          status: 400,
          error: `This upload has ${totalPages} pages. Please upload up to ${MAX_TOTAL_PDF_PAGES} pages at a time.`,
        };
      }

      if (pageCount <= PDF_PAGES_PER_BATCH) {
        batches.push({
          label: `${file.originalname} (${pageCount} page${pageCount > 1 ? 's' : ''})`,
          parts: [
            {
              mimeType: 'application/pdf',
              buffer: file.buffer,
              displayName: `doc_${i + 1}.pdf`,
            },
          ],
        });
      } else {
        for (let start = 0; start < pageCount; start += PDF_PAGES_PER_BATCH) {
          const end = Math.min(start + PDF_PAGES_PER_BATCH, pageCount);
          const subDoc = await PDFDocument.create();
          const indices = Array.from({ length: end - start }, (_, k) => start + k);
          const copied = await subDoc.copyPages(pdfDoc, indices);
          copied.forEach((p) => subDoc.addPage(p));
          const subBytes = await subDoc.save();
          batches.push({
            label: `${file.originalname} (pages ${start + 1}–${end})`,
            parts: [
              {
                mimeType: 'application/pdf',
                buffer: Buffer.from(subBytes),
                displayName: `doc_${i + 1}_p${start + 1}_${end}.pdf`,
              },
            ],
          });
        }
      }
    } else {
      totalPages += 1;
      if (totalPages > MAX_TOTAL_PDF_PAGES) {
        return {
          ok: false,
          status: 400,
          error: `Too many pages (${totalPages}). Please upload up to ${MAX_TOTAL_PDF_PAGES} pages at a time.`,
        };
      }
      pendingImageParts.push({
        mimeType: detected,
        buffer: file.buffer,
        displayName: `img_${i + 1}`,
      });
      if (pendingImageParts.length >= PDF_PAGES_PER_BATCH) {
        flushImages();
      }
    }
  }
  flushImages();

  return { ok: true, batches, totalPages };
}

type OcrInputBlock =
  | { type: 'document'; mime_type: 'application/pdf'; data: string }
  | { type: 'document'; mime_type: 'application/pdf'; uri: string }
  | { type: 'image'; mime_type: string; data: string }
  | { type: 'image'; mime_type: string; uri: string }
  | { type: 'text'; text: string };

async function runGeminiBatchWithFallback(options: {
  ai: GoogleGenAI;
  batch: PreparedBatch;
  systemInstruction: string;
  promptText: string;
  schema: Record<string, unknown>;
  signal: AbortSignal;
  thinkingLevel?: 'minimal' | 'low';
}): Promise<string> {
  const { ai, batch, systemInstruction, promptText, schema, signal, thinkingLevel = 'minimal' } = options;
  const uploadedFileNames: string[] = [];

  try {
    const inputBlocks: OcrInputBlock[] = [];
    for (const part of batch.parts) {
      if (signal.aborted) {
        const abortErr = new Error('Scan cancelled or timed out.');
        abortErr.name = 'AbortError';
        throw abortErr;
      }

      if (part.buffer.length <= INLINE_DOC_MAX_BYTES) {
        const b64 = part.buffer.toString('base64');
        if (part.mimeType === 'application/pdf') {
          inputBlocks.push({ type: 'document', mime_type: 'application/pdf', data: b64 });
        } else {
          inputBlocks.push({ type: 'image', mime_type: part.mimeType, data: b64 });
        }
      } else {
        // Use Gemini Files API for larger files & poll until ACTIVE
        const blob = new Blob([new Uint8Array(part.buffer)], { type: part.mimeType });
        const uploaded = await ai.files.upload({
          file: blob,
          config: { mimeType: part.mimeType, displayName: part.displayName },
        });
        if (uploaded.name) uploadedFileNames.push(uploaded.name);
        let ready = uploaded;
        const pollDeadline = Date.now() + 30_000;
        while (ready.state === 'PROCESSING') {
          if (signal.aborted || Date.now() > pollDeadline) {
            throw new Error('Timed out waiting for uploaded file to become ready.');
          }
          await new Promise((r) => setTimeout(r, 800));
          ready = await ai.files.get({ name: ready.name! });
        }
        if (ready.state !== 'ACTIVE' || !ready.uri) {
          throw new Error('Uploaded file could not be processed by the document reader.');
        }
        if (part.mimeType === 'application/pdf') {
          inputBlocks.push({ type: 'document', mime_type: 'application/pdf', uri: ready.uri });
        } else {
          inputBlocks.push({ type: 'image', mime_type: part.mimeType, uri: ready.uri });
        }
      }
    }

    inputBlocks.push({ type: 'text', text: promptText });

    const interactionPromise = ai.interactions.create({
      model: OCR_MODEL,
      store: false,
      generation_config: { thinking_level: thinkingLevel },
      system_instruction: systemInstruction,
      input: inputBlocks,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema,
      },
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      const onAbort = () => {
        const err = new Error('Scan cancelled or timed out.');
        err.name = 'AbortError';
        reject(err);
      };
      if (signal.aborted) {
        onAbort();
        return;
      }
      signal.addEventListener('abort', onAbort, { once: true });
    });

    const interaction = await Promise.race([interactionPromise, timeoutPromise]);
    return interaction.output_text?.trim() || '{}';
  } finally {
    // Always delete temporary Files API uploads so no patient docs persist
    for (const fileName of uploadedFileNames) {
      try {
        await ai.files.delete({ name: fileName });
      } catch {
        // Ignore cleanup failures silently
      }
    }
  }
}

function classifyGeminiError(err: unknown, contextLabel: string): { status: number; error: string } {
  const e = err as { status?: number; message?: string; name?: string } | undefined;
  const msg = String(e?.message || '');
  const status = Number(e?.status || 0);

  if (e?.name === 'AbortError' || /cancel|timeout|timed out/i.test(msg)) {
    return {
      status: 504,
      error: `${contextLabel} timed out or was cancelled. Try uploading fewer pages or a clearer scan.`,
    };
  }
  if (status === 401 || status === 403 || /api key|unauth|permission|forbidden/i.test(msg)) {
    return {
      status: 502,
      error: 'Document OCR authentication failed. Check that GEMINI_API_KEY is valid in server secrets.',
    };
  }
  if (status === 429 || /quota|rate limit|resource exhausted/i.test(msg)) {
    return {
      status: 429,
      error: 'Document OCR quota or rate limit was reached. Please wait a moment and retry.',
    };
  }
  if (status === 404 || /model.*not found|unsupported model/i.test(msg)) {
    return {
      status: 502,
      error: `The configured OCR model (${OCR_MODEL}) is currently unavailable in this region.`,
    };
  }
  if (status === 413 || /context|token limit|too large|payload/i.test(msg)) {
    return {
      status: 413,
      error: 'The document exceeded processing size limits. Please split it into smaller batches and retry.',
    };
  }
  if (/network|fetch failed|enotfound|econnrefused/i.test(msg)) {
    return {
      status: 502,
      error: 'Network error while reaching the document OCR service. Please check connectivity and retry.',
    };
  }
  if (err instanceof SyntaxError) {
    return {
      status: 502,
      error: `${contextLabel} returned an unreadable response. Please try again with a clearer image or PDF.`,
    };
  }
  return {
    status: 502,
    error: `${contextLabel} could not be completed. Please retry with a clearer photo or valid PDF.`,
  };
}

function handleUploadMiddleware(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  uploadDocMiddleware.array('files', MAX_UPLOAD_FILES)(req, res, (err: unknown) => {
    if (!err) return next();
    const mErr = err as { code?: string; message?: string };
    if (mErr?.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'Each uploaded file must be 15 MB or smaller.' });
    }
    if (mErr?.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({ error: `Upload up to ${MAX_UPLOAD_FILES} files at a time.` });
    }
    return res.status(400).json({ error: 'Invalid multipart upload. Please reselect your file(s).' });
  });
}

const TRANSLATE_LANGUAGE_LABELS: Record<string, string> = {
  en: 'English',
  te: 'Telugu (in native Telugu script)',
  'te-Latn': 'Telugu written phonetically in English/Latin letters (Tenglish transliteration — natural spoken Telugu written using English alphabet only, e.g., "Ee mandu doctor salahatho teesukovali")',
  hi: 'Hindi (Devanagari script)',
  ta: 'Tamil (Tamil script)',
  kn: 'Kannada (Kannada script)',
  ml: 'Malayalam (Malayalam script)',
  bn: 'Bengali (Bengali script)',
  mr: 'Marathi (Devanagari script)',
  gu: 'Gujarati (Gujarati script)',
  pa: 'Punjabi (Gurmukhi script)',
  ur: 'Urdu (Perso-Arabic script)',
  as: 'Assamese (Assamese script)',
  or: 'Odia (Odia script)',
  sa: 'Sanskrit (Devanagari script)',
  kok: 'Konkani (Devanagari script)',
  ks: 'Kashmiri (Perso-Arabic script)',
  ne: 'Nepali (Devanagari script)',
  sd: 'Sindhi (Perso-Arabic script)',
  mni: 'Manipuri / Meitei (Meitei Mayek script)',
  brx: 'Bodo (Devanagari script)',
  doi: 'Dogri (Devanagari script)',
  mai: 'Maithili (Devanagari script)',
  sat: 'Santali (Ol Chiki script)',
};

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers (preserve iframe compatibility for preview environments)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(self), geolocation=(self), microphone=(self)');
    if (isProduction) {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  // Prevent search engines from indexing private/dynamic API endpoints
  app.use('/api', (_req, res, next) => {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow');
    next();
  });

  // Lightweight sliding-window rate limiter (skips /api/health)
  const rateBuckets = new Map<string, { count: number; resetAt: number }>();
  app.use('/api', (req, res, next) => {
    if (req.path === '/health') return next();
    const now = Date.now();
    const windowMs = 60_000;
    const isExpensiveAi =
      req.method === 'POST' &&
      /^\/(observe|prescription|report|medicine|pharmacy\/import|translate)/.test(req.path);
    const maxRequests = isExpensiveAi ? 25 : 180;
    const clientIp = (req.ip || req.socket.remoteAddress || 'unknown').slice(0, 64);
    const bucketKey = `${clientIp}:${isExpensiveAi ? 'ai' : 'std'}`;
    const existing = rateBuckets.get(bucketKey);
    if (!existing || now > existing.resetAt) {
      rateBuckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
      if (rateBuckets.size > 5000) {
        for (const [k, v] of rateBuckets) {
          if (now > v.resetAt) rateBuckets.delete(k);
        }
      }
      return next();
    }
    existing.count += 1;
    if (existing.count > maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
        retryAfterSeconds: retryAfterSec,
      });
    }
    next();
  });

  app.use(express.json({ limit: '10mb' }));

  const resolvePublicBaseUrl = (req: express.Request): string => {
    const envUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
    if (envUrl && /^https?:\/\//i.test(envUrl) && !envUrl.includes('MY_APP_URL')) {
      return envUrl;
    }
    const protoHeader = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
      .split(',')[0]
      .trim();
    const proto = protoHeader === 'http' || protoHeader === 'https' ? protoHeader : 'https';
    const hostHeader = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000')
      .split(',')[0]
      .trim();
    const safeHost = /^[a-z0-9.-]+(:\d+)?$/i.test(hostHeader) ? hostHeader : 'localhost:3000';
    return `${proto}://${safeHost}`;
  };

  app.get('/robots.txt', (req, res) => {
    const base = resolvePublicBaseUrl(req);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(
      [
        'User-agent: *',
        'Allow: /',
        'Allow: /privacy.html',
        'Allow: /terms.html',
        'Disallow: /api/',
        'Disallow: /account',
        'Disallow: /reports',
        'Disallow: /prescriptions',
        'Disallow: /uploads',
        'Disallow: /my-op',
        'Disallow: /dashboard',
        '',
        `Sitemap: ${base}/sitemap.xml`,
        '',
      ].join('\n')
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const base = resolvePublicBaseUrl(req);
    const today = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(
      [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        '  <url>',
        `    <loc>${base}/</loc>`,
        `    <lastmod>${today}</lastmod>`,
        '    <changefreq>weekly</changefreq>',
        '    <priority>1.0</priority>',
        '  </url>',
        '  <url>',
        `    <loc>${base}/privacy.html</loc>`,
        `    <lastmod>${today}</lastmod>`,
        '    <changefreq>monthly</changefreq>',
        '    <priority>0.5</priority>',
        '  </url>',
        '  <url>',
        `    <loc>${base}/terms.html</loc>`,
        `    <lastmod>${today}</lastmod>`,
        '    <changefreq>monthly</changefreq>',
        '    <priority>0.5</priority>',
        '  </url>',
        '</urlset>',
        '',
      ].join('\n')
    );
  });

  app.get('/api/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      environment: isProduction ? 'production' : 'development',
      visionConfigured: Boolean(process.env.GEMINI_API_KEY),
      mapsConfigured: Boolean(process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY),
      supabaseConfigured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY),
      webPushConfigured: Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY),
      uptimeSeconds: Math.round(process.uptime()),
    });
  });

  /**
   * Honest push-capability status endpoint. Background server-initiated Web Push
   * requires VAPID keys configured on the server; client-side Service Worker
   * notifications work locally when granted by the user.
   */
  app.get('/api/push/status', (_req, res) => {
    const configured = Boolean(process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);
    res.json({
      configured,
      publicKey: configured ? process.env.VAPID_PUBLIC_KEY : null,
      note: configured
        ? 'Server Web Push keys are configured.'
        : 'Server-side Web Push (VAPID) is not configured in this environment. In-app and local browser notifications remain active when permitted.',
    });
  });

  /**
   * Optional consented external visual description endpoint.
   * Strictly describes visible surface features ONLY — never diagnoses,
   * predicts internal tissue injury, fractures, infections, or risk scores.
   * Uses stateless store: false so end-user photos are not retained.
   */
  app.post('/api/observe', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.json({
        mode: 'unavailable',
        summary:
          'Server-side visual observation is not configured in this environment. Continuing safely with local symptom guidance only.',
        visibleFeatures: [],
        uncertaintyNote: 'No photo was processed or stored by any external AI model.',
        requiresConfirmation: false,
      });
    }

    const { imageDataUrl, regionName } = req.body ?? {};
    if (typeof imageDataUrl !== 'string' || !imageDataUrl.startsWith('data:image/')) {
      return res.status(400).json({
        mode: 'unavailable',
        summary: 'Invalid image payload. Please select a JPEG, PNG, or WebP photo.',
        visibleFeatures: [],
        uncertaintyNote: 'Cannot assess.',
        requiresConfirmation: false,
      });
    }

    const match = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/);
    if (!match) {
      return res.status(400).json({
        mode: 'unavailable',
        summary: 'Unsupported image format.',
        visibleFeatures: [],
        uncertaintyNote: 'Cannot assess.',
        requiresConfirmation: false,
      });
    }

    const mimeType = match[1].toLowerCase();
    const base64Data = match[2].replace(/\s+/g, '');

    if (!ALLOWED_MIMES.has(mimeType) || base64Data.length > MAX_BASE64_LENGTH) {
      return res.status(400).json({
        mode: 'unavailable',
        summary: 'Image must be a JPEG, PNG, or WebP under 6 MB.',
        visibleFeatures: [],
        uncertaintyNote: 'Cannot assess.',
        requiresConfirmation: false,
      });
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const safeRegion = typeof regionName === 'string' ? regionName.slice(0, 80) : 'selected body area';

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are an anatomy education visual-description helper. Describe ONLY clearly visible external surface characteristics in plain cautious language (e.g., apparent redness, lighting shadow, small surface scrape, blurriness). STRICTLY PROHIBITED: diagnosing disease, naming conditions, claiming fracture/ligament/nerve injury/infection/cancer, estimating pain, inferring patient identity, giving percentages/confidence scores, or recommending medications. If image quality is poor or unclear, say you cannot assess reliably.',
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: base64Data,
          },
          {
            type: 'text',
            text: `The user manually marked the body region "${safeRegion}". Describe only visible external surface features with clear uncertainty and ask the user to confirm.`,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: {
                type: 'string',
                description: 'Short cautious plain-language summary of visible surface appearance only.',
              },
              visibleFeatures: {
                type: 'array',
                items: { type: 'string' },
                description: 'Up to 4 short bullet descriptions of visible surface traits or photo quality limits.',
              },
              uncertaintyNote: {
                type: 'string',
                description: 'Clear reminder that photos cannot see deeper tissue, measure pain, or diagnose.',
              },
            },
            required: ['summary', 'visibleFeatures', 'uncertaintyNote'],
          },
        },
      });

      const raw = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(raw) as {
        summary?: string;
        visibleFeatures?: string[];
        uncertaintyNote?: string;
      };

      return res.json({
        mode: 'gemini',
        summary:
          parsed.summary ||
          'Unable to reliably describe visible surface features from this photo.',
        visibleFeatures: Array.isArray(parsed.visibleFeatures)
          ? parsed.visibleFeatures.slice(0, 4).map(String)
          : [],
        uncertaintyNote:
          parsed.uncertaintyNote ||
          'Ordinary photos cannot diagnose medical conditions or assess tissue beneath the skin.',
        requiresConfirmation: true,
      });
    } catch (err) {
      console.error('Observation error:', err);
      return res.status(502).json({
        mode: 'unavailable',
        summary:
          'Visual observation could not be completed right now. Please rely on your own symptom inputs and consult a clinician if concerned.',
        visibleFeatures: [],
        uncertaintyNote: 'No diagnosis or internal assessment was made.',
        requiresConfirmation: false,
      });
    }
  });

  /**
   * Server-side proxy for Google Places API (New) photo media.
   * Keeps API keys off the client URL and streams real photo bytes cleanly.
   */
  app.get('/api/places/photo', async (req, res) => {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;
    const name = typeof req.query.name === 'string' ? req.query.name.trim() : '';
    const maxWidth = Math.min(Math.max(Number(req.query.maxWidth) || 800, 100), 1600);
    const maxHeight = Math.min(Math.max(Number(req.query.maxHeight) || 520, 100), 1600);

    if (!apiKey) {
      return res.status(503).json({ error: 'Google Maps API key not configured on server.' });
    }
    if (!/^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/.test(name)) {
      return res.status(400).json({ error: 'Invalid Places photo resource name.' });
    }

    try {
      const metaUrl = `https://places.googleapis.com/v1/${name}/media?maxWidthPx=${maxWidth}&maxHeightPx=${maxHeight}&skipHttpRedirect=true`;
      const metaResp = await fetch(metaUrl, {
        headers: {
          'X-Goog-Api-Key': apiKey,
          'User-Agent': 'AnatoScan-AI/1.0',
        },
      });
      if (!metaResp.ok) {
        return res.status(metaResp.status === 404 ? 404 : 502).json({
          error: 'Unable to resolve Place photo URI.',
          status: metaResp.status,
        });
      }
      const meta = (await metaResp.json()) as { photoUri?: string };
      if (!meta.photoUri || !/^https:\/\/[a-z0-9.-]*googleusercontent\.com\//i.test(meta.photoUri)) {
        return res.status(404).json({ error: 'No valid photoUri returned by Google Places.' });
      }

      const imgResp = await fetch(meta.photoUri, {
        headers: { 'User-Agent': 'AnatoScan-AI/1.0' },
      });
      if (!imgResp.ok) {
        return res.status(502).json({ error: 'Failed to retrieve Place photo bytes.' });
      }
      const contentType = imgResp.headers.get('content-type') || 'image/jpeg';
      if (!contentType.startsWith('image/')) {
        return res.status(502).json({ error: 'Upstream photo response was not an image.' });
      }
      const buf = Buffer.from(await imgResp.arrayBuffer());
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=1800');
      return res.send(buf);
    } catch (err) {
      console.error('Places photo proxy error:', err);
      return res.status(502).json({ error: 'Place photo proxy failed.' });
    }
  });

  /**
   * Server-side lookup returning real Places API (New) photo resource names
   * and author attributions for a given Google Place ID.
   */
  app.get('/api/places/photos', async (req, res) => {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;
    const placeId = typeof req.query.placeId === 'string' ? req.query.placeId.trim() : '';

    if (!apiKey) {
      return res.status(503).json({ photos: [], error: 'Google Maps API key not configured on server.' });
    }
    if (!/^[A-Za-z0-9_-]{8,200}$/.test(placeId)) {
      return res.status(400).json({ photos: [], error: 'Invalid Place ID.' });
    }

    try {
      const resp = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`, {
        headers: {
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'id,displayName,photos',
          'User-Agent': 'AnatoScan-AI/1.0',
        },
      });
      if (!resp.ok) {
        return res.status(resp.status === 404 ? 404 : 502).json({
          photos: [],
          error: 'Google Places API (New) could not fetch photos for this place.',
        });
      }
      const data = (await resp.json()) as {
        photos?: {
          name?: string;
          authorAttributions?: { displayName?: string; uri?: string }[];
        }[];
      };
      const photos = (data.photos || []).slice(0, 6).flatMap((ph) => {
        if (!ph.name || !/^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/.test(ph.name)) {
          return [];
        }
        return [
          {
            photoName: ph.name,
            url: `/api/places/photo?name=${encodeURIComponent(ph.name)}&maxWidth=800&maxHeight=520`,
            attributions: (ph.authorAttributions || [])
              .filter((a) => Boolean(a.displayName))
              .map((a) => ({
                displayName: String(a.displayName),
                uri: typeof a.uri === 'string' && a.uri.startsWith('https://') ? a.uri : null,
              })),
          },
        ];
      });
      res.setHeader('Cache-Control', 'no-store');
      return res.json({ photos });
    } catch (err) {
      console.error('Places photos metadata error:', err);
      return res.status(502).json({ photos: [], error: 'Unable to fetch Places photos.' });
    }
  });

  /**
   * Server-side multi-query Google Places API (New) hospital search.
   * - Geocodes exact town + state query when supplied
   * - Combines searchNearby (primary type hospital) + targeted government/area/district/CHC/PHC text queries
   * - Paginates text searches when nextPageToken is returned
   * - Deduplicates by place ID and normalized name+locality
   * - Strictly excludes veterinary hospitals, animal clinics, pet services, and irrelevant businesses
   * - Prioritizes wide exterior/facility photo references (never cached as expiring URLs)
   * - Never fabricates hospitals, addresses, phone numbers, coordinates, or photos
   */
  app.get('/api/hospitals/search', async (req, res) => {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error: 'Google Maps API key not configured on server.',
        code: 'NO_SERVER_KEY',
        hospitals: [],
      });
    }

    const rawQuery = typeof req.query.query === 'string' ? req.query.query.trim() : '';
    const rawLat = req.query.lat !== undefined ? Number(req.query.lat) : NaN;
    const rawLng = req.query.lng !== undefined ? Number(req.query.lng) : NaN;
    const radiusMeters = Math.min(Math.max(Number(req.query.radius) || 5000, 1000), 50000);

    const hasExplicitPoint = Number.isFinite(rawLat) && Number.isFinite(rawLng) && Math.abs(rawLat) <= 90 && Math.abs(rawLng) <= 180;
    if (!rawQuery && !hasExplicitPoint) {
      return res.status(400).json({ error: 'Provide either a town/locality query or valid lat/lng coordinates.', hospitals: [] });
    }

    const fieldMask =
      'places.id,places.displayName,places.location,places.formattedAddress,places.googleMapsUri,places.nationalPhoneNumber,places.internationalPhoneNumber,places.photos,places.types,places.primaryTypeDisplayName';

    const haversineServerKm = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
      const R = 6371;
      const dLat = ((b.lat - a.lat) * Math.PI) / 180;
      const dLng = ((b.lng - a.lng) * Math.PI) / 180;
      const s1 = Math.sin(dLat / 2);
      const s2 = Math.sin(dLng / 2);
      const h = s1 * s1 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * s2 * s2;
      return Number((2 * R * Math.asin(Math.min(1, Math.sqrt(h)))).toFixed(1));
    };

    const isVetOrIrrelevant = (name: string, primaryType: string, types: string[]): boolean => {
      if (!name) return true;
      if (types.some((t) => t === 'veterinary_care' || t === 'pet_store' || t === 'animal_shelter')) return true;
      if (/\b(vet|veterinary|veterinarian|animal hospital|animal clinic|animal care|pet hospital|pet clinic|pet care|pet shop|cattle|livestock|poultry|dog|dogs|cat|cats|canine|feline|equine|avian|pashu|pashuvydyasala|goshala|gosala|zoo|aquarium|fisheries|medical store|medicals|chemist|pharmacy|drug store|apollo pharmacy|medplus|opticals|optical)\b/i.test(name)) {
        return true;
      }
      if (/\b(vet|veterinary|animal|pet)\b/i.test(primaryType)) return true;
      const isHosp = types.includes('hospital') || /hospital|health cent|medical cent|infirmary/i.test(`${name} ${primaryType}`);
      if (!isHosp && types.length > 0 && types.every((t) => ['pharmacy', 'drugstore', 'dental_clinic', 'dentist', 'physiotherapist', 'spa', 'beauty_salon', 'gym'].includes(t))) {
        return true;
      }
      return false;
    };

    const classifyOwnership = (name: string): 'government' | 'private' | 'unclassified' => {
      const n = name.toLowerCase();
      if (
        /\b(government|govt\.?|gov\.|district hospital|general hospital|area hospital|primary health|uphc|phc|chc|community health|sub[- ]?cent|civil hospital|taluk hospital|mandal hospital|municipal hospital|corporation hospital|teaching hospital|aiims|esi |esic|railway hospital|army hospital|command hospital|navy hospital|air force hospital|military hospital|cantonment|medical college hospital|apvvp|tvvp|sarkari|prabhutva|nims|pbm|safdarjung|ggmc|ggh|osmania|gandhi hospital|king george|kgh|state hospital|public health)\b/.test(n)
      ) {
        return 'government';
      }
      if (
        /\b(apollo|fortis|max |manipal|narayana|yashoda|kims|aig|care hospital|rainbow|medicover|aster|gleneagles|columbia asia|medanta|kokilaben|lilavati|wockhardt|hcg|continental|sunshine|kamineni|star hospital|citizens|virinchi|private|pvt\.?|trust hospital|charitable|multi[- ]?special|super[- ]?special|clinic|nursing home|healthcare|polyclinic|maternity home|eye care|heart institute)\b/.test(n)
      ) {
        return 'private';
      }
      return 'unclassified';
    };

    type RawPlace = {
      id?: string;
      displayName?: { text?: string };
      location?: { latitude?: number; longitude?: number };
      formattedAddress?: string;
      googleMapsUri?: string;
      nationalPhoneNumber?: string;
      internationalPhoneNumber?: string;
      primaryTypeDisplayName?: { text?: string };
      types?: string[];
      photos?: {
        name?: string;
        widthPx?: number;
        heightPx?: number;
        authorAttributions?: { displayName?: string; uri?: string }[];
      }[];
    };

    const callPlacesPost = async (url: string, body: Record<string, unknown>, customMask = fieldMask) => {
      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': customMask,
          'User-Agent': 'AnatoScan-AI/1.0',
        },
        body: JSON.stringify(body),
      });
      if (!resp.ok) {
        const text = await resp.text().catch(() => '');
        const err = new Error(`Places API error ${resp.status}: ${text.slice(0, 180)}`) as Error & { status?: number };
        err.status = resp.status;
        throw err;
      }
      return (await resp.json()) as { places?: RawPlace[]; nextPageToken?: string };
    };

    try {
      let center: { lat: number; lng: number } | null = hasExplicitPoint
        ? { lat: rawLat, lng: rawLng }
        : null;
      let locationLabel = rawQuery || `${rawLat.toFixed(4)}, ${rawLng.toFixed(4)}`;

      // Step 1: Geocode town/locality query via Places API (New) text search
      if (!center && rawQuery) {
        const geoRes = await callPlacesPost(
          'https://places.googleapis.com/v1/places:searchText',
          {
            textQuery: rawQuery,
            maxResultCount: 1,
            languageCode: 'en',
            regionCode: 'IN',
          },
          'places.id,places.displayName,places.formattedAddress,places.location'
        );
        const anchor = geoRes.places?.[0];
        if (!anchor?.location || typeof anchor.location.latitude !== 'number' || typeof anchor.location.longitude !== 'number') {
          return res.status(404).json({
            error: `Could not locate "${rawQuery}". Try including the town and state name (e.g., Kanigiri, Andhra Pradesh).`,
            hospitals: [],
          });
        }
        center = { lat: anchor.location.latitude, lng: anchor.location.longitude };
        locationLabel = anchor.displayName?.text || anchor.formattedAddress || rawQuery;
      }

      if (!center) {
        return res.status(400).json({ error: 'Unable to determine search center.', hospitals: [] });
      }

      const safePlaceBias = {
        circle: {
          center: { latitude: center.lat, longitude: center.lng },
          radius: radiusMeters,
        },
      };

      const targetTown = rawQuery || locationLabel;
      const queryErrors: string[] = [];
      const handleSubQueryError = (tag: string, e: unknown) => {
        const status = (e as { status?: number }).status;
        if (status === 429 || status === 403) throw e;
        const msg = e instanceof Error ? e.message : String(e);
        queryErrors.push(`${tag}: ${msg.slice(0, 120)}`);
        console.warn(`[hospitals/search] ${tag} failed:`, msg.slice(0, 180));
        return { places: [] as RawPlace[], nextPageToken: undefined };
      };

      const nearbyPromise = callPlacesPost('https://places.googleapis.com/v1/places:searchNearby', {
        includedPrimaryTypes: ['hospital'],
        excludedTypes: ['veterinary_care'],
        maxResultCount: 20,
        languageCode: 'en',
        locationRestriction: safePlaceBias,
      }).catch((e) => handleSubQueryError('searchNearby', e));

      const govtQueryPromise = callPlacesPost('https://places.googleapis.com/v1/places:searchText', {
        textQuery: `Government Hospital Area Hospital Community Health Centre in ${targetTown}`,
        maxResultCount: 20,
        languageCode: 'en',
        regionCode: 'IN',
        locationBias: safePlaceBias,
      }).catch((e) => handleSubQueryError('govtSearch', e));

      const phcQueryPromise = callPlacesPost('https://places.googleapis.com/v1/places:searchText', {
        textQuery: `District Hospital Primary Health Centre PHC Civil Hospital in ${targetTown}`,
        maxResultCount: 20,
        languageCode: 'en',
        regionCode: 'IN',
        locationBias: safePlaceBias,
      }).catch((e) => handleSubQueryError('phcSearch', e));

      const generalTextPromise = callPlacesPost('https://places.googleapis.com/v1/places:searchText', {
        textQuery: `hospitals emergency care in ${targetTown}`,
        maxResultCount: 20,
        languageCode: 'en',
        regionCode: 'IN',
        locationBias: safePlaceBias,
      }).catch((e) => handleSubQueryError('generalSearch', e));

      const [nearbyRes, govtRes, phcRes, generalRes] = await Promise.all([
        nearbyPromise,
        govtQueryPromise,
        phcQueryPromise,
        generalTextPromise,
      ]);

      if (queryErrors.length === 4) {
        return res.status(502).json({
          error: 'Google Places search requests failed. Please retry shortly.',
          code: 'PLACES_QUERY_FAILED',
          hospitals: [],
        });
      }

      const rawCombined: RawPlace[] = [
        ...(nearbyRes.places || []),
        ...(govtRes.places || []),
        ...(phcRes.places || []),
        ...(generalRes.places || []),
      ];

      // Fetch page 2 of general text search when available
      if (generalRes.nextPageToken) {
        try {
          const page2 = await callPlacesPost('https://places.googleapis.com/v1/places:searchText', {
            textQuery: `hospitals emergency care in ${targetTown}`,
            maxResultCount: 20,
            languageCode: 'en',
            regionCode: 'IN',
            locationBias: safePlaceBias,
            pageToken: generalRes.nextPageToken,
          });
          rawCombined.push(...(page2.places || []));
        } catch {
          // Non-fatal pagination error
        }
      }

      const maxAllowedKm = Math.max((radiusMeters / 1000) * 1.35, radiusMeters / 1000 + 2);
      const seenIds = new Set<string>();
      const seenNameAddr = new Set<string>();
      let excludedNonHumanCount = 0;

      const checkedAt = `Updated ${new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
      })}`;

      const hospitals = [];
      for (const p of rawCombined) {
        const id = p.id;
        const lat = p.location?.latitude;
        const lng = p.location?.longitude;
        if (!id || typeof lat !== 'number' || typeof lng !== 'number') continue;
        if (seenIds.has(id)) continue;

        const name = (p.displayName?.text || '').trim();
        const primaryType = p.primaryTypeDisplayName?.text || '';
        const types = Array.isArray(p.types) ? p.types : [];

        if (isVetOrIrrelevant(name, primaryType, types)) {
          excludedNonHumanCount += 1;
          continue;
        }

        const address = (p.formattedAddress || 'Address not provided by Google Places').trim();
        const normKey = `${name.toLowerCase().replace(/[^a-z0-9]/g, '')}|${address.toLowerCase().slice(0, 24).replace(/[^a-z0-9]/g, '')}`;
        if (seenNameAddr.has(normKey)) continue;

        const straightLineKm = haversineServerKm(center, { lat, lng });
        if (straightLineKm > maxAllowedKm) continue;

        seenIds.add(id);
        seenNameAddr.add(normKey);

        // Prioritize landscape / exterior-friendly wide photo references (never cache expiring URLs)
        const sortedPhotos = [...(p.photos || [])]
          .filter((ph) => ph.name && /^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/.test(ph.name))
          .sort((a, b) => {
            const aWide = (a.widthPx || 0) >= (a.heightPx || 0) ? 1 : 0;
            const bWide = (b.widthPx || 0) >= (b.heightPx || 0) ? 1 : 0;
            return bWide - aWide;
          })
          .slice(0, 1)
          .map((ph) => ({
            photoName: ph.name!,
            url: `/api/places/photo?name=${encodeURIComponent(ph.name!)}&maxWidth=800&maxHeight=520`,
            attributions: (ph.authorAttributions || [])
              .filter((a) => Boolean(a.displayName))
              .map((a) => ({
                displayName: String(a.displayName),
                uri: typeof a.uri === 'string' && a.uri.startsWith('https://') ? a.uri : null,
              })),
          }));

        const phone = p.internationalPhoneNumber || p.nationalPhoneNumber || null;
        const ownership = classifyOwnership(name);

        hospitals.push({
          id,
          name,
          address,
          location: { lat, lng },
          phone,
          phoneLabel: phone || 'Phone not listed',
          website: null,
          openNow: null,
          openingHoursText: [],
          rating: null,
          userRatingCount: null,
          googleMapsUri: typeof p.googleMapsUri === 'string' && p.googleMapsUri.startsWith('https://') ? p.googleMapsUri : null,
          photos: sortedPhotos,
          specialties: [primaryType].filter(Boolean),
          ownership,
          sourceLabel: 'Google Maps Places API (New)',
          lastCheckedLabel: checkedAt,
          straightLineKm,
          distanceType: 'straight-line',
          detailsLoaded: false,
        });
      }

      hospitals.sort((a, b) => a.straightLineKm - b.straightLineKm);

      const counts = {
        all: hospitals.length,
        government: hospitals.filter((h) => h.ownership === 'government').length,
        private: hospitals.filter((h) => h.ownership === 'private').length,
        unclassified: hospitals.filter((h) => h.ownership === 'unclassified').length,
      };

      res.setHeader('Cache-Control', 'no-store');
      return res.json({
        center,
        label: `Hospitals within ${radiusMeters / 1000} km of ${locationLabel}`,
        locationLabel,
        radiusMeters,
        counts,
        excludedNonHumanCount,
        checkedAt,
        hospitals,
      });
    } catch (err) {
      const status = (err as { status?: number }).status || 502;
      console.error('Hospitals search error:', err instanceof Error ? err.message : String(err));
      if (status === 429) {
        return res.status(429).json({
          error: 'Google Maps quota reached or rate-limited. Wait briefly or open Google Maps directly.',
          code: 'QUOTA_EXCEEDED',
          hospitals: [],
        });
      }
      if (status === 403 || status === 401) {
        return res.status(403).json({
          error: 'Google Places API (New) denied the server request. Check API key restrictions, enabled APIs, and billing.',
          code: 'AUTH_DENIED',
          hospitals: [],
        });
      }
      return res.status(502).json({
        error: 'Unable to fetch live hospitals from Google Places right now.',
        code: 'UPSTREAM_ERROR',
        hospitals: [],
      });
    }
  });

  /**
   * Consolidated Gemini vision scan endpoint (stateless store: false).
   * Returns cautious visible-surface findings, normalized highlight bounding box,
   * urgency triage flag, specialist hint, brief care guidance, and comparison topic.
   * Never diagnoses disease, internal injuries, fractures, or wound depth.
   */
  app.post('/api/scan/analyze', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        mode: 'unavailable',
        status: 'Unable to assess',
        bodyRegion: 'Not identified',
        specificLocation: 'Not identified',
        observableChanges: [],
        summary: 'Server-side Gemini vision is not configured in this environment. No image was processed or stored.',
        uncertaintyNote: 'Always consult a qualified clinician for an in-person assessment.',
        highlightBox: null,
        isUrgent: false,
        recommendedSpecialist: 'General Medicine',
        careGuidance: ['If you have pain, swelling, worsening redness, or an injury, visit a nearby clinic or hospital.'],
        safetyQuestions: [],
        comparisonTopic: 'none',
        relevantMedicineIds: [],
      });
    }

    const { imageDataUrl, consent } = req.body ?? {};
    if (consent !== true) {
      return res.status(400).json({
        mode: 'unavailable',
        status: 'Unable to assess',
        bodyRegion: 'Not identified',
        specificLocation: 'Not identified',
        observableChanges: [],
        summary: 'Explicit consent is required before sending a photo for cloud vision analysis.',
        uncertaintyNote: 'No photo was processed or retained.',
        highlightBox: null,
        isUrgent: false,
        recommendedSpecialist: 'General Medicine',
        careGuidance: [],
        safetyQuestions: [],
        comparisonTopic: 'none',
        relevantMedicineIds: [],
      });
    }
    if (typeof imageDataUrl !== 'string' || !imageDataUrl.startsWith('data:image/')) {
      return res.status(400).json({
        mode: 'unavailable',
        status: 'Unable to assess',
        bodyRegion: 'Not identified',
        specificLocation: 'Not identified',
        observableChanges: [],
        summary: 'Invalid image payload. Please upload or capture a JPEG, PNG, or WebP photo.',
        uncertaintyNote: 'No photo was processed.',
        highlightBox: null,
        isUrgent: false,
        recommendedSpecialist: 'General Medicine',
        careGuidance: [],
        safetyQuestions: [],
        comparisonTopic: 'none',
        relevantMedicineIds: [],
      });
    }

    const match = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/);
    if (!match) {
      return res.status(400).json({
        mode: 'unavailable',
        status: 'Unable to assess',
        bodyRegion: 'Not identified',
        specificLocation: 'Not identified',
        observableChanges: [],
        summary: 'Unsupported image format.',
        uncertaintyNote: 'No photo was processed.',
        highlightBox: null,
        isUrgent: false,
        recommendedSpecialist: 'General Medicine',
        careGuidance: [],
        safetyQuestions: [],
        comparisonTopic: 'none',
        relevantMedicineIds: [],
      });
    }

    const mimeType = match[1].toLowerCase();
    const base64Data = match[2].replace(/\s+/g, '');
    if (!ALLOWED_MIMES.has(mimeType) || base64Data.length > MAX_BASE64_LENGTH) {
      return res.status(400).json({
        mode: 'unavailable',
        status: 'Unable to assess',
        bodyRegion: 'Not identified',
        specificLocation: 'Not identified',
        observableChanges: [],
        summary: 'Image must be JPEG, PNG, or WebP under 6 MB.',
        uncertaintyNote: 'No photo was processed.',
        highlightBox: null,
        isUrgent: false,
        recommendedSpecialist: 'General Medicine',
        careGuidance: [],
        safetyQuestions: [],
        comparisonTopic: 'none',
        relevantMedicineIds: [],
      });
    }

    const ALLOWED_MEDICINE_IDS = new Set([
      'paracetamol',
      'ibuprofen',
      'diclofenac_topical',
      'antiseptic_wash',
      'ors',
      'cetirizine',
      'hydrocortisone_topical',
      'mupirocin_topical',
    ]);
    const ALLOWED_TOPICS = new Set([
      'none',
      'skin_surface',
      'bone_reference',
      'musculoskeletal',
      'nerve_pathway',
    ]);

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are a cautious anatomy education visual screening assistant. Inspect the user photo and return structured observations ONLY. ' +
          'Rules: ' +
          '1) Set status strictly to one of: "Visible finding", "No obvious visible abnormality", or "Unable to assess" (use "Unable to assess" if blurry, dark, obstructed, non-body image, or unclear). ' +
          '2) Identify the visible bodyRegion (e.g. "Right hand", "Left forearm", "Knee") and specificLocation (e.g. "Ring finger dorsal surface", "Outer ankle", or "Not clearly identifiable"). ' +
          '3) observableChanges: list up to 4 plain visual descriptions ONLY (e.g. "localized redness", "small surface scrape", "mild visible swelling", "shadowing limits clarity"). NEVER diagnose disease, name infections/cancer, claim fracture/ligament/nerve injury, or estimate exact wound depth. ' +
          '4) highlightBox: ONLY when status is "Visible finding", give approximate normalized 0-100 percentages { x, y, width, height } enclosing ONLY the single affected visible area (x, y = top-left corner). Otherwise return null. ' +
          '5) comparisonTopic: strictly "none" when status is "No obvious visible abnormality" or "Unable to assess". For "Visible finding", pick the SINGLE most relevant topic: "skin_surface" for visible skin/scrape/rash/bruise changes, "bone_reference" for clearly angled/deformed joint or bony prominence reference, "musculoskeletal" for general joint/limb swelling, or "nerve_pathway" if user image specifically shows nerve region diagram/area. ' +
          '6) isUrgent: true ONLY for clearly alarming visible signs such as heavy active bleeding, severe open tissue, or pronounced limb deformity. ' +
          '7) relevantMedicineIds: strictly reference-only generic education IDs chosen from [paracetamol, ibuprofen, diclofenac_topical, antiseptic_wash, ors, cetirizine, hydrocortisone_topical] ONLY when applicable to a visible minor finding (empty array if no abnormality or unable to assess). NEVER prescribe or give doses. ' +
          '8) safetyQuestions: 0 to 3 brief essential safety questions only if needed (e.g. "Is there numbness or inability to move?"). ' +
          '9) Always include a clear uncertaintyNote reminding that ordinary photos cannot diagnose conditions or see deeper tissue.',
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: base64Data,
          },
          {
            type: 'text',
            text: 'Analyze this photo cautiously for visible body region, specific location/finger if present, observable external surface changes only, optional highlight box for the visible finding, brief clinician-reviewed care guidance, appropriate specialist, and whether any single educational anatomy reference applies.',
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              status: {
                type: 'string',
                enum: ['Visible finding', 'No obvious visible abnormality', 'Unable to assess'],
              },
              bodyRegion: { type: 'string' },
              specificLocation: { type: 'string' },
              observableChanges: {
                type: 'array',
                items: { type: 'string' },
              },
              summary: { type: 'string' },
              uncertaintyNote: { type: 'string' },
              highlightBox: {
                type: 'object',
                nullable: true,
                properties: {
                  x: { type: 'number' },
                  y: { type: 'number' },
                  width: { type: 'number' },
                  height: { type: 'number' },
                },
                required: ['x', 'y', 'width', 'height'],
              },
              isUrgent: { type: 'boolean' },
              recommendedSpecialist: { type: 'string' },
              careGuidance: {
                type: 'array',
                items: { type: 'string' },
              },
              safetyQuestions: {
                type: 'array',
                items: { type: 'string' },
              },
              comparisonTopic: {
                type: 'string',
                enum: ['none', 'skin_surface', 'bone_reference', 'musculoskeletal', 'nerve_pathway'],
              },
              relevantMedicineIds: {
                type: 'array',
                items: { type: 'string' },
              },
            },
            required: [
              'status',
              'bodyRegion',
              'specificLocation',
              'observableChanges',
              'summary',
              'uncertaintyNote',
              'isUrgent',
              'recommendedSpecialist',
              'careGuidance',
              'safetyQuestions',
              'comparisonTopic',
              'relevantMedicineIds',
            ],
          },
        },
      });

      const raw = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const validStatuses = new Set([
        'Visible finding',
        'No obvious visible abnormality',
        'Unable to assess',
      ]);
      const status =
        typeof parsed.status === 'string' && validStatuses.has(parsed.status)
          ? parsed.status
          : 'Unable to assess';

      let highlightBox: { x: number; y: number; width: number; height: number } | null = null;
      if (
        status === 'Visible finding' &&
        parsed.highlightBox &&
        typeof parsed.highlightBox === 'object'
      ) {
        const hb = parsed.highlightBox as Record<string, unknown>;
        const x = Number(hb.x);
        const y = Number(hb.y);
        const w = Number(hb.width);
        const h = Number(hb.height);
        if (
          Number.isFinite(x) &&
          Number.isFinite(y) &&
          Number.isFinite(w) &&
          Number.isFinite(h) &&
          w > 2 &&
          h > 2
        ) {
          const cx = Math.max(0, Math.min(92, x));
          const cy = Math.max(0, Math.min(92, y));
          highlightBox = {
            x: Number(cx.toFixed(1)),
            y: Number(cy.toFixed(1)),
            width: Number(Math.max(8, Math.min(100 - cx, w)).toFixed(1)),
            height: Number(Math.max(8, Math.min(100 - cy, h)).toFixed(1)),
          };
        }
      }

      const rawTopic = typeof parsed.comparisonTopic === 'string' ? parsed.comparisonTopic : 'none';
      const comparisonTopic =
        status === 'Visible finding' && ALLOWED_TOPICS.has(rawTopic) ? rawTopic : 'none';

      const relevantMedicineIds =
        status === 'Visible finding' && Array.isArray(parsed.relevantMedicineIds)
          ? Array.from(
              new Set(
                parsed.relevantMedicineIds
                  .map((v) => String(v))
                  .filter((id) => ALLOWED_MEDICINE_IDS.has(id))
              )
            ).slice(0, 3)
          : [];

      return res.json({
        mode: 'gemini',
        status,
        bodyRegion:
          typeof parsed.bodyRegion === 'string' && parsed.bodyRegion.trim()
            ? parsed.bodyRegion.trim().slice(0, 80)
            : 'Not clearly identified',
        specificLocation:
          typeof parsed.specificLocation === 'string' && parsed.specificLocation.trim()
            ? parsed.specificLocation.trim().slice(0, 120)
            : 'Not clearly identified',
        observableChanges: Array.isArray(parsed.observableChanges)
          ? parsed.observableChanges.slice(0, 4).map((v) => String(v).slice(0, 180))
          : [],
        summary:
          typeof parsed.summary === 'string' && parsed.summary.trim()
            ? parsed.summary.trim()
            : 'Unable to assess clearly from this photo.',
        uncertaintyNote:
          typeof parsed.uncertaintyNote === 'string' && parsed.uncertaintyNote.trim()
            ? parsed.uncertaintyNote.trim()
            : 'Ordinary photos cannot diagnose disease, detect internal injuries, or measure wound depth.',
        highlightBox,
        isUrgent: Boolean(parsed.isUrgent),
        recommendedSpecialist:
          typeof parsed.recommendedSpecialist === 'string' && parsed.recommendedSpecialist.trim()
            ? parsed.recommendedSpecialist.trim().slice(0, 80)
            : 'General Medicine',
        careGuidance: Array.isArray(parsed.careGuidance)
          ? parsed.careGuidance.slice(0, 4).map((v) => String(v).slice(0, 220))
          : [],
        safetyQuestions: Array.isArray(parsed.safetyQuestions)
          ? parsed.safetyQuestions.slice(0, 3).map((v) => String(v).slice(0, 180))
          : [],
        comparisonTopic,
        relevantMedicineIds,
      });
    } catch (err) {
      console.error('Scan analysis error:', err);
      return res.status(502).json({
        mode: 'unavailable',
        status: 'Unable to assess',
        bodyRegion: 'Not identified',
        specificLocation: 'Not identified',
        observableChanges: [],
        summary: 'Photo analysis could not be completed right now. Please try again with a clearer photo or consult a clinician.',
        uncertaintyNote: 'No diagnosis or internal assessment was made. Your photo was not stored.',
        highlightBox: null,
        isUrgent: false,
        recommendedSpecialist: 'General Medicine',
        careGuidance: ['If symptoms worsen or follow an injury, arrange an in-person clinical evaluation.'],
        safetyQuestions: [],
        comparisonTopic: 'none',
        relevantMedicineIds: [],
      });
    }
  });

  // ---------------------------------------------------------------------------
  // Medicines & Medical Devices Reference Proxy (NIH DailyMed + openFDA + OCR)
  // ---------------------------------------------------------------------------
  const DAILYMED_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const DAILYMED_IMG_RE = /^[A-Za-z0-9._(),+ -]{1,180}\.(jpg|jpeg|png|webp)$/i;
  // Strictly block chemical structures, molecular diagrams, PK curves, figures, tables, logos & icons
  const NON_PACKAGING_IMG_RE =
    /(logo|icon|symbol|struct|[-_ ]str\d*(?:[-_. ]|$)|chem|mol(?:ecule|ecular)?|formula|equation|chart|graph|plot|diagram|curve|pathway|mechanism|spectrum|table|fig(?:ure)?\s*\d|medguide|mg-\d|vector|drawing|illustration|cartoon|avatar|banner|watermark|placeholder)/i;
  const PACKAGING_PRIORITY_RE =
    /(\d{4,5}[-_]\d{3,4}|label|carton|box|pack|bottle|vial|ampoule|strip|blister|tube|inhaler|pen|dropper|pouch|sachet|front|pdp|pbp)/i;

  function isSafeDailyMedImgName(name: string): boolean {
    if (!name || name.includes('..') || name.includes('/') || name.includes('\\')) return false;
    return DAILYMED_IMG_RE.test(name);
  }

  function buildMedicineImgProxyUrl(setid: string, name: string): string {
    return `/api/medicines/image?setid=${encodeURIComponent(setid)}&name=${encodeURIComponent(name)}`;
  }

  async function fetchJsonWithTimeout(url: string, timeoutMs = 8000): Promise<unknown> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const resp = await fetch(url, {
        signal: controller.signal,
        headers: { 'User-Agent': 'AnatoScan-AI/1.0' },
      });
      if (!resp.ok) return null;
      return await resp.json();
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchDailyMedMediaNames(setid: string): Promise<string[]> {
    const json = (await fetchJsonWithTimeout(
      `https://dailymed.nlm.nih.gov/dailymed/services/v2/spls/${encodeURIComponent(setid)}/media.json`,
      6500
    )) as { data?: { media?: { name?: string; mime_type?: string }[] } } | null;
    const rawList = json?.data?.media || [];
    const safe = rawList
      .filter((m) => {
        const mime = String(m.mime_type || '').toLowerCase();
        return !mime || mime === 'image/jpeg' || mime === 'image/png' || mime === 'image/webp';
      })
      .map((m) => String(m.name || '').trim())
      .filter((n) => isSafeDailyMedImgName(n) && !NON_PACKAGING_IMG_RE.test(n));

    // NEVER fall back to chemical structures / tables / figures when no packaging photo exists
    return safe.sort((a, b) => {
      const pa = PACKAGING_PRIORITY_RE.test(a) ? 0 : 1;
      const pb = PACKAGING_PRIORITY_RE.test(b) ? 0 : 1;
      return pa - pb;
    });
  }

  function extractTitleParts(rawTitle: string): { displayTitle: string; manufacturer: string } {
    const cleaned = String(rawTitle || '').trim();
    const mMatch = cleaned.match(/\[([^\]]+)\]\s*$/);
    const manufacturer = mMatch ? mMatch[1].trim() : '';
    const displayTitle = mMatch ? cleaned.slice(0, mMatch.index).trim() : cleaned;
    return { displayTitle, manufacturer };
  }

  function firstText(arr: unknown, maxLen = 1800): string | null {
    if (!Array.isArray(arr) || arr.length === 0) return null;
    const txt = String(arr[0] || '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!txt) return null;
    return txt.length > maxLen ? `${txt.slice(0, maxLen).trim()}…` : txt;
  }

  async function searchDailyMedCatalog(query: string, pageSize = 10) {
    const cleanQ = query.trim().slice(0, 100);
    if (!cleanQ) return [];
    const safeSize = Math.min(Math.max(Number(pageSize) || 10, 1), 20);
    const url = `https://dailymed.nlm.nih.gov/dailymed/services/v2/spls.json?drug_name=${encodeURIComponent(cleanQ)}&page=1&pagesize=${safeSize}`;
    const json = (await fetchJsonWithTimeout(url, 8000)) as {
      data?: { setid?: string; title?: string; published_date?: string }[];
    } | null;

    let rows = (json?.data || []).filter(
      (r) =>
        typeof r.setid === 'string' &&
        DAILYMED_UUID_RE.test(r.setid) &&
        !/veterinary/i.test(String(r.title || ''))
    );

    // Fallback: if exact drug_name returned nothing, try openFDA brand/generic/indication search
    if (rows.length === 0) {
      const fdaTerm = cleanQ.replace(/["\\]/g, '').trim();
      const fdaUrl = `https://api.fda.gov/drug/label.json?search=openfda.brand_name:${encodeURIComponent(fdaTerm)}+openfda.generic_name:${encodeURIComponent(fdaTerm)}+indications_and_usage:${encodeURIComponent(fdaTerm)}&limit=${safeSize}`;
      const fdaJson = (await fetchJsonWithTimeout(fdaUrl, 8000)) as {
        results?: {
          effective_time?: string;
          openfda?: {
            spl_set_id?: string[];
            brand_name?: string[];
            generic_name?: string[];
            manufacturer_name?: string[];
          };
        }[];
      } | null;
      const seen = new Set<string>();
      rows = (fdaJson?.results || []).flatMap((it) => {
        const setid = it.openfda?.spl_set_id?.[0];
        if (!setid || !DAILYMED_UUID_RE.test(setid) || seen.has(setid)) return [];
        seen.add(setid);
        const brand = it.openfda?.brand_name?.[0] || '';
        const gen = it.openfda?.generic_name?.[0] || '';
        const mfr = it.openfda?.manufacturer_name?.[0] || '';
        const title = `${brand || gen}${gen && brand ? ` (${gen})` : ''}${mfr ? ` [${mfr}]` : ''}`;
        return [{ setid, title, published_date: it.effective_time || '' }];
      });
    }

    const topRows = rows.slice(0, safeSize);
    const enriched = await Promise.all(
      topRows.map(async (r, idx) => {
        const setid = String(r.setid);
        const { displayTitle, manufacturer } = extractTitleParts(String(r.title || ''));
        const mediaNames = idx < 10 ? await fetchDailyMedMediaNames(setid) : [];
        return {
          setid,
          title: displayTitle || 'Information unavailable',
          manufacturer: manufacturer || 'Information unavailable',
          publishedDate: r.published_date || 'Information unavailable',
          primaryImageUrl:
            mediaNames.length > 0 ? buildMedicineImgProxyUrl(setid, mediaNames[0]) : null,
          imageCount: mediaNames.length,
          sourceUrl: `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(setid)}`,
          sourceName: 'NIH DailyMed (U.S. National Library of Medicine)',
        };
      })
    );
    return enriched;
  }

  /**
   * Strict exact product photo matcher for Prescription Scanner.
   * Requires real packaging photo matching brand (if specified), dosage form, and strength.
   * NEVER returns chemical structures, diagrams, wrong brands, or generic syringe substitutes.
   */
  const INN_TO_USAN: Record<string, string> = {
    paracetamol: 'acetaminophen',
    salbutamol: 'albuterol',
    adrenaline: 'epinephrine',
    noradrenaline: 'norepinephrine',
    frusemide: 'furosemide',
    lignocaine: 'lidocaine',
    glibenclamide: 'glyburide',
    pethidine: 'meperidine',
    bendrofluazide: 'bendroflumethiazide',
    coamoxiclav: 'amoxicillin and clavulanate',
    'co-amoxiclav': 'amoxicillin and clavulanate',
  };

  function canonicalDosageForm(raw: string): string {
    const s = raw.toLowerCase();
    if (/inject|vial|ampoule|amp\b|infusion\s*vial|syringe|pen\b/.test(s)) return 'injection';
    if (/iv\s*fluid|saline|dextrose|ringer|normal\s*saline|ns\b|rl\b/.test(s)) return 'iv_fluid';
    if (/capsule|cap\b|softgel/.test(s)) return 'capsule';
    if (/tablet|tab\b|caplet|pill/.test(s)) return 'tablet';
    if (/syrup|syp\b|suspension|susp\b|oral\s*solution|elixir|liquid/.test(s)) return 'syrup';
    if (/inhaler|mdi\b|dpi\b|rotacap|respule|nebuliz/.test(s)) return 'inhaler';
    if (/eye\s*drop|ear\s*drop|nasal\s*drop|drop/.test(s)) return 'drops';
    if (/ointment|oint\b/.test(s)) return 'ointment';
    if (/cream|crm\b|gel\b|lotion/.test(s)) return 'cream';
    if (/sachet|powder|ors\b/.test(s)) return 'powder';
    if (/spray/.test(s)) return 'spray';
    if (/patch/.test(s)) return 'patch';
    if (/device|meter|lancet|mask|spacer|bandage/.test(s)) return 'device';
    return '';
  }

  function extractStrengthTokens(raw: string): string[] {
    const matches = raw.toLowerCase().match(/\b\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|iu|%|meq|units?)\b/g) || [];
    return Array.from(new Set(matches.map((m) => m.replace(/\s+/g, ''))));
  }

  function titleMatchesForm(titleLower: string, form: string): boolean {
    if (!form) return true;
    if (form === 'tablet') return /tablet|tab\b|caplet/.test(titleLower);
    if (form === 'capsule') return /capsule/.test(titleLower);
    if (form === 'injection') return /injection|injectable|vial|ampoule|for solution|iv\b|im\b|syringe|pen\b/.test(titleLower);
    if (form === 'iv_fluid') return /injection|solution|sodium chloride|dextrose|ringer|infusion/.test(titleLower);
    if (form === 'syrup') return /syrup|suspension|oral solution|elixir|liquid/.test(titleLower);
    if (form === 'inhaler') return /inhaler|aerosol|inhalation|spray|solution/.test(titleLower);
    if (form === 'drops') return /drop|ophthalmic|otic|nasal/.test(titleLower);
    if (form === 'ointment') return /ointment/.test(titleLower);
    if (form === 'cream') return /cream|gel|lotion/.test(titleLower);
    if (form === 'powder') return /powder|sachet|packet|granule/.test(titleLower);
    if (form === 'spray') return /spray/.test(titleLower);
    if (form === 'patch') return /patch/.test(titleLower);
    return true;
  }

  function normalizeIngredientName(raw: string): string {
    const low = raw.toLowerCase().replace(/\s+/g, ' ').trim();
    for (const [inn, usan] of Object.entries(INN_TO_USAN)) {
      if (low.includes(inn)) return low.replace(inn, usan);
    }
    return low;
  }

  app.get('/api/medicines/match', async (req, res) => {
    const brandRaw = typeof req.query.brand === 'string' ? req.query.brand.trim().slice(0, 80) : '';
    const genericRaw = typeof req.query.generic === 'string' ? req.query.generic.trim().slice(0, 100) : '';
    const strengthRaw = typeof req.query.strength === 'string' ? req.query.strength.trim().slice(0, 50) : '';
    const dosageFormRaw = typeof req.query.dosageForm === 'string' ? req.query.dosageForm.trim().slice(0, 50) : '';
    const manufacturerRaw = typeof req.query.manufacturer === 'string' ? req.query.manufacturer.trim().slice(0, 80) : '';

    const normalizedBrand = brandRaw
      .replace(/\b(tab|tablet|tablets|cap|capsule|capsules|syp|syrup|inj|injection|iv|im|drops|cream|oint|ointment|mg|mcg|ml|g)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    const primaryBrandWord = normalizedBrand.split(/\s+/).filter((t) => t.length >= 3)[0]?.toLowerCase() || '';
    const normalizedGeneric = normalizeIngredientName(genericRaw);
    const desiredForm = canonicalDosageForm(`${dosageFormRaw} ${brandRaw}`);
    const desiredStrengths = extractStrengthTokens(`${strengthRaw} ${brandRaw}`);
    const desiredMfrTokens = manufacturerRaw
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 4 && !/^(pharma|pharmaceuticals|laboratories|labs|limited|ltd|inc|corp|pvt|usa)$/.test(t));

    const searchQueries: string[] = [];
    if (normalizedBrand && normalizedBrand.length >= 2) searchQueries.push(normalizedBrand);
    if (normalizedGeneric && normalizedGeneric.length >= 2 && normalizedGeneric !== normalizedBrand.toLowerCase()) {
      searchQueries.push(normalizedGeneric);
    }

    if (searchQueries.length === 0) {
      return res.json({
        status: 'unavailable',
        imageUrl: null,
        message: 'Exact product image unavailable',
        reason: 'Insufficient readable medicine name to verify an exact product photograph.',
      });
    }

    try {
      const seenSetIds = new Set<string>();
      const candidates: Array<{
        setid: string;
        title: string;
        manufacturer: string;
        score: number;
        brandMatched: boolean;
        formMatched: boolean;
        strengthMatched: boolean;
        mfrMatched: boolean;
      }> = [];

      for (const q of searchQueries.slice(0, 2)) {
        const url = `https://dailymed.nlm.nih.gov/dailymed/services/v2/spls.json?drug_name=${encodeURIComponent(q)}&page=1&pagesize=12`;
        const json = (await fetchJsonWithTimeout(url, 7000)) as {
          data?: { setid?: string; title?: string }[];
        } | null;

        for (const row of json?.data || []) {
          const setid = String(row.setid || '');
          if (!DAILYMED_UUID_RE.test(setid) || seenSetIds.has(setid)) continue;
          const rawTitle = String(row.title || '');
          if (/veterinary|homeopathic/i.test(rawTitle)) continue;
          seenSetIds.add(setid);

          const { displayTitle, manufacturer } = extractTitleParts(rawTitle);
          const titleLow = displayTitle.toLowerCase();
          const mfrLow = manufacturer.toLowerCase();

          // Extract leading brand segment before '(' for strict brand verification
          const brandPart = titleLow.split('(')[0].replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim();
          const brandWords = brandPart.split(/[\s-]+/).filter((w) => w.length >= 3);

          // Strict brand check: reject conflicting combo brands (e.g., "DOLO - NEUROBION" for "Dolo 650")
          let brandMatched = false;
          if (primaryBrandWord) {
            const firstMatch = brandWords[0] === primaryBrandWord || titleLow.startsWith(primaryBrandWord);
            const hasConflictingBrand =
              firstMatch &&
              /neurobion|plus|extra|max|duo|forte|cold|flu|sinus|cough|pm\b|dm\b/.test(brandPart) &&
              !/neurobion|plus|extra|max|duo|forte|cold|flu|sinus|cough|pm\b|dm\b/.test(normalizedBrand.toLowerCase());
            brandMatched = firstMatch && !hasConflictingBrand;
          }

          // Active ingredient check when generic is known
          const genericTokens = normalizedGeneric
            .split(/[^a-z0-9]+/)
            .filter((t) => t.length >= 4 && !/^(sodium|hydrochloride|potassium|sulfate|maleate|besylate|tartrate|acid)$/.test(t));
          const genericMatched =
            genericTokens.length > 0 && genericTokens.some((tok) => titleLow.includes(tok));

          // Dosage form match
          const formMatched = titleMatchesForm(titleLow, desiredForm);

          // Strength match (when specified)
          const titleStrengths = extractStrengthTokens(titleLow);
          const strengthMatched =
            desiredStrengths.length === 0
              ? true
              : desiredStrengths.some((st) => titleStrengths.includes(st) || titleLow.replace(/\s+/g, '').includes(st));

          // Manufacturer match (if specified)
          const mfrMatched =
            desiredMfrTokens.length === 0
              ? true
              : desiredMfrTokens.some((mt) => mfrLow.includes(mt));

          // Strict gate:
          // - If a distinct brand was specified AND differs from generic, require brandMatched && mfrMatched (if given) && formMatched
          // - If generic-only, require genericMatched && formMatched && strengthMatched
          const brandIsDistinct =
            Boolean(primaryBrandWord) &&
            !normalizedGeneric.includes(primaryBrandWord) &&
            !/^(paracetamol|acetaminophen|ibuprofen|amoxicillin|cetirizine|azithromycin|ceftriaxone|metformin|omeprazole|pantoprazole|ors|saline)$/.test(
              primaryBrandWord
            );

          if (brandIsDistinct && (!brandMatched || !formMatched)) continue;
          if (brandIsDistinct && desiredMfrTokens.length > 0 && !mfrMatched) continue;
          if (!brandIsDistinct && (!genericMatched || !formMatched)) continue;
          if (desiredStrengths.length > 0 && titleStrengths.length > 0 && !strengthMatched) continue;

          let score = 0;
          if (brandMatched) score += 50;
          if (genericMatched) score += 20;
          if (formMatched) score += 15;
          if (strengthMatched && desiredStrengths.length > 0) score += 20;
          if (mfrMatched && desiredMfrTokens.length > 0) score += 15;

          candidates.push({
            setid,
            title: displayTitle,
            manufacturer,
            score,
            brandMatched,
            formMatched,
            strengthMatched,
            mfrMatched,
          });
        }
      }

      candidates.sort((a, b) => b.score - a.score);

      for (const cand of candidates.slice(0, 6)) {
        const mediaNames = await fetchDailyMedMediaNames(cand.setid);
        if (mediaNames.length > 0) {
          const isExactBrand = cand.brandMatched;
          return res.json({
            status: isExactBrand ? 'exact_brand' : 'verified_generic',
            imageUrl: buildMedicineImgProxyUrl(cand.setid, mediaNames[0]),
            title: cand.title,
            manufacturer: cand.manufacturer || null,
            dosageForm: desiredForm || null,
            strengthMatched: cand.strengthMatched,
            sourceUrl: `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(cand.setid)}`,
            sourceName: 'NIH DailyMed (Official SPL Label Media)',
            badge: isExactBrand
              ? 'Verified label photo (brand match)'
              : 'Verified generic label photo (same form)',
          });
        }
      }

      const labelDesc = [brandRaw || genericRaw, strengthRaw, dosageFormRaw, manufacturerRaw]
        .filter(Boolean)
        .join(' · ');
      return res.json({
        status: 'unavailable',
        imageUrl: null,
        message: 'Exact product image unavailable',
        reason: `No verified non-diagram packaging photograph matching "${labelDesc}" was found in NIH DailyMed.`,
        searchFallbackUrl: `https://dailymed.nlm.nih.gov/dailymed/search.cfm?labeltype=all&query=${encodeURIComponent(brandRaw || genericRaw)}`,
      });
    } catch {
      return res.status(502).json({
        status: 'unavailable',
        imageUrl: null,
        message: 'Exact product image unavailable',
        reason: 'Could not reach NIH DailyMed image registry right now.',
      });
    }
  });

  /**
   * Live search against NIH DailyMed REST API v2 (with openFDA fallback).
   */
  app.get('/api/medicines/search', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const pageSize = Number(req.query.pageSize) || 10;
    if (q.length < 2) {
      return res.json({ query: q, results: [] });
    }
    try {
      const results = await searchDailyMedCatalog(q, pageSize);
      return res.json({
        query: q,
        results,
        fetchedAt: new Date().toISOString().slice(0, 10),
      });
    } catch (err) {
      console.error('Medicine search error:', err);
      return res.status(502).json({
        query: q,
        results: [],
        error: 'Unable to reach official NIH DailyMed registry right now. Please try again.',
      });
    }
  });

  /**
   * Official packaging image proxy for NIH DailyMed SPL media.
   * Strictly validates UUID + filename regex, blocks SVG diagrams, and verifies bitmap image/* Content-Type.
   */
  app.get('/api/medicines/image', async (req, res) => {
    const setid = typeof req.query.setid === 'string' ? req.query.setid.trim() : '';
    const name = typeof req.query.name === 'string' ? req.query.name.trim() : '';

    if (!DAILYMED_UUID_RE.test(setid) || !isSafeDailyMedImgName(name) || NON_PACKAGING_IMG_RE.test(name)) {
      return res.status(400).json({ error: 'Invalid or non-packaging DailyMed image parameters.' });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    try {
      const upstream = `https://dailymed.nlm.nih.gov/dailymed/image.cfm?setid=${encodeURIComponent(setid)}&name=${encodeURIComponent(name)}`;
      const imgResp = await fetch(upstream, {
        signal: controller.signal,
        headers: { 'User-Agent': 'AnatoScan-AI/1.0' },
      });
      if (!imgResp.ok) {
        return res.status(imgResp.status === 404 ? 404 : 502).json({
          error: 'Official packaging photo unavailable.',
        });
      }
      const contentType = (imgResp.headers.get('content-type') || '').toLowerCase();
      if (!/^image\/(jpeg|jpg|png|webp)\b/.test(contentType)) {
        return res.status(502).json({ error: 'Upstream response was not a bitmap packaging photograph.' });
      }
      const buf = Buffer.from(await imgResp.arrayBuffer());
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.send(buf);
    } catch {
      return res.status(502).json({ error: 'Failed to retrieve official packaging photo.' });
    } finally {
      clearTimeout(timer);
    }
  });

  /**
   * Full official SPL product details: ALL real front/back/side packaging photos
   * from DailyMed media.json + structured prescribing sections from openFDA.
   */
  app.get('/api/medicines/detail', async (req, res) => {
    const setid = typeof req.query.setid === 'string' ? req.query.setid.trim() : '';
    if (!DAILYMED_UUID_RE.test(setid)) {
      return res.status(400).json({ error: 'Invalid DailyMed SET ID.' });
    }

    try {
      const [mediaNames, fdaRaw, splRaw] = await Promise.all([
        fetchDailyMedMediaNames(setid),
        fetchJsonWithTimeout(
          `https://api.fda.gov/drug/label.json?search=openfda.spl_set_id:${encodeURIComponent(setid)}&limit=1`,
          8500
        ),
        fetchJsonWithTimeout(
          `https://dailymed.nlm.nih.gov/dailymed/services/v2/spls.json?setid=${encodeURIComponent(setid)}&pagesize=1`,
          6500
        ),
      ]);

      const fdaResult = (fdaRaw as { results?: Record<string, unknown>[] } | null)?.results?.[0] || {};
      const openfda = (fdaResult.openfda as Record<string, string[] | undefined> | undefined) || {};
      const splMeta = (splRaw as { data?: { title?: string; published_date?: string }[] } | null)?.data?.[0];
      const titleParts = extractTitleParts(String(splMeta?.title || ''));

      const images = mediaNames.slice(0, 12).map((name, idx) => ({
        name,
        label: idx === 0 ? 'Primary packaging label' : `Packaging view ${idx + 1}`,
        url: buildMedicineImgProxyUrl(setid, name),
      }));

      const routes = openfda.route?.filter(Boolean) || [];
      const pharmClass =
        openfda.pharm_class_epc?.filter(Boolean) ||
        openfda.pharm_class_moa?.filter(Boolean) ||
        [];

      const rawPublished = splMeta?.published_date || String(fdaResult.effective_time || '');

      return res.json({
        setid,
        brandName: openfda.brand_name?.[0] || titleParts.displayTitle || 'Information unavailable',
        genericName: openfda.generic_name?.[0] || 'Information unavailable',
        manufacturer: openfda.manufacturer_name?.[0] || titleParts.manufacturer || 'Information unavailable',
        drugClass: pharmClass.length > 0 ? pharmClass.join('; ') : 'Information unavailable',
        productType: openfda.product_type?.[0] || 'Information unavailable',
        routes: routes.length > 0 ? routes.join(', ') : 'Information unavailable',
        substanceNames:
          openfda.substance_name && openfda.substance_name.length > 0
            ? openfda.substance_name.join(', ')
            : 'Information unavailable',
        strengthOrPackaging:
          firstText(fdaResult.description, 900) ||
          firstText(fdaResult.how_supplied, 900) ||
          'Information unavailable',
        indications:
          firstText(fdaResult.indications_and_usage, 1600) ||
          firstText(fdaResult.purpose, 900) ||
          'Information unavailable',
        sideEffects:
          firstText(fdaResult.adverse_reactions, 1600) ||
          firstText(fdaResult.warnings, 1200) ||
          'Information unavailable',
        contraindications:
          firstText(fdaResult.contraindications, 1400) || 'Information unavailable',
        warningsAndAllergies:
          firstText(fdaResult.warnings_and_cautions, 1400) ||
          firstText(fdaResult.boxed_warning, 1400) ||
          firstText(fdaResult.warnings, 1400) ||
          'Information unavailable',
        drugInteractions:
          firstText(fdaResult.drug_interactions, 1400) || 'Information unavailable',
        storage:
          firstText(fdaResult.storage_and_handling, 900) ||
          firstText(fdaResult.how_supplied, 900) ||
          'Information unavailable',
        dosageNote:
          'Verify actual prescribed dose, route, and infusion rate with a licensed clinician or official prescribing label. Package strength does NOT equal your prescribed dose.',
        images,
        sourceName: 'NIH DailyMed & U.S. FDA openFDA Label Registry',
        sourceUrl: `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${encodeURIComponent(setid)}`,
        lastUpdated: rawPublished || 'Information unavailable',
        fetchedAt: new Date().toISOString().slice(0, 10),
      });
    } catch (err) {
      console.error('Medicine detail error:', err);
      return res.status(502).json({
        error: 'Unable to retrieve official prescribing details right now.',
      });
    }
  });

  /**
   * Consent-gated Medicine Label OCR Scanner (stateless store: false).
   * Strictly reads printed packaging text only — NEVER identifies pills/liquids
   * by color, shape, or appearance, and never recommends doses or prescriptions.
   */
  app.post('/api/medicines/scan-label', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        mode: 'unavailable',
        clarityStatus: 'unreadable',
        rawText: '',
        medicineName: 'Information unavailable',
        brandName: 'Information unavailable',
        genericName: 'Information unavailable',
        strength: 'Information unavailable',
        manufacturer: 'Information unavailable',
        batchNumber: 'Information unavailable',
        expiryDate: 'Information unavailable',
        uncertaintyNote: 'Server-side OCR is not configured in this environment. Use manual search instead.',
        matches: [],
      });
    }

    const { imageDataUrl, consent } = req.body ?? {};
    if (consent !== true) {
      return res.status(400).json({
        mode: 'unavailable',
        clarityStatus: 'unreadable',
        rawText: '',
        medicineName: 'Information unavailable',
        brandName: 'Information unavailable',
        genericName: 'Information unavailable',
        strength: 'Information unavailable',
        manufacturer: 'Information unavailable',
        batchNumber: 'Information unavailable',
        expiryDate: 'Information unavailable',
        uncertaintyNote: 'Explicit consent is required before sending a label photo for cloud OCR.',
        matches: [],
      });
    }

    if (typeof imageDataUrl !== 'string' || !imageDataUrl.startsWith('data:image/')) {
      return res.status(400).json({ error: 'Invalid image payload.' });
    }
    const match = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/);
    if (!match) {
      return res.status(400).json({ error: 'Unsupported image format.' });
    }
    const mimeType = match[1].toLowerCase();
    const base64Data = match[2].replace(/\s+/g, '');
    if (!ALLOWED_MIMES.has(mimeType) || base64Data.length > MAX_BASE64_LENGTH) {
      return res.status(400).json({ error: 'Image must be JPEG, PNG, or WebP under 6 MB.' });
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction:
          'You are a strict printed-label OCR reader for medicine packaging, IV fluid bags, vials, ampoules, inhalers, and medical devices. ' +
          'ONLY transcribe text that is clearly legible on the printed label. ' +
          'STRICTLY PROHIBITED: guessing or identifying medicines by pill color, shape, liquid color, bottle shape, or packaging style; inventing batch numbers, expiry dates, strengths, manufacturers, or drug names; prescribing or suggesting doses. ' +
          'If any field is not clearly readable in the photo, set it strictly to "Information unavailable". ' +
          'If the image is blurry, glary, angled, cropped, or shows no printed medical label, set clarityStatus to "unreadable" or "uncertain" and ask the user to capture a clearer photo.',
        input: [
          { type: 'image', mime_type: mimeType, data: base64Data },
          {
            type: 'text',
            text: 'Read ONLY the visible printed text on this medicine or medical device label. Extract medicine/device name, brand name, generic name, printed strength/concentration/volume, manufacturer, batch/lot number, and expiry date if clearly visible. Mark missing or unreadable fields as "Information unavailable".',
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              clarityStatus: { type: 'string', enum: ['clear', 'uncertain', 'unreadable'] },
              rawText: { type: 'string' },
              medicineName: { type: 'string' },
              brandName: { type: 'string' },
              genericName: { type: 'string' },
              strength: { type: 'string' },
              manufacturer: { type: 'string' },
              batchNumber: { type: 'string' },
              expiryDate: { type: 'string' },
              uncertaintyNote: { type: 'string' },
            },
            required: [
              'clarityStatus',
              'rawText',
              'medicineName',
              'brandName',
              'genericName',
              'strength',
              'manufacturer',
              'batchNumber',
              'expiryDate',
              'uncertaintyNote',
            ],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || '{}') as Record<string, unknown>;
      const cleanField = (v: unknown) => {
        const s = typeof v === 'string' ? v.trim() : '';
        return s ? s.slice(0, 180) : 'Information unavailable';
      };
      const validClarity = new Set(['clear', 'uncertain', 'unreadable']);
      const clarityStatus =
        typeof parsed.clarityStatus === 'string' && validClarity.has(parsed.clarityStatus)
          ? parsed.clarityStatus
          : 'uncertain';

      const genericName = cleanField(parsed.genericName);
      const medicineName = cleanField(parsed.medicineName);
      const brandName = cleanField(parsed.brandName);

      // Cross-check clearly read name against live NIH DailyMed registry
      const lookupTerm =
        clarityStatus !== 'unreadable'
          ? [genericName, medicineName, brandName].find(
              (s) => s !== 'Information unavailable' && s.length >= 3
            ) || ''
          : '';
      const cleanLookup = lookupTerm
        .replace(/\b(\d+\s*(mg|ml|mcg|g|%|iu|units?|l))\b/gi, '')
        .replace(/[^a-zA-Z0-9 -]/g, ' ')
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .join(' ');

      const matches = cleanLookup.length >= 3 ? await searchDailyMedCatalog(cleanLookup, 5) : [];

      return res.json({
        mode: 'gemini',
        clarityStatus,
        rawText: typeof parsed.rawText === 'string' ? parsed.rawText.slice(0, 1200) : '',
        medicineName,
        brandName,
        genericName,
        strength: cleanField(parsed.strength),
        manufacturer: cleanField(parsed.manufacturer),
        batchNumber: cleanField(parsed.batchNumber),
        expiryDate: cleanField(parsed.expiryDate),
        uncertaintyNote:
          typeof parsed.uncertaintyNote === 'string' && parsed.uncertaintyNote.trim()
            ? parsed.uncertaintyNote.trim()
            : 'Always confirm printed details directly against the original package and with a licensed pharmacist.',
        matches,
      });
    } catch (err) {
      console.error('Label OCR error:', err);
      return res.status(502).json({
        mode: 'unavailable',
        clarityStatus: 'unreadable',
        rawText: '',
        medicineName: 'Information unavailable',
        brandName: 'Information unavailable',
        genericName: 'Information unavailable',
        strength: 'Information unavailable',
        manufacturer: 'Information unavailable',
        batchNumber: 'Information unavailable',
        expiryDate: 'Information unavailable',
        uncertaintyNote: 'Label OCR could not be completed right now. Please capture a clearer photo or search manually.',
        matches: [],
      });
    }
  });

  // ---------------------------------------------------------------------------
  // Centralized Daily System Updates Scheduler (Lightweight, Honest, Persisted)
  // ---------------------------------------------------------------------------
  type UpdateCheckStatus = 'healthy' | 'warning' | 'missing_config' | 'pending_review' | 'failed';

  interface SystemCheckItem {
    id:
      | 'maps_api'
      | 'hospital_source'
      | 'medicine_reference'
      | 'anatomy_content'
      | 'verified_helplines'
      | 'app_security';
    label: string;
    status: UpdateCheckStatus;
    summary: string;
    requiresReview: boolean;
    checkedAt: string;
    sourceUrl?: string;
  }

  interface SystemUpdateRunRecord {
    id: string;
    trigger: 'scheduled' | 'startup' | 'manual';
    startedAt: string;
    finishedAt: string;
    overallStatus: 'ok' | 'degraded' | 'failed';
    meaningfulChange: boolean;
    changeNote?: string;
    checks: SystemCheckItem[];
  }

  interface SystemUpdatesState {
    schedulerEnabled: boolean;
    intervalHours: number;
    lastAttemptAt: string | null;
    lastSuccessfulAt: string | null;
    nextScheduledAt: string;
    lastKnownDailyMedDate: string | null;
    lastKnownAnatomyMtime: string | null;
    pendingReviewCount: number;
    history: SystemUpdateRunRecord[];
  }

  const UPDATES_STATE_DIR = path.resolve(__dirname, 'data');
  const UPDATES_STATE_FILE = path.join(UPDATES_STATE_DIR, 'system-updates-state.json');
  const DAILY_INTERVAL_MS = 24 * 60 * 60 * 1000;
  const MANUAL_RETRY_COOLDOWN_MS = 30 * 1000;

  let systemUpdatesRunning = false;
  let lastManualTriggerMs = 0;

  function loadSystemUpdatesState(): SystemUpdatesState {
    try {
      if (fs.existsSync(UPDATES_STATE_FILE)) {
        const raw = fs.readFileSync(UPDATES_STATE_FILE, 'utf8');
        const parsed = JSON.parse(raw) as SystemUpdatesState;
        if (parsed && Array.isArray(parsed.history)) {
          return parsed;
        }
      }
    } catch {
      // Corrupt or unreadable state file resets safely
    }
    return {
      schedulerEnabled: true,
      intervalHours: 24,
      lastAttemptAt: null,
      lastSuccessfulAt: null,
      nextScheduledAt: new Date(Date.now() + DAILY_INTERVAL_MS).toISOString(),
      lastKnownDailyMedDate: null,
      lastKnownAnatomyMtime: null,
      pendingReviewCount: 0,
      history: [],
    };
  }

  function saveSystemUpdatesState(state: SystemUpdatesState) {
    try {
      fs.mkdirSync(UPDATES_STATE_DIR, { recursive: true });
      fs.writeFileSync(UPDATES_STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
    } catch {
      // Ignore write failures in read-only environments
    }
  }

  let systemUpdatesState: SystemUpdatesState = loadSystemUpdatesState();

  async function runSystemUpdatesCheck(
    trigger: 'scheduled' | 'startup' | 'manual'
  ): Promise<SystemUpdateRunRecord> {
    const startedAt = new Date().toISOString();
    const nowIso = () => new Date().toISOString();
    const checks: SystemCheckItem[] = [];
    let meaningfulChange = false;
    const changeNotes: string[] = [];

    const hasBrowserMapsKey = Boolean(process.env.VITE_GOOGLE_MAPS_API_KEY?.trim());
    const hasServerMapsKey = Boolean(process.env.GOOGLE_MAPS_API_KEY?.trim());
    const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY?.trim());
    const hasVapidKeys = Boolean(
      process.env.VAPID_PUBLIC_KEY?.trim() && process.env.VAPID_PRIVATE_KEY?.trim()
    );

    // 1. Maps API Health Monitoring (configuration-only — zero paid bulk calls!)
    checks.push({
      id: 'maps_api',
      label: 'Google Maps API health',
      status: hasBrowserMapsKey ? 'healthy' : 'missing_config',
      summary: hasBrowserMapsKey
        ? hasServerMapsKey
          ? 'Browser and server Maps keys are configured. Live billing/quota status is verified on user requests.'
          : 'Browser VITE_GOOGLE_MAPS_API_KEY is set; optional GOOGLE_MAPS_API_KEY proxy secret is unset.'
        : 'VITE_GOOGLE_MAPS_API_KEY is missing in this environment. Key-free "Open in Google Maps" links remain active.',
      requiresReview: false,
      checkedAt: nowIso(),
      sourceUrl: 'https://console.cloud.google.com/google/maps-apis/overview',
    });

    // 2. Hospital Data Source Availability (policy-compliant, no bulk Google Places scraping)
    checks.push({
      id: 'hospital_source',
      label: 'Hospital data source availability',
      status: hasBrowserMapsKey ? 'healthy' : 'warning',
      summary: hasBrowserMapsKey
        ? 'Configured for live on-demand Google Places API (New) lookups with required attribution (no bulk caching).'
        : 'Live in-app Places lookup unavailable until Maps credentials and billing are configured; external Google Maps search URLs remain available.',
      requiresReview: false,
      checkedAt: nowIso(),
      sourceUrl: 'https://maps.google.com/',
    });

    // 3. Medicine Reference Update Check (lightweight single metadata ping to NIH DailyMed)
    try {
      const dmMeta = (await fetchJsonWithTimeout(
        'https://dailymed.nlm.nih.gov/dailymed/services/v2/spls.json?drug_name=sodium%20chloride&page=1&pagesize=1',
        6500
      )) as { data?: { published_date?: string }[]; metadata?: { db_published_date?: string } } | null;

      if (dmMeta?.metadata?.db_published_date || dmMeta?.data?.[0]?.published_date) {
        const remoteDate = String(
          dmMeta.metadata?.db_published_date || dmMeta.data?.[0]?.published_date
        ).trim();
        const prevDate = systemUpdatesState.lastKnownDailyMedDate;
        const isNewPublication = Boolean(prevDate && prevDate !== remoteDate);
        if (isNewPublication) {
          meaningfulChange = true;
          changeNotes.push(`NIH DailyMed metadata updated (${remoteDate})`);
        }
        systemUpdatesState.lastKnownDailyMedDate = remoteDate;
        checks.push({
          id: 'medicine_reference',
          label: 'Medicine reference updates (NIH DailyMed)',
          status: isNewPublication ? 'pending_review' : 'healthy',
          summary: isNewPublication
            ? `New DailyMed registry publication detected (${remoteDate}). Queued for qualified clinical review before curated updates.`
            : `Official NIH DailyMed REST API v2 reachable (published date: ${remoteDate}).`,
          requiresReview: isNewPublication,
          checkedAt: nowIso(),
          sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/',
        });
      } else {
        checks.push({
          id: 'medicine_reference',
          label: 'Medicine reference updates (NIH DailyMed)',
          status: 'failed',
          summary: 'NIH DailyMed metadata endpoint did not return a valid response.',
          requiresReview: false,
          checkedAt: nowIso(),
          sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/',
        });
      }
    } catch {
      checks.push({
        id: 'medicine_reference',
        label: 'Medicine reference updates (NIH DailyMed)',
        status: 'failed',
        summary: 'Could not reach NIH DailyMed registry during this check.',
        requiresReview: false,
        checkedAt: nowIso(),
        sourceUrl: 'https://dailymed.nlm.nih.gov/dailymed/',
      });
    }

    // 4. Anatomy Content Integrity & Update Check
    try {
      const glbPath = path.resolve(__dirname, 'public/assets/models/anatomy-male.glb');
      const catalogPath = path.resolve(__dirname, 'public/assets/models/catalog.json');
      const glbExists = fs.existsSync(glbPath);
      const catalogExists = fs.existsSync(catalogPath);
      if (glbExists && catalogExists) {
        const glbMtime = fs.statSync(glbPath).mtime.toISOString();
        const catalogCount = (JSON.parse(fs.readFileSync(catalogPath, 'utf8')) as unknown[]).length;
        const changed = Boolean(
          systemUpdatesState.lastKnownAnatomyMtime &&
            systemUpdatesState.lastKnownAnatomyMtime !== glbMtime
        );
        if (changed) {
          meaningfulChange = true;
          changeNotes.push('Anatomy 3D asset timestamp changed — review required');
        }
        systemUpdatesState.lastKnownAnatomyMtime = glbMtime;
        checks.push({
          id: 'anatomy_content',
          label: 'Anatomy content updates',
          status: changed ? 'pending_review' : 'healthy',
          summary: changed
            ? `3D anatomy model updated (${catalogCount} catalog entries). Flagged for qualified anatomy review before release.`
            : `Local 3D anatomy model and catalog verified (${catalogCount} structures intact).`,
          requiresReview: changed,
          checkedAt: nowIso(),
        });
      } else {
        checks.push({
          id: 'anatomy_content',
          label: 'Anatomy content updates',
          status: 'failed',
          summary: 'Missing local 3D anatomy model or catalog file.',
          requiresReview: true,
          checkedAt: nowIso(),
        });
      }
    } catch {
      checks.push({
        id: 'anatomy_content',
        label: 'Anatomy content updates',
        status: 'failed',
        summary: 'Unable to verify local anatomy model files.',
        requiresReview: true,
        checkedAt: nowIso(),
      });
    }

    // 5. Verified Helpline Review (lightweight HEAD check on official India 112 portal)
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 5000);
      let helplineReachable = false;
      try {
        const resp = await fetch('https://112.gov.in/', {
          method: 'HEAD',
          signal: ctrl.signal,
          headers: { 'User-Agent': 'AnatoScan-AI/1.0' },
        });
        helplineReachable = resp.status >= 200 && resp.status < 500;
      } finally {
        clearTimeout(t);
      }
      checks.push({
        id: 'verified_helplines',
        label: 'Verified helpline review',
        status: helplineReachable ? 'healthy' : 'warning',
        summary: helplineReachable
          ? 'Official Emergency Response Support System portal (112.gov.in) responded. Changes require qualified human review.'
          : 'Could not verify 112.gov.in reachability from server right now. Existing verified emergency number (112) remains active.',
        requiresReview: !helplineReachable,
        checkedAt: nowIso(),
        sourceUrl: 'https://112.gov.in/',
      });
    } catch {
      checks.push({
        id: 'verified_helplines',
        label: 'Verified helpline review',
        status: 'warning',
        summary: 'Unable to reach 112.gov.in from server network. Verify national helpline manually during scheduled reviews.',
        requiresReview: true,
        checkedAt: nowIso(),
        sourceUrl: 'https://112.gov.in/',
      });
    }

    // 6. Application Health & Security Checks (boolean env checks only — never expose secrets)
    const missingItems: string[] = [];
    if (!hasBrowserMapsKey) missingItems.push('VITE_GOOGLE_MAPS_API_KEY');
    if (!hasGeminiKey) missingItems.push('GEMINI_API_KEY');
    if (!hasVapidKeys) missingItems.push('VAPID push keys (optional)');
    checks.push({
      id: 'app_security',
      label: 'Application health & security',
      status: hasGeminiKey && hasBrowserMapsKey ? 'healthy' : 'warning',
      summary:
        missingItems.length === 0
          ? `Server uptime ${Math.round(process.uptime())}s. All primary server/client secrets configured safely.`
          : `Server running safely (uptime ${Math.round(process.uptime())}s). Unconfigured: ${missingItems.join(', ')}.`,
      requiresReview: false,
      checkedAt: nowIso(),
    });

    const finishedAt = nowIso();
    const hasHardFail = checks.some((c) => c.status === 'failed');
    const hasDegraded = checks.some(
      (c) => c.status === 'warning' || c.status === 'missing_config' || c.status === 'pending_review'
    );
    const overallStatus: SystemUpdateRunRecord['overallStatus'] = hasHardFail
      ? 'failed'
      : hasDegraded
      ? 'degraded'
      : 'ok';

    if (hasHardFail) {
      meaningfulChange = true;
      changeNotes.push('One or more daily update checks failed');
    }

    const record: SystemUpdateRunRecord = {
      id: `upd_${Date.now()}`,
      trigger,
      startedAt,
      finishedAt,
      overallStatus,
      meaningfulChange,
      changeNote: changeNotes.length > 0 ? changeNotes.join('; ') : undefined,
      checks,
    };

    systemUpdatesState = {
      ...systemUpdatesState,
      lastAttemptAt: finishedAt,
      lastSuccessfulAt: overallStatus !== 'failed' ? finishedAt : systemUpdatesState.lastSuccessfulAt,
      nextScheduledAt: new Date(Date.now() + DAILY_INTERVAL_MS).toISOString(),
      pendingReviewCount: checks.filter((c) => c.requiresReview).length,
      history: [record, ...systemUpdatesState.history].slice(0, 20),
    };
    saveSystemUpdatesState(systemUpdatesState);
    return record;
  }

  app.get('/api/system-updates/status', (_req, res) => {
    res.json({
      ...systemUpdatesState,
      isRunning: systemUpdatesRunning,
      credentialsPresent: {
        viteGoogleMapsApiKey: Boolean(process.env.VITE_GOOGLE_MAPS_API_KEY?.trim()),
        serverGoogleMapsApiKey: Boolean(process.env.GOOGLE_MAPS_API_KEY?.trim()),
        geminiApiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
        webPushVapidKeys: Boolean(
          process.env.VAPID_PUBLIC_KEY?.trim() && process.env.VAPID_PRIVATE_KEY?.trim()
        ),
      },
    });
  });

  app.post('/api/system-updates/run', async (_req, res) => {
    if (systemUpdatesRunning) {
      return res.status(409).json({
        error: 'A System Updates check is already running.',
      });
    }
    const now = Date.now();
    const waitMs = MANUAL_RETRY_COOLDOWN_MS - (now - lastManualTriggerMs);
    if (waitMs > 0) {
      return res.status(429).json({
        error: `Please wait ${Math.ceil(waitMs / 1000)}s before retrying.`,
      });
    }
    lastManualTriggerMs = now;
    systemUpdatesRunning = true;
    try {
      const record = await runSystemUpdatesCheck('manual');
      return res.json({
        run: record,
        state: systemUpdatesState,
      });
    } finally {
      systemUpdatesRunning = false;
    }
  });

  /**
   * Prescription Scanner OCR endpoint — true multipart FormData uploads.
   * Independent of Google Maps / VAPID keys. Stateless (store: false).
   */
  app.post('/api/prescriptions/scan', handleUploadMiddleware, async (req, res) => {
    const consentRaw = req.body?.consent;
    if (consentRaw !== 'true' && consentRaw !== true) {
      return res.status(400).json({
        error: 'Explicit patient privacy consent is required before analyzing a prescription document.',
      });
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return res.status(503).json({
        error: 'Document OCR is not configured: GEMINI_API_KEY is missing in server secrets.',
      });
    }

    const files = (Array.isArray(req.files) ? req.files : []) as Express.Multer.File[];
    const prepared = await prepareDocumentBatches(files);
    if (!prepared.ok) {
      return res.status(prepared.status).json({ error: prepared.error });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), OCR_TIMEOUT_MS * prepared.batches.length);
    const onClose = () => {
      if (!res.writableEnded) controller.abort();
    };
    res.on('close', onClose);

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const rxSchema = {
        type: 'object',
        properties: {
          rawText: { type: 'string' },
          documentType: { type: 'string', enum: ['printed', 'handwritten', 'mixed', 'unclear'] },
          imageQuality: { type: 'string', enum: ['good', 'fair', 'poor'] },
          qualityIssues: { type: 'array', items: { type: 'string' } },
          documentNotes: { type: 'string' },
          items: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                medicineName: { type: 'string' },
                genericName: { type: 'string' },
                brandName: { type: 'string' },
                composition: { type: 'string' },
                manufacturer: { type: 'string' },
                strength: { type: 'string' },
                concentration: { type: 'string' },
                dosageForm: { type: 'string' },
                route: { type: 'string' },
                dosage: { type: 'string' },
                frequency: { type: 'string' },
                duration: { type: 'string' },
                originalInstructions: { type: 'string' },
                generalUses: { type: 'string' },
                rawLineSnippet: { type: 'string' },
                evidenceBox: {
                  type: 'object',
                  properties: {
                    ymin: { type: 'number' },
                    xmin: { type: 'number' },
                    ymax: { type: 'number' },
                    xmax: { type: 'number' },
                  },
                  required: ['ymin', 'xmin', 'ymax', 'xmax'],
                },
                needsPharmacistVerification: { type: 'boolean' },
                verificationReason: { type: 'string' },
              },
              required: [
                'medicineName',
                'genericName',
                'brandName',
                'composition',
                'manufacturer',
                'strength',
                'concentration',
                'dosageForm',
                'route',
                'dosage',
                'frequency',
                'duration',
                'originalInstructions',
                'generalUses',
                'rawLineSnippet',
                'needsPharmacistVerification',
                'verificationReason',
              ],
            },
          },
        },
        required: ['rawText', 'documentType', 'imageQuality', 'qualityIssues', 'documentNotes', 'items'],
      };

      interface EvidenceBox {
        pageIndex: number;
        ymin: number;
        xmin: number;
        ymax: number;
        xmax: number;
      }

      interface NormalizedRxItem {
        medicineName: string;
        genericName: string;
        brandName: string;
        composition: string;
        manufacturer: string;
        strength: string;
        concentration: string;
        dosageForm: string;
        route: string;
        isInjectable: boolean;
        dosage: string;
        frequency: string;
        duration: string;
        originalInstructions: string;
        generalUses: string;
        rawLineSnippet: string;
        evidenceBox: EvidenceBox | null;
        needsPharmacistVerification: boolean;
        verificationReason: string;
      }

      interface SafetyAlert {
        type: 'duplicate_ingredient' | 'strength_difference' | 'injectable_review';
        severity: 'warning' | 'info';
        title: string;
        detail: string;
        itemIndices: number[];
      }

      const clampBoxCoord = (v: unknown): number => {
        const n = Number(v);
        if (!Number.isFinite(n)) return 0;
        return Math.max(0, Math.min(1000, Math.round(n)));
      };

      const normalizeRxItems = (
        rawItems: Array<Record<string, unknown>> | undefined,
        pageIndex: number
      ): NormalizedRxItem[] => {
        if (!Array.isArray(rawItems)) return [];
        const out: NormalizedRxItem[] = [];
        for (const it of rawItems) {
          const medicineName = String(it.medicineName ?? '').trim() || 'Needs pharmacist verification';
          const brandName = String(it.brandName ?? '').trim();
          const genericName = String(it.genericName ?? '').trim();
          const dosageForm = String(it.dosageForm ?? '').trim();
          const route = String(it.route ?? '').trim();
          const strength = String(it.strength ?? '').trim();
          const concentration = String(it.concentration ?? '').trim();
          const rawDosage = String(it.dosage ?? '').trim();
          const rawFreq = String(it.frequency ?? '').trim();
          const rawDur = String(it.duration ?? '').trim();
          const origInst = String(it.originalInstructions ?? '').trim();
          const isInjectable = /inject|vial|ampoule|amp\b|\biv\b|\bim\b|\bsc\b|subcutaneous|intramuscular|intravenous/i.test(
            `${dosageForm} ${route} ${medicineName} ${origInst}`
          );
          const uncertain =
            Boolean(it.needsPharmacistVerification) ||
            /needs pharmacist|illegible|unclear|unreadable|\[\?\]/i.test(
              `${medicineName} ${rawDosage} ${rawFreq} ${rawDur} ${origInst}`
            );

          let evidenceBox: EvidenceBox | null = null;
          if (it.evidenceBox && typeof it.evidenceBox === 'object') {
            const b = it.evidenceBox as Record<string, unknown>;
            const ymin = clampBoxCoord(b.ymin);
            const xmin = clampBoxCoord(b.xmin);
            const ymax = clampBoxCoord(b.ymax);
            const xmax = clampBoxCoord(b.xmax);
            if (ymax > ymin + 4 && xmax > xmin + 4) {
              evidenceBox = { pageIndex, ymin, xmin, ymax, xmax };
            }
          }

          out.push({
            medicineName,
            genericName,
            brandName,
            composition: String(it.composition ?? '').trim() || genericName,
            manufacturer: String(it.manufacturer ?? '').trim(),
            strength,
            concentration,
            dosageForm,
            route,
            isInjectable,
            dosage: rawDosage || 'Needs pharmacist verification',
            frequency: rawFreq || 'Needs pharmacist verification',
            duration: rawDur || 'Needs pharmacist verification',
            originalInstructions: origInst,
            generalUses:
              uncertain && /needs pharmacist|illegible|unclear|unreadable/i.test(medicineName)
                ? ''
                : String(it.generalUses ?? '').trim(),
            rawLineSnippet: String(it.rawLineSnippet ?? '').trim() || origInst,
            evidenceBox,
            needsPharmacistVerification: uncertain,
            verificationReason:
              String(it.verificationReason ?? '').trim() ||
              (uncertain
                ? 'Partial or uncertain text detected — confirm with a licensed pharmacist before use.'
                : ''),
          });
        }
        return out;
      };

      const computeSafetyAlerts = (items: NormalizedRxItem[]): SafetyAlert[] => {
        const alerts: SafetyAlert[] = [];
        // Map normalized active ingredient -> entries
        const byIngredient = new Map<string, Array<{ idx: number; strength: string; label: string }>>();
        items.forEach((it, idx) => {
          if (it.isInjectable) {
            alerts.push({
              type: 'injectable_review',
              severity: 'warning',
              title: `Injectable medicine detected: ${it.medicineName}`,
              detail:
                'Verify exact strength, concentration, prescribed dose, and route with your doctor or pharmacist. Never calculate personalized injection doses or self-inject without professional training.',
              itemIndices: [idx],
            });
          }
          const rawIng = normalizeIngredientName(
            `${it.genericName} ${it.composition}`.trim() || it.medicineName
          );
          const primaryTok = rawIng
            .split(/[+/,]|(?:\band\b)/)
            .map((p) => p.replace(/\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|iu|%)\b/g, '').trim())
            .filter((p) => p.length >= 4 && !/needs pharmacist|unclear|illegible/.test(p));
          for (const ing of Array.from(new Set(primaryTok))) {
            const list = byIngredient.get(ing) ?? [];
            list.push({
              idx,
              strength: (it.strength || '').toLowerCase().replace(/\s+/g, ''),
              label: it.medicineName,
            });
            byIngredient.set(ing, list);
          }
        });

        for (const [ing, entries] of byIngredient.entries()) {
          if (entries.length < 2) continue;
          const uniqueStrengths = Array.from(
            new Set(entries.map((e) => e.strength).filter(Boolean))
          );
          alerts.push({
            type: 'duplicate_ingredient',
            severity: 'warning',
            title: `Active ingredient duplication: ${ing}`,
            detail: `Appears in ${entries.map((e) => e.label).join(' and ')}. Confirm with a pharmacist or doctor to avoid unintended double dosing.`,
            itemIndices: entries.map((e) => e.idx),
          });
          if (uniqueStrengths.length > 1) {
            alerts.push({
              type: 'strength_difference',
              severity: 'warning',
              title: `Strength difference detected for ${ing}`,
              detail: `Different strengths listed (${uniqueStrengths.join(' vs ')}). Review carefully with your pharmacist.`,
              itemIndices: entries.map((e) => e.idx),
            });
          }
        }
        return alerts;
      };

      const rxSystemPrompt =
        'You are a careful two-stage medical prescription OCR assistant. ' +
        'STAGE 1 — TRANSCRIBE ALL READABLE TEXT FIRST: In rawText, transcribe every visible line of text from the document (headers, clinic/date lines if readable, Rx symbol, printed and handwritten medicine lines, dosages, routes, notes) preserving line breaks. Mark illegible fragments as [unclear] instead of inventing words. ' +
        'STAGE 2 — EXTRACT MEDICINE ENTRIES FROM rawText: Populate items[] for every prescribed medicine line or partial medicine entry present in rawText (even if handwritten or partly unclear). Include exact brandName, genericName, composition (active ingredients with amounts if readable), manufacturer ONLY if visibly written (never guess!), strength (medicine product strength, e.g., 500 mg), concentration (for liquids/injections if readable, e.g., 250 mg/5 mL), dosageForm (tablet | capsule | injection | iv fluid | syrup | inhaler | drops | cream | ointment | powder | device), route (oral | IV | IM | SC | topical | inhalation if written), rawLineSnippet (verbatim line from prescription), and evidenceBox ({ ymin, xmin, ymax, xmax } normalized 0..1000 locating that medicine line on the page). ' +
        'NEVER discard the entire result just because one medicine name or dose is illegible — keep readable fields and set needsPharmacistVerification=true with a clear verificationReason on any uncertain row. ' +
        'STRICT SAFETY RULES: (1) NEVER invent or guess medicine names, manufacturers, strengths, concentrations, routes, dosages, frequencies, durations, signatures, or hospital names. (2) For injectables, preserve written strength, concentration, dose, and route verbatim; NEVER calculate personalized injection doses. (3) Keep generalUses brief, neutral, and textbook-accurate ONLY when the medicine name is unambiguously readable. (4) Report imageQuality (good | fair | poor) and documentType (printed | handwritten | mixed | unclear) honestly.';

      const mergedItems: NormalizedRxItem[] = [];
      const rawTextParts: string[] = [];
      const allQualityIssues: string[] = [];
      const notes: string[] = [];
      let worstQuality: 'good' | 'fair' | 'poor' = 'good';
      let detectedType: 'printed' | 'handwritten' | 'mixed' | 'unclear' = 'printed';
      let usedHandwritingRetry = false;
      const rank = { good: 0, fair: 1, poor: 2 };

      for (let bIdx = 0; bIdx < prepared.batches.length; bIdx++) {
        const batch = prepared.batches[bIdx];
        const parseBatch = (raw: string) => {
          const parsed = JSON.parse(raw) as {
            rawText?: string;
            documentType?: string;
            imageQuality?: string;
            qualityIssues?: string[];
            documentNotes?: string;
            items?: Array<Record<string, unknown>>;
          };
          return {
            rawText: String(parsed.rawText ?? '').trim(),
            documentType: parsed.documentType,
            imageQuality: parsed.imageQuality,
            qualityIssues: Array.isArray(parsed.qualityIssues) ? parsed.qualityIssues : [],
            documentNotes: String(parsed.documentNotes ?? '').trim(),
            items: normalizeRxItems(parsed.items, bIdx),
          };
        };

        let result = parseBatch(
          await runGeminiBatchWithFallback({
            ai,
            batch,
            systemInstruction: rxSystemPrompt,
            promptText:
              `Perform two-stage OCR on ${batch.label}. First transcribe all readable text verbatim into rawText (including partial handwriting, marking unreadable portions as [unclear]). Then extract every readable or partially readable prescribed medicine line into items[], including composition, strength, concentration, dosageForm, route, manufacturer (only if visibly printed), rawLineSnippet, and evidenceBox (0..1000 normalized bounding box). Return JSON matching the schema.`,
            schema: rxSchema,
            signal: controller.signal,
            thinkingLevel: 'minimal',
          })
        );

        // Second pass with deeper reasoning when first pass yields zero medicines or unclear handwriting
        if (
          result.items.length === 0 ||
          result.documentType === 'handwritten' ||
          result.documentType === 'unclear'
        ) {
          usedHandwritingRetry = true;
          const retryResult = parseBatch(
            await runGeminiBatchWithFallback({
              ai,
              batch,
              systemInstruction: rxSystemPrompt,
              promptText:
                `Careful second-pass reading of ${batch.label} (focus on handwriting, rotated text, faint ink, abbreviations like Tab/Cap/Syp/Inj/IV/IM/SC/OD/BD/TDS/SOS, and partial medicine lines). First output ALL readable text in rawText line by line, using [unclear] for illegible characters. Then list every identifiable or partially identifiable medicine entry in items[] with evidenceBox (0..1000), setting needsPharmacistVerification=true whenever any part is uncertain. Do NOT invent text. Return JSON matching the schema.`,
              schema: rxSchema,
              signal: controller.signal,
              thinkingLevel: 'low',
            })
          );
          if (
            retryResult.items.length > result.items.length ||
            retryResult.rawText.length > result.rawText.length
          ) {
            result = retryResult;
          }
        }

        const q =
          result.imageQuality === 'good' ||
          result.imageQuality === 'fair' ||
          result.imageQuality === 'poor'
            ? result.imageQuality
            : 'fair';
        if (rank[q] > rank[worstQuality]) worstQuality = q;

        if (
          result.documentType === 'handwritten' ||
          result.documentType === 'mixed' ||
          result.documentType === 'unclear'
        ) {
          detectedType = result.documentType;
        }

        if (result.rawText) {
          rawTextParts.push(
            prepared.batches.length > 1 ? `--- ${batch.label} ---\n${result.rawText}` : result.rawText
          );
        }

        for (const issue of result.qualityIssues) {
          const clean = String(issue ?? '').trim();
          if (clean && !allQualityIssues.includes(clean)) allQualityIssues.push(clean);
        }
        if (result.documentNotes && !notes.includes(result.documentNotes)) {
          notes.push(result.documentNotes);
        }
        mergedItems.push(...result.items);
      }

      const fullRawText = rawTextParts.join('\n\n').trim();
      const hasPartialResults =
        (fullRawText.length > 0 && mergedItems.length === 0) ||
        mergedItems.some((it) => it.needsPharmacistVerification);
      const safetyAlerts = computeSafetyAlerts(mergedItems);

      // Only fail with 422 when truly nothing readable was found (neither text nor items)
      if (!fullRawText && mergedItems.length === 0) {
        return res.status(422).json({
          error:
            'No readable text was detected in this document. Please check that the photo is well-lit, upright, focused, and not blank or heavily blurred, then retry.',
          code: 'unreadable_document',
          imageQuality: 'poor',
          qualityIssues: allQualityIssues.slice(0, 8),
        });
      }

      return res.json({
        mode: 'gemini',
        model: OCR_MODEL,
        pagesProcessed: prepared.totalPages,
        batchesProcessed: prepared.batches.length,
        documentType: detectedType,
        imageQuality: worstQuality,
        qualityIssues: allQualityIssues.slice(0, 8),
        documentNotes: notes.join(' '),
        rawText: fullRawText,
        hasPartialResults,
        usedHandwritingRetry,
        safetyAlerts,
        items: mergedItems,
      });
    } catch (err) {
      // Sanitized log only — never print document text, patient data, or secrets
      console.error('Prescription scan failed:', (err as Error)?.name || 'error');
      const classified = classifyGeminiError(err, 'Prescription scan');
      return res.status(classified.status).json({ error: classified.error });
    } finally {
      clearTimeout(timer);
      res.off('close', onClose);
    }
  });

  /**
   * Medicine Package Verification + Expiry / Mfg / Batch / Barcode OCR endpoint.
   * Compares readable package details against scanned prescription items.
   * NEVER guarantees authenticity or auto-approves medicine substitution.
   */
  app.post('/api/prescriptions/verify-package', handleUploadMiddleware, async (req, res) => {
    const consentRaw = req.body?.consent;
    if (consentRaw !== 'true' && consentRaw !== true) {
      return res.status(400).json({
        error: 'Explicit processing consent is required before scanning medicine packaging.',
      });
    }
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return res.status(503).json({
        error: 'Package verification OCR is not configured: GEMINI_API_KEY is missing in server secrets.',
      });
    }

    const files = (Array.isArray(req.files) ? req.files : []) as Express.Multer.File[];
    const prepared = await prepareDocumentBatches(files);
    if (!prepared.ok) {
      return res.status(prepared.status).json({ error: prepared.error });
    }

    let rxItems: Array<{
      medicineName?: string;
      brandName?: string;
      genericName?: string;
      composition?: string;
      strength?: string;
      dosageForm?: string;
    }> = [];
    if (typeof req.body?.rxItemsJson === 'string' && req.body.rxItemsJson.length < 32_000) {
      try {
        const parsed = JSON.parse(req.body.rxItemsJson);
        if (Array.isArray(parsed)) rxItems = parsed.slice(0, 25);
      } catch {
        rxItems = [];
      }
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), OCR_TIMEOUT_MS);
    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const pkgSchema = {
        type: 'object',
        properties: {
          brandName: { type: 'string' },
          genericName: { type: 'string' },
          composition: { type: 'string' },
          strength: { type: 'string' },
          dosageForm: { type: 'string' },
          manufacturer: { type: 'string' },
          expiryDate: { type: 'string' },
          manufacturingDate: { type: 'string' },
          batchNumber: { type: 'string' },
          printedBarcodeText: { type: 'string' },
          imageQuality: { type: 'string', enum: ['good', 'fair', 'poor'] },
          rawPackageText: { type: 'string' },
          notes: { type: 'string' },
        },
        required: [
          'brandName',
          'genericName',
          'composition',
          'strength',
          'dosageForm',
          'manufacturer',
          'expiryDate',
          'manufacturingDate',
          'batchNumber',
          'printedBarcodeText',
          'imageQuality',
          'rawPackageText',
          'notes',
        ],
      };

      const raw = await runGeminiBatchWithFallback({
        ai,
        batch: prepared.batches[0],
        systemInstruction:
          'You read ONLY visibly printed text on medicine packaging (box, blister strip, vial, ampoule, bottle, inhaler, tube). NEVER guess missing dates, batch numbers, barcodes, ingredients, or manufacturers. Leave unreadable fields empty. NEVER claim a product is authentic or genuine from a photo.',
        promptText:
          'Read printed medicine packaging text verbatim into rawPackageText, then extract brandName, genericName, composition, strength, dosageForm, manufacturer, expiryDate (EXP), manufacturingDate (MFG), batchNumber (B.No/Lot), and printedBarcodeText (digits printed under barcode if clearly readable). Return JSON matching the schema.',
        schema: pkgSchema,
        signal: controller.signal,
        thinkingLevel: 'minimal',
      });

      const pkg = JSON.parse(raw) as Record<string, string>;
      const pkgStrengths = extractStrengthTokens(`${pkg.strength || ''} ${pkg.brandName || ''} ${pkg.composition || ''}`);
      const pkgForm = canonicalDosageForm(`${pkg.dosageForm || ''} ${pkg.brandName || ''}`);
      const pkgIng = normalizeIngredientName(`${pkg.genericName || ''} ${pkg.composition || ''}`);
      const pkgBrandLow = String(pkg.brandName || '').toLowerCase().trim();

      const comparisons = rxItems.map((rx) => {
        const rxBrand = String(rx.brandName || rx.medicineName || '').toLowerCase().trim();
        const rxIng = normalizeIngredientName(`${rx.genericName || ''} ${rx.composition || ''} ${rx.medicineName || ''}`);
        const rxStrengths = extractStrengthTokens(`${rx.strength || ''} ${rx.medicineName || ''}`);
        const rxForm = canonicalDosageForm(`${rx.dosageForm || ''} ${rx.medicineName || ''}`);

        const brandMatch =
          Boolean(pkgBrandLow && rxBrand) &&
          (pkgBrandLow.includes(rxBrand.split(/\s+/)[0]) || rxBrand.includes(pkgBrandLow.split(/\s+/)[0]));

        const ingTokens = rxIng
          .split(/[^a-z0-9]+/)
          .filter((t) => t.length >= 4 && !/^(sodium|hydrochloride|potassium|tablet|capsule|syrup|injection)$/.test(t));
        const activeIngredientMatch =
          ingTokens.length > 0 && ingTokens.some((tok) => pkgIng.includes(tok));

        const strengthMatch =
          rxStrengths.length === 0 || pkgStrengths.length === 0
            ? 'unknown'
            : rxStrengths.some((s) => pkgStrengths.includes(s))
              ? 'match'
              : 'mismatch';

        const dosageFormMatch =
          !rxForm || !pkgForm
            ? 'unknown'
            : rxForm === pkgForm
              ? 'match'
              : 'mismatch';

        let overall: 'match' | 'mismatch' | 'review' = 'review';
        if (strengthMatch === 'mismatch' || dosageFormMatch === 'mismatch') {
          overall = 'mismatch';
        } else if (activeIngredientMatch && strengthMatch === 'match' && dosageFormMatch === 'match') {
          overall = 'match';
        } else if (brandMatch && activeIngredientMatch) {
          overall = 'review';
        } else {
          overall = 'mismatch';
        }

        return {
          rxMedicineName: rx.medicineName || rx.brandName || 'Prescription item',
          overall,
          brandMatch: pkgBrandLow ? (brandMatch ? 'match' : 'mismatch') : 'unknown',
          activeIngredientMatch: pkgIng ? (activeIngredientMatch ? 'match' : 'mismatch') : 'unknown',
          strengthMatch,
          dosageFormMatch,
        };
      });

      // Check printed expiry date honestly (date parsing only — no authenticity guarantee)
      let expiryStatus: 'ok' | 'expired' | 'unknown' = 'unknown';
      const expStr = String(pkg.expiryDate || '').trim();
      if (expStr) {
        const ym = expStr.match(/(20\d{2})[-/](\d{1,2})|(\d{1,2})[-/](20\d{2})/);
        if (ym) {
          const year = Number(ym[1] || ym[4]);
          const month = Number(ym[2] || ym[3]);
          if (year >= 2000 && month >= 1 && month <= 12) {
            const endOfExpMonth = new Date(year, month, 0, 23, 59, 59);
            expiryStatus = endOfExpMonth.getTime() < Date.now() ? 'expired' : 'ok';
          }
        }
      }

      return res.json({
        packageInfo: {
          brandName: String(pkg.brandName || '').trim(),
          genericName: String(pkg.genericName || '').trim(),
          composition: String(pkg.composition || '').trim(),
          strength: String(pkg.strength || '').trim(),
          dosageForm: String(pkg.dosageForm || '').trim(),
          manufacturer: String(pkg.manufacturer || '').trim(),
          expiryDate: expStr,
          expiryStatus,
          manufacturingDate: String(pkg.manufacturingDate || '').trim(),
          batchNumber: String(pkg.batchNumber || '').trim(),
          printedBarcodeText: String(pkg.printedBarcodeText || '').trim(),
          imageQuality: pkg.imageQuality || 'fair',
          rawPackageText: String(pkg.rawPackageText || '').trim(),
          notes: String(pkg.notes || '').trim(),
        },
        comparisons,
        authenticityNotice:
          'Photographs and decoded barcodes alone cannot guarantee product authenticity. Confirm any mismatch, substitution, or suspicious packaging with a licensed pharmacist.',
      });
    } catch (err) {
      console.error('Package verification failed:', (err as Error)?.name || 'error');
      const classified = classifyGeminiError(err, 'Package verification');
      return res.status(classified.status).json({ error: classified.error });
    } finally {
      clearTimeout(timer);
    }
  });

  /**
   * Medical Report Scanner OCR endpoint — true multipart FormData uploads.
   * Ordered multi-page PDF batching. Per-row test-specific illustrationTopic.
   * Independent of Google Maps / VAPID keys. Stateless (store: false).
   */
  app.post('/api/reports/scan', handleUploadMiddleware, async (req, res) => {
    const consentRaw = req.body?.consent;
    if (consentRaw !== 'true' && consentRaw !== true) {
      return res.status(400).json({
        error: 'Explicit patient privacy consent is required before analyzing a medical report.',
      });
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return res.status(503).json({
        error: 'Document OCR is not configured: GEMINI_API_KEY is missing in server secrets.',
      });
    }

    const files = (Array.isArray(req.files) ? req.files : []) as Express.Multer.File[];
    const prepared = await prepareDocumentBatches(files);
    if (!prepared.ok) {
      return res.status(prepared.status).json({ error: prepared.error });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), OCR_TIMEOUT_MS * prepared.batches.length);
    const onClose = () => {
      if (!res.writableEnded) controller.abort();
    };
    res.on('close', onClose);

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const topicEnum = [
        'blood_glucose',
        'hemoglobin_rbc',
        'platelets',
        'wbc_immune',
        'thyroid',
        'kidneys',
        'liver',
        'heart_lipids',
        'urinary',
        'brain_head',
        'chest_lungs',
        'spine_back',
        'knee_joint',
        'bone_limb',
        'abdomen',
        'general_lab',
      ];

      const reportSchema = {
        type: 'object',
        properties: {
          category: {
            type: 'string',
            enum: [
              'cbc',
              'blood_glucose_hba1c',
              'thyroid',
              'kidney_function',
              'liver_function',
              'lipid_profile',
              'urine',
              'radiology',
              'other',
            ],
          },
          reportTitle: { type: 'string' },
          reportDate: { type: 'string' },
          imageQuality: { type: 'string', enum: ['good', 'fair', 'poor'] },
          qualityIssues: { type: 'array', items: { type: 'string' } },
          conclusionPrinted: { type: 'string' },
          criticalAlertNote: { type: 'string' },
          results: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                testName: { type: 'string' },
                value: { type: 'string' },
                unit: { type: 'string' },
                referenceRange: { type: 'string' },
                labFlag: { type: 'string' },
                isCritical: { type: 'boolean' },
                simpleExplanation: { type: 'string' },
                illustrationTopic: { type: 'string', enum: topicEnum },
              },
              required: [
                'testName',
                'value',
                'unit',
                'referenceRange',
                'labFlag',
                'isCritical',
                'simpleExplanation',
                'illustrationTopic',
              ],
            },
          },
        },
        required: [
          'category',
          'reportTitle',
          'reportDate',
          'imageQuality',
          'qualityIssues',
          'conclusionPrinted',
          'criticalAlertNote',
          'results',
        ],
      };

      const mergedResults: Array<{
        testName: string;
        value: string;
        unit: string;
        referenceRange: string;
        labFlag: string;
        isCritical: boolean;
        simpleExplanation: string;
        illustrationTopic: string;
      }> = [];
      const allQualityIssues: string[] = [];
      const conclusions: string[] = [];
      const criticalNotes: string[] = [];
      let reportTitle = '';
      let reportDate = '';
      let category = 'other';
      let worstQuality: 'good' | 'fair' | 'poor' = 'good';
      const rank = { good: 0, fair: 1, poor: 2 };

      for (const batch of prepared.batches) {
        const raw = await runGeminiBatchWithFallback({
          ai,
          batch,
          systemInstruction:
            'You are a strict medical laboratory and radiology report OCR transcription assistant. RULES: (1) Extract EVERY readable test row with exact testName, exact measured value, exact unit, ONLY the printed referenceRange ("" if not printed on the report), and ONLY printed labFlag. NEVER invent missing values, reference ranges, diagnoses, or severity scores. (2) Set isCritical=true ONLY when explicitly marked Critical/Panic/Urgent/STAT on the report itself. (3) Keep simpleExplanation calm and plain-language (what the test generally measures; never diagnose illness or injuries from labs alone). (4) For EACH individual row, pick the exact matching illustrationTopic: blood_glucose (glucose/sugar/HbA1c), hemoglobin_rbc (hemoglobin/RBC/hematocrit/PCV/MCV/MCH), platelets (platelet/MPV/thrombocyte), wbc_immune (WBC/leukocyte/neutrophil/lymphocyte/eosinophil/CRP), thyroid (TSH/T3/T4), kidneys (creatinine/urea/BUN/eGFR/uric acid/electrolytes), liver (ALT/SGPT/AST/SGOT/ALP/bilirubin/albumin/GGT), heart_lipids (cholesterol/LDL/HDL/triglycerides/lipid/ECG), urinary (urine routine/protein/pus), brain_head (head/brain CT/MRI), chest_lungs (chest X-ray/lungs), spine_back (spine/lumbar/cervical), knee_joint (knee joint), bone_limb (bone/limb X-ray), abdomen (abdomen/GI/pancreas), or general_lab.',
          promptText: `Extract every readable lab test row and printed radiology conclusion from ${batch.label}. Preserve exact values, units, and printed reference ranges verbatim. Return JSON matching the schema.`,
          schema: reportSchema,
          signal: controller.signal,
        });

        const parsed = JSON.parse(raw) as {
          category?: string;
          reportTitle?: string;
          reportDate?: string;
          imageQuality?: string;
          qualityIssues?: string[];
          conclusionPrinted?: string;
          criticalAlertNote?: string;
          results?: Array<Record<string, unknown>>;
        };

        if (!reportTitle && parsed.reportTitle) reportTitle = String(parsed.reportTitle).trim();
        if (!reportDate && parsed.reportDate) reportDate = String(parsed.reportDate).trim();
        if (category === 'other' && parsed.category) category = String(parsed.category);

        const q = parsed.imageQuality === 'good' || parsed.imageQuality === 'fair' || parsed.imageQuality === 'poor'
          ? parsed.imageQuality
          : 'fair';
        if (rank[q] > rank[worstQuality]) worstQuality = q;

        if (Array.isArray(parsed.qualityIssues)) {
          for (const issue of parsed.qualityIssues) {
            const clean = String(issue ?? '').trim();
            if (clean && !allQualityIssues.includes(clean)) allQualityIssues.push(clean);
          }
        }
        const concl = String(parsed.conclusionPrinted ?? '').trim();
        if (concl && !conclusions.includes(concl)) conclusions.push(concl);
        const crit = String(parsed.criticalAlertNote ?? '').trim();
        if (crit && !criticalNotes.includes(crit)) criticalNotes.push(crit);

        if (Array.isArray(parsed.results)) {
          for (const row of parsed.results) {
            const testName = String(row.testName ?? '').trim();
            const value = String(row.value ?? '').trim();
            if (!testName && !value) continue;
            const rawTopic = String(row.illustrationTopic ?? 'general_lab');
            mergedResults.push({
              testName: testName || 'Unreadable test name',
              value: value || 'Unclear',
              unit: String(row.unit ?? '').trim(),
              referenceRange: String(row.referenceRange ?? '').trim(),
              labFlag: String(row.labFlag ?? '').trim(),
              isCritical: Boolean(row.isCritical),
              simpleExplanation: String(row.simpleExplanation ?? '').trim(),
              illustrationTopic: topicEnum.includes(rawTopic) ? rawTopic : 'general_lab',
            });
          }
        }
      }

      if (mergedResults.length === 0 && conclusions.length === 0) {
        return res.status(422).json({
          error:
            'No readable lab results or written conclusions were found in this report. Please upload a clearer file or PDF.',
        });
      }

      return res.json({
        mode: 'gemini',
        model: OCR_MODEL,
        pagesProcessed: prepared.totalPages,
        batchesProcessed: prepared.batches.length,
        category,
        reportTitle: reportTitle || 'Uploaded Medical Report',
        reportDate,
        imageQuality: worstQuality,
        qualityIssues: allQualityIssues.slice(0, 8),
        conclusionPrinted: conclusions.join(' '),
        criticalAlertNote: criticalNotes.join(' '),
        results: mergedResults,
      });
    } catch (err) {
      console.error('Report scan failed:', (err as Error)?.name || 'error');
      const classified = classifyGeminiError(err, 'Medical report scan');
      return res.status(classified.status).json({ error: classified.error });
    } finally {
      clearTimeout(timer);
      res.off('close', onClose);
    }
  });

  /**
   * Explanatory-text translation endpoint (23 Indian languages + English + Telugu in English letters).
   * Preserves exact medicine names, dosages, numbers, units, and printed results unchanged.
   */
  app.post('/api/translate', async (req, res) => {
    const { targetLanguage, texts } = req.body ?? {};
    const langKey = typeof targetLanguage === 'string' ? targetLanguage.trim() : '';
    const langLabel = TRANSLATE_LANGUAGE_LABELS[langKey];

    if (!langLabel) {
      return res.status(400).json({ error: 'Unsupported target language.' });
    }
    if (!Array.isArray(texts) || texts.length === 0) {
      return res.json({ translations: [] });
    }
    if (langKey === 'en') {
      return res.json({ translations: texts.map((t) => String(t ?? '')) });
    }
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return res.status(503).json({
        error: 'Translation service is unavailable: GEMINI_API_KEY is missing in server secrets.',
      });
    }

    const sanitized = texts.slice(0, 60).map((t) => String(t ?? '').slice(0, 1200));

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const interaction = await ai.interactions.create({
        model: OCR_MODEL,
        store: false,
        generation_config: { thinking_level: 'minimal' },
        system_instruction: `You are a careful medical-education translator. Translate ONLY the explanatory text into ${langLabel}. Keep every medicine name, brand name, chemical/generic name, dosage, number, unit, percentage, reference range, and abbreviation (like CBC, HbA1c, ORS, TSH, mL, mg, g/dL) EXACTLY UNCHANGED. Never add medical advice, diagnoses, or dosage instructions. Return a JSON object with a "translations" array of the exact same length and order as the input array.`,
        input: [
          {
            type: 'text',
            text: JSON.stringify({ texts: sanitized }),
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              translations: {
                type: 'array',
                items: { type: 'string' },
              },
            },
            required: ['translations'],
          },
        },
      });

      const raw = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(raw) as { translations?: unknown[] };
      const out = Array.isArray(parsed.translations)
        ? parsed.translations.map((v) => String(v ?? ''))
        : [];
      if (out.length !== sanitized.length) {
        return res.status(502).json({
          error: 'Translation response was incomplete. Showing original text.',
        });
      }
      return res.json({ translations: out });
    } catch (err) {
      console.error('Translation error:', (err as Error)?.name || 'error');
      const classified = classifyGeminiError(err, 'Translation');
      return res.status(classified.status).json({ error: classified.error });
    }
  });

  /**
   * Honest Cloud Database / Storage status endpoint for Supabase Free setup verification.
   * Never exposes secret keys or claims localStorage is a cloud database.
   */
  app.get('/api/db/status', async (_req, res) => {
    const supabaseUrl = process.env.SUPABASE_URL?.trim() || '';
    const hasAnonKey = Boolean(process.env.SUPABASE_ANON_KEY?.trim());
    const hasServiceRoleKey = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
    const migrationPath = 'supabase/migrations/0001_init_anatoscan.sql';
    const migration2Path = 'supabase/migrations/0002_patient_journey.sql';
    const migrationFileExists = fs.existsSync(path.resolve(__dirname, migrationPath));
    const migration2FileExists = fs.existsSync(path.resolve(__dirname, migration2Path));

    let connectionStatus: 'connected' | 'not_configured' | 'error' = 'not_configured';
    let connectionMessage =
      'Cloud database is not configured. App currently stores structured Patient Journey records locally in browser IndexedDB (with legacy OP/settings in localStorage).';

    if (supabaseUrl && hasAnonKey) {
      try {
        const probe = await fetch(`${supabaseUrl.replace(/\/$/, '')}/rest/v1/`, {
          method: 'HEAD',
          headers: { apikey: process.env.SUPABASE_ANON_KEY!.trim() },
          signal: AbortSignal.timeout(4000),
        });
        if (probe.ok || probe.status === 401 || probe.status === 404) {
          connectionStatus = 'connected';
          connectionMessage = 'Supabase endpoint is reachable. Ensure SQL migrations 0001 and 0002 and RLS policies are applied.';
        } else {
          connectionStatus = 'error';
          connectionMessage = `Supabase endpoint returned HTTP ${probe.status}. Verify SUPABASE_URL and SUPABASE_ANON_KEY.`;
        }
      } catch {
        connectionStatus = 'error';
        connectionMessage = 'Could not reach Supabase endpoint. Check network and SUPABASE_URL.';
      }
    }

    return res.json({
      provider: supabaseUrl ? 'Supabase Free (PostgreSQL)' : 'Local IndexedDB + localStorage (no cloud sync)',
      authProvider: supabaseUrl && hasAnonKey ? 'Supabase Auth' : 'None (local optional passcode only)',
      storageProvider: supabaseUrl && hasAnonKey ? 'Supabase Private Storage (patient-documents)' : 'Local IndexedDB blobs (browser-only)',
      connectionStatus,
      connectionMessage,
      configuredEnvVars: {
        supabaseUrl: Boolean(supabaseUrl),
        supabaseAnonKey: hasAnonKey,
        supabaseServiceRoleKey: hasServiceRoleKey,
      },
      migrationFile: `${migrationPath}, ${migration2Path}`,
      migrationReady: migrationFileExists && migration2FileExists,
      tablesPrepared: [
        'user_profiles',
        'calendar_events',
        'prescription_records',
        'medical_report_records',
        'appointments_op',
        'notifications',
        'consent_records',
        'patient_profiles',
        'op_queue_records',
        'hospital_journeys',
        'discharge_records',
        'hospital_bills',
        'insurance_claims',
        'doctor_referrals',
        'medical_certificates',
        'pending_reports',
        'test_prep_records',
        'report_timeline_entries',
        'doctor_visit_briefs',
        'voice_bridge_history',
      ],
      freeTierLimits: {
        database: '500 MB PostgreSQL database (pauses after 7 days of inactivity)',
        fileStorage: '1 GB private Storage bucket',
        authUsers: '50,000 monthly active users (MAU)',
      },
      setupSteps: [
        'Create a free project at https://supabase.com (no credit card required for Free tier).',
        'Run supabase/migrations/0001_init_anatoscan.sql and then 0002_patient_journey.sql in the Supabase SQL Editor to create all tables, RLS policies, and the private patient-documents bucket.',
        'Copy Project URL and anon key into .env / AI Studio Secrets (SUPABASE_URL, SUPABASE_ANON_KEY, VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY).',
        'Keep SUPABASE_SERVICE_ROLE_KEY strictly server-side — never expose it in frontend code.',
      ],
    });
  });

  app.post('/api/db/test-record', async (_req, res) => {
    const supabaseUrl = process.env.SUPABASE_URL?.trim();
    const anonKey = process.env.SUPABASE_ANON_KEY?.trim();
    if (!supabaseUrl || !anonKey) {
      return res.status(503).json({
        ok: false,
        error:
          'Supabase Free is not configured yet. Add SUPABASE_URL and SUPABASE_ANON_KEY to verify cloud database connectivity.',
      });
    }
    try {
      const resp = await fetch(`${supabaseUrl.replace(/\/$/, '')}/rest/v1/`, {
        method: 'GET',
        headers: { apikey: anonKey },
        signal: AbortSignal.timeout(5000),
      });
      return res.status(resp.ok ? 200 : 502).json({
        ok: resp.ok,
        status: resp.status,
        message: resp.ok
          ? 'Supabase REST API responded successfully.'
          : 'Supabase REST API returned an error. Verify keys and RLS policies.',
      });
    } catch {
      return res.status(502).json({
        ok: false,
        error: 'Unable to reach Supabase REST API.',
      });
    }
  });

  /**
   * Honest Integration Status endpoint for Complete Patient Journey Assistant.
   * Reports whether real authorized external partner credentials exist.
   * Never pretends mock/manual data is a live hospital/ABDM/pharmacy feed.
   */
  app.get('/api/integrations/status', (_req, res) => {
    const hasGemini = Boolean(process.env.GEMINI_API_KEY?.trim());
    const hasMaps = Boolean(process.env.GOOGLE_MAPS_API_KEY?.trim() || process.env.VITE_GOOGLE_MAPS_API_KEY?.trim());
    const hasSupabase = Boolean(process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_ANON_KEY?.trim());
    const hasHms = Boolean(process.env.HMS_QUEUE_API_URL?.trim() && process.env.HMS_QUEUE_API_KEY?.trim());
    const hasPharmacy = Boolean(process.env.PHARMACY_INVENTORY_API_URL?.trim() && process.env.PHARMACY_INVENTORY_API_KEY?.trim());
    const hasLab = Boolean(process.env.LAB_REPORT_API_URL?.trim() && process.env.LAB_REPORT_API_KEY?.trim());
    const hasAbdm = Boolean(process.env.ABDM_CLIENT_ID?.trim() && process.env.ABDM_CLIENT_SECRET?.trim());
    const hasInsurance = Boolean(process.env.INSURANCE_API_URL?.trim() && process.env.INSURANCE_API_KEY?.trim());

    return res.json({
      checkedAt: new Date().toISOString(),
      adapters: {
        googleMapsPlaces: {
          available: hasMaps,
          mode: hasMaps ? 'live' : 'unavailable',
          message: hasMaps
            ? 'Hospital search & directions links powered by Google Maps.'
            : 'Configure GOOGLE_MAPS_API_KEY for live hospital listings.',
        },
        translation: {
          available: hasGemini,
          mode: hasGemini ? 'server_api' : 'manual_fallback',
          message: hasGemini
            ? 'Translation endpoint available for Patient Voice Bridge.'
            : 'GEMINI_API_KEY not configured — Voice Bridge operates in manual entry / local phrase mode.',
        },
        cloudDatabase: {
          available: hasSupabase,
          mode: hasSupabase ? 'supabase_configured' : 'local_indexeddb',
          message: hasSupabase
            ? 'Supabase configured; verify migrations 0001 and 0002 with RLS.'
            : 'Records stay private in browser IndexedDB on this device.',
        },
        hospitalQueueHms: {
          available: hasHms,
          mode: hasHms ? 'partner_api' : 'manual_only',
          message: hasHms
            ? 'Authorized hospital queue feed connected.'
            : 'No live hospital queue (HMS) API connected. Token tracking works in manual mode only.',
        },
        pharmacyInventory: {
          available: hasPharmacy,
          mode: hasPharmacy ? 'partner_api' : 'integration_unavailable',
          message: hasPharmacy
            ? 'Authorized pharmacy inventory API connected.'
            : 'Live pharmacy stock & pricing require an authorized partner API. Availability is never fabricated.',
        },
        labReporting: {
          available: hasLab,
          mode: hasLab ? 'partner_api' : 'manual_only',
          message: hasLab
            ? 'Authorized lab status feed connected.'
            : 'No live diagnostic lab status API connected. Enter receipt dates manually.',
        },
        abdmAbha: {
          available: hasAbdm,
          mode: hasAbdm ? 'partner_api' : 'link_only',
          message: hasAbdm
            ? 'ABDM sandbox/production credentials detected.'
            : 'ABDM/ABHA gateway credentials are not configured. Official abdm.gov.in links are provided.',
        },
        insuranceClaims: {
          available: hasInsurance,
          mode: hasInsurance ? 'partner_api' : 'manual_only',
          message: hasInsurance
            ? 'Insurance status API connected.'
            : 'No live insurer/PM-JAY claim API connected. Track checklist & masked policy refs manually.',
        },
      },
    });
  });

  /**
   * Honest Medicine Availability Checker.
   * Never fabricates stock counts, prices, pharmacy claims, or therapeutic substitutions.
   */
  app.get('/api/pharmacy/availability', (req, res) => {
    const medicineName = String(req.query.medicine || '').trim().slice(0, 120);
    const strength = String(req.query.strength || '').trim().slice(0, 60);
    const pincode = String(req.query.pincode || '').trim().slice(0, 12);

    if (!medicineName) {
      return res.status(400).json({ error: 'Medicine name is required.' });
    }
    if (pincode && !/^[0-9A-Za-z -]{3,12}$/.test(pincode)) {
      return res.status(400).json({ error: 'Invalid pincode or area format.' });
    }

    const pharmacyApiUrl = process.env.PHARMACY_INVENTORY_API_URL?.trim();
    const pharmacyApiKey = process.env.PHARMACY_INVENTORY_API_KEY?.trim();

    if (!pharmacyApiUrl || !pharmacyApiKey) {
      return res.status(200).json({
        status: 'integration_unavailable',
        medicineName,
        strength,
        pincode: pincode || null,
        verifiedStock: null,
        verifiedPrice: null,
        pharmacies: [],
        substitutionsSuggested: false,
        message:
          'Live pharmacy stock and pricing are not connected yet. Contact a licensed local pharmacy directly to confirm availability of the exact prescribed brand, strength, and dosage form.',
        checkedAt: new Date().toISOString(),
      });
    }

    // When an authorized partner pharmacy API is configured in the future, route the call server-side here.
    return res.status(503).json({
      status: 'integration_pending_adapter',
      medicineName,
      strength,
      pincode: pincode || null,
      verifiedStock: null,
      verifiedPrice: null,
      pharmacies: [],
      message:
        'Pharmacy partner credentials are present, but the partner-specific adapter mapping must be finalized before returning stock data.',
      checkedAt: new Date().toISOString(),
    });
  });

  /**
   * Smart Pharmacy Catalog & Source Verification Status.
   * Honestly reports official sources, unavailable live APIs, and 0 commercial partner feeds
   * until a licensed partner feed or authorized dataset is supplied.
   */
  app.get('/api/pharmacy/catalog', (_req, res) => {
    const hasPartnerApi = Boolean(
      process.env.PHARMACY_INVENTORY_API_URL?.trim() && process.env.PHARMACY_INVENTORY_API_KEY?.trim()
    );
    return res.json({
      status: hasPartnerApi ? 'partner_adapter_pending' : 'reference_and_import_ready',
      liveCommercialRecordCount: 0,
      activePartnerCount: 0,
      sellingPriceStatus: 'Current selling price unavailable.',
      unavailableApis: [
        'NPPA Pharma Sahi Daam live public API',
        'PMBI Jan Aushadhi live Kendra inventory API',
        'CDSCO automated approval/recall feed',
        'Licensed retail pharmacy checkout & payment gateway',
      ],
      officialSources: [
        {
          id: 'nppa',
          name: 'NPPA Pharma Sahi Daam',
          url: 'https://nppa.gov.in/en/pharma_sahi_daam',
          status: 'reference_link_only',
        },
        {
          id: 'jan_aushadhi',
          name: 'PMBI Jan Aushadhi',
          url: 'https://janaushadhi.gov.in/',
          status: 'reference_link_only',
        },
        {
          id: 'cdsco',
          name: 'CDSCO',
          url: 'https://cdsco.gov.in/',
          status: 'reference_link_only',
        },
      ],
      checkedAt: new Date().toISOString(),
    });
  });

  /**
   * Validates user- or partner-supplied licensed pharmacy dataset payloads (CSV, TSV, JSON).
   * Strictly rejects invalid records, never stores fabricated prices, and returns honest counts.
   */
  app.post('/api/pharmacy/import', (req, res) => {
    const body = req.body as {
      format?: string;
      fileName?: string;
      sourceName?: string;
      sourceUrl?: string;
      records?: unknown[];
    };
    const sourceName = String(body?.sourceName || '').trim().slice(0, 140);
    const format = String(body?.format || 'json').toLowerCase();
    if (!sourceName) {
      return res.status(400).json({ error: 'Source attribution (sourceName) is required for dataset imports.' });
    }
    if (!['csv', 'tsv', 'json'].includes(format)) {
      return res.status(400).json({ error: 'Supported formats are csv, tsv, or json.' });
    }
    const rawRecords = Array.isArray(body?.records) ? body.records : [];
    if (rawRecords.length === 0) {
      return res.status(400).json({ error: 'No records supplied for validation.' });
    }
    if (rawRecords.length > 5000) {
      return res.status(400).json({ error: 'Maximum 5,000 records per validation batch.' });
    }

    const seenKeys = new Set<string>();
    let validCount = 0;
    let dedupedCount = 0;
    let rejectedCount = 0;
    const errors: string[] = [];

    rawRecords.forEach((entry, idx) => {
      if (!entry || typeof entry !== 'object') {
        rejectedCount += 1;
        if (errors.length < 20) errors.push(`Row ${idx + 1}: Not an object.`);
        return;
      }
      const r = entry as Record<string, unknown>;
      const brand = String(r.brandName ?? r.brand_name ?? '').trim();
      const generic = String(r.genericName ?? r.generic_name ?? '').trim();
      const strength = String(r.productStrength ?? r.strength ?? '').trim();
      const form = String(r.dosageForm ?? r.dosage_form ?? '').trim();
      const pack = String(r.packQuantity ?? r.pack_quantity ?? '').trim();
      if ((!brand && !generic) || !form) {
        rejectedCount += 1;
        if (errors.length < 20) errors.push(`Row ${idx + 1}: Requires brand/generic name and dosage form.`);
        return;
      }
      const key = `${brand.toLowerCase()}|${generic.toLowerCase()}|${strength.toLowerCase()}|${form.toLowerCase()}|${pack.toLowerCase()}`;
      if (seenKeys.has(key)) {
        dedupedCount += 1;
        return;
      }
      seenKeys.add(key);
      validCount += 1;
    });

    return res.json({
      status: 'validated',
      fileName: String(body?.fileName || 'dataset').slice(0, 140),
      format,
      sourceName,
      sourceUrl:
        body?.sourceUrl && /^https?:\/\//i.test(String(body.sourceUrl))
          ? String(body.sourceUrl).slice(0, 300)
          : null,
      totalRows: rawRecords.length,
      validCount,
      dedupedCount,
      rejectedCount,
      errors,
      persistedToServerDb: false,
      note: 'Validated server-side. Stored locally in your workspace catalog until a persistent licensed pharmacy database is connected.',
      validatedAt: new Date().toISOString(),
    });
  });

  /**
   * Real-world Nearby Pharmacies search via Google Places API (New).
   * Reuses the same server key as /api/hospitals/search and never fabricates pharmacy records,
   * opening hours, phone numbers, stock, or Jan Aushadhi status.
   */
  app.get('/api/pharmacy/nearby', async (req, res) => {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error: 'Google Maps API key not configured on server.',
        code: 'NO_SERVER_KEY',
        pharmacies: [],
      });
    }

    const rawQuery = typeof req.query.query === 'string' ? req.query.query.trim().slice(0, 120) : '';
    const rawLat = req.query.lat !== undefined ? Number(req.query.lat) : NaN;
    const rawLng = req.query.lng !== undefined ? Number(req.query.lng) : NaN;
    const filter = String(req.query.filter || 'all').toLowerCase();
    const radiusMeters = Math.min(Math.max(Number(req.query.radius) || 5000, 1000), 30000);
    const hasPoint =
      Number.isFinite(rawLat) && Number.isFinite(rawLng) && Math.abs(rawLat) <= 90 && Math.abs(rawLng) <= 180;

    if (!rawQuery && !hasPoint) {
      return res.status(400).json({ error: 'Provide a locality query or valid lat/lng coordinates.', pharmacies: [] });
    }

    const fieldMask =
      'places.id,places.displayName,places.location,places.formattedAddress,places.googleMapsUri,places.nationalPhoneNumber,places.regularOpeningHours,places.currentOpeningHours,places.photos,places.types,places.primaryTypeDisplayName';

    const haversineKm = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
      const R = 6371;
      const dLat = ((b.lat - a.lat) * Math.PI) / 180;
      const dLng = ((b.lng - a.lng) * Math.PI) / 180;
      const s1 = Math.sin(dLat / 2);
      const s2 = Math.sin(dLng / 2);
      const h = s1 * s1 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * s2 * s2;
      return Number((2 * R * Math.asin(Math.min(1, Math.sqrt(h)))).toFixed(1));
    };

    const callPlaces = async (url: string, payload: Record<string, unknown>) => {
      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': fieldMask,
        },
        body: JSON.stringify(payload),
      });
      if (!resp.ok) {
        return { places: [] as Array<Record<string, unknown>> };
      }
      const data = (await resp.json()) as { places?: Array<Record<string, unknown>> };
      return { places: Array.isArray(data.places) ? data.places : [] };
    };

    try {
      let anchor: { lat: number; lng: number } | null = hasPoint ? { lat: rawLat, lng: rawLng } : null;
      if (!anchor && rawQuery) {
        const geo = await callPlaces('https://places.googleapis.com/v1/places:searchText', {
          textQuery: rawQuery,
          maxResultCount: 1,
        });
        const first = geo.places[0] as { location?: { latitude?: number; longitude?: number } } | undefined;
        if (first?.location?.latitude !== undefined && first?.location?.longitude !== undefined) {
          anchor = { lat: first.location.latitude, lng: first.location.longitude };
        }
      }

      const locationBias = anchor
        ? { circle: { center: { latitude: anchor.lat, longitude: anchor.lng }, radius: radiusMeters } }
        : undefined;

      const textPromises: Promise<{ places: Array<Record<string, unknown>> }>[] = [
        callPlaces('https://places.googleapis.com/v1/places:searchText', {
          textQuery: rawQuery ? `pharmacy medical store near ${rawQuery}` : 'pharmacy medical store',
          maxResultCount: 15,
          ...(locationBias ? { locationBias } : {}),
        }),
        callPlaces('https://places.googleapis.com/v1/places:searchText', {
          textQuery: rawQuery ? `Jan Aushadhi Kendra near ${rawQuery}` : 'Jan Aushadhi Kendra',
          maxResultCount: 10,
          ...(locationBias ? { locationBias } : {}),
        }),
        callPlaces('https://places.googleapis.com/v1/places:searchText', {
          textQuery: rawQuery ? `hospital pharmacy near ${rawQuery}` : 'hospital pharmacy 24 hour pharmacy',
          maxResultCount: 10,
          ...(locationBias ? { locationBias } : {}),
        }),
      ];

      const results = await Promise.all(textPromises);
      const combined = results.flatMap((r) => r.places);
      const seen = new Set<string>();

      const pharmacies = combined
        .map((p) => {
          const id = String(p.id || '').trim();
          const disp = p.displayName as { text?: string } | undefined;
          const name = String(disp?.text || '').trim();
          const locObj = p.location as { latitude?: number; longitude?: number } | undefined;
          const types = Array.isArray(p.types) ? (p.types as string[]) : [];
          if (!id || !name || seen.has(id) || locObj?.latitude === undefined || locObj?.longitude === undefined) {
            return null;
          }
          // Strictly exclude veterinary or irrelevant shops
          if (/\b(vet|veterinary|animal|pet|opticals|optical|salon|cosmetic)\b/i.test(name)) {
            return null;
          }
          seen.add(id);

          const lowerName = name.toLowerCase();
          const regHours = p.regularOpeningHours as { weekdayDescriptions?: string[]; openNow?: boolean } | undefined;
          const curHours = p.currentOpeningHours as { openNow?: boolean } | undefined;
          const weekdayDescriptions = Array.isArray(regHours?.weekdayDescriptions)
            ? regHours!.weekdayDescriptions!
            : [];
          const is24h =
            /\b(24\s*hour|24\/7|24\s*x\s*7|open 24 hours)\b/i.test(name) ||
            weekdayDescriptions.some((line) => /open 24 hours/i.test(line));

          let category: 'retail' | 'hospital' | 'jan_aushadhi' | 'verified_24h' = 'retail';
          if (/\b(jan\s*aushadhi|janaushadhi|pmbjp|pmbi)\b/i.test(lowerName)) {
            category = 'jan_aushadhi';
          } else if (/\b(hospital|clinic|medical college|nursing home|institute)\b/i.test(lowerName) || types.includes('hospital')) {
            category = 'hospital';
          } else if (is24h) {
            category = 'verified_24h';
          }

          const photos = Array.isArray(p.photos) ? (p.photos as Array<{ name?: string }>) : [];
          const firstPhotoName = photos[0]?.name;
          const photoUrl =
            firstPhotoName && /^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/.test(firstPhotoName)
              ? `/api/places/photo?name=${encodeURIComponent(firstPhotoName)}&maxWidth=640&maxHeight=420`
              : null;

          const lat = locObj.latitude!;
          const lng = locObj.longitude!;
          return {
            id,
            name,
            address: String(p.formattedAddress || 'Address not listed by Google Places'),
            location: { lat, lng },
            phone: p.nationalPhoneNumber ? String(p.nationalPhoneNumber) : null,
            openNow: typeof curHours?.openNow === 'boolean' ? curHours.openNow : typeof regHours?.openNow === 'boolean' ? regHours.openNow : null,
            openingHoursText: weekdayDescriptions,
            googleMapsUri: p.googleMapsUri ? String(p.googleMapsUri) : null,
            photoUrl,
            category,
            isVerified24h: is24h,
            straightLineKm: anchor ? haversineKm(anchor, { lat, lng }) : null,
            sourceLabel: 'Google Places (live)',
          };
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x))
        .filter((item) => {
          if (filter === 'all') return true;
          if (filter === 'verified_24h') return item.isVerified24h;
          return item.category === filter;
        })
        .sort((a, b) => (a.straightLineKm ?? 999) - (b.straightLineKm ?? 999));

      return res.json({
        anchor,
        filter,
        count: pharmacies.length,
        pharmacies,
        checkedAt: new Date().toISOString(),
      });
    } catch (err) {
      return res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to query Google Places for nearby pharmacies.',
        pharmacies: [],
      });
    }
  });

  /**
   * Honest Hospital Help Desk lookup.
   * Never invents internal phone extensions, bed counts, or doctor duty rosters.
   */
  app.get('/api/hospitals/helpdesk', (req, res) => {
    const hospitalName = String(req.query.hospital || '').trim().slice(0, 140);
    if (!hospitalName) {
      return res.status(400).json({ error: 'Hospital name is required.' });
    }
    return res.json({
      status: 'verified_public_directory_only',
      hospitalName,
      extensions: [],
      bedAvailability: null,
      doctorDutyRoster: null,
      ambulanceStatus: null,
      message:
        'Direct internal extensions, live bed availability, and doctor duty rosters are unavailable without an authorized hospital feed. Use the hospital’s Google-verified main phone number or official website.',
      emergencyHelplines: [
        { label: 'India National Emergency (ERSS)', number: '112' },
        { label: 'Public Ambulance (select Indian states)', number: '108' },
      ],
      checkedAt: new Date().toISOString(),
    });
  });

  // ---------------------------------------------------------------------------
  // Structured Anatomy Dataset & 196-Slot Atlas Audit API
  // ---------------------------------------------------------------------------
  app.get('/api/anatomy/structures', async (req, res) => {
    try {
      const { queryAnatomyStructures, ANATOMY_SCIENTIFIC_FACTS } = await import(
        './src/anatomy/completeAnatomyDataset'
      );
      const regionId = typeof req.query.regionId === 'string' ? req.query.regionId.slice(0, 60) : undefined;
      const system = typeof req.query.layer === 'string' ? req.query.layer.slice(0, 30) : typeof req.query.system === 'string' ? req.query.system.slice(0, 30) : undefined;
      const q = typeof req.query.q === 'string' ? req.query.q.slice(0, 100) : undefined;
      const structures = queryAnatomyStructures({ regionId, system, q });
      return res.json({
        count: structures.length,
        reviewStatus: 'educational_reference_pending_clinical_review',
        facts: ANATOMY_SCIENTIFIC_FACTS,
        structures,
      });
    } catch (err) {
      return res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to load structured anatomy dataset.',
      });
    }
  });

  app.get('/api/anatomy/manifest', async (req, res) => {
    try {
      const { STRICT_ATLAS_MANIFEST_196 } = await import('./src/anatomy/atlasManifest196');
      const allEntries = Object.values(STRICT_ATLAS_MANIFEST_196);
      const ageGroup = typeof req.query.ageGroup === 'string' ? req.query.ageGroup.trim().toLowerCase() : '';
      const sex = typeof req.query.sex === 'string' ? req.query.sex.trim().toLowerCase() : '';
      const view = typeof req.query.view === 'string' ? req.query.view.trim().toLowerCase() : '';
      const layer = typeof req.query.layer === 'string' ? req.query.layer.trim().toLowerCase() : '';
      const filtered = allEntries.filter((entry) => {
        if (ageGroup && entry.ageSlug !== ageGroup && entry.ageGroup !== ageGroup) return false;
        if (sex && entry.sex !== sex) return false;
        if (view && entry.view !== view) return false;
        if (layer && entry.layer !== layer) return false;
        return true;
      });
      return res.json({
        totalRequired: allEntries.length,
        returned: filtered.length,
        entries: filtered.map(({ regions: _regions, ...rest }) => rest),
      });
    } catch (err) {
      return res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to load 196-slot anatomy manifest.',
      });
    }
  });

  app.get('/api/anatomy/audit', async (_req, res) => {
    try {
      const { getStrictAtlasCoverageSummary } = await import(
        './src/anatomy/atlasManifest196'
      );
      const summary = getStrictAtlasCoverageSummary();
      return res.json({
        ...summary,
        missingCount: summary.missing,
        clinicalReviewNote: 'No assets are marked independently clinically approved yet.',
        checkedAt: new Date().toISOString(),
      });
    } catch (err) {
      return res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to compute anatomy coverage audit.',
      });
    }
  });

  // ---------------------------------------------------------------------------
  // Smart Pharmacy Saved Products & Availability Inquiry Cart (Session/Memory)
  // NOTE: Never claims live database persistence unless Supabase env is wired.
  // ---------------------------------------------------------------------------
  type SavedPharmacyItem = {
    productId: string;
    brandName: string;
    genericName: string;
    productStrength: string;
    dosageForm: string;
    packQuantity: string;
    savedAt: string;
  };
  type InquiryCartItem = {
    productId: string;
    medicineName: string;
    genericName: string;
    productStrength: string;
    dosageForm: string;
    packQuantity: string;
    quantity: number;
    useClass: 'patient_use' | 'prescription_only' | 'hospital_use';
    updatedAt: string;
  };
  const sessionSavedProducts = new Map<string, SavedPharmacyItem[]>();
  const sessionInquiryCarts = new Map<string, InquiryCartItem[]>();

  function getClientKey(req: express.Request): string {
    const raw = String(req.headers['x-anatoscan-session'] || req.query.session || 'default').slice(0, 64);
    return raw.replace(/[^a-zA-Z0-9_-]/g, '') || 'default';
  }

  app.get('/api/pharmacy/saved', (req, res) => {
    const key = getClientKey(req);
    return res.json({
      persistence: 'in_memory_demo_until_supabase_connected',
      items: sessionSavedProducts.get(key) || [],
    });
  });

  app.post('/api/pharmacy/saved', (req, res) => {
    const key = getClientKey(req);
    const body = req.body as Record<string, unknown> | null;
    const productId = String(body?.productId || '').trim().slice(0, 100);
    const genericName = String(body?.genericName || '').trim().slice(0, 160);
    if (!productId || !genericName) {
      return res.status(400).json({ error: 'productId and genericName are required.' });
    }
    const existing = sessionSavedProducts.get(key) || [];
    const nextItem: SavedPharmacyItem = {
      productId,
      brandName: String(body?.brandName || '').trim().slice(0, 160),
      genericName,
      productStrength: String(body?.productStrength || 'Not specified').trim().slice(0, 80),
      dosageForm: String(body?.dosageForm || 'Not specified').trim().slice(0, 80),
      packQuantity: String(body?.packQuantity || 'Reference only').trim().slice(0, 80),
      savedAt: new Date().toISOString(),
    };
    const merged = [nextItem, ...existing.filter((x) => x.productId !== productId)].slice(0, 100);
    sessionSavedProducts.set(key, merged);
    return res.json({ persistence: 'in_memory_demo_until_supabase_connected', items: merged });
  });

  app.delete('/api/pharmacy/saved/:productId', (req, res) => {
    const key = getClientKey(req);
    const productId = String(req.params.productId || '').trim().slice(0, 100);
    const next = (sessionSavedProducts.get(key) || []).filter((x) => x.productId !== productId);
    sessionSavedProducts.set(key, next);
    return res.json({ persistence: 'in_memory_demo_until_supabase_connected', items: next });
  });

  app.get('/api/pharmacy/cart', (req, res) => {
    const key = getClientKey(req);
    return res.json({
      persistence: 'in_memory_demo_until_supabase_connected',
      items: sessionInquiryCarts.get(key) || [],
    });
  });

  app.post('/api/pharmacy/cart', (req, res) => {
    const key = getClientKey(req);
    const body = req.body as Record<string, unknown> | null;
    const productId = String(body?.productId || '').trim().slice(0, 100);
    const medicineName = String(body?.medicineName || '').trim().slice(0, 160);
    const useClassRaw = String(body?.useClass || 'prescription_only');
    const useClass: 'patient_use' | 'prescription_only' | 'hospital_use' =
      useClassRaw === 'hospital_use'
        ? 'hospital_use'
        : useClassRaw === 'patient_use'
          ? 'patient_use'
          : 'prescription_only';
    const qtyNum = Math.min(20, Math.max(1, Math.round(Number(body?.quantity) || 1)));
    if (!productId || !medicineName) {
      return res.status(400).json({ error: 'productId and medicineName are required.' });
    }
    const existing = sessionInquiryCarts.get(key) || [];
    const nextItem: InquiryCartItem = {
      productId,
      medicineName,
      genericName: String(body?.genericName || '').trim().slice(0, 160),
      productStrength: String(body?.productStrength || 'Not specified').trim().slice(0, 80),
      dosageForm: String(body?.dosageForm || 'Not specified').trim().slice(0, 80),
      packQuantity: String(body?.packQuantity || 'Reference pack').trim().slice(0, 80),
      quantity: qtyNum,
      useClass,
      updatedAt: new Date().toISOString(),
    };
    const merged = [nextItem, ...existing.filter((x) => x.productId !== productId)].slice(0, 50);
    sessionInquiryCarts.set(key, merged);
    return res.json({ persistence: 'in_memory_demo_until_supabase_connected', items: merged });
  });

  app.delete('/api/pharmacy/cart/:productId', (req, res) => {
    const key = getClientKey(req);
    const productId = String(req.params.productId || '').trim().slice(0, 100);
    const next = (sessionInquiryCarts.get(key) || []).filter((x) => x.productId !== productId);
    sessionInquiryCarts.set(key, next);
    return res.json({ persistence: 'in_memory_demo_until_supabase_connected', items: next });
  });

  // Schedule automatic startup check + daily 24-hour check inside the backend process
  const startupTimer = setTimeout(() => {
    if (systemUpdatesRunning) return;
    systemUpdatesRunning = true;
    void runSystemUpdatesCheck('startup').finally(() => {
      systemUpdatesRunning = false;
    });
  }, 5000);
  startupTimer.unref?.();

  const dailyTimer = setInterval(() => {
    if (systemUpdatesRunning) return;
    systemUpdatesRunning = true;
    void runSystemUpdatesCheck('scheduled').finally(() => {
      systemUpdatesRunning = false;
    });
  }, DAILY_INTERVAL_MS);
  dailyTimer.unref?.();

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('sw.js') || filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (/[\\/]assets[\\/]/.test(filePath) && /\.(js|css)$/.test(filePath)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (/\.(jpg|jpeg|png|webp|svg|woff2?)$/i.test(filePath)) {
            res.setHeader('Cache-Control', 'public, max-age=604800');
          }
        },
      })
    );
    app.get('*', (req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        const base = resolvePublicBaseUrl(req);
        const html = fs
          .readFileSync(indexFile, 'utf8')
          .replaceAll('https://anatoscan-ai.local/', `${base}/`)
          .replaceAll('content="/pwa-512x512.png"', `content="${base}/pwa-512x512.png"`);
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.send(html);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  // Global error handler — structured server log, never leak stack traces in production
  app.use((err: unknown, req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const message = err instanceof Error ? err.message : 'Unexpected server error';
    console.error(
      JSON.stringify({
        severity: 'ERROR',
        timestamp: new Date().toISOString(),
        method: req.method,
        path: req.path,
        message,
      })
    );
    if (res.headersSent) return;
    res.status(500).json({ error: 'An unexpected server error occurred. Please try again.' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AnatoScan AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
