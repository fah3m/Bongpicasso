/**
 * Pieces adapter.
 *
 *   products.json  -> the ONLY file an admin panel needs to read/write.
 *   products.js    -> (this file) turns that JSON into the shape the
 *                     components already use. Components don't change.
 *
 * Swapping the data source later (API, Supabase, D1...) means changing the
 * one `raw` line below. `normalizeProducts()` stays the same.
 */
import raw from './products.json';

// Re-exported so existing imports from '../data/products' keep working.
export {
  editorialStyling,
  processSteps,
  workshopNotes,
  craftCredentials,
} from './content';

// Set to false at launch to hide every "(placeholder)" label.
const SHOW_PLACEHOLDER_TAG = true;

const STATUSES = ['live', 'placeholder', 'sold', 'hidden'];

const pad = (n) => String(n).padStart(2, '0');

// 125000 -> "₹1,25,000" (Indian digit grouping)
const formatPrice = (n) =>
  Number.isFinite(Number(n)) && Number(n) > 0
    ? `₹${Number(n).toLocaleString('en-IN')}`
    : 'Price on request';

const fallbackAlt = (name) =>
  `${name} crafted in dark leather with hand-painted motif and metal studs`;

// Warns (never throws) about the mistakes an admin form can let through.
function validate(list) {
  const ids = new Set();
  list.forEach((p, i) => {
    const where = `products.json #${i + 1} (${p.name || p.id || 'unnamed'})`;
    if (!p.id) console.warn(`${where}: missing "id"`);
    else if (ids.has(p.id)) console.warn(`${where}: duplicate id "${p.id}"`);
    ids.add(p.id);
    if (!p.name) console.warn(`${where}: missing "name"`);
    if (!p.category) console.warn(`${where}: missing "category"`);
    if (typeof p.price !== 'number') console.warn(`${where}: "price" should be a number`);
    if (p.status && !STATUSES.includes(p.status)) {
      console.warn(`${where}: unknown status "${p.status}" (use ${STATUSES.join(' | ')})`);
    }
  });
}

/**
 * JSON rows -> what the components expect.
 * Order of the array = order on the site. "hidden" rows are dropped.
 */
export function normalizeProducts(list) {
  validate(list);

  return list
    .filter((p) => p.status !== 'hidden')
    .map((p, i) => {
      const images = (Array.isArray(p.images) ? p.images : []).filter(
        (im) => im && typeof im.src === 'string' && im.src.trim() !== ''
      );
      const cover = images[0];
      const isPlaceholder = p.status === 'placeholder';

      return {
        tag: 'One of one',
        ...p, // keeps id, featured, status, craftNote, hotspots, images...

        // derived / compatibility fields used by the components
        index: pad(i + 1),
        type: p.category,
        real: !isPlaceholder,
        isPlaceholder,
        isSold: p.status === 'sold',
        name: isPlaceholder && SHOW_PLACEHOLDER_TAG ? `${p.name} (placeholder)` : p.name,
        summary: p.summary || p.material,
        price: formatPrice(p.price), // display string, e.g. "₹1,25,000"
        priceValue: p.price, //          raw number, for sorting/checkout

        // cover photo (first image)
        image: cover?.src ?? null,
        imgWidth: cover?.width,
        imgHeight: cover?.height,
        alt: cover?.alt || fallbackAlt(p.name),

        // 2+ images -> view switcher (Back / Front / Side ...)
        views:
          images.length > 1
            ? images.map((im, v) => ({
                id: `view-${v}`,
                label: im.label || `View ${v + 1}`,
                src: im.src,
                width: im.width,
                height: im.height,
                alt: im.alt || fallbackAlt(p.name),
              }))
            : undefined,
      };
    });
}

export const allPieces = normalizeProducts(raw);

// Tick "featured" in the admin; array order decides the order shown.
export const featuredPieces = allPieces.filter((p) => p.featured);
export const heroProduct = featuredPieces[0] ?? allPieces[0];

// For the archive filter + counts, so nothing is hard-coded any more.
export const categories = ['All', ...new Set(allPieces.map((p) => p.type))];
export const pieceCount = allPieces.length;
