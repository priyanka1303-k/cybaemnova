// Smart image compression for OCR-friendly uploads.
// Aggressively shrinks camera photos (often 5-10 MB) to a few hundred KB
// while keeping text sharp enough for OCR.

export interface CompressOptions {
  maxLongEdge?: number;
  targetBytes?: number;
  minQuality?: number;
  initialQuality?: number;
  mimeType?: 'image/jpeg' | 'image/webp';
}

const DEFAULTS: Required<CompressOptions> = {
  maxLongEdge: 1600,
  targetBytes: 250 * 1024, // 250 KB
  minQuality: 0.45,
  initialQuality: 0.75,
  mimeType: 'image/jpeg',
};

const loadImage = (file: Blob): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      // Keep the object URL alive until the image is decoded into a canvas.
      // Caller is responsible for revoking via the returned image's src.
      resolve(img);
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.decoding = 'async';
    img.src = url;
  });
};

const canvasToBlob = (
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
): Promise<Blob | null> =>
  new Promise((resolve) => canvas.toBlob((b) => resolve(b), type, quality));

export const compressImage = async (
  file: File,
  opts: CompressOptions = {},
): Promise<File> => {
  const o = { ...DEFAULTS, ...opts };

  // Only compress raster bitmap images. Leave PDFs / GIFs / HEIC alone (HEIC
  // can't be decoded by browser canvas reliably).
  if (
    !file.type.startsWith('image/') ||
    file.type === 'image/gif' ||
    file.type === 'image/heic' ||
    file.type === 'image/heif'
  ) {
    return file;
  }

  let img: HTMLImageElement;
  try {
    img = await loadImage(file);
  } catch (err) {
    console.warn('[compressImage] decode failed, using original', err);
    return file;
  }

  try {
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) {
      console.warn('[compressImage] zero dimensions, using original');
      return file;
    }

    const longEdge = Math.max(srcW, srcH);
    const scale = longEdge > o.maxLongEdge ? o.maxLongEdge / longEdge : 1;
    const w = Math.max(1, Math.round(srcW * scale));
    const h = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      console.warn('[compressImage] no 2d context, using original');
      return file;
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);

    let quality = o.initialQuality;
    let blob = await canvasToBlob(canvas, o.mimeType, quality);
    while (blob && blob.size > o.targetBytes && quality > o.minQuality) {
      quality = Math.max(o.minQuality, quality - 0.1);
      blob = await canvasToBlob(canvas, o.mimeType, quality);
    }

    if (!blob) {
      console.warn('[compressImage] toBlob returned null, using original');
      return file;
    }

    if (blob.size >= file.size) {
      console.info(
        `[compressImage] compressed (${Math.round(blob.size / 1024)}KB) >= original (${Math.round(file.size / 1024)}KB), keeping original`,
      );
      return file;
    }

    const baseName = file.name.replace(
      /\.(png|jpe?g|webp|heic|heif|bmp|tiff?)$/i,
      '',
    );
    const newFile = new File([blob], `${baseName}.jpg`, {
      type: o.mimeType,
      lastModified: Date.now(),
    });
    console.info(
      `[compressImage] ${Math.round(file.size / 1024)}KB → ${Math.round(newFile.size / 1024)}KB @q${quality.toFixed(2)} ${srcW}x${srcH} → ${w}x${h}`,
    );
    return newFile;
  } finally {
    if (img.src.startsWith('blob:')) URL.revokeObjectURL(img.src);
  }
};
