import { motion, useReducedMotion } from "motion/react";
import { workshopNotes } from "../data/products";
import { EASE_ENTRANCE, EASE_WIPE } from "../motionTokens";
import { Placeholder } from "./Placeholder";
import { SplitMaskHeading } from "./SplitMaskHeading";

export default function NotesSection() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section
      id="notes"
      aria-labelledby="notes-heading"
      className="relative z-10 bg-page py-16 md:py-28 border-b border-hairline"
    >
      <div className="mx-auto max-w-site px-5 md:px-10">
        <div className="mb-10 md:mb-12">
          <span className="block font-sans text-small text-muted mb-3">
            [F] Bench log
          </span>
          <SplitMaskHeading
            as="h2"
            id="notes-heading"
            className="font-display text-section text-text"
          >
            Notes from the workshop
          </SplitMaskHeading>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {workshopNotes.map((note, idx) => (
            <motion.article
              key={note.id}
              initial={shouldReduceMotion ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{
                duration: 0.55,
                delay: shouldReduceMotion ? 0 : idx * 0.06,
                ease: EASE_ENTRANCE,
              }}
              className="group flex flex-col"
            >
              <a
                href={`#note-${note.id}`}
                onClick={(e) => e.preventDefault()}
                className="block focus-visible:outline-none"
              >
                {/* Plain process photos stay unframed */}
                <div className="overflow-hidden border border-hairline">
                  <div
                    className="transition-transform duration-200 group-hover:scale-[1.04] group-focus-visible:scale-[1.04] will-change-transform"
                    style={{
                      transitionTimingFunction: `cubic-bezier(${EASE_WIPE.join(",")})`,
                    }}
                  >
                    <Placeholder
                      src={note.image}
                      alt={note.alt}
                      imgWidth={note.imgWidth}
                      imgHeight={note.imgHeight}
                      caption="Process note — photo pending"
                      frameMode={false}
                      spiralSize={32}
                    />
                  </div>
                </div>

                <p className="pt-4 font-sans text-small text-muted">
                  {note.date}
                </p>

                <h3 className="pt-1.5 font-display text-card text-text">
                  <span className="relative inline-block pb-1">
                    {note.title}
                    <span
                      aria-hidden="true"
                      className="block h-px w-full bg-line origin-left scale-x-0 group-hover:scale-x-100 group-focus-visible:scale-x-100 transition-transform duration-200 mt-1"
                      style={{
                        transitionTimingFunction: `cubic-bezier(${EASE_WIPE.join(",")})`,
                      }}
                    />
                  </span>
                </h3>

                <p className="pt-2 font-sans text-small text-muted">
                  {note.excerpt}
                </p>
              </a>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
