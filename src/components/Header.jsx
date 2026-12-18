import { useRef, useState } from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "motion/react";
import { EASE_WIPE } from "../motionTokens";
import { Button } from "./Button";
import { TextRollLink } from "./TextRollLink";

export function Header({
  theme,
  onToggleTheme,
  onOpenMenu,
  onCommissionClick,
  onHomeClick,
  menuButtonRef,
}) {
  const shouldReduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const lastYRef = useRef(0);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useMotionValueEvent(scrollY, "change", (latest) => {
    const prev = lastYRef.current;
    const delta = latest - prev;
    lastYRef.current = latest;

    setScrolled(latest > 24);

    if (shouldReduceMotion) {
      setHidden(false);
      return;
    }

    if (latest < 72) {
      setHidden(false);
      return;
    }

    if (delta > 6) {
      setHidden(true);
    } else if (delta < -4) {
      setHidden(false);
    }
  });

  return (
    <motion.header
      animate={{
        y: hidden && !shouldReduceMotion ? "-100%" : "0%",
      }}
      transition={{ duration: 0.25, ease: EASE_WIPE }}
      onFocusCapture={() => setHidden(false)}
      className={`fixed top-0 left-0 right-0 z-40 bg-page transition-colors duration-200 ${
        scrolled ? "border-b border-hairline" : "border-b border-transparent"
      }`}
    >
      <div className="mx-auto max-w-site px-5 md:px-10 py-3.5 flex items-center justify-between gap-3">
        <TextRollLink
          href="#top"
          onClick={onHomeClick}
          className="font-display text-[1.35rem] sm:text-[1.55rem] leading-none text-text shrink-0"
        >
          BongPicasso Studios
        </TextRollLink>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            className="border border-hairline px-2.5 py-1.5 text-small font-sans text-muted hover:text-text hover:border-line transition-colors duration-200 cursor-pointer"
          >
            {theme === "dark" ? "Light" : "Dark"}
          </button>

          <button
            ref={menuButtonRef}
            type="button"
            onClick={onOpenMenu}
            aria-haspopup="dialog"
            className="border border-hairline px-3 py-1.5 text-small font-sans font-semibold text-text hover:border-accent hover:text-accent transition-colors duration-200 cursor-pointer"
          >
            Menu
          </button>

          <Button
            variant="solid"
            size="sm"
            onClick={onCommissionClick}
            className="hidden sm:inline-flex"
          >
            Commission a piece
          </Button>
        </div>
      </div>
    </motion.header>
  );
}
