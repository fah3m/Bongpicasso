import { useState, useSyncExternalStore } from 'react';

const PRODUCTS_URL = '/api/admin/products';
const MAX_UPLOADS = 15;
const MAX_UPLOAD_CHARS = 11.5 * 1024 * 1024;

let saved = []; // what is on GitHub
let queue = new Map(); // id -> { type, data }
let saving = false;
const uploads = new Map(); // preview blob URL -> { dataBase64, contentType }
const listeners = new Set();

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const setQueue = (next) => {
  queue = next;
  listeners.forEach((fn) => fn());
};
const reply = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

window.addEventListener('beforeunload', (e) => {
  if (queue.size) {
    e.preventDefault();
    e.returnValue = '';
  }
});

// New photo -> short preview URL, so the list and edit form can show it.
function toPreview(image) {
  if (!image.dataBase64) return image;
  const { dataBase64, contentType, ...rest } = image;
  const bytes = Uint8Array.from(atob(dataBase64.split(',').pop()), (c) => c.charCodeAt(0));
  const src = URL.createObjectURL(new Blob([bytes], { type: contentType }));
  uploads.set(src, { dataBase64, contentType });
  return { ...rest, src };
}

// Preview URL -> upload data again, just before saving.
function toUpload(image) {
  if (!uploads.has(image.src)) return image;
  const { src, ...rest } = image;
  return { ...rest, ...uploads.get(src) };
}

function toProduct({ title, description, ...rest }) {
  return {
    ...rest,
    ...(title !== undefined && { name: title }),
    ...(description !== undefined && { summary: description }),
  };
}

// Saved products with the unsaved changes applied on top.
function preview() {
  const list = saved
    .filter((p) => queue.get(p.id)?.type !== 'delete')
    .map((p) => (queue.has(p.id) ? { ...p, ...toProduct(queue.get(p.id).data) } : p));
  queue.forEach((op, id) => {
    if (op.type === 'create') list.push({ id, ...toProduct(op.data) });
  });
  return list;
}

/** Same signature as fetch. Product edits are queued instead of sent. */
export async function adminFetch(url, init = {}) {
  if (!url.startsWith(PRODUCTS_URL)) return fetch(url, init);
  const method = init.method || 'GET';

  if (method === 'GET') {
    const res = await fetch(url, init);
    if (!res.ok) return res;
    const data = await res.json();
    saved = data.products || [];
    return reply({ ...data, products: preview() });
  }

  if (saving) return reply({ error: 'Wait for the current save to finish.' }, 409);

  const id =
    method === 'POST'
      ? `new-${Date.now()}`
      : decodeURIComponent(url.slice(PRODUCTS_URL.length + 1));
  const previous = queue.get(id);
  const next = new Map(queue);
  const original = saved.find((p) => p.id === id);

  if (method === 'DELETE') {
    if (previous?.type === 'create') next.delete(id);
    else next.set(id, { type: 'delete', data: { title: original?.name } });
  } else {
    const body = JSON.parse(init.body);
    if (body.images) body.images = body.images.map(toPreview);
    const type = previous?.type || (method === 'POST' ? 'create' : 'update');
    const data = { ...previous?.data, ...body };
    const undone =
      type === 'update' &&
      Object.keys(data).join() === 'status' &&
      data.status === original?.status;
    if (undone) next.delete(id);
    else next.set(id, { type, data });
  }

  const photos = [...next.values()]
    .flatMap((op) => op.data.images || [])
    .filter((im) => uploads.has(im.src));
  const size = photos.reduce((sum, im) => sum + uploads.get(im.src).dataBase64.length, 0);
  if (photos.length > MAX_UPLOADS || size > MAX_UPLOAD_CHARS) {
    return reply({ error: 'Too many new photos. Click "Save all" first, then add more.' }, 400);
  }

  setQueue(next);
  return reply({
    products: preview(),
    message: 'Added to unsaved changes. Click "Save all" to publish.',
  });
}

export function SaveBar({ onSaved }) {
  const pending = useSyncExternalStore(subscribe, () => queue);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  if (!pending.size && !note) return null;

  const save = async () => {
    saving = true;
    setBusy(true);
    setNote('');
    try {
      const changes = [...queue].map(([id, op]) => ({
        id,
        type: op.type,
        data: op.data.images
          ? { ...op.data, images: op.data.images.map(toUpload) }
          : op.data,
      }));
      const res = await fetch('/api/admin/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ changes }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        saved = data.products;
        setQueue(new Map());
        setNote(data.message);
        await onSaved();
      } else {
        setNote(data.error || `Save failed (HTTP ${res.status}). Your changes are kept.`);
        if (res.status === 401) await onSaved(); // shows the login screen
      }
    } catch {
      setNote('Network error. Refresh to check whether it saved before retrying.');
    } finally {
      saving = false;
      setBusy(false);
    }
  };

  const discard = async () => {
    if (!window.confirm('Discard all unsaved changes?')) return;
    setQueue(new Map());
    setNote('');
    await onSaved();
  };

  const verbs = { create: 'Add', update: 'Edit', delete: 'Delete' };

  return (
    <div className="sticky bottom-0 z-40 border-t border-accent bg-surface">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4 md:px-8">
        <div className="min-w-0 text-small">
          {note && <p role="status" className="font-semibold text-text">{note}</p>}
          {pending.size > 0 && (
            <p className="text-muted">
              Unsaved:{' '}
              {[...pending]
                .map(([id, op]) => {
                  const name = op.data.title || saved.find((p) => p.id === id)?.name || id;
                  return `${verbs[op.type]} ${name}`;
                })
                .join(' · ')}
            </p>
          )}
        </div>
        {pending.size > 0 && (
          <div className="flex gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={discard}
              className="border border-line px-4 py-2 text-small font-semibold text-text disabled:opacity-50"
            >
              Discard
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={save}
              className="border border-accent bg-accent px-5 py-2 text-small font-semibold text-on-accent disabled:opacity-50"
            >
              {busy ? 'Saving…' : `Save all (${pending.size})`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
