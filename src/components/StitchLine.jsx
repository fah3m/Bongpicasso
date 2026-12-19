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

          const scrubTween = gsap.to(pathEl, {
            strokeDashoffset: 0,
            ease: "none",
            scrollTrigger: {
              trigger: document.documentElement,
              start: "top top",
              end: "bottom bottom",
              scrub: true,
            },
          });

          const sectionTriggers = SECTION_IDS.map((id, idx) => {
            const target = document.getElementById(id);
            if (!target) return null;
            return ScrollTrigger.create({
              trigger: target,
              start: "top 55%",
              onEnter: () => setActiveIndex((prev) => Math.max(prev, idx)),
              onLeaveBack: () =>
                setActiveIndex((prev) => Math.min(prev, Math.max(0, idx - 1))),
            });
          }).filter(Boolean);

          return () => {
            scrubTween.kill();
            sectionTriggers.forEach((t) => t.kill());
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
