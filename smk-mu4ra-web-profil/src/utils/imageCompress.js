/* ============================================================
   imageCompress.js — Client-Side Auto-Compression for Editorial Photos
   - Zero external dependencies (native Canvas + createImageBitmap)
   - Automatically respects mobile EXIF orientation
   - Targets <= 220 KB (hard cap 300 KB) & max width 1280px
   - Explicitly rejects SVG & non-raster files
   ============================================================ */

export const MAX_EDITORIAL_PHOTOS = 3;
const MAX_DIMENSION = 1280;
const TARGET_MAX_BYTES = 220 * 1024;
const HARD_MAX_BYTES = 320 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

function estimateDataUrlBytes(dataUrl) {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return 0;
  return Math.floor(((dataUrl.length - commaIdx - 1) * 3) / 4);
}

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({ source: img, width: img.naturalWidth || img.width, height: img.naturalHeight || img.height, close: () => {} });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('File gambar tidak dapat dibaca. Gunakan foto JPG, PNG, atau WebP.'));
    };
    img.src = objectUrl;
  });
}

async function decodeRasterFile(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        close: () => {
          try {
            bitmap.close();
          } catch {
            /* ignore */
          }
        },
      };
    } catch {
      return loadImageElement(file);
    }
  }
  return loadImageElement(file);
}

function encodeCanvas(canvas, quality) {
  const webp = canvas.toDataURL('image/webp', quality);
  if (webp.startsWith('data:image/webp')) {
    return { dataUrl: webp, mimeType: 'image/webp' };
  }
  return { dataUrl: canvas.toDataURL('image/jpeg', quality), mimeType: 'image/jpeg' };
}

/**
 * Compresses a browser File into a lightweight raster data URL ready for upload.
 * Returns { dataUrl, width, height, isLandscape, originalSizeKb, compressedSizeKb, mimeType }.
 */
export async function compressEditorialPhoto(file) {
  if (!file || !(file instanceof Blob)) {
    throw new Error('Pilih file foto yang valid.');
  }

  const mime = String(file.type || '').toLowerCase();
  if (mime === 'image/svg+xml' || (mime && !ALLOWED_MIME_TYPES.has(mime))) {
    throw new Error('Format foto harus JPG, PNG, atau WebP.');
  }

  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Ukuran file asli terlalu besar (maksimal 15 MB per foto).');
  }

  const decoded = await decodeRasterFile(file);
  try {
    let targetW = decoded.width;
    let targetH = decoded.height;
    if (targetW <= 0 || targetH <= 0) {
      throw new Error('Dimensi gambar tidak valid.');
    }

    const scale = Math.min(1, MAX_DIMENSION / Math.max(targetW, targetH));
    targetW = Math.max(1, Math.round(targetW * scale));
    targetH = Math.max(1, Math.round(targetH * scale));

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Browser tidak mendukung kompresi gambar otomatis.');
    }

    let result = null;
    let currentW = targetW;
    let currentH = targetH;

    // Step 1: Try decreasing quality at target resolution
    const qualities = [0.82, 0.72, 0.62, 0.52];
    for (let pass = 0; pass < 3; pass += 1) {
      canvas.width = currentW;
      canvas.height = currentH;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, currentW, currentH);
      ctx.drawImage(decoded.source, 0, 0, currentW, currentH);

      for (const q of qualities) {
        const candidate = encodeCanvas(canvas, q);
        const bytes = estimateDataUrlBytes(candidate.dataUrl);
        result = { ...candidate, bytes, width: currentW, height: currentH };
        if (bytes <= TARGET_MAX_BYTES) break;
      }

      if (result && result.bytes <= TARGET_MAX_BYTES) break;
      currentW = Math.max(480, Math.round(currentW * 0.78));
      currentH = Math.max(320, Math.round(currentH * 0.78));
    }

    if (!result || result.bytes > HARD_MAX_BYTES) {
      throw new Error('Foto masih terlalu besar setelah dikompres. Coba pilih foto lain.');
    }

    return {
      dataUrl: result.dataUrl,
      mimeType: result.mimeType,
      width: result.width,
      height: result.height,
      isLandscape: result.width >= result.height,
      originalSizeKb: Math.max(1, Math.round(file.size / 1024)),
      compressedSizeKb: Math.max(1, Math.round(result.bytes / 1024)),
    };
  } finally {
    decoded.close();
  }
}
