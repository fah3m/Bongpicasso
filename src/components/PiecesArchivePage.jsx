import { useState } from "react";
import { allPieces, categories } from "../data/products";
import { Button } from "./Button";
import { ProductCard } from "./ProductCard";

export default function PiecesArchivePage({ onBackHome }) {
  const [filter, setFilter] = useState("All");

  const items =
    filter === "All" ? allPieces : allPieces.filter((p) => p.type === filter);

  return (
    <section
      aria-labelledby="archive-heading"
      className="min-h-screen pt-28 pb-20 bg-page text-text"
    >
      <div className="mx-auto max-w-site px-5 md:px-10">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-6 mb-10">
          <div>
            <span className="block font-sans text-small text-muted mb-2">
              Archive · {allPieces.length} pieces
            </span>
            <h1
              id="archive-heading"
              className="font-display text-section text-text"
            >
              All studio pieces
            </h1>
          </div>

          <Button variant="outline" onClick={onBackHome}>
            ← Back to home
          </Button>
        </div>

        <div
          role="group"
          aria-label="Filter pieces by category"
          className="flex flex-wrap gap-2 mb-10"
        >
          {categories.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setFilter(type)}
              aria-pressed={filter === type}
              className={`px-3.5 py-1.5 font-sans text-small border transition-colors duration-200 cursor-pointer ${
                filter === type
                  ? "bg-accent text-on-accent border-accent font-semibold"
                  : "bg-transparent text-muted border-hairline hover:text-text hover:border-line"
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-x-8 gap-y-12">
          {items.map((piece) => (
            <ProductCard key={piece.id} product={piece} layout />
          ))}
        </div>
      </div>
    </section>
  );
}
