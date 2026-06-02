// Smart image compression for OCR-friendly uploads.
// Targets a small KB footprint while preserving text legibility.
// - Keeps long edge up to 2000px (plenty for OCR / business cards / docs)
// - Re-encodes as JPEG with quality 0.82
// - Iteratively lowers quality if still above target size

export interface CompressOptions {
  maxLongEdge?: number;   // px
  targetBytes?: number;   // soft cap, will iterate quality down to ~0.55
  minQuality?: number;
  initialQuality?: number;
  mimeType?: 'image/jpeg' | 'image/webp';
}

const DEFAULTS: Required<CompressOptions> = {
  maxLongEdge: 2000,
  targetBytes: 400 * 1024, // 400 KB
  minQuality: 0.55,
  initialQuality: 0.82,
  mimeType: 'image/jpeg',
};

const loadBitmap = async (blob: Blob): Promise<ImageBitmap> => {
  try {
    return await createImageBitmap(blob);
  } catch {
    const url = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = rej;
        i.src = url;
      });
      return await createImageBitmap(img);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
};

const canvasToBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob>((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error('toBlob failed'))), type, quality),
  );

export const compressImage = async (file: File, opts: CompressOptions = {}): Promise<File> => {
  const o = { ...DEFAULTS, ...opts };

  // Only compress raster images. Leave PDFs / HEIC / unknown types alone.
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;

  // If the source is already small, skip.
  if (file.size <= o.targetBytes && file.type === o.mimeType) return file;

  const bitmap = await loadBitmap(file);
  const longEdge = Math.max(bitmap.width, bitmap.height);
  const scale = longEdge > o.maxLongEdge ? o.maxLongEdge / longEdge : 1;
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  // White background so transparent PNGs don't turn black when re-encoded as JPEG.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);

  let quality = o.initialQuality;
  let blob = await canvasToBlob(canvas, o.mimeType, quality);
  while (blob.size > o.targetBytes && quality > o.minQuality) {
    quality = Math.max(o.minQuality, quality - 0.1);
    blob = await canvasToBlob(canvas, o.mimeType, quality);
  }

  // If compression made it bigger (rare for tiny inputs), keep original.
  if (blob.size >= file.size) return file;

  const newName = file.name.replace(/\.(png|jpe?g|webp|heic|heif|bmp)$/i, '') + '.jpg';
  return new File([blob], newName, { type: o.mimeType, lastModified: Date.now() });
};
