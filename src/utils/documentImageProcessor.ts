export interface CropRect {
  /** Normalized 0..1 coordinates */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DocumentEditOptions {
  rotationDeg: 0 | 90 | 180 | 270;
  crop: CropRect;
  enhanceContrast: boolean;
}

export interface ImageQualityReport {
  width: number;
  height: number;
  brightness: number; // 0..255
  contrast: number; // std dev 0..128
  sharpness: number; // Laplacian variance proxy
  overall: 'good' | 'fair' | 'poor';
  issues: string[];
  suggestedCrop: CropRect | null;
  boundaryConfidence: 'high' | 'medium' | 'none';
  orientationHint?: string;
}

export const FULL_CROP: CropRect = { x: 0, y: 0, w: 1, h: 1 };

export const DEFAULT_EDIT_OPTIONS: DocumentEditOptions = {
  rotationDeg: 0,
  crop: FULL_CROP,
  enhanceContrast: false,
};

export function isFullCrop(c: CropRect): boolean {
  return c.x <= 0.01 && c.y <= 0.01 && c.w >= 0.98 && c.h >= 0.98;
}

export function hasEdits(opts: DocumentEditOptions): boolean {
  return opts.rotationDeg !== 0 || opts.enhanceContrast || !isFullCrop(opts.crop);
}

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode image file.'));
    };
    img.src = url;
  });
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/**
 * Pure HTML5 Canvas heuristic for image quality & automatic bright-paper document boundary detection.
 * Runs fully client-side without uploading any bytes.
 */
