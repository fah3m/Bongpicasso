import { Stud } from "./Ornament";

const ITEMS = [
  "Theyyam",
  "Kolam",
  "Kalamkari",
  "Hand-cut leather",
  "Brass studs",
];

function Group({ hidden = false }) {
  return (
    <div className="flex items-center" aria-hidden={hidden || undefined}>
      {ITEMS.map((item) => (
        <span
          key={item}
          className="inline-flex items-center gap-6 px-3 shrink-0 font-display text-[1.45rem] md:text-[1.9rem] text-text"
        >
          {item}
          <Stud size={8} />
        </span>
      ))}
    </div>
  );
}

export function MarqueeBand() {
  return (
    <section
      id="marquee"
      aria-label="Traditions and materials"
      className="marquee-wrap bg-page border-y border-hairline py-5 overflow-hidden"
    >
      <div className="marquee-track">
        <Group />
        <Group hidden />
      </div>
    </section>
  );
}
