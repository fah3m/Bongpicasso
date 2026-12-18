import { motion, useReducedMotion } from "framer-motion";

import { Placeholder } from "./Placeholder";
import { SplitMaskHeading } from "./SplitMaskHeading";

// Files in /public are served from the site root (no "/public" prefix)
const MAKER_PHOTO = "/img/pritam.webp";

const MAKER_INTRO =
  "I'm Pritam, and apparently, I have a habit of looking at plain jackets and thinking, “I could do something absolutely ridiculous with that.”";

const MAKER_BODY = [
  "What started as a passion for art and experimenting has turned into a little world of hand-painted jackets, desi influences, punk aesthetics and unapologetic creativity.",
  "No mass production, no copy-paste designs. Just original ideas, a paintbrush, and probably a little too much imagination.",
];

const MAKER_CLOSER = "Because life's too short to wear boring jackets!";

// Soft fade-up when scrolled into view
function Reveal({ children, delay = 0, className = "" }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function MadeByHand() {
  return (
    <section
      id="made-by-hand"
      aria-labelledby="made-by-hand-heading"
      className="bg-page py-16 md:py-28 border-b border-hairline"
    >
      <div className="mx-auto max-w-site px-5 md:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          {/* Left: the artist */}
          <Reveal className="lg:col-span-5">
            <div className="relative w-full max-w-sm mx-auto lg:mx-0">
              <div
                aria-hidden="true"
                className="absolute inset-0 translate-x-3 translate-y-3 border border-accent/60"
              />
              <div className="relative border border-hairline bg-page">
                <Placeholder
                  src={MAKER_PHOTO}
                  imgWidth={800}
                  imgHeight={1000}
                  alt="Portrait of Pritam, the artist behind BongPicasso"
                  caption="Photo of Pritam pending"
                  frameMode={false}
                />
              </div>
            </div>
          </Reveal>

          {/* Right: the story */}
          <div className="lg:col-span-7">
            <SplitMaskHeading
              as="h2"
              id="made-by-hand-heading"
              className="font-display text-section text-text mb-8"
            >
              Meet the maker
            </SplitMaskHeading>

            <Reveal delay={0.05}>
              <p className="font-sans text-xl md:text-2xl font-medium leading-snug text-text max-w-[42ch] mb-6">
                {MAKER_INTRO}
              </p>
            </Reveal>

            {MAKER_BODY.map((text, i) => (
              <Reveal key={text} delay={0.1 + i * 0.08}>
                <p className="font-sans text-base md:text-lg leading-relaxed text-text/80 max-w-[54ch] mb-4">
                  {text}
                </p>
              </Reveal>
            ))}

            <Reveal delay={0.3}>
              <div className="mt-8 flex items-center gap-4">
                <span aria-hidden="true" className="h-px w-10 bg-accent" />
                <p className="font-sans text-base md:text-lg font-semibold text-accent">
                  {MAKER_CLOSER}
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
