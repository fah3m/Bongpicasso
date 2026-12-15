import { processSteps } from "../data/products";
import { Placeholder } from "./Placeholder";
import { SplitMaskHeading } from "./SplitMaskHeading";

export default function ProcessSection() {
  return (
    <section
      id="process"
      aria-labelledby="process-heading"
      className="bg-page border-b border-hairline py-16 md:py-24"
    >
      <div className="mx-auto max-w-site px-5 md:px-10">
        <SplitMaskHeading
          as="h2"
          id="process-heading"
          className="font-display text-section text-text mb-10 md:mb-14"
        >
          Sketch, cut, paint, stud
        </SplitMaskHeading>

        <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-12">
          {processSteps.map((step) => (
            <li
              key={step.step}
              className="border-t border-hairline pt-5 flex flex-col gap-4"
            >
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-sans text-small text-muted">
                  {step.step}
                </span>
                <h3 className="font-display text-[1.45rem] text-text">
                  {step.title}
                </h3>
              </div>

              <Placeholder
                src={step.image}
                alt={step.alt}
                imgWidth={step.imgWidth}
                imgHeight={step.imgHeight}
                caption={step.caption}
                frameMode={false}
                spiralSize={36}
              />

              <p className="font-sans text-small text-muted max-w-[36ch]">
                {step.copy}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
