import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { motion } from "framer-motion";
import { allPieces } from "../data/products";
import { StuddedFrame } from "./StuddedFrame";
import { Placeholder } from "./Placeholder";

// Only pieces that have a real photo.
// To hide the duplicate Theyyam front shot, use:
// allPieces.filter((p) => p.image && p.id !== "placeholder-piece-14")
const showcase = allPieces.filter((p) => p.image).slice(0, 6);

const pad = (n) => String(n).padStart(2, "0");

// Card width comes from the screen height, so the frames grow to fill the
// viewport. 21rem = nav + header row + caption + footer row + padding.
// 0.82 is roughly the frame's width/height ratio. Adjust both if needed.
const CARD_WIDTH = "clamp(280px, calc((100svh - 21rem) * 0.82), 640px)";

// ---------- Personal touch (edit or delete) ----------
const GREETING_BN = " "; // "welcome"
const GREETING_EN = "Every jacket here is painted by hand";

const SAFFRON = "#E8962E";
const PETAL_RED = "#D9541E";

/* ====================== Floating flowers ====================== */

function Marigold({ className }) {
  return (
    <svg
      viewBox="-20 -20 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
      style={{ color: SAFFRON }}
    >
      {Array.from({ length: 12 }, (_, i) => (
        <ellipse
          key={`o${i}`}
          cx="0"
          cy="-12"
          rx="4.4"
          ry="7"
          transform={`rotate(${i * 30})`}
          fill="currentColor"
          fillOpacity="0.3"
          stroke="currentColor"
          strokeWidth="0.8"
        />
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <ellipse
          key={`i${i}`}
          cx="0"
          cy="-7"
          rx="3.2"
          ry="5"
          transform={`rotate(${i * 45 + 22})`}
          fill="currentColor"
          fillOpacity="0.5"
          stroke="currentColor"
          strokeWidth="0.7"
        />
      ))}
      <circle r="3.4" fill="currentColor" />
    </svg>
  );
}

// wrap = position (kept in the side margins / above the header row)
// y = float distance (px), rot = tilt (deg), dur = seconds per loop
const FLOWERS = [
  {
    id: "a",
    wrap: "left-[8%] top-[24%]",
    size: "w-[52px]",
    y: 14,
    rot: 10,
    dur: 7,
  },

  {
    id: "c",
    wrap: "left-[12%] top-[74%]",
    size: "w-[26px]",
    y: 8,
    rot: 14,
    dur: 5.5,
  },
  {
    id: "d",
    wrap: "right-[6%] top-[10%]",
    size: "w-[36px]",
    y: 10,
    rot: -10,
    dur: 6.5,
  },
];

// A few petals drifting down (deterministic, so no layout jump)
const PETALS = Array.from({ length: 9 }, (_, i) => ({
  left: `${((i * 43 + 11) % 90) + 4}%`,
  w: 6 + (i % 3) * 2,
  dur: 11 + (i % 4) * 2.5,
  delay: i * 1.3,
  drift: 18 + (i % 3) * 8,
  color: i % 3 === 0 ? PETAL_RED : SAFFRON,
}));

