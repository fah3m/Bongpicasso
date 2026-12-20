/**
 * Storefront contact configuration.
 * Change WHATSAPP_NUMBER (international format, digits only) to update every enquiry link.
 */
export const WHATSAPP_NUMBER = '919748647111';

/**
 * Build a prefilled WhatsApp enquiry URL from normalized product data.
 */
export function getWhatsAppEnquiryUrl(product) {
  const rawTitle = String(product?.name || 'piece')
    .replace(/\s*\(placeholder\)\s*$/i, '')
    .trim();
  const title = rawTitle || 'piece';

  const priceNum = Number(product?.priceValue);
  const hasPrice = Number.isFinite(priceNum) && priceNum > 0;
  const pricePart = hasPrice
    ? ` (₹${priceNum.toLocaleString('en-IN')})`
    : '';

  const productUrl =
    typeof window !== 'undefined' && product?.id
      ? `${window.location.origin}/#piece-${encodeURIComponent(product.id)}`
      : typeof window !== 'undefined'
        ? window.location.origin
        : '';

  const lines = [
    `Hi, I'm interested in the ${title}${pricePart}. Is it available?`,
  ];
  if (productUrl) {
    lines.push(productUrl);
  }

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;
}
