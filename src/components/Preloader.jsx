import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import gsap from "gsap";

const BRAND = "BongPicasso";
const SUB = "STUDIOS";
const TAGLINE = "Hand-painted. Handcrafted.";

// 1 = ~4.8s total. Lower = longer (0.8 -> ~6s). Higher = shorter.
const SPEED = 1;
const NATURAL_DURATION = 4.8;

const PETAL_OUT = "M0 0 C-9 -10 -9 -26 0 -36 C9 -26 9 -10 0 0";
const PETAL_IN = "M0 0 C-5 -6 -5 -15 0 -22 C5 -15 5 -6 0 0";
const CORNER_A =
  "M3 3 H22 C30 3 33 9 32 15 C31 21 24 22 22 18 C20 14 25 12 27 15";
const CORNER_B =
  "M3 3 V22 C3 30 9 33 15 32 C21 31 22 24 18 22 C14 20 12 25 15 27";

const OUT_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30);
const IN_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30 + 15);

const useIsoLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function Preloader({ onDone }) {
  const reduced = useMemo(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      return false;
    }
  }, []);

  const [visible, setVisible] = useState(true);
  const [count, setCount] = useState(0);

  const rootRef = useRef(null);
  const mandalaRef = useRef(null);
  const innerRef = useRef(null);
  const dotsRef = useRef(null);
  const glowRef = useRef(null);
  const leftDoorRef = useRef(null);
  const rightDoorRef = useRef(null);
  const seamRef = useRef(null);
  const barRef = useRef(null);
  const doneRef = useRef(false);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    document.body.style.overflow = "";
    setVisible(false);
    if (onDoneRef.current) onDoneRef.current();
  }, []);

  useIsoLayoutEffect(() => {
    if (!visible) return undefined;

    document.body.style.overflow = "hidden";

    // Reduced motion: static hold, no animation.
    if (reduced) {
      const t = window.setTimeout(finish, 2000);
      return () => {
        window.clearTimeout(t);
        document.body.style.overflow = "";
      };
    }

    if (!rootRef.current) {
      finish();
      return undefined;
    }

    const ctx = gsap.context(() => {
      const q = gsap.utils.toArray;
      const draws = q(".pl-draw");
      const rings = q(".pl-ring");
      const petalsOut = q(".pl-petal-out");
      const petalsIn = q(".pl-petal-in");
      const cornerPaths = q(".pl-corner-path");
      const corners = q(".pl-corner");
      const hLines = q(".pl-hline");
      const vLines = q(".pl-vline");
      const chars = q(".pl-char");
      const frame = [...hLines, ...vLines, ...corners];
      const allPetals = [...petalsOut, ...petalsIn];
      const counter = { val: 0 };

      // Initial states (set before first paint)
      gsap.set(draws, { strokeDasharray: 1, strokeDashoffset: 1 });
      gsap.set(allPetals, { fillOpacity: 0 });
      gsap.set(mandalaRef.current, {
        rotate: -70,
        scale: 0.8,
        transformOrigin: "50% 50%",
      });
      gsap.set(innerRef.current, { rotate: 60, svgOrigin: "0 0" });
      gsap.set(dotsRef.current, { opacity: 0, rotate: 0, svgOrigin: "0 0" });
      gsap.set(".pl-core", { scale: 0, svgOrigin: "0 0" });
      gsap.set(glowRef.current, { scale: 0.4, opacity: 0 });
      gsap.set(corners, { scale: 0.5, opacity: 0 });
      gsap.set(hLines, { scaleX: 0 });
      gsap.set(vLines, { scaleY: 0 });
      gsap.set(chars, { yPercent: 115 });
      gsap.set(".pl-studios", { opacity: 0, letterSpacing: "0.9em" });
      gsap.set(".pl-tag", { opacity: 0, y: 8 });
      gsap.set(".pl-meta", { opacity: 0 });
      gsap.set(barRef.current, { scaleX: 0 });
      gsap.set(seamRef.current, { scaleY: 0, opacity: 1 });
      gsap.set([leftDoorRef.current, rightDoorRef.current], { xPercent: 0 });

      const tl = gsap.timeline({ onComplete: finish });

      // ---------- 0.0 -> 2.4s : build ----------
      // frame
      tl.to(hLines, { scaleX: 1, duration: 1.2, ease: "power3.inOut" }, 0)
        .to(vLines, { scaleY: 1, duration: 1.2, ease: "power3.inOut" }, 0)
        .to(
          corners,
          {
            scale: 1,
            opacity: 1,
            duration: 0.8,
            ease: "back.out(1.7)",
            stagger: 0.12,
          },
          0.2,
        )
        .to(
          cornerPaths,
          {
            strokeDashoffset: 0,
            duration: 1.0,
            ease: "power2.out",
            stagger: 0.06,
          },
          0.25,
        )
        // glow + mandala unwind
        .to(
          glowRef.current,
          { scale: 1, opacity: 1, duration: 2.0, ease: "power2.out" },
          0,
        )
        .to(
          mandalaRef.current,
          { rotate: 0, scale: 1, duration: 2.4, ease: "power3.out" },
          0,
        )
        .to(
          innerRef.current,
          { rotate: 0, svgOrigin: "0 0", duration: 2.4, ease: "power3.out" },
          0,
        )
        // alpona dot ring
        .to(
          dotsRef.current,
          {
            opacity: 1,
            rotate: -60,
            svgOrigin: "0 0",
            duration: 2.4,
            ease: "power2.out",
          },
          0.1,
        )
        // rings, then outer petals, then inner petals
        .to(
          rings,
          {
            strokeDashoffset: 0,
            duration: 1.4,
            ease: "power2.inOut",
            stagger: 0.15,
          },
          0.1,
        )
        .to(
          petalsOut,
          {
            strokeDashoffset: 0,
            duration: 1.0,
            ease: "power2.out",
            stagger: 0.06,
          },
          0.25,
        )
        .to(
          petalsIn,
          {
            strokeDashoffset: 0,
            duration: 0.8,
            ease: "power2.out",
            stagger: 0.05,
          },
          0.7,
        )
        .to(
          allPetals,
          { fillOpacity: 0.14, duration: 0.8, ease: "power1.out" },
          1.4,
        )
        .to(
          ".pl-core",
          { scale: 1, svgOrigin: "0 0", duration: 0.7, ease: "back.out(2.4)" },
          1.5,
        )
        // brand name, letter by letter
        .to(
          chars,
          { yPercent: 0, duration: 0.9, ease: "power4.out", stagger: 0.06 },
          0.8,
        )
        .to(
          ".pl-studios",
          {
            opacity: 1,
            letterSpacing: "0.45em",
            duration: 1.4,
            ease: "power3.out",
          },
          1.3,
        )
        .to(
          ".pl-tag",
          { opacity: 1, y: 0, duration: 0.7, ease: "power2.out" },
          2.0,
        )
        // counter + bar
        .to(".pl-meta", { opacity: 1, duration: 0.4 }, 0.4)
        .to(
          counter,
          {
            val: 100,
            duration: 2.2,
            ease: "power2.inOut",
            onUpdate: () => setCount(Math.round(counter.val)),
          },
          0.2,
        )
        .to(
          barRef.current,
          { scaleX: 1, duration: 2.2, ease: "power2.inOut" },
          0.2,
        )

        // ---------- 2.4 -> 3.5s : hold, mandala breathes ----------
        .to(
          mandalaRef.current,
          { rotate: 14, duration: 1.2, ease: "sine.inOut" },
          2.3,
        )
        .to(
          glowRef.current,
          {
            scale: 1.12,
            duration: 0.6,
            ease: "sine.inOut",
            yoyo: true,
            repeat: 1,
          },
          2.3,
        )
        .to(
          seamRef.current,
          { scaleY: 1, duration: 0.4, ease: "power3.out" },
          3.1,
        )

        // ---------- 3.5 -> 3.95s : content exits ----------
        .to(
          chars,
          { yPercent: -115, duration: 0.4, ease: "power3.in", stagger: 0.02 },
          3.5,
        )
        .to(
          [".pl-studios", ".pl-tag"],
          { opacity: 0, y: -8, duration: 0.35, ease: "power2.in" },
          3.5,
        )
        .to(".pl-meta", { opacity: 0, duration: 0.3 }, 3.5)
        .to(
          mandalaRef.current,
          { scale: 1.35, opacity: 0, duration: 0.5, ease: "power2.in" },
          3.5,
        )
        .to(glowRef.current, { opacity: 0, duration: 0.5 }, 3.5)
        .to(frame, { opacity: 0, duration: 0.4, ease: "power1.in" }, 3.55)

        // ---------- 3.8 -> 4.8s : temple doors open ----------
        .to(
          leftDoorRef.current,
          { xPercent: -100, duration: 1.0, ease: "power4.inOut" },
          3.8,
        )
        .to(
          rightDoorRef.current,
          { xPercent: 100, duration: 1.0, ease: "power4.inOut" },
          3.8,
        )
        .to(
          seamRef.current,
          { opacity: 0, duration: 0.4, ease: "power1.out" },
          3.8,
        );

      tl.timeScale(SPEED);
    }, rootRef);

    // Hard fallback in case something stalls
    const safety = window.setTimeout(
      finish,
      (NATURAL_DURATION / SPEED + 2) * 1000,
    );

    return () => {
      window.clearTimeout(safety);
      ctx.revert();
      document.body.style.overflow = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!visible) return null;

  return (
    <div
      ref={rootRef}
      role="dialog"
      aria-label="Loading BongPicasso Studios"
      aria-busy="true"
      className="fixed inset-0 z-[70] pointer-events-auto overflow-hidden"
    >
      {/* Temple doors */}
      <div
        ref={leftDoorRef}
        className="absolute top-0 bottom-0 left-0 w-1/2 bg-page will-change-transform"
      />
      <div
        ref={rightDoorRef}
        className="absolute top-0 bottom-0 right-0 w-1/2 bg-page will-change-transform"
      />

      {/* Seam */}
      <div
        ref={seamRef}
        className="absolute top-0 bottom-0 left-1/2 w-px -translate-x-1/2 bg-accent origin-top"
      />

      {/* Frame */}
      <div className="absolute inset-0 pointer-events-none text-accent">
        <div className="pl-hline absolute top-4 left-4 right-4 h-px bg-accent/50 origin-center" />
        <div className="pl-hline absolute bottom-4 left-4 right-4 h-px bg-accent/50 origin-center" />
        <div className="pl-vline absolute left-4 top-4 bottom-4 w-px bg-accent/50 origin-center" />
        <div className="pl-vline absolute right-4 top-4 bottom-4 w-px bg-accent/50 origin-center" />

        {[
          "top-4 left-4",
          "top-4 right-4 rotate-90",
          "bottom-4 right-4 rotate-180",
          "bottom-4 left-4 -rotate-90",
        ].map((pos) => (
          <div key={pos} className={`absolute ${pos}`}>
            <svg
              className="pl-corner w-9 h-9 sm:w-12 sm:h-12"
              viewBox="0 0 36 36"
              fill="none"
              aria-hidden="true"
            >
              <path
                className="pl-draw pl-corner-path"
                pathLength="1"
                d={CORNER_A}
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <path
                className="pl-draw pl-corner-path"
                pathLength="1"
                d={CORNER_B}
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <circle cx="8.5" cy="8.5" r="1.4" fill="currentColor" />
            </svg>
          </div>
        ))}
      </div>

      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 pointer-events-none">
        {/* Mandala */}
        <div className="relative flex items-center justify-center">
          <div
            ref={glowRef}
            className="absolute w-64 h-64 sm:w-80 sm:h-80 rounded-full bg-accent/10 blur-3xl"
          />
          <svg
            ref={mandalaRef}
            viewBox="-50 -50 100 100"
            fill="none"
            aria-hidden="true"
            className="relative w-44 h-44 sm:w-56 sm:h-56 text-line"
          >
            {/* alpona dot ring */}
            <circle
              ref={dotsRef}
              r="47"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeDasharray="0.01 3.6"
              className="text-accent"
            />

            {/* rings */}
            <circle
              className="pl-draw pl-ring"
              pathLength="1"
              r="41"
              stroke="currentColor"
              strokeWidth="0.6"
            />
            <circle
              className="pl-draw pl-ring text-accent"
              pathLength="1"
              r="38.5"
              stroke="currentColor"
              strokeWidth="0.4"
            />

            {/* outer lotus */}
            <g>
              {OUT_ANGLES.map((a) => (
                <path
                  key={a}
                  className="pl-draw pl-petal-out"
                  pathLength="1"
                  d={PETAL_OUT}
                  transform={`rotate(${a})`}
                  stroke="currentColor"
                  strokeWidth="0.9"
                  strokeLinejoin="round"
                  fill="currentColor"
                />
              ))}
            </g>

            {/* inner lotus, counter-rotates in */}
            <g ref={innerRef} className="text-accent">
              {IN_ANGLES.map((a) => (
                <path
                  key={a}
                  className="pl-draw pl-petal-in"
                  pathLength="1"
                  d={PETAL_IN}
                  transform={`rotate(${a})`}
                  stroke="currentColor"
                  strokeWidth="0.8"
                  strokeLinejoin="round"
                  fill="currentColor"
                />
              ))}
            </g>

            {/* core */}
            <g className="pl-core text-accent">
              <circle
                className="pl-draw pl-ring"
                pathLength="1"
                r="7"
                stroke="currentColor"
                strokeWidth="0.8"
              />
              <circle r="2.2" fill="currentColor" />
            </g>
          </svg>
        </div>

        {/* Brand */}
        <div className="flex flex-col items-center gap-2">
          <h1
            className="font-display text-card text-text flex"
            aria-label={BRAND}
          >
            {Array.from(BRAND).map((ch, i) => (
              <span
                key={i}
                aria-hidden="true"
                className="inline-block overflow-hidden leading-[1.2] pb-[0.12em] -mb-[0.12em]"
              >
                <span className="pl-char inline-block will-change-transform">
                  {ch}
                </span>
              </span>
            ))}
          </h1>
          <span className="pl-studios font-sans text-small text-muted uppercase pl-[0.45em]">
            {SUB}
          </span>
          <span className="pl-tag font-sans text-small text-muted/80 italic mt-1">
            {TAGLINE}
          </span>
        </div>

        {/* Counter + bar */}
        <div className="pl-meta flex flex-col items-center gap-3 mt-2">
          <span className="font-sans text-small text-muted tabular-nums tracking-widest">
            {String(count).padStart(3, "0")}
          </span>
          <div className="w-40 h-px bg-line/30 overflow-hidden">
            <div ref={barRef} className="h-full w-full bg-accent origin-left" />
          </div>
        </div>
      </div>
    </div>
  );
}