export async function analyzeDocumentImage(file: File): Promise<ImageQualityReport | null> {
  try {
    const img = await loadImageFromFile(file);
    const width = img.naturalWidth;
    const height = img.naturalHeight;
    if (!width || !height) return null;

    // Downsample for fast pixel analysis (max 240px on long side)
    const maxDim = 240;
    const scale = Math.min(1, maxDim / Math.max(width, height));
    const sw = Math.max(16, Math.round(width * scale));
    const sh = Math.max(16, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = sw;
    canvas.height = sh;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return null;

    ctx.drawImage(img, 0, 0, sw, sh);
    const { data } = ctx.getImageData(0, 0, sw, sh);

    const gray = new Float32Array(sw * sh);
    let sum = 0;
    for (let i = 0, p = 0; i < data.length; i += 4, p++) {
      const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      gray[p] = lum;
      sum += lum;
    }
    const mean = sum / gray.length;

    let varSum = 0;
    for (let p = 0; p < gray.length; p++) {
      const d = gray[p] - mean;
      varSum += d * d;
    }
    const contrast = Math.sqrt(varSum / gray.length);

    // Laplacian variance sharpness estimate
    let lapSum = 0;
    let lapSq = 0;
    let lapCount = 0;
    for (let y = 1; y < sh - 1; y++) {
      for (let x = 1; x < sw - 1; x++) {
        const idx = y * sw + x;
        const lap =
          -4 * gray[idx] +
          gray[idx - 1] +
          gray[idx + 1] +
          gray[idx - sw] +
          gray[idx + sw];
        lapSum += lap;
        lapSq += lap * lap;
        lapCount++;
      }
    }
    const lapMean = lapCount ? lapSum / lapCount : 0;
    const sharpness = lapCount ? lapSq / lapCount - lapMean * lapMean : 0;

    // Auto document boundary detection (bright paper / content vs darker outer background)
    let suggestedCrop: CropRect | null = null;
    let boundaryConfidence: 'high' | 'medium' | 'none' = 'none';
    const borderSamples: number[] = [];
    for (let x = 0; x < sw; x++) {
      borderSamples.push(gray[x], gray[(sh - 1) * sw + x]);
    }
    for (let y = 1; y < sh - 1; y++) {
      borderSamples.push(gray[y * sw], gray[y * sw + (sw - 1)]);
    }
    borderSamples.sort((a, b) => a - b);
    const borderMedian = borderSamples[Math.floor(borderSamples.length / 2)] ?? mean;

    // Trigger bright-sheet detection when borders are noticeably darker than the inner paper
    if (borderMedian < 175 && mean > borderMedian + 12) {
      const threshold = borderMedian + Math.max(22, (mean - borderMedian) * 0.75);
      let minX = sw;
      let maxX = 0;
      let minY = sh;
      let maxY = 0;
      let brightCount = 0;

      for (let y = 0; y < sh; y++) {
        for (let x = 0; x < sw; x++) {
          if (gray[y * sw + x] >= threshold) {
            brightCount++;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      const areaRatio = brightCount / (sw * sh);
      const boxW = (maxX - minX) / sw;
      const boxH = (maxY - minY) / sh;

      if (areaRatio > 0.16 && areaRatio < 0.92 && boxW > 0.3 && boxH > 0.3) {
        const pad = 0.025;
        const cx = clamp(minX / sw - pad, 0, 0.85);
        const cy = clamp(minY / sh - pad, 0, 0.85);
        const cw = clamp(boxW + pad * 2, 0.25, 1 - cx);
        const ch = clamp(boxH + pad * 2, 0.25, 1 - cy);
        if (cw * ch < 0.92) {
          suggestedCrop = { x: cx, y: cy, w: cw, h: ch };
          boundaryConfidence = areaRatio > 0.28 && contrast > 30 ? 'high' : 'medium';
        }
      }
    }

    const issues: string[] = [];
    if (width < 550 || height < 550) {
      issues.push(`Low resolution (${width}×${height}px) — retake closer if text is small.`);
    }
    if (mean < 72) {
      issues.push('Photo looks dark — move to brighter lighting or turn on Contrast Enhance.');
    } else if (mean > 242) {
      issues.push('Photo may be overexposed or washed out — reduce flash/glare.');
    }
    if (contrast < 22) {
      issues.push('Low contrast — try Contrast Enhance for faint printed or handwritten ink.');
    }
    if (sharpness < 80) {
      issues.push('Possible blur detected — check text sharpness before scanning.');
    }

    let orientationHint: string | undefined;
    if (width > height * 1.45) {
      orientationHint = 'Landscape photo detected — rotate 90° if your prescription is sideways.';
    }

    const overall: 'good' | 'fair' | 'poor' =
      issues.length === 0 ? 'good' : issues.length >= 2 || mean < 55 || width < 400 ? 'poor' : 'fair';

    return {
      width,
      height,
      brightness: Math.round(mean),
      contrast: Math.round(contrast),
      sharpness: Math.round(sharpness),
      overall,
      issues,
      suggestedCrop,
      boundaryConfidence,
      orientationHint,
    };
  } catch {
    return null;
  }
}

/**
 * Generates an edited JPEG copy for OCR (rotation, crop, optional contrast enhancement).
 * NEVER mutates or discards the original File.
 */
export async function buildProcessedDocumentFile(
  originalFile: File,
  options: DocumentEditOptions
): Promise<{ file: File; previewUrl: string }> {
  const img = await loadImageFromFile(originalFile);

  // Step 1: Draw rotated full image onto intermediate canvas
  const rad = (options.rotationDeg * Math.PI) / 180;
  const swap = options.rotationDeg === 90 || options.rotationDeg === 270;
  const rotW = swap ? img.naturalHeight : img.naturalWidth;
  const rotH = swap ? img.naturalWidth : img.naturalHeight;

  const rotCanvas = document.createElement('canvas');
  rotCanvas.width = rotW;
  rotCanvas.height = rotH;
  const rctx = rotCanvas.getContext('2d');
  if (!rctx) throw new Error('Canvas unavailable.');

  rctx.save();
  rctx.translate(rotW / 2, rotH / 2);
  rctx.rotate(rad);
  rctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  rctx.restore();

  // Step 2: Crop & resize (max 2200px longest side keeps OCR crisp & fast)
  const cropX = Math.round(clamp(options.crop.x, 0, 0.9) * rotW);
  const cropY = Math.round(clamp(options.crop.y, 0, 0.9) * rotH);
  const cropW = Math.max(32, Math.round(clamp(options.crop.w, 0.1, 1 - options.crop.x) * rotW));
  const cropH = Math.max(32, Math.round(clamp(options.crop.h, 0.1, 1 - options.crop.y) * rotH));

  const maxOut = 2200;
  const outScale = Math.min(1, maxOut / Math.max(cropW, cropH));
  const outW = Math.max(32, Math.round(cropW * outScale));
  const outH = Math.max(32, Math.round(cropH * outScale));

  const outCanvas = document.createElement('canvas');
  outCanvas.width = outW;
  outCanvas.height = outH;
  const octx = outCanvas.getContext('2d', { willReadFrequently: options.enhanceContrast });
  if (!octx) throw new Error('Canvas unavailable.');

  octx.fillStyle = '#FFFFFF';
  octx.fillRect(0, 0, outW, outH);
  octx.drawImage(rotCanvas, cropX, cropY, cropW, cropH, 0, 0, outW, outH);

  // Step 3: Optional contrast & readability boost (auto-levels + gentle ink darkening)
  if (options.enhanceContrast) {
    const imgData = octx.getImageData(0, 0, outW, outH);
    const d = imgData.data;

    // Sample histogram for 2nd..98th percentile luminance stretch
    const hist = new Uint32Array(256);
    for (let i = 0; i < d.length; i += 16) {
      const lum = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
      hist[clamp(lum, 0, 255)]++;
    }
    const total = d.length / 16;
    const lowTarget = total * 0.02;
    const highTarget = total * 0.96;
    let acc = 0;
    let pLow = 0;
    let pHigh = 255;
    for (let v = 0; v < 256; v++) {
      acc += hist[v];
      if (acc >= lowTarget) {
        pLow = v;
        break;
      }
    }
    acc = 0;
    for (let v = 0; v < 256; v++) {
      acc += hist[v];
      if (acc >= highTarget) {
        pHigh = v;
        break;
      }
    }
    const span = Math.max(40, pHigh - pLow);

    for (let i = 0; i < d.length; i += 4) {
      // Blend toward high-contrast grayscale while retaining subtle color cues for ink
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const stretched = clamp(((lum - pLow) / span) * 255, 0, 255);
      // Slight S-curve boosts dark ink on bright paper without blowing out handwriting
      const norm = stretched / 255;
      const curved = norm < 0.5 ? 2 * norm * norm * 0.85 + norm * 0.15 : 1 - 2 * (1 - norm) * (1 - norm) * 0.85 + (norm - 1) * 0.15;
      const target = clamp(curved * 255, 0, 255);

      const mix = 0.7;
      d[i] = clamp(target * mix + clamp(((d[i] - pLow) / span) * 255, 0, 255) * (1 - mix), 0, 255);
      d[i + 1] = clamp(target * mix + clamp(((d[i + 1] - pLow) / span) * 255, 0, 255) * (1 - mix), 0, 255);
      d[i + 2] = clamp(target * mix + clamp(((d[i + 2] - pLow) / span) * 255, 0, 255) * (1 - mix), 0, 255);
    }
    octx.putImageData(imgData, 0, 0);
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    outCanvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to encode processed image.'))),
      'image/jpeg',
      0.92
    );
  });

  const baseName = originalFile.name.replace(/\.[^.]+$/, '');
  const processedFile = new File([blob], `${baseName}_ocr.jpg`, { type: 'image/jpeg' });
  const previewUrl = URL.createObjectURL(blob);
  return { file: processedFile, previewUrl };
}
