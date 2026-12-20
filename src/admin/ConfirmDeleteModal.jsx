import { useEffect, useRef } from 'react';

export function ConfirmDeleteModal({ product, busy, onCancel, onConfirm }) {
  const cancelBtnRef = useRef(null);

  useEffect(() => {
    cancelBtnRef.current?.focus();
    const handleKey = (e) => {
      if (e.key === 'Escape' && !busy) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [busy, onCancel]);

  if (!product) return null;

  const cover = product.images?.find((im) => im?.src)?.src || null;
  const managedImageCount = (product.images || []).filter(
    (im) => typeof im?.src === 'string' && im.src.startsWith('/images/products/')
  ).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel();
      }}
    >
      <div className="w-full max-w-md border border-line bg-surface p-6 text-text">
        <h2 id="delete-modal-title" className="font-display text-card text-text">
          Delete piece?
        </h2>

        <div className="mt-4 flex items-center gap-4 border border-hairline bg-raised p-3">
          {cover ? (
            <img
              src={cover}
              alt={product.name}
              className="h-16 w-12 shrink-0 object-cover object-top"
            />
          ) : (
            <div className="flex h-16 w-12 shrink-0 items-center justify-center border border-dashed border-line text-xs text-muted">
              No img
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate font-semibold text-text">{product.name}</p>
            <p className="text-small text-muted">{product.id}</p>
          </div>
        </div>

        <p className="mt-4 text-small text-muted">
          This removes <strong className="text-text">{product.name}</strong> from{' '}
          <code>products.json</code>
          {managedImageCount > 0
            ? ` and deletes its ${managedImageCount} uploaded image file${managedImageCount === 1 ? '' : 's'}`
            : ''}{' '}
          in a single GitHub commit.
        </p>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            ref={cancelBtnRef}
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="border border-line px-4 py-2 text-small font-semibold text-text hover:bg-raised disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className="border border-accent bg-accent px-4 py-2 text-small font-semibold text-on-accent hover:opacity-90 disabled:opacity-50"
          >
            {busy ? 'Saving…' : 'Delete piece'}
          </button>
        </div>
      </div>
    </div>
  );
}
