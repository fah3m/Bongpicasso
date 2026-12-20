/**
 * Input validation, schema normalization, image verification, and safe path helpers.
 */

import { HttpError } from './_http.js';

export const ALLOWED_STATUSES = ['live', 'sold', 'hidden', 'placeholder'];

export const ALLOWED_IMAGE_TYPES = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB per decoded uploaded image
export const MAX_IMAGES_PER_PRODUCT = 10;
export const MAX_REQUEST_BYTES = 12 * 1024 * 1024; // 12 MB total JSON payload
export const MAX_TITLE_LENGTH = 120;
export const MAX_DESCRIPTION_LENGTH = 2000;
export const MAX_CATEGORY_LENGTH = 60;
export const MAX_MATERIAL_LENGTH = 500;
export const MAX_LABEL_LENGTH = 40;
export const MAX_ALT_LENGTH = 240;

export function slugify(input, fallback = 'piece') {
  const cleaned = String(input || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
    .replace(/-+$/g, '');
  return cleaned || fallback;
}

export function isValidProductId(id) {
  return typeof id === 'string' && /^[a-z0-9][a-z0-9_-]{0,80}$/.test(id);
}

/**
 * Decode strict base64 string (with or without data URL prefix) to Uint8Array.
 */
export function decodeBase64Image(raw) {
  if (typeof raw !== 'string' || !raw.trim()) {
    throw new HttpError(400, 'Image data is missing.');
  }

  let base64 = raw.trim();
  let dataUrlMime = null;
  const dataUrlMatch = /^data:([^;,]+);base64,(.*)$/s.exec(base64);
  if (dataUrlMatch) {
    dataUrlMime = dataUrlMatch[1].toLowerCase().trim();
    base64 = dataUrlMatch[2];
  }

  base64 = base64.replace(/\s+/g, '');

  // Quick size estimate before allocating the full buffer.
  const estimatedBytes = Math.floor((base64.length * 3) / 4);
  if (estimatedBytes > MAX_IMAGE_BYTES + 16) {
    throw new HttpError(
      400,
      `Image exceeds the ${MAX_IMAGE_BYTES / (1024 * 1024)} MB limit.`
    );
  }

  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64) || base64.length % 4 !== 0) {
    throw new HttpError(400, 'Image base64 data is malformed.');
  }

  let binary;
  try {
    binary = atob(base64);
  } catch {
    throw new HttpError(400, 'Image base64 data could not be decoded.');
  }

  if (binary.length === 0) {
    throw new HttpError(400, 'Image file is empty.');
  }

  if (binary.length > MAX_IMAGE_BYTES) {
    throw new HttpError(
      400,
      `Image exceeds the ${MAX_IMAGE_BYTES / (1024 * 1024)} MB limit.`
    );
  }

  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }

  return { bytes, base64, dataUrlMime };
}

/**
 * Sniff image format from magic bytes so we never trust MIME type or filename alone.
 */
