import { motion, useReducedMotion } from "motion/react";
import { EASE_ENTRANCE } from "../motionTokens";
import { TeardropStrip } from "./Ornament";
import { TextRollLink } from "./TextRollLink";

export default function Footer({ onAnchorClick, onBackToTop, onOpenArchive }) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <footer className="relative lg:sticky lg:bottom-0 lg:z-0 bg-page text-text">
      <TeardropStrip />

      <div className="mx-auto max-w-site px-5 md:px-10 pt-12 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-3 border-t border-hairline">
          <div className="py-6 md:pr-6 border-b md:border-b-0 md:border-r border-hairline">
            <h3 className="font-display text-card text-text mb-3">Sitemap</h3>
            <ul className="flex flex-col gap-2 font-sans text-small">
              <li>
                <TextRollLink
                  href="#made-by-hand"
                  onClick={(e) => onAnchorClick(e, "#made-by-hand")}
                  className="text-muted"
                >
                  Made by hand
                </TextRollLink>
              </li>
              <li>
                <TextRollLink
                  href="#process"
                  onClick={(e) => onAnchorClick(e, "#process")}
                  className="text-muted"
                >
                  Process
                </TextRollLink>
              </li>
              <li>
                <TextRollLink
                  href="#pieces"
                  onClick={(e) => onAnchorClick(e, "#pieces")}
                  className="text-muted"
                >
                  New pieces
                </TextRollLink>
              </li>
              <li>
                <TextRollLink
                  asButton
                  onClick={onOpenArchive}
                  className="text-muted"
                >
                  All pieces (20)
                </TextRollLink>
              </li>
              <li>
                <TextRollLink
                  href="#commission"
                  onClick={(e) => onAnchorClick(e, "#commission")}
                  className="text-muted"
                >
                  Commissions
                </TextRollLink>
              </li>
            </ul>
          </div>

          <div className="py-6 md:px-6 border-b md:border-b-0 md:border-r border-hairline">
            <h3 className="font-display text-card text-text mb-3">
              Studio (placeholder)
            </h3>
            <address className="not-italic flex flex-col gap-1.5 font-sans text-small text-muted">
              <span>14 Leather Lane, Studio 2 (placeholder address)</span>
              <span>studio@sindoorandstuds.example</span>
              <span>+91 00000 00000 (placeholder phone)</span>
            </address>
          </div>

          <div className="py-6 md:pl-6 flex flex-col justify-between gap-6">
            <div>
              <h3 className="font-display text-card text-text mb-3">
                Socials (placeholder)
              </h3>
              <ul className="flex flex-col gap-2 font-sans text-small">
                <li>
                  <TextRollLink
                    href="#stay-in-loop"
                    onClick={(e) => onAnchorClick(e, "#stay-in-loop")}
                    className="text-muted"
                  >
                    Instagram (placeholder)
                  </TextRollLink>
                </li>
                <li>
                  <TextRollLink
                    href="#stay-in-loop"
                    onClick={(e) => onAnchorClick(e, "#stay-in-loop")}
                    className="text-muted"
                  >
                    YouTube bench notes (placeholder)
                  </TextRollLink>
                </li>
              </ul>
            </div>

            <div>
              <TextRollLink
                asButton
                onClick={onBackToTop}
                className="font-sans font-semibold text-small text-text border-b border-line pb-0.5"
              >
                Back to top ↑↑
              </TextRollLink>
            </div>
          </div>
        </div>

        {/* Huge bottom wordmark rising into place */}
        <div className="mt-8 pt-6 border-t border-hairline overflow-hidden">
          <motion.p
            initial={shouldReduceMotion ? false : { y: 44, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.7, ease: EASE_ENTRANCE }}
            className="font-display text-[clamp(2.5rem,11vw,7.4rem)] leading-[0.95] text-text will-change-transform"
          >
            BongPicasso Studios
          </motion.p>
          <p className="mt-3 font-sans text-small text-muted">
            Placeholder brand name. Traditional Indian craft motifs credited to
            Theyyam, Kolam, and Kalamkari lineages.
          </p>
        </div>
      </div>
    </footer>
  );
}
