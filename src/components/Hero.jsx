import { useEffect, useRef, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { heroProduct } from "../data/products";
import { EASE_ENTRANCE, EASE_WIPE } from "../motionTokens";
import { StuddedFrame } from "./StuddedFrame";
import { Placeholder } from "./Placeholder";
import { SplitMaskHeading } from "./SplitMaskHeading";
import { TextRollLink } from "./TextRollLink";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const ROTATING_QUESTIONS = [
  "Who wears it?",
  "What is it made of?",
  "How long did it take?",
];

export function Hero({ curtainDone, onAnchorClick }) {
  const heroRef = useRef(null);
  const innerStageRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  const [qIndex, setQIndex] = useState(0);
  const [tabHidden, setTabHidden] = useState(() =>
    typeof document !== "undefined" ? document.hidden : false,
  );
  const [activeHotspot, setActiveHotspot] = useState(null);
  const [activeViewId, setActiveViewId] = useState("back");

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["start start", "end start"],
  });

  // 8-12% vertical range inside fixed frame
  const imageY = useTransform(scrollYProgress, [0, 1], ["-5%", "7%"]);

  // Track visibility so rotating question & scroll cue pause when tab is hidden
  useEffect(() => {
    const onVisibility = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Rotate blunt questions every 3.5s
  useEffect(() => {
    if (shouldReduceMotion || tabHidden) return undefined;
    const id = window.setInterval(() => {
      setQIndex((prev) => (prev + 1) % ROTATING_QUESTIONS.length);
    }, 3500);
    return () => window.clearInterval(id);
  }, [shouldReduceMotion, tabHidden]);

  // Escape closes any active hotspot note
  useEffect(() => {
    if (!activeHotspot) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setActiveHotspot(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeHotspot]);

  // Desktop hero-to-next scale-down & dim overlap transition
  useGSAP(
    () => {
      const stageEl = innerStageRef.current;
      const sectionEl = heroRef.current;
      if (!stageEl || !sectionEl) return undefined;

      const mm = gsap.matchMedia();
      mm.add(
        "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
        () => {
          const tween = gsap.to(stageEl, {
            scale: 0.95,
            opacity: 0.5,
            ease: "none",
            scrollTrigger: {
              trigger: sectionEl,
              start: "top top",
              end: "bottom top",
              scrub: true,
            },
          });
          return () => tween.kill();
        },
      );

      return () => mm.revert();
    },
    { scope: heroRef },
  );

  const onBack = activeViewId === "back";
  const activeNote = heroProduct.hotspots.find((h) => h.id === activeHotspot);
  const currentView =
    heroProduct.views.find((v) => v.id === activeViewId) ||
    heroProduct.views[0];

  const toggleHotspot = (id) =>
    setActiveHotspot((prev) => (prev === id ? null : id));

  return (
    <section
      id="top"
      ref={heroRef}
      aria-labelledby="hero-heading"
      className="relative min-h-screen pt-28 pb-16 md:pt-32 md:pb-24 flex items-center bg-page"
    >
      <div
        ref={innerStageRef}
        className="mx-auto max-w-site w-full px-5 md:px-10 will-change-transform"
      >
        {/* Top bar: bracketed marker + square tag link */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 md:mb-8 border-b border-hairline">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-sans text-small text-muted">[A]</span>
            <a
              href="#pieces"
              onClick={(e) => onAnchorClick(e, "#pieces")}
              className="border border-line px-2.5 py-0.5 font-sans text-small text-text hover:bg-accent hover:text-on-accent hover:border-accent transition-colors duration-200"
            >
              New piece, Theyyam jacket (2026)
            </a>
          </div>
          <span className="font-sans text-small text-muted">
            {heroProduct.price} · {heroProduct.tag}
          </span>
        </div>

        {/* Monumental wordmark: the jacket plate below tucks over its descenders */}
        <SplitMaskHeading
          as="h1"
          id="hero-heading"
          immediate
          ready={curtainDone}
          delay={0.05}
          className="relative z-0 font-display text-text text-[clamp(4rem,11.5vw,11rem)] leading-[1.08] tracking-normal mb-8 lg:mb-0"
        >
          <span className="inline-block whitespace-nowrap">
            Theyyam
            <sup className="font-sans text-[0.18em] text-muted align-super ml-2">
              [01]
            </sup>
          </span>
        </SplitMaskHeading>

        {/* Plate: statement (bottom-left) / jacket (centre) / stud key (top-right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-8 xl:gap-x-12 gap-y-12 items-start">
          {/* Left: rotating question, statement, material, actions. Anchored to the plate's bottom edge */}
          <div className="lg:col-span-4 flex flex-col items-start lg:self-end">
            <div
              aria-live="polite"
              className="h-7 overflow-hidden mb-4 font-sans text-small text-muted"
            >
              {shouldReduceMotion ? (
                <span>{ROTATING_QUESTIONS[0]}</span>
              ) : (
                <motion.span
                  key={qIndex}
                  initial={{ y: "105%" }}
                  animate={{ y: "0%" }}
                  transition={{ duration: 0.38, ease: EASE_WIPE }}
                  className="block will-change-transform"
                >
                  {ROTATING_QUESTIONS[qIndex]}
                </motion.span>
              )}
            </div>

            <SplitMaskHeading
              as="h2"
              immediate
              ready={curtainDone}
              delay={0.25}
              className="font-display text-text text-[clamp(1.6rem,2.3vw,2.2rem)] leading-[1.15] mb-6"
            >
              pigment on buffalo hide
            </SplitMaskHeading>

            <div className="w-full max-w-[36ch] border-t border-hairline pt-5 mb-8">
              <p className="font-sans text-body text-text leading-relaxed mb-3">
                {heroProduct.material}
              </p>
              <p className="font-sans text-small text-muted leading-relaxed">
                {heroProduct.craftNote}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
              <TextRollLink
                href="#pieces"
                onClick={(e) => onAnchorClick(e, "#pieces")}
                className="font-sans font-semibold text-small text-text border-b border-line pb-0.5"
              >
                Inspect pieces →
              </TextRollLink>

              <button
                type="button"
                onClick={(e) => onAnchorClick(e, "#marquee")}
                aria-label="Scroll to next section"
                className="inline-flex items-center gap-2 font-sans text-small text-muted hover:text-accent transition-colors duration-200 cursor-pointer"
              >
                <motion.span
                  aria-hidden="true"
                  animate={
                    shouldReduceMotion || tabHidden
                      ? { y: 0 }
                      : { y: [0, 5, 0] }
                  }
                  transition={{
                    duration: 1.4,
                    repeat: Infinity,
                    ease: EASE_ENTRANCE,
                  }}
                  className="inline-block will-change-transform"
                >
                  ↓↓
                </motion.span>
                <span>Scroll</span>
              </button>
            </div>
          </div>

          {/* Centre: studded jacket frame, layered over the wordmark's descenders */}
          <div className="lg:col-span-5 relative z-10 w-full max-w-[420px] mx-auto lg:justify-self-center lg:-mt-[2.8vw]">
            <StuddedFrame size="lg" immediate ready={curtainDone}>
              <Placeholder
                src={currentView.src}
                alt={currentView.alt}
                imgWidth={currentView.width}
                imgHeight={currentView.height}
                objectPosition="object-top"
                caption="Theyyam painted leather jacket — photograph pending"
                priority
                spiralSize={54}
                parallaxStyle={
                  shouldReduceMotion
                    ? undefined
                    : { y: imageY, scale: currentView.src ? 1.08 : 1 }
                }
              />

              {/* Focusable hotspot studs on the default back view */}
              {onBack && (
                <div
                  aria-label="Material hotspots on jacket"
                  className="absolute inset-0 pointer-events-none"
                >
                  {heroProduct.hotspots.map((spot, idx) => {
                    const isOpen = activeHotspot === spot.id;
                    return (
                      <button
                        key={spot.id}
                        type="button"
                        style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                        aria-expanded={isOpen}
                        aria-controls={`hotspot-note-${spot.id}`}
                        aria-label={`${spot.label}: inspect material note`}
                        onClick={() => toggleHotspot(spot.id)}
                        onMouseEnter={() => setActiveHotspot(spot.id)}
                        onFocus={() => setActiveHotspot(spot.id)}
                        className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center border cursor-pointer transition-colors duration-150 ${
                          isOpen
                            ? "bg-accent text-on-accent border-accent"
                            : "bg-page text-text border-line hover:border-accent"
                        }`}
                      >
                        <span className="font-sans text-[11px] font-semibold leading-none">
                          {idx + 1}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </StuddedFrame>

            {/* Angle switcher: four equal squares under the plate */}
            <div
              role="group"
              aria-label="Theyyam jacket views"
              className="mt-4 grid grid-cols-4 gap-2"
            >
              {heroProduct.views.map((view) => {
                const selected = view.id === activeViewId;
                return (
                  <button
                    key={view.id}
                    type="button"
                    onClick={() => {
                      setActiveViewId(view.id);
                      if (view.id !== "back") setActiveHotspot(null);
                    }}
                    aria-pressed={selected}
                    className={`px-2 py-1 text-center font-sans text-small border transition-colors duration-150 cursor-pointer ${
                      selected
                        ? "bg-accent text-on-accent border-accent font-semibold"
                        : "bg-transparent text-muted border-hairline hover:text-text hover:border-line"
                    }`}
                  >
                    {view.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: stud key. Always visible, mirrors the numbered studs on the jacket */}
          <div className="lg:col-span-3 w-full max-w-[420px] mx-auto lg:mx-0 lg:max-w-none lg:self-start lg:pt-10">
            <ul aria-label="Stud key" className="border-b border-hairline">
              {heroProduct.hotspots.map((spot, idx) => {
                const isOpen = activeHotspot === spot.id;
                return (
                  <li key={spot.id} className="border-t border-hairline">
                    <button
                      type="button"
                      disabled={!onBack}
                      aria-expanded={isOpen}
                      aria-controls={`hotspot-note-${spot.id}`}
                      onClick={() => toggleHotspot(spot.id)}
                      onMouseEnter={() => setActiveHotspot(spot.id)}
                      onFocus={() => setActiveHotspot(spot.id)}
                      className={`w-full flex items-center gap-3 py-3 text-left cursor-pointer transition-colors duration-150 disabled:cursor-default disabled:opacity-50 ${
                        isOpen ? "text-text" : "text-muted hover:text-text"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`w-7 h-7 shrink-0 flex items-center justify-center border font-sans text-[11px] font-semibold leading-none transition-colors duration-150 ${
                          isOpen
                            ? "bg-accent text-on-accent border-accent"
                            : "border-line"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <span className="font-sans text-small">{spot.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>

            {/* Note panel: reserved height so nothing jumps while hovering */}
            <div
              id={activeNote ? `hotspot-note-${activeNote.id}` : undefined}
              role="status"
              aria-live="polite"
              className="mt-5 min-h-[7rem]"
            >
              {activeNote ? (
                <>
                  <p className="font-sans text-small font-semibold text-text mb-1">
                    {activeNote.label}
                  </p>
                  <p className="font-sans text-small text-muted leading-relaxed">
                    {activeNote.note}
                  </p>
                </>
              ) : (
                <p className="font-sans text-small text-muted leading-relaxed">
                  {onBack
                    ? "Select a stud on the jacket, or a row above, to read the material note."
                    : "Stud notes are mapped on the back view."}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