function FloatingFlowers({ ready, reduce }) {
  const show = reduce || ready;
  return (
    <>
      {/* Behind the cards, in the margins */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
      >
        {FLOWERS.map((f, i) => (
          <div key={f.id} className={`absolute hidden xl:block ${f.wrap}`}>
            <motion.div
              initial={reduce ? false : { opacity: 0, scale: 0.6 }}
              animate={
                show ? { opacity: 0.9, scale: 1 } : { opacity: 0, scale: 0.6 }
              }
              transition={{
                duration: 0.9,
                delay: 0.2 + i * 0.15,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              <motion.div
                animate={
                  reduce
                    ? undefined
                    : { y: [0, -f.y, 0], rotate: [0, f.rot, 0] }
                }
                transition={{
                  duration: f.dur,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                <Marigold className={f.size} />
              </motion.div>
            </motion.div>
          </div>
        ))}
      </div>

      {/* Petals over everything (tiny, never blocks clicks) */}
      {!reduce && ready && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20"
        >
          {PETALS.map((p, i) => (
            <motion.span
              key={i}
              className="absolute top-0 block"
              style={{ left: p.left }}
              initial={{ y: "-8vh", opacity: 0 }}
              animate={{ y: ["-8vh", "108vh"], opacity: [0, 0.7, 0.7, 0] }}
              transition={{
                y: {
                  duration: p.dur,
                  delay: p.delay,
                  repeat: Infinity,
                  ease: "linear",
                },
                opacity: {
                  duration: p.dur,
                  delay: p.delay,
                  repeat: Infinity,
                  ease: "linear",
                  times: [0, 0.1, 0.9, 1],
                },
              }}
            >
              <motion.span
                className="block"
                style={{
                  width: p.w,
                  height: p.w * 1.5,
                  background: p.color,
                  borderRadius: "70% 30% 70% 30%",
                }}
                animate={{ x: [-p.drift, p.drift], rotate: [-35, 35] }}
                transition={{
                  duration: 3 + (i % 3),
                  repeat: Infinity,
                  repeatType: "mirror",
                  ease: "easeInOut",
                }}
              />
            </motion.span>
          ))}
        </div>
      )}
    </>
  );
}

function Arrow({ direction, disabled, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={direction === "left" ? "Previous pieces" : "Next pieces"}
      className="h-10 w-10 grid place-items-center border border-hairline text-text hover:border-accent hover:text-accent disabled:opacity-30 disabled:pointer-events-none transition-colors duration-200"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
      >
        <path
          d={direction === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"}
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="square"
        />
      </svg>
    </button>
  );
}

export function Hero({ curtainDone, onAnchorClick }) {
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const anchorRef = useRef(null);

  // x = how far the track has moved left, in px (0 = first card at the start)
  const [x, setX] = useState(0);
  const xRef = useRef(0);
  const [dims, setDims] = useState({ max: 0, step: 1, inset: 20 });
  const dimsRef = useRef({ max: 0, step: 1 });
  const [dragging, setDragging] = useState(false);
  const drag = useRef({
    active: false,
    startX: 0,
    startOffset: 0,
    moved: false,
  });
  const [reduceMotion] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  const move = useCallback((value) => {
    const clamped = Math.min(dimsRef.current.max, Math.max(0, value));
    xRef.current = clamped;
    setX(clamped);
  }, []);

  const snap = useCallback(() => {
    const { step, max } = dimsRef.current;
    const current = xRef.current;
    const snapped = Math.round(current / step) * step;
    move(max - current < step * 0.3 ? max : snapped);
  }, [move]);

  const go = useCallback(
    (dir) => {
      const { step, max } = dimsRef.current;
      let target = (Math.round(xRef.current / step) + dir) * step;
      if (dir > 0 && max - target < step * 0.3) target = max;
      move(target);
    },
    [move],
  );

  // Measure card size, how far the track can travel, and where the logo starts
  const measure = useCallback(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (!viewport || !track) return;
    const first = track.querySelector("li");
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const step = first ? first.getBoundingClientRect().width + gap : 1;
    const inset = anchorRef.current
      ? anchorRef.current.getBoundingClientRect().left
      : 20;
    const max = Math.max(0, track.offsetWidth - viewport.clientWidth);

    dimsRef.current = { max, step };
    setDims((prev) =>
      prev.max === max && prev.step === step && prev.inset === inset
        ? prev
        : { max, step, inset },
    );
    if (xRef.current > max) move(max);
  }, [move]);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (viewportRef.current) ro.observe(viewportRef.current);
    if (trackRef.current) ro.observe(trackRef.current);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [measure]);

  // Sideways trackpad swipes / shift+wheel. Vertical wheel still scrolls the page.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      move(xRef.current + e.deltaX);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [move]);

  // Mouse drag and touch swipe
  const onPointerDown = (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag.current = {
      active: true,
      startX: e.clientX,
      startOffset: xRef.current,
      moved: false,
    };
  };

  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d.active) return;
    const dx = e.clientX - d.startX;
    if (!d.moved && Math.abs(dx) > 5) {
      d.moved = true;
      setDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    if (d.moved) move(d.startOffset - dx);
  };

  const endDrag = () => {
    const d = drag.current;
    if (!d.active) return;
    d.active = false;
    if (d.moved) {
      setDragging(false);
      snap();
    }
  };

  // A drag shouldn't count as a click on a product link
  const onClickCapture = (e) => {
    if (drag.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      drag.current.moved = false;
    }
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    }
  };

  const progress = dims.max > 0 ? Math.min(1, x / dims.max) : 1;
  const current = Math.min(
    showcase.length,
    Math.round(progress * (showcase.length - 1)) + 1,
  );

  return (
    <section
      id="top"
      aria-labelledby="hero-heading"
      className="relative isolate overflow-hidden min-h-screen flex flex-col justify-center bg-page pt-28 pb-10 md:pt-32"
    >
      <FloatingFlowers ready={curtainDone} reduce={reduceMotion} />

      {/* Hidden from view, kept for screen readers and SEO */}
      <h1 id="hero-heading" className="sr-only">
        Old patterns. Loud pieces.
      </h1>

      {/* Header row (also used to measure where the site container starts) */}
      <div className="relative z-10 mx-auto w-full max-w-site px-5 md:px-10">
        <div
          ref={anchorRef}
          className="flex items-center justify-between gap-4 border-b border-hairline pb-3"
        >
          <a
            href="#pieces"
            onClick={(e) => onAnchorClick(e, "#pieces")}
            className="font-sans text-small text-muted hover:text-accent transition-colors duration-200"
          >
            Shop all pieces →
          </a>

          {/* Personal welcome */}
          <p className="hidden md:flex items-center gap-3 font-sans text-small text-muted">
            <span lang="bn" className="font-display text-accent">
              {GREETING_BN}
            </span>
            <span aria-hidden="true" className="h-px w-6 bg-accent/60" />
            <span>{GREETING_EN}</span>
          </p>

          <div className="flex gap-2">
            <Arrow direction="left" disabled={x <= 4} onClick={() => go(-1)} />
            <Arrow
              direction="right"
              disabled={x >= dims.max - 4}
              onClick={() => go(1)}
            />
          </div>
        </div>
      </div>

      {/* Full-bleed rail */}
      <div
        ref={viewportRef}
        role="region"
        aria-roledescription="carousel"
        aria-label="Featured pieces"
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={onClickCapture}
        onDragStart={(e) => e.preventDefault()}
        style={{ touchAction: "pan-y" }}
        className={`relative z-10 overflow-hidden select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
          dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        <ul
          ref={trackRef}
          style={{
            "--card-w": CARD_WIDTH,
            paddingLeft: dims.inset,
            paddingRight: 40,
            transform: `translate3d(${-x}px, 0, 0)`,
            transition:
              dragging || reduceMotion
                ? "none"
                : "transform 500ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className="flex w-max gap-6 lg:gap-8 pt-10 pb-4"
        >
          {showcase.map((piece, i) => (
            <li
              key={piece.id}
              className="shrink-0 w-[78vw] sm:w-[46vw] lg:w-[var(--card-w)]"
            >
              <a
                href="#pieces"
                onClick={(e) => onAnchorClick(e, "#pieces")}
                className="group block"
              >
                <div className="relative transition-transform duration-500 ease-out group-hover:-translate-y-2 motion-reduce:transition-none motion-reduce:transform-none">
                  {/* Outlined index numeral overlapping the frame corner */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-9 -left-1 z-10 font-display text-[4.5rem] leading-none text-accent"
                  >
                    <span className="[-webkit-text-fill-color:transparent] [-webkit-text-stroke:1px_currentColor]">
                      {pad(i + 1)}
                    </span>
                  </span>

                  <StuddedFrame size="lg" immediate ready={curtainDone}>
                    <Placeholder
                      src={piece.image}
                      alt={piece.alt}
                      imgWidth={piece.imgWidth}
                      imgHeight={piece.imgHeight}
                      objectPosition="object-top"
                      caption={`${piece.name} — photograph pending`}
                      priority={i === 0}
                      spiralSize={54}
                    />
                  </StuddedFrame>
                </div>

                <div className="mt-5 flex items-baseline justify-between gap-4">
                  <span className="font-display text-[1.25rem] leading-tight text-text group-hover:text-accent transition-colors duration-200">
                    {piece.name}
                  </span>
                  <span className="font-sans text-small text-muted whitespace-nowrap">
                    {piece.price}
                  </span>
                </div>
              </a>
            </li>
          ))}
        </ul>
      </div>

      {/* Footer row: counter + progress */}
      <div className="relative z-10 mx-auto w-full max-w-site px-5 md:px-10 mt-4">
        <div className="flex items-center gap-6">
          <span className="font-display text-small tabular-nums text-text">
            {pad(current)} / {pad(showcase.length)}
          </span>
          <div className="relative h-[2px] flex-1 bg-hairline overflow-hidden">
            <div
              className="absolute inset-0 bg-accent origin-left"
              style={{
                transform: `scaleX(${Math.max(progress, 0.08)})`,
                transition: dragging ? "none" : "transform 300ms ease-out",
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
