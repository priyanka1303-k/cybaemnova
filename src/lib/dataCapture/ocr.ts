import Tesseract from 'tesseract.js';

export interface OcrResult {
  text: string;
  confidence: number; // 0–100
}

/** Run Tesseract OCR on an image File/Blob and return text + confidence. */
export const runOcr = async (
  file: File | Blob,
  onProgress?: (p: number) => void,
): Promise<OcrResult> => {
  const { data } = await Tesseract.recognize(file, 'eng', {
    logger: (m) => {
      if (m.status === 'recognizing text' && onProgress) {
        onProgress(Math.round(m.progress * 100));
      }
    },
  });
  return {
    text: (data.text || '').trim(),
    confidence: Math.round(data.confidence ?? 0),
  };
};
