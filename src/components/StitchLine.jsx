import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const SECTION_IDS = [
  "hero",
  "marquee",
  "made-by-hand",
  "process",
  "pieces",
  "notes",
  "credentials",
  "commission",
  "stay-in-loop",
];

/**
 * Signature left-margin dashed stitch line (desktop only).
 * Scrubs SVG stroke-dashoffset with scroll and stamps stud markers at each section passed.
 * Pauses when document is hidden or reduced-motion is enabled.
 *
 * Section lookup happens on every scroll / refresh (not once at mount) because
 * most sections are lazy-loaded and do not exist yet when this component mounts.
 */
export function StitchLine({ disabled = false }) {
  const lineRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (disabled) return undefined;

    const handleVisibility = () => {
      if (!document.hidden) {
        ScrollTrigger.refresh();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, [disabled]);

  useGSAP(
    () => {
      if (disabled) return undefined;
      const pathEl = lineRef.current;
      if (!pathEl) return undefined;

      const mm = gsap.matchMedia();

      mm.add(
        "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
        () => {
          const len = 1000;
          gsap.set(pathEl, {
            strokeDasharray: "6 7",
            strokeDashoffset: len,
          });

          // Highest section whose top has crossed 55% of the viewport.
          // Re-queries the DOM each time so lazy sections are picked up
          // as soon as they mount.
          // Falls back to the nth direct child of <main> when a section has no
          // matching id. Only used once all sections have loaded (child count
          // matches), so the Suspense fallback div can't throw it off.
          const updateActive = () => {
            const line = window.innerHeight * 0.55;
            const main = document.getElementById("main-content");
            const kids = main ? Array.from(main.children) : [];
            const useKids = kids.length === SECTION_IDS.length;
            let next = 0;
            for (let i = 0; i < SECTION_IDS.length; i += 1) {
              const el =
                document.getElementById(SECTION_IDS[i]) ||
                (useKids ? kids[i] : null);
              if (el && el.getBoundingClientRect().top <= line) next = i;
            }
            setActiveIndex((prev) => (prev === next ? prev : next));
          };

          const scrubTween = gsap.to(pathEl, {
            strokeDashoffset: 0,
            ease: "none",
            scrollTrigger: {
              trigger: document.documentElement,
              start: "top top",
              end: "bottom bottom",
              scrub: true,
              onUpdate: updateActive,
            },
          });

          ScrollTrigger.addEventListener("refresh", updateActive);
          window.addEventListener("scroll", updateActive, { passive: true });
          updateActive();

          // Lazy sections, images and fonts change the page height after
          // mount. Re-measure whenever that happens so the scrub range and
          // trigger positions never go stale.
          let refreshTimer = 0;
          const resizeObserver =
            typeof ResizeObserver === "function"
              ? new ResizeObserver(() => {
                  window.clearTimeout(refreshTimer);
                  refreshTimer = window.setTimeout(
                    () => ScrollTrigger.refresh(),
                    120,
                  );
                })
              : null;
          if (resizeObserver) resizeObserver.observe(document.body);

          return () => {
            window.clearTimeout(refreshTimer);
            if (resizeObserver) resizeObserver.disconnect();
            window.removeEventListener("scroll", updateActive);
            ScrollTrigger.removeEventListener("refresh", updateActive);
            scrubTween.kill();
          };
        },
      );

      return () => mm.revert();
    },
    { dependencies: [disabled] },
  );

  if (disabled) return null;

  return (
    <aside
      aria-hidden="true"
      className="hidden lg:flex fixed left-3 xl:left-5 top-16 bottom-10 w-5 flex-col items-center justify-between pointer-events-none z-30"
    >
      <svg
        viewBox="0 0 8 1000"
        preserveAspectRatio="none"
        className="w-2 h-full text-line opacity-65"
      >
        <line
          ref={lineRef}
          x1="4"
          y1="0"
          x2="4"
          y2="1000"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      </svg>

      {/* Stud markers that stamp in as scroll passes each section */}
      <div className="absolute inset-0 flex flex-col justify-between items-center py-2">
        {SECTION_IDS.map((id, idx) => {
          const stamped = idx <= activeIndex;
          return (
            <span
              key={id}
              style={{
                transform: stamped ? "scale(1)" : "scale(1.55)",
                opacity: stamped ? 1 : 0.25,
                transition:
                  "transform 180ms cubic-bezier(0.76, 0, 0.24, 1), opacity 180ms cubic-bezier(0.76, 0, 0.24, 1)",
              }}
              className="block w-2 h-2 will-change-transform"
            >
              <svg
                viewBox="0 0 10 10"
                className="block w-full h-full text-stud"
              >
                <circle cx="5" cy="5" r="4.5" fill="currentColor" />
              </svg>
            </span>
          );
        })}
      </div>
    </aside>
  );
}