export function detectImageMimeFromBytes(bytes) {
  if (!bytes || bytes.length < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: "RIFF"...."WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }

  return null;
}

/**
 * Validate and normalize an incoming image upload entry.
 * Returns { base64, mimeType, ext, label, alt, width, height }.
 */
export function validateNewImage(raw, fieldLabel) {
  if (!raw || typeof raw !== 'object') {
    throw new HttpError(400, `${fieldLabel} must be an object.`);
  }

  const declaredType = typeof raw.contentType === 'string'
    ? raw.contentType.toLowerCase().trim()
    : '';

  const { bytes, base64, dataUrlMime } = decodeBase64Image(raw.dataBase64);
  const effectiveDeclared = declaredType || dataUrlMime || '';

  if (effectiveDeclared && !ALLOWED_IMAGE_TYPES.has(effectiveDeclared)) {
    throw new HttpError(
      400,
      `${fieldLabel}: unsupported image type "${effectiveDeclared}". Allowed: JPEG, PNG, WebP.`
    );
  }

  const sniffedMime = detectImageMimeFromBytes(bytes);
  if (!sniffedMime || !ALLOWED_IMAGE_TYPES.has(sniffedMime)) {
    throw new HttpError(
      400,
      `${fieldLabel}: file content is not a valid JPEG, PNG, or WebP image.`
    );
  }

  if (effectiveDeclared && effectiveDeclared !== sniffedMime) {
    throw new HttpError(
      400,
      `${fieldLabel}: declared type (${effectiveDeclared}) does not match file content (${sniffedMime}).`
    );
  }

  const ext = ALLOWED_IMAGE_TYPES.get(sniffedMime);
  const label = sanitizeText(raw.label, MAX_LABEL_LENGTH);
  const alt = sanitizeText(raw.alt, MAX_ALT_LENGTH);
  const width = sanitizeDimension(raw.width);
  const height = sanitizeDimension(raw.height);

  return {
    base64,
    mimeType: sniffedMime,
    ext,
    label,
    alt,
    width,
    height,
  };
}

function sanitizeText(value, maxLen) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeDimension(value) {
  const num = Number(value);
  if (Number.isInteger(num) && num > 0 && num <= 10000) {
    return num;
  }
  return undefined;
}

/**
 * Validate a public image path (existing image kept on a product).
 * Permits empty string (for legacy placeholder entries) or clean root-relative paths.
 */
export function isSafeImageSrc(src) {
  if (src === '') return true;
  if (typeof src !== 'string') return false;
  if (!src.startsWith('/')) return false;
  if (src.startsWith('//')) return false;
  if (src.includes('..') || src.includes('\\') || src.includes('?') || src.includes('#')) {
    return false;
  }
  return /^\/[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(src);
}

/**
 * Convert a managed public image URL (e.g. "/images/products/foo.jpg")
 * to its repository file path (e.g. "public/images/products/foo.jpg").
 * Returns null if the src is NOT inside the managed images directory.
 */
export function imageSrcToRepoPath(src, imagesDir) {
  if (typeof src !== 'string' || !src) return null;
  const cleanDir = imagesDir.replace(/^\/+|\/+$/g, '');
  const publicPrefix = cleanDir.startsWith('public/')
    ? `/${cleanDir.slice('public/'.length)}/`
    : `/${cleanDir}/`;

  if (!src.startsWith(publicPrefix)) return null;
  const relFile = src.slice(publicPrefix.length);
  if (!relFile || relFile.includes('/') || relFile.includes('..') || relFile.includes('\\')) {
    return null;
  }
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(relFile)) {
    return null;
  }
  return `${cleanDir}/${relFile}`;
}

/**
 * Parse and validate product fields from a create or update payload.
 * Preserves existing fields when `existing` is supplied.
 */
export function validateProductPayload(body, { isCreate = false, existing = null } = {}) {
  const fieldErrors = {};

  // Title -> maps to `name` in src/data/products.json
  const rawTitle = body.title !== undefined ? body.title : body.name;
  let name;
  if (rawTitle !== undefined) {
    if (typeof rawTitle !== 'string' || !rawTitle.trim()) {
      fieldErrors.title = 'Title is required.';
    } else if (rawTitle.trim().length > MAX_TITLE_LENGTH) {
      fieldErrors.title = `Title must be ${MAX_TITLE_LENGTH} characters or fewer.`;
    } else {
      name = rawTitle.trim();
    }
  } else if (isCreate) {
    fieldErrors.title = 'Title is required.';
  } else {
    name = existing?.name;
  }

  // Description -> maps to `summary` in src/data/products.json
  const rawDesc = body.description !== undefined ? body.description : body.summary;
  let summary;
  if (rawDesc !== undefined) {
    if (typeof rawDesc !== 'string') {
      fieldErrors.description = 'Description must be text.';
    } else if (rawDesc.trim().length > MAX_DESCRIPTION_LENGTH) {
      fieldErrors.description = `Description must be ${MAX_DESCRIPTION_LENGTH} characters or fewer.`;
    } else {
      summary = rawDesc.trim();
    }
  } else {
    summary = existing?.summary ?? '';
  }

  // Optional material field (preserved from existing schema)
  let material;
  if (body.material !== undefined) {
    if (typeof body.material !== 'string') {
      fieldErrors.material = 'Material must be text.';
    } else if (body.material.trim().length > MAX_MATERIAL_LENGTH) {
      fieldErrors.material = `Material must be ${MAX_MATERIAL_LENGTH} characters or fewer.`;
    } else {
      material = body.material.trim();
    }
  } else {
    material = existing?.material ?? '';
  }

  // Price -> required numeric >= 0
  let price;
  if (body.price !== undefined) {
    const rawPrice = typeof body.price === 'string' ? body.price.replace(/[,\s₹]/g, '') : body.price;
    const parsedPrice = rawPrice === '' || rawPrice === null || typeof rawPrice === 'boolean'
      ? Number.NaN
      : Number(rawPrice);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      fieldErrors.price = 'Price must be a valid non-negative number.';
    } else if (parsedPrice > 100000000) {
      fieldErrors.price = 'Price is unusually high (max 100,000,000).';
    } else {
      price = Math.round(parsedPrice * 100) / 100;
    }
  } else if (isCreate) {
    fieldErrors.price = 'Price is required.';
  } else {
    price = existing?.price;
  }

  // Status
  let status;
  if (body.status !== undefined) {
    if (typeof body.status !== 'string' || !ALLOWED_STATUSES.includes(body.status)) {
      fieldErrors.status = `Status must be one of: ${ALLOWED_STATUSES.join(', ')}.`;
    } else {
      status = body.status;
    }
  } else if (isCreate) {
    status = 'live';
  } else {
    status = existing?.status ?? 'live';
  }

  // Category (required by src/data/products.js validation warnings; default cleanly)
  let category;
  if (body.category !== undefined) {
    if (typeof body.category !== 'string' || !body.category.trim()) {
      category = existing?.category || 'Jackets';
    } else if (body.category.trim().length > MAX_CATEGORY_LENGTH) {
      fieldErrors.category = `Category must be ${MAX_CATEGORY_LENGTH} characters or fewer.`;
    } else {
      category = body.category.trim();
    }
  } else {
    category = existing?.category || 'Jackets';
  }

  // Featured flag
  let featured;
  if (body.featured !== undefined) {
    featured = Boolean(body.featured);
  } else {
    featured = Boolean(existing?.featured);
  }

  if (Object.keys(fieldErrors).length > 0) {
    const firstError = Object.values(fieldErrors)[0];
    throw new HttpError(400, firstError, { fieldErrors });
  }

  // Validate images array:
  // Supports unified ordered `images` array where each entry is either:
  //  - { kind: 'existing', src, label, alt, width, height }
  //  - { kind: 'new', dataBase64, contentType, label, alt, width, height }
  // OR legacy split fields: `existingImages` + `newImages`.
  const resolvedImagePlan = [];

  if (Array.isArray(body.images)) {
    if (body.images.length > MAX_IMAGES_PER_PRODUCT) {
      throw new HttpError(
        400,
        `A product can have at most ${MAX_IMAGES_PER_PRODUCT} images.`,
        { fieldErrors: { images: `Maximum ${MAX_IMAGES_PER_PRODUCT} images per product.` } }
      );
    }

    body.images.forEach((item, idx) => {
      if (!item || typeof item !== 'object') {
        throw new HttpError(400, `Image #${idx + 1} is invalid.`);
      }
      if (item.kind === 'new' || Object.prototype.hasOwnProperty.call(item, 'dataBase64')) {
        resolvedImagePlan.push({
          kind: 'new',
          upload: validateNewImage(item, `Image #${idx + 1}`),
        });
      } else {
        const src = typeof item.src === 'string' ? item.src.trim() : '';
        if (!isSafeImageSrc(src)) {
          throw new HttpError(400, `Image #${idx + 1} has an invalid src path.`);
        }
        const entry = {
          src,
          alt: sanitizeText(item.alt, MAX_ALT_LENGTH) || `${name} photo ${idx + 1}`,
        };
        const label = sanitizeText(item.label, MAX_LABEL_LENGTH);
        if (label) entry.label = label;
        const width = sanitizeDimension(item.width);
        const height = sanitizeDimension(item.height);
        if (width) entry.width = width;
        if (height) entry.height = height;

        resolvedImagePlan.push({ kind: 'existing', entry });
      }
    });
  } else if (body.newImages !== undefined || body.existingImages !== undefined) {
    const existingList = Array.isArray(body.existingImages) ? body.existingImages : [];
    const newList = Array.isArray(body.newImages) ? body.newImages : [];

    if (existingList.length + newList.length > MAX_IMAGES_PER_PRODUCT) {
      throw new HttpError(
        400,
        `A product can have at most ${MAX_IMAGES_PER_PRODUCT} images.`
      );
    }

    existingList.forEach((item, idx) => {
      const src = typeof item?.src === 'string' ? item.src.trim() : '';
      if (!isSafeImageSrc(src)) {
        throw new HttpError(400, `Existing image #${idx + 1} has an invalid src path.`);
      }
      const entry = {
        src,
        alt: sanitizeText(item?.alt, MAX_ALT_LENGTH) || `${name} photo ${idx + 1}`,
      };
      const label = sanitizeText(item?.label, MAX_LABEL_LENGTH);
      if (label) entry.label = label;
      const width = sanitizeDimension(item?.width);
      const height = sanitizeDimension(item?.height);
      if (width) entry.width = width;
      if (height) entry.height = height;

      resolvedImagePlan.push({ kind: 'existing', entry });
    });

    newList.forEach((item, idx) => {
      resolvedImagePlan.push({
        kind: 'new',
        upload: validateNewImage(item, `New image #${idx + 1}`),
      });
    });
  } else if (!isCreate && existing && Array.isArray(existing.images)) {
    existing.images.forEach((img) => {
      resolvedImagePlan.push({ kind: 'existing', entry: { ...img } });
    });
  }

  return {
    fields: {
      name,
      category,
      price,
      status,
      featured,
      material,
      summary,
    },
    imagePlan: resolvedImagePlan,
  };
}

/**
 * Generate a unique product ID from a title against existing products.
 */
export function generateUniqueId(title, existingProducts) {
  const base = slugify(title, 'piece');
  const used = new Set(existingProducts.map((p) => p?.id));
  if (!used.has(base)) return base;

  let counter = 2;
  while (used.has(`${base}-${counter}`)) {
    counter += 1;
  }
  return `${base}-${counter}`;
}

/**
 * Build a unique filename for a newly uploaded image inside public/images/products/.
 */
export function generateImageFilename(productId, ext, index) {
  const safeSlug = slugify(productId, 'piece').slice(0, 40);
  const randBytes = new Uint8Array(4);
  crypto.getRandomValues(randBytes);
  const hex = Array.from(randBytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${safeSlug}-${Date.now()}-${index + 1}-${hex}.${ext}`;
}
