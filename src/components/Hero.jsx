import { heroProduct } from "../data/products";
import { StuddedFrame } from "./StuddedFrame";
import { Placeholder } from "./Placeholder";
import { SplitMaskHeading } from "./SplitMaskHeading";

export function Hero({ curtainDone, onAnchorClick }) {
  const view =
    heroProduct.views.find((v) => v.id === "back") ?? heroProduct.views[0];

  return (
    <section
      id="top"
      aria-labelledby="hero-heading"
      className="min-h-screen flex items-center bg-page pt-28 pb-12 md:pt-32"
    >
      <div className="mx-auto w-full max-w-site px-5 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16">
        {/* Brand statement: heading on top, pitch and action at the bottom */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-12">
          <SplitMaskHeading
            as="h1"
            id="hero-heading"
            immediate
            ready={curtainDone}
            delay={0.05}
            className="font-display text-text text-[clamp(3rem,6.2vw,5.5rem)] leading-[1.08]"
          >
            Old patterns. Loud pieces.
          </SplitMaskHeading>

          <div className="border-t border-hairline pt-6 flex flex-col items-start gap-6">
            <p className="font-sans text-body text-text leading-relaxed max-w-[38ch]">
              Handmade pieces that put traditional Indian patterns on punk
              leather. Painted and studded by hand.
            </p>
            <a
              href="#pieces"
              onClick={(e) => onAnchorClick(e, "#pieces")}
              className="bg-accent text-on-accent font-sans font-semibold text-small px-6 py-3 hover:opacity-90 transition-opacity duration-200"
            >
              Shop the pieces
            </a>
          </div>
        </div>

        {/* Featured piece */}
        <div className="lg:col-span-5 w-full max-w-[460px] mx-auto lg:mx-0 lg:justify-self-end">
          <StuddedFrame size="lg" immediate ready={curtainDone}>
            <Placeholder
              src={view.src}
              alt={view.alt}
              imgWidth={view.width}
              imgHeight={view.height}
              objectPosition="object-top"
              caption="Theyyam painted leather jacket — photograph pending"
              priority
              spiralSize={54}
            />
          </StuddedFrame>
          <a
            href="#pieces"
            onClick={(e) => onAnchorClick(e, "#pieces")}
            className="mt-4 flex items-baseline justify-between gap-4 font-sans text-small text-text hover:text-accent transition-colors duration-200"
          >
            <span>Indian punk jacket</span>
            <span className="text-muted">{heroProduct.price}</span>
          </a>
        </div>
      </div>
    </section>
  );
}
