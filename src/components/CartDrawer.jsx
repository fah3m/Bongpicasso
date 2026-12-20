import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { formatMoney, useCart } from "./CartContext";

const WHATSAPP_NUMBER = "447377892470"; // +44 7377 892470, digits only
const INSTAGRAM_USERNAME = "bongpicasso.studios";

function buildMessage(items, total, allPriced, currency) {
  const lines = items.map(
    (i, idx) => `${idx + 1}. ${i.name} - ${i.priceLabel || "price on request"}`,
  );
  return [
    "Hi! I'd like to order these pieces from BongPicasso:",
    "",
    ...lines,
    "",
    ...(allPriced ? [`Total: ${formatMoney(total, currency)}`, ""] : []),
    "Please confirm availability and payment details.",
  ].join("\n");
}

export function CartFab() {
  const { count, open } = useCart();
  if (count === 0) return null;
  return (
    <button
      type="button"
      onClick={open}
      aria-label={`Open cart, ${count} ${count === 1 ? "piece" : "pieces"}`}
      className="fixed bottom-5 right-5 z-40 bg-accent text-on-accent font-sans text-small font-semibold px-4 py-3 shadow-lg cursor-pointer"
    >
      Cart ({count})
    </button>
  );
}

export default function CartDrawer() {
  const {
    items,
    isOpen,
    close,
    total,
    allPriced,
    currency,
    removeItem,
    clear,
  } = useCart();

  // channel: null | "whatsapp" | "instagram"  (null = choose screen)
  const [channel, setChannel] = useState(null);
  // launched: true once the buyer confirmed and we opened the app
  const [launched, setLaunched] = useState(false);
  // copied: null (not tried) | true | false
  const [copied, setCopied] = useState(null);
  const [draft, setDraft] = useState("");
  const closeRef = useRef(null);
  const draftRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      setChannel(null);
      setLaunched(false);
      setCopied(null);
      return undefined;
    }
    const onKey = (e) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [isOpen, close]);

  const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(draft)}`;
  const instagramUrl = `https://ig.me/m/${INSTAGRAM_USERNAME}`;

  const startReview = (ch) => {
    setDraft(buildMessage(items, total, allPriced, currency));
    setChannel(ch);
    setLaunched(false);
    setCopied(null);
  };

  const copyDraft = () => {
    if (!navigator.clipboard?.writeText) {
      setCopied(false);
      return;
    }
    navigator.clipboard
      .writeText(draft)
      .then(() => setCopied(true))
      .catch(() => setCopied(false));
  };

  // Redirect only happens here, after the buyer has seen the message.
  const confirmSend = () => {
    if (channel === "whatsapp") {
      window.open(whatsappUrl, "_blank", "noopener");
    } else {
      // Instagram DMs can't be pre-filled by URL, so copy first.
      copyDraft();
      window.open(instagramUrl, "_blank", "noopener");
    }
    setLaunched(true);
  };

  const back = () => {
    setChannel(null);
    setLaunched(false);
    setCopied(null);
  };

  const channelName = channel === "whatsapp" ? "WhatsApp" : "Instagram";

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            key="backdrop"
            className="fixed inset-0 z-[90] bg-black/60"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
          />
          <motion.aside
            key="drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Your cart"
            data-lenis-prevent
            className="fixed right-0 top-0 bottom-0 z-[100] w-full max-w-md bg-page border-l border-hairline flex flex-col"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center justify-between px-6 py-5 border-b border-hairline">
              <h2 className="font-display text-card text-text">Your cart</h2>
              <button
                ref={closeRef}
                type="button"
                onClick={close}
                aria-label="Close cart"
                className="font-sans text-small text-muted hover:text-text cursor-pointer"
              >
                Close
              </button>
            </div>

            {/* Items are hidden during review so the message gets the space */}
            {!channel && (
              <div className="flex-1 overflow-y-auto px-6">
                {items.length === 0 ? (
                  <p className="font-sans text-small text-muted py-10">
                    Nothing here yet.
                  </p>
                ) : (
                  <ul className="divide-y divide-hairline">
                    {items.map((i) => (
                      <li
                        key={i.id}
                        className="py-5 flex justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <p className="font-display text-text leading-tight">
                            {i.name}
                          </p>
                          <p className="font-sans text-small text-muted mt-1">
                            One-of-one piece
                          </p>
                          <button
                            type="button"
                            onClick={() => removeItem(i.id)}
                            className="mt-3 font-sans text-small text-muted hover:text-text underline cursor-pointer"
                          >
                            Remove
                          </button>
                        </div>
                        <span className="font-display text-text shrink-0">
                          {i.priceLabel}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Step 1: choose channel */}
            {!channel && items.length > 0 && (
              <div className="px-6 py-5 border-t border-hairline space-y-3">
                {allPriced && (
                  <div className="flex justify-between font-display text-card text-text">
                    <span>Total</span>
                    <span>{formatMoney(total, currency)}</span>
                  </div>
                )}
                <p className="font-sans text-small text-muted">
                  Choose where to send your order:
                </p>
                <button
                  type="button"
                  onClick={() => startReview("whatsapp")}
                  className="w-full py-3 bg-accent text-on-accent font-sans font-semibold text-small cursor-pointer"
                >
                  Order on WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => startReview("instagram")}
                  className="w-full py-3 border border-hairline text-text font-sans font-semibold text-small hover:border-line cursor-pointer"
                >
                  Order on Instagram
                </button>
                <button
                  type="button"
                  onClick={clear}
                  className="w-full font-sans text-small text-muted hover:text-text underline cursor-pointer"
                >
                  Clear cart
                </button>
              </div>
            )}

            {/* Step 2: review message, then confirm; Step 3: what to do next */}
            {channel && (
              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
                <p className="font-display text-card text-text">
                  {launched
                    ? `Finish your order on ${channelName}`
                    : "Review your order message"}
                </p>

                {!launched && (
                  <p className="font-sans text-small text-muted">
                    This is the message we'll send to {channelName}. You can
                    edit it (add your size or address) before continuing.
                  </p>
                )}

                <textarea
                  ref={draftRef}
                  value={draft}
                  readOnly={launched}
                  onChange={(e) => setDraft(e.target.value)}
                  onFocus={(e) => launched && e.target.select()}
                  rows={10}
                  aria-label="Order message"
                  className="w-full bg-transparent border border-hairline p-3 font-sans text-small text-text leading-relaxed"
                />

                {!launched && (
                  <>
                    <ol className="list-decimal pl-5 space-y-1.5 font-sans text-small text-text">
                      {channel === "whatsapp" ? (
                        <>
                          <li>
                            Tap <strong>Continue to WhatsApp</strong>.
                          </li>
                          <li>
                            WhatsApp opens with this message already typed.
                          </li>
                          <li>
                            Tap <strong>Send</strong> there to place your
                            request.
                          </li>
                        </>
                      ) : (
                        <>
                          <li>
                            Tap <strong>Copy &amp; open Instagram</strong>. The
                            message is copied.
                          </li>
                          <li>
                            A chat with <strong>@{INSTAGRAM_USERNAME}</strong>{" "}
                            opens.
                          </li>
                          <li>
                            Paste the message (long-press → Paste) and tap{" "}
                            <strong>Send</strong>.
                          </li>
                        </>
                      )}
                    </ol>

                    <button
                      type="button"
                      onClick={confirmSend}
                      disabled={!draft.trim()}
                      className="w-full py-3 bg-accent text-on-accent font-sans font-semibold text-small cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {channel === "whatsapp"
                        ? "Continue to WhatsApp"
                        : "Copy & open Instagram"}
                    </button>
                    <button
                      type="button"
                      onClick={back}
                      className="w-full font-sans text-small text-muted hover:text-text underline cursor-pointer"
                    >
                      Back to cart
                    </button>
                  </>
                )}

                {launched && (
                  <div role="status" aria-live="polite" className="space-y-3">
                    {channel === "whatsapp" ? (
                      <ol className="list-decimal pl-5 space-y-1.5 font-sans text-small text-text">
                        <li>WhatsApp should now be open with your message.</li>
                        <li>
                          Tap <strong>Send</strong>. Your order isn't placed
                          until you do.
                        </li>
                        <li>
                          We'll reply to confirm availability and payment.
                        </li>
                      </ol>
                    ) : (
                      <ol className="list-decimal pl-5 space-y-1.5 font-sans text-small text-text">
                        <li>
                          {copied === false
                            ? "Copying failed. Tap the message above and copy it by hand."
                            : "Your message is copied."}
                        </li>
                        <li>
                          In the chat with{" "}
                          <strong>@{INSTAGRAM_USERNAME}</strong>, paste it and
                          tap <strong>Send</strong>. Your order isn't placed
                          until you do.
                        </li>
                        <li>
                          We'll reply to confirm availability and payment.
                        </li>
                      </ol>
                    )}

                    <p className="font-sans text-small text-muted">
                      Nothing opened?{" "}
                      <a
                        href={
                          channel === "whatsapp" ? whatsappUrl : instagramUrl
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-accent underline"
                      >
                        Open {channelName}
                      </a>
                      {channel === "instagram" && (
                        <>
                          {" · "}
                          <button
                            type="button"
                            onClick={() => {
                              copyDraft();
                              draftRef.current?.select();
                            }}
                            className="text-accent underline cursor-pointer"
                          >
                            Copy message again
                          </button>
                        </>
                      )}
                    </p>

                    <button
                      type="button"
                      onClick={back}
                      className="font-sans text-small text-muted hover:text-text underline cursor-pointer"
                    >
                      Back to cart
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
