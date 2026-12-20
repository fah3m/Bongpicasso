import { useEffect, useId, useRef, useState } from 'react';
import {
  ALLOWED_INPUT_TYPES,
  formatBytes,
  resizeImageForUpload,
} from './imageResize.js';

const MAX_IMAGES = 10;

const STATUS_OPTIONS = [
  { value: 'live', label: 'Available (live)' },
  { value: 'sold', label: 'Sold' },
  { value: 'hidden', label: 'Hidden from site' },
  { value: 'placeholder', label: 'Placeholder' },
];

function makeInitialImages(product) {
  if (!product || !Array.isArray(product.images)) return [];
  return product.images
    .filter((img) => img && typeof img.src === 'string' && img.src.trim() !== '')
    .map((img, idx) => ({
      uid: `existing-${idx}-${img.src}`,
      kind: 'existing',
      src: img.src,
      previewUrl: img.src,
      label: img.label || '',
      alt: img.alt || '',
      width: img.width,
      height: img.height,
    }));
}

export function ProductFormModal({
  mode,
  product,
  existingCategories,
  busy,
  onCancel,
  onSubmit,
}) {
  const titleId = useId();
  const fileInputRef = useRef(null);
  const createdObjectUrlsRef = useRef([]);

  const [title, setTitle] = useState(product?.name || '');
  const [description, setDescription] = useState(product?.summary || '');
  const [material, setMaterial] = useState(product?.material || '');
  const [category, setCategory] = useState(product?.category || existingCategories[0] || 'Jackets');
  const [price, setPrice] = useState(
    product && typeof product.price === 'number' ? String(product.price) : ''
  );
  const [status, setStatus] = useState(product?.status || 'live');
  const [featured, setFeatured] = useState(Boolean(product?.featured));
  const [images, setImages] = useState(() => makeInitialImages(product));

  const [resizing, setResizing] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [imageError, setImageError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  // Revoke object URLs when modal unmounts.
  useEffect(() => {
    const urls = createdObjectUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  useEffect(() => {
    const handleKey = (e) => {
      if (e.key === 'Escape' && !busy && !resizing) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [busy, resizing, onCancel]);

  const handleFilesSelected = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    setImageError('');
    const remainingSlots = MAX_IMAGES - images.length;
    if (remainingSlots <= 0) {
      setImageError(`You can upload at most ${MAX_IMAGES} images per piece.`);
      return;
    }

    const batch = files.slice(0, remainingSlots);
    const errors = [];
    const added = [];

    setResizing(true);
    try {
      for (const file of batch) {
        try {
          const resized = await resizeImageForUpload(file);
          createdObjectUrlsRef.current.push(resized.previewUrl);
          added.push({
            uid: `new-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            kind: 'new',
            dataBase64: resized.dataBase64,
            contentType: resized.contentType,
            previewUrl: resized.previewUrl,
            width: resized.width,
            height: resized.height,
            originalSize: resized.originalSize,
            resizedSize: resized.resizedSize,
            originalName: resized.originalName,
            label: '',
            alt: '',
          });
        } catch (err) {
          errors.push(err.message || `Failed to process "${file.name}".`);
        }
      }

      if (files.length > remainingSlots) {
        errors.push(`Only the first ${remainingSlots} image(s) were added (max ${MAX_IMAGES}).`);
      }

      if (added.length > 0) {
        setImages((prev) => [...prev, ...added]);
      }
      if (errors.length > 0) {
        setImageError(errors.join(' '));
      }
    } finally {
      setResizing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const updateImageMeta = (uid, key, value) => {
    setImages((prev) => prev.map((img) => (img.uid === uid ? { ...img, [key]: value } : img)));
  };

  const moveImage = (idx, direction) => {
    setImages((prev) => {
      const target = idx + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const removeImage = (uid) => {
    setImages((prev) => prev.filter((img) => img.uid !== uid));
  };

  const validate = () => {
    const errs = {};
    if (!title.trim()) {
      errs.title = 'Title is required.';
    } else if (title.trim().length > 120) {
      errs.title = 'Title must be 120 characters or fewer.';
    }

    const cleanedPrice = price.replace(/[,\s₹]/g, '');
    const parsedPrice = cleanedPrice === '' ? Number.NaN : Number(cleanedPrice);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      errs.price = 'Enter a valid non-negative price.';
    }

    if (description.length > 2000) {
      errs.description = 'Description must be 2,000 characters or fewer.';
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0 ? parsedPrice : null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy || resizing) return;

    const parsedPrice = validate();
    if (parsedPrice === null) return;

    const payload = {
      title: title.trim(),
      description: description.trim(),
      material: material.trim(),
      category: category.trim() || 'Jackets',
      price: Math.round(parsedPrice * 100) / 100,
      status,
      featured,
      images: images.map((img) => {
        if (img.kind === 'new') {
          return {
            dataBase64: img.dataBase64,
            contentType: img.contentType,
            width: img.width,
            height: img.height,
            label: img.label.trim(),
            alt: img.alt.trim(),
          };
        }
        return {
          src: img.src,
          width: img.width,
          height: img.height,
          label: img.label.trim(),
          alt: img.alt.trim(),
        };
      }),
    };

    const serverFieldErrors = await onSubmit(payload);
    if (serverFieldErrors && typeof serverFieldErrors === 'object') {
      setFieldErrors(serverFieldErrors);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/75 p-4 md:p-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy && !resizing) onCancel();
      }}
    >
      <div className="my-auto w-full max-w-3xl border border-line bg-surface text-text">
        <div className="flex items-center justify-between border-b border-hairline px-6 py-4">
          <div>
            <h2 id={titleId} className="font-display text-card text-text">
              {mode === 'create' ? 'Add new piece' : 'Edit piece'}
            </h2>
            {mode === 'edit' && product?.id && (
              <p className="text-small text-muted">ID: {product.id}</p>
            )}
          </div>
          <button
            type="button"
            disabled={busy || resizing}
            onClick={onCancel}
            aria-label="Close modal"
            className="border border-hairline px-3 py-1 text-small text-muted hover:border-line hover:text-text disabled:opacity-50"
          >
            Close
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div className="grid gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label htmlFor="piece-title" className="mb-1.5 block text-small font-semibold">
                Title <span className="text-accent">*</span>
              </label>
              <input
                id="piece-title"
                type="text"
                required
                maxLength={120}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (fieldErrors.title) setFieldErrors((p) => ({ ...p, title: undefined }));
                }}
                placeholder="e.g. Agni leather jacket"
                className="w-full border border-line bg-page px-3.5 py-2 text-body text-text placeholder:text-muted/70"
              />
              {fieldErrors.title && (
                <p className="mt-1 text-small text-accent">{fieldErrors.title}</p>
              )}
            </div>

            <div>
              <label htmlFor="piece-price" className="mb-1.5 block text-small font-semibold">
                Price (INR ₹) <span className="text-accent">*</span>
              </label>
              <input
                id="piece-price"
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                required
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value);
                  if (fieldErrors.price) setFieldErrors((p) => ({ ...p, price: undefined }));
                }}
                placeholder="125000"
                className="w-full border border-line bg-page px-3.5 py-2 text-body text-text placeholder:text-muted/70"
              />
              <p className="mt-1 text-xs text-muted">Enter 0 to show &ldquo;Price on request&rdquo;.</p>
              {fieldErrors.price && (
                <p className="mt-1 text-small text-accent">{fieldErrors.price}</p>
              )}
            </div>

            <div>
              <label htmlFor="piece-status" className="mb-1.5 block text-small font-semibold">
                Status <span className="text-accent">*</span>
              </label>
              <select
                id="piece-status"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full border border-line bg-page px-3.5 py-2 text-body text-text"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="piece-category" className="mb-1.5 block text-small font-semibold">
                Category
              </label>
              <input
                id="piece-category"
                type="text"
                list="admin-category-options"
                maxLength={60}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Jackets"
                className="w-full border border-line bg-page px-3.5 py-2 text-body text-text placeholder:text-muted/70"
              />
              <datalist id="admin-category-options">
                {existingCategories.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div className="flex items-end pb-2">
              <label className="flex cursor-pointer items-center gap-2.5 text-small font-semibold">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-accent)]"
                />
                Featured on homepage (&ldquo;New pieces&rdquo;)
              </label>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="piece-description" className="mb-1.5 block text-small font-semibold">
                Description
              </label>
              <textarea
                id="piece-description"
                rows={3}
                maxLength={2000}
                value={description}
                onChange={(e) => {
                  setDescription(e.target.value);
                  if (fieldErrors.description) {
                    setFieldErrors((p) => ({ ...p, description: undefined }));
                  }
                }}
                placeholder="Short story or overview shown on the site…"
                className="w-full border border-line bg-page px-3.5 py-2 text-body text-text placeholder:text-muted/70"
              />
              {fieldErrors.description && (
                <p className="mt-1 text-small text-accent">{fieldErrors.description}</p>
              )}
            </div>

            <div className="md:col-span-2">
              <label htmlFor="piece-material" className="mb-1.5 block text-small font-semibold">
                Material / details <span className="font-normal text-muted">(optional)</span>
              </label>
              <input
                id="piece-material"
                type="text"
                maxLength={500}
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                placeholder="e.g. Full-grain buffalo hide, acrylic leather pigment, brass studs."
                className="w-full border border-line bg-page px-3.5 py-2 text-body text-text placeholder:text-muted/70"
              />
            </div>
          </div>

          {/* Multiple Images */}
          <div className="border-t border-hairline pt-5">
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <label className="block text-small font-semibold">
                Images ({images.length}/{MAX_IMAGES})
              </label>
              <span className="text-xs text-muted">
                First image is the cover photo. Uploaded photos are resized to max 1600px wide (JPEG 80%).
              </span>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                handleFilesSelected(e.dataTransfer.files);
              }}
              className={`border border-dashed p-5 text-center transition-colors ${
                dragOver ? 'border-accent bg-raised' : 'border-line bg-page'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept={ALLOWED_INPUT_TYPES.join(',')}
                multiple
                onChange={(e) => handleFilesSelected(e.target.files)}
                className="sr-only"
                id="piece-images-input"
                disabled={busy || resizing || images.length >= MAX_IMAGES}
              />
              <label
                htmlFor="piece-images-input"
                className={`inline-block cursor-pointer border border-line bg-surface px-4 py-2 text-small font-semibold text-text hover:bg-raised ${
                  busy || resizing || images.length >= MAX_IMAGES
                    ? 'pointer-events-none opacity-50'
                    : ''
                }`}
              >
                {resizing ? 'Resizing images…' : 'Choose images'}
              </label>
              <p className="mt-2 text-xs text-muted">
                or drag and drop JPEG, PNG, or WebP files here
              </p>
            </div>

            {imageError && (
              <p className="mt-2 text-small text-accent">{imageError}</p>
            )}

            {images.length > 0 && (
              <ul className="mt-4 space-y-3">
                {images.map((img, idx) => (
                  <li
                    key={img.uid}
                    className="grid gap-3 border border-hairline bg-raised p-3 sm:grid-cols-[80px_1fr_auto]"
                  >
                    <div className="relative h-24 w-20 shrink-0 overflow-hidden bg-page">
                      <img
                        src={img.previewUrl}
                        alt={img.alt || `Image ${idx + 1}`}
                        className="h-full w-full object-cover object-top"
                      />
                      {idx === 0 && (
                        <span className="absolute bottom-0 left-0 right-0 bg-accent py-0.5 text-center text-[11px] font-semibold text-on-accent">
                          Cover
                        </span>
                      )}
                    </div>

                    <div className="grid gap-2 sm:grid-cols-2">
                      <div>
                        <label className="mb-0.5 block text-xs text-muted">View label</label>
                        <input
                          type="text"
                          maxLength={40}
                          value={img.label}
                          onChange={(e) => updateImageMeta(img.uid, 'label', e.target.value)}
                          placeholder={idx === 0 ? 'Front' : 'Back / Detail'}
                          className="w-full border border-hairline bg-page px-2.5 py-1 text-small text-text"
                        />
                      </div>
                      <div>
                        <label className="mb-0.5 block text-xs text-muted">Alt text</label>
                        <input
                          type="text"
                          maxLength={240}
                          value={img.alt}
                          onChange={(e) => updateImageMeta(img.uid, 'alt', e.target.value)}
                          placeholder="Describe the photo…"
                          className="w-full border border-hairline bg-page px-2.5 py-1 text-small text-text"
                        />
                      </div>
                      <p className="text-xs text-muted sm:col-span-2">
                        {img.kind === 'new' ? (
                          <>
                            <span className="font-semibold text-accent">New upload</span> ·{' '}
                            {formatBytes(img.originalSize)} → {formatBytes(img.resizedSize)} ·{' '}
                            {img.width}×{img.height} JPEG
                          </>
                        ) : (
                          <>
                            <span>Saved:</span> <code>{img.src}</code>
                            {img.width && img.height ? ` · ${img.width}×${img.height}` : ''}
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex flex-row items-center gap-1.5 sm:flex-col sm:items-stretch sm:justify-center">
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          disabled={idx === 0 || busy}
                          onClick={() => moveImage(idx, -1)}
                          aria-label={`Move image ${idx + 1} earlier`}
                          className="border border-hairline bg-page px-2 py-1 text-xs text-text hover:border-line disabled:opacity-40"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          disabled={idx === images.length - 1 || busy}
                          onClick={() => moveImage(idx, 1)}
                          aria-label={`Move image ${idx + 1} later`}
                          className="border border-hairline bg-page px-2 py-1 text-xs text-text hover:border-line disabled:opacity-40"
                        >
                          ↓
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => removeImage(img.uid)}
                        className="border border-hairline bg-page px-2 py-1 text-xs text-accent hover:border-accent disabled:opacity-40"
                      >
                        Remove
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-hairline pt-4">
            <button
              type="button"
              disabled={busy || resizing}
              onClick={onCancel}
              className="border border-line px-4 py-2 text-small font-semibold text-text hover:bg-raised disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy || resizing}
              className="border border-accent bg-accent px-5 py-2 text-small font-semibold text-on-accent hover:opacity-90 disabled:opacity-50"
            >
              {busy
                ? 'Saving…'
                : resizing
                  ? 'Resizing images…'
                  : mode === 'create'
                    ? 'Add & publish'
                    : 'Save & publish'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
