import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { getWhatsAppEnquiryUrl } from "../config";
import { StuddedFrame } from "./StuddedFrame";
import { Placeholder } from "./Placeholder";
import { EASE_WIPE } from "../motionTokens";

export function ProductCard({ product, layout = false }) {
  const [active, setActive] = useState(false);
  const shouldReduceMotion = useReducedMotion();
  const whatsappUrl = getWhatsAppEnquiryUrl(product);

  return (
    <motion.article
      layout={layout && !shouldReduceMotion}
      transition={{ duration: 0.35, ease: EASE_WIPE }}
      className="group flex flex-col"
      onMouseEnter={() => setActive(true)}
      onMouseLeave={() => setActive(false)}
      onFocus={() => setActive(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          setActive(false);
        }
      }}
    >
      <StuddedFrame size="sm" hovered={active}>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Enquire about ${product.name} on WhatsApp`}
          className="block"
        >
          <motion.div
            animate={{
              scale: active && !shouldReduceMotion ? 1.04 : 1,
            }}
            transition={{ duration: 0.2, ease: EASE_WIPE }}
            className="will-change-transform"
          >
            <Placeholder
              src={product.image}
              alt={product.alt}
              imgWidth={product.imgWidth}
              imgHeight={product.imgHeight}
              objectPosition="object-top"
              caption={`${product.name} — photo pending`}
              spiralSize={38}
            />
          </motion.div>
        </a>
      </StuddedFrame>

      <div className="pt-4 flex flex-col items-start gap-2">
        <div className="flex items-center gap-2">
          {product.index && (
            <span className="font-sans text-small text-muted">
              [{product.index}]
            </span>
          )}
          <span className="inline-block border border-line px-2 py-0.5 font-sans text-small text-text leading-tight">
            {product.isSold ? "Sold" : product.tag}
          </span>
        </div>

        <h3 className="font-display text-card text-text">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-block transition-colors duration-200 ${
              active ? "text-accent" : "text-text"
            }`}
          >
            {product.name}
          </a>
        </h3>

        <p className="font-sans text-small text-muted max-w-[38ch] leading-snug">
          {product.material}
        </p>

        <p className="font-display text-[1.2rem] text-text pt-0.5">
          {product.price}
        </p>
      </div>
    </motion.article>
  );
}
