/**
 * Client-side image resizer for the admin panel.
 * Resizes uploaded images to at most 1600px wide and encodes them as JPEG (~80% quality)
 * before sending to the backend.
 */

export const MAX_IMAGE_WIDTH = 1600;
export const JPEG_QUALITY = 0.8;
export const MAX_RAW_FILE_BYTES = 20 * 1024 * 1024; // 20 MB before resizing
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB after resizing (matches backend)
export const ALLOWED_INPUT_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({
        source: img,
        width: img.naturalWidth,
        height: img.naturalHeight,
        close: () => {},
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`Could not decode "${file.name}". Please use a valid JPEG, PNG, or WebP image.`));
    };
    img.src = objectUrl;
  });
}

async function decodeImage(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        close: () => bitmap.close(),
      };
    } catch {
      // Fall back to HTMLImageElement if createImageBitmap fails on this browser/file.
    }
  }
  return loadImageElement(file);
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      if (commaIdx === -1) {
        reject(new Error('Failed to encode resized image.'));
        return;
      }
      resolve(result.slice(commaIdx + 1));
    };
    reader.onerror = () => reject(new Error('Failed to read resized image.'));
    reader.readAsDataURL(blob);
  });
}

function canvasToJpegBlob(canvas, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Browser failed to export resized JPEG image.'));
          return;
        }
        resolve(blob);
      },
      'image/jpeg',
      quality
    );
  });
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 1024) return `${bytes || 0} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Validate and resize a File object in the browser.
 */
export async function resizeImageForUpload(file) {
  if (!file) {
    throw new Error('No file selected.');
  }

  const mime = (file.type || '').toLowerCase();
  if (!ALLOWED_INPUT_TYPES.includes(mime)) {
    throw new Error(`"${file.name}" is not a supported image type. Use JPEG, PNG, or WebP.`);
  }

  if (file.size === 0) {
    throw new Error(`"${file.name}" is empty.`);
  }

  if (file.size > MAX_RAW_FILE_BYTES) {
    throw new Error(`"${file.name}" is too large (${formatBytes(file.size)}). Max original size is 20 MB.`);
  }

  const decoded = await decodeImage(file);
  try {
    const srcWidth = decoded.width;
    const srcHeight = decoded.height;
    if (!srcWidth || !srcHeight) {
      throw new Error(`"${file.name}" has invalid image dimensions.`);
    }

    const scale = srcWidth > MAX_IMAGE_WIDTH ? MAX_IMAGE_WIDTH / srcWidth : 1;
    const targetWidth = Math.max(1, Math.round(srcWidth * scale));
    const targetHeight = Math.max(1, Math.round(srcHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context is unavailable in this browser.');
    }

    // Paint a solid background so transparent PNG/WebP areas don't turn black in JPEG.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(decoded.source, 0, 0, targetWidth, targetHeight);

    const blob = await canvasToJpegBlob(canvas, JPEG_QUALITY);
    if (blob.size > MAX_UPLOAD_BYTES) {
      throw new Error(
        `"${file.name}" is still ${formatBytes(blob.size)} after resizing (max 4 MB). Please crop or compress it further.`
      );
    }

    const dataBase64 = await blobToBase64(blob);
    const previewUrl = URL.createObjectURL(blob);

    return {
      dataBase64,
      contentType: 'image/jpeg',
      width: targetWidth,
      height: targetHeight,
      originalWidth: srcWidth,
      originalHeight: srcHeight,
      originalSize: file.size,
      resizedSize: blob.size,
      originalName: file.name,
      previewUrl,
    };
  } finally {
    decoded.close();
  }
}
