import { Placeholder } from "./Placeholder";
import { SplitMaskHeading } from "./SplitMaskHeading";
import { TextRollLink } from "./TextRollLink";

const STEPS = [
  "We start with full-grain buffalo and vegetable-tanned goat hide, chosen for dense grain and a firm drape.",
  "Four thin coats of flexible acrylic leather paint go on sealed grain, so the colour stays deep and doesn't crack at elbows, collars or straps.",
  "Motifs come from Theyyam, Kolam and Kalamkari, with credit. Sacred figures never go on footwear or anything that touches the floor.",
];

export function MadeByHand({ onAnchorClick }) {
  return (
    <section
      id="made-by-hand"
      aria-labelledby="made-by-hand-heading"
      className="bg-page py-16 md:py-28 border-b border-hairline"
    >
      <div className="mx-auto max-w-site px-5 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
        {/* Left: heading, one line, image */}
        <div className="lg:col-span-5">
          <SplitMaskHeading
            as="h2"
            id="made-by-hand-heading"
            className="font-display text-section text-text mb-4"
          >
            Made by hand
          </SplitMaskHeading>

          <p className="font-sans text-small text-muted max-w-[36ch] mb-8">
            Every cut, brushstroke and rivet stays in the studio, from raw hide
            to finished piece.
          </p>

          <div className="w-full max-w-sm border border-hairline">
            <Placeholder
              imgWidth={800}
              imgHeight={1000}
              alt="Workshop photograph"
              caption="Workshop photograph pending"
              frameMode={false}
            />
          </div>
        </div>

        {/* Right: three steps and a link */}
        <div className="lg:col-span-7">
          {STEPS.map((text) => (
            <p
              key={text}
              className="border-t border-hairline py-6 font-sans text-lg md:text-xl leading-relaxed text-text max-w-[54ch]"
            >
              {text}
            </p>
          ))}

          <div className="border-t border-hairline pt-6">
            <TextRollLink
              href="#process"
              onClick={(e) => onAnchorClick(e, "#process")}
              className="font-sans font-semibold text-small text-text border-b border-line pb-0.5"
            >
              See the process
            </TextRollLink>
          </div>
        </div>
      </div>
    </section>
  );
}
