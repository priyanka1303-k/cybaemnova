import Tesseract from 'tesseract.js';
import * as pdfjsLib from 'pdfjs-dist';
// Vite-friendly worker bundle.
// @ts-ignore - ?url import resolves to a string at build time.
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

(pdfjsLib as any).GlobalWorkerOptions.workerSrc = pdfWorker;

export interface OcrResult {
  text: string;
  confidence: number; // 0–100
  pages: number;
}

type ProgressCb = (p: number) => void;

// ---------- Image preprocessing ----------
const loadBitmap = async (blob: Blob): Promise<ImageBitmap> => {
  // Use ImageBitmap when possible (faster, off-thread decode).
  try {
    return await createImageBitmap(blob);
  } catch {
    const url = URL.createObjectURL(blob);
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    URL.revokeObjectURL(url);
    // Wrap the HTMLImageElement back into a bitmap for a uniform interface.
    return await createImageBitmap(img);
  }
};

/**
 * Preprocess an image for better OCR:
 * 1. Upscale small images to ~1600px on the long edge (helps small text).
 * 2. Grayscale.
 * 3. Adaptive-ish contrast (auto-levels) + sharpen.
 * 4. Otsu binarization for clean docs (skipped for photos).
 */
const preprocessImage = async (blob: Blob): Promise<Blob> => {
  const bitmap = await loadBitmap(blob);
  const TARGET = 1800;
  const longEdge = Math.max(bitmap.width, bitmap.height);
  const scale = longEdge < TARGET ? TARGET / longEdge : 1;
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, w, h);

  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;

  // Pass 1: grayscale + histogram for auto-levels.
  const hist = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) {
    const g = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) | 0;
    d[i] = d[i + 1] = d[i + 2] = g;
    hist[g]++;
  }

  // Auto-levels: clip 1% tails.
  const total = w * h;
  const clip = total * 0.01;
  let lo = 0;
  let acc = 0;
  while (lo < 255 && (acc += hist[lo]) < clip) lo++;
  let hi = 255;
  acc = 0;
  while (hi > 0 && (acc += hist[hi]) < clip) hi--;
  const range = Math.max(1, hi - lo);

  // Otsu threshold for clean docs.
  let sum = 0;
  for (let t = 0; t < 256; t++) sum += t * hist[t];
  let sumB = 0;
  let wB = 0;
  let maxVar = 0;
  let threshold = 128;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (!wB) continue;
    const wF = total - wB;
    if (!wF) break;
    sumB += t * hist[t];
    const mB = sumB / wB;
    const mF = (sum - sumB) / wF;
    const v = wB * wF * (mB - mF) * (mB - mF);
    if (v > maxVar) {
      maxVar = v;
      threshold = t;
    }
  }

  // Detect "doc-like" vs "photo-like" based on bimodality (variance ratio).
  const docLike = maxVar > total * 800; // empirical

  for (let i = 0; i < d.length; i += 4) {
    let g = d[i];
    // Stretch contrast.
    g = ((g - lo) * 255) / range;
    g = g < 0 ? 0 : g > 255 ? 255 : g;
    if (docLike) {
      g = g > threshold ? 255 : 0; // binarize crisp documents
    }
    d[i] = d[i + 1] = d[i + 2] = g;
  }
  ctx.putImageData(img, 0, 0);

  return await new Promise<Blob>((res) =>
    canvas.toBlob((b) => res(b!), 'image/png', 0.95),
  );
};

// ---------- PDF → image pages ----------
const renderPdfPages = async (blob: Blob, maxPages = 5): Promise<Blob[]> => {
  const buf = await blob.arrayBuffer();
  const pdf = await (pdfjsLib as any).getDocument({ data: buf }).promise;
  const out: Blob[] = [];
  const count = Math.min(pdf.numPages, maxPages);
  for (let i = 1; i <= count; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 2.0 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d')!;
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    const b = await new Promise<Blob>((res) =>
      canvas.toBlob((x) => res(x!), 'image/png', 0.95),
    );
    out.push(b);
  }
  return out;
};

const recognizeOne = async (blob: Blob, onProgress?: ProgressCb): Promise<OcrResult> => {
  const pre = await preprocessImage(blob);
  const { data } = await Tesseract.recognize(pre, 'eng', {
    logger: (m) => {
      if (m.status === 'recognizing text' && onProgress) {
        onProgress(Math.round(m.progress * 100));
      }
    },
    // Tuned params for printed business documents.
    // @ts-ignore
    tessedit_pageseg_mode: '6', // assume a single uniform block of text
    // @ts-ignore
    preserve_interword_spaces: '1',
    // @ts-ignore
    user_defined_dpi: '300',
  });
  return {
    text: (data.text || '').trim(),
    confidence: Math.round(data.confidence ?? 0),
    pages: 1,
  };
};

/** Run Tesseract OCR (with preprocessing + PDF support) on a File/Blob. */
export const runOcr = async (
  file: File | Blob,
  onProgress?: ProgressCb,
): Promise<OcrResult> => {
  const mime = (file as File).type || '';

  if (mime === 'application/pdf') {
    const pages = await renderPdfPages(file, 5);
    if (pages.length === 0) return { text: '', confidence: 0, pages: 0 };
    let combined = '';
    let confSum = 0;
    for (let i = 0; i < pages.length; i++) {
      const res = await recognizeOne(pages[i], (p) => {
        // Map page progress into overall progress.
        const base = (i / pages.length) * 100;
        const span = 100 / pages.length;
        onProgress?.(Math.round(base + (p / 100) * span));
      });
      combined += (i > 0 ? '\n\n---PAGE ' + (i + 1) + '---\n\n' : '') + res.text;
      confSum += res.confidence;
    }
    return {
      text: combined.trim(),
      confidence: Math.round(confSum / pages.length),
      pages: pages.length,
    };
  }

  return recognizeOne(file, onProgress);
};
