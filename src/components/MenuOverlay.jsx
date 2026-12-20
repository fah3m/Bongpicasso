import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import { EASE_ENTRANCE, EASE_WIPE } from "../motionTokens";
import { Button } from "./Button";
import { useCart } from "./CartContext";

const MENU_ITEMS = [
  { marker: "[A]", label: "Home", href: "#top" },
  { marker: "[E]", label: "Pieces", count: "20", href: "#pieces" },
  { marker: "[F]", label: "Notes from the workshop", href: "#notes" },
  { marker: "[G]", label: "Craft credentials", href: "#credentials" },
  { marker: "[H]", label: "Commission", href: "#commission" },
];

export function MenuOverlay({
  open,
  onClose,
  onNavigate,
  onOpenArchive,
  returnFocusRef,
}) {
  const shouldReduceMotion = useReducedMotion();
  const dialogRef = useRef(null);
  const closeBtnRef = useRef(null);
  const { count, open: openCart } = useCart();

  useEffect(() => {
    if (!open) return undefined;

    const focusReturnEl = returnFocusRef?.current;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    if (closeBtnRef.current) {
      closeBtnRef.current.focus();
    }

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      if (focusReturnEl) {
        focusReturnEl.focus();
      }
    };
  }, [open, onClose, returnFocusRef]);

  if (!open) return null;

  return (
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Site navigation"
      initial={
        shouldReduceMotion
          ? { clipPath: "inset(0 0 0% 0)" }
          : { clipPath: "inset(0 0 100% 0)" }
      }
      animate={{ clipPath: "inset(0 0 0% 0)" }}
      transition={{ duration: shouldReduceMotion ? 0 : 0.45, ease: EASE_WIPE }}
      className="fixed inset-0 z-50 bg-page text-text overflow-y-auto will-change-[clip-path]"
    >
      <div className="mx-auto max-w-site px-5 md:px-10 py-5 flex flex-col min-h-full justify-between gap-10">
        <div className="flex items-center justify-between border-b border-hairline pb-4">
          <span className="font-display text-[1.45rem] text-text">
            BongPicasso Studios
          </span>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            className="border border-hairline px-3.5 py-1.5 text-small font-sans font-semibold text-text hover:border-accent hover:text-accent transition-colors duration-200 cursor-pointer"
          >
            Close
          </button>
        </div>

        <nav aria-label="Full screen menu" className="my-auto">
          <ul className="flex flex-col divide-y divide-hairline border-y border-hairline">
            {MENU_ITEMS.map((item, idx) => (
              <li key={item.href} className="overflow-hidden">
                <motion.a
                  href={item.href}
                  onClick={(e) => {
                    onClose();
                    onNavigate(e, item.href);
                  }}
                  initial={
                    shouldReduceMotion ? false : { y: "105%", opacity: 0 }
                  }
                  animate={{ y: "0%", opacity: 1 }}
                  transition={{
                    duration: 0.48,
                    delay: shouldReduceMotion ? 0 : 0.08 + idx * 0.035,
                    ease: EASE_ENTRANCE,
                  }}
                  className="group flex items-baseline justify-between gap-4 py-3.5 sm:py-4 text-text hover:text-accent transition-colors duration-200"
                >
                  <span className="flex items-baseline gap-4">
                    <span className="font-sans text-small text-muted">
                      {item.marker}
                    </span>
                    <span className="font-display text-[1.6rem] sm:text-[2.2rem] leading-tight">
                      {item.label}
                    </span>
                  </span>
                  {item.count ? (
                    <span className="font-sans text-small border border-line px-2 py-0.5 text-text">
                      {item.count}
                    </span>
                  ) : (
                    <span className="font-sans text-small text-muted group-hover:text-accent">
                      →
                    </span>
                  )}
                </motion.a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-hairline pt-5">
          <p className="font-sans text-small text-muted">
            One-of-one hand-painted leather pieces.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/admin"
              className="border border-hairline px-3.5 py-1.5 text-small font-sans font-semibold text-muted hover:border-accent hover:text-accent transition-colors duration-200"
            >
              Admin panel
            </a>
            <Button
              variant="outline"
              onClick={() => {
                onClose();
                openCart();
              }}
            >
              Cart ({count})
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                onClose();
                onOpenArchive();
              }}
            >
              Open 20-piece archive view
            </Button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
