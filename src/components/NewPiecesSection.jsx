import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { featuredPieces, pieceCount } from "../data/products";
import { EASE_WIPE } from "../motionTokens";
import { Button } from "./Button";
import { useCart } from "./CartContext";
import { Placeholder } from "./Placeholder";
import { ProductCard } from "./ProductCard";
import { SplitMaskHeading } from "./SplitMaskHeading";
import { StuddedFrame } from "./StuddedFrame";

function resolveView(piece, idx) {
  if (!piece) return null;
  return (
    piece.views?.[idx] ||
    (piece.image
      ? {
          id: "default",
          src: piece.image,
          width: piece.imgWidth,
          height: piece.imgHeight,
        }
      : null)
  );
}

function MobilePiece({ piece }) {
  const [viewIdx, setViewIdx] = useState(0);
  const shouldReduceMotion = useReducedMotion();
  const { addItem, has, open } = useCart();
  const view = resolveView(piece, viewIdx);
  const inCart = has(piece.id);

  return (
    <article>
      <StuddedFrame size="lg" hovered={false}>
        <motion.div
          key={`${piece.id}-${view?.id || "placeholder"}`}
          initial={
            shouldReduceMotion
              ? { clipPath: "inset(0 0% 0 0)" }
              : { clipPath: "inset(0 100% 0 0)" }
          }
          animate={{ clipPath: "inset(0 0% 0 0)" }}
          transition={{
            duration: shouldReduceMotion ? 0 : 0.4,
            ease: EASE_WIPE,
          }}
          className="will-change-[clip-path]"
        >
          <Placeholder
            src={view?.src || null}
            alt={piece.alt}
            imgWidth={view?.width}
            imgHeight={view?.height}
            objectPosition="object-top"
            caption={`${piece.name} — photograph pending`}
            spiralSize={46}
          />
        </motion.div>
      </StuddedFrame>

      {piece.views && piece.views.length > 1 && (
        <div
          role="group"
          aria-label={`${piece.name} views`}
          className="pt-3 flex flex-wrap gap-2"
        >
          {piece.views.map((v, vIdx) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setViewIdx(vIdx)}
              aria-pressed={viewIdx === vIdx}
              className={`px-3 py-1.5 font-sans text-small border cursor-pointer transition-colors duration-150 ${
                viewIdx === vIdx
                  ? "bg-accent text-on-accent border-accent font-semibold"
                  : "bg-transparent text-muted border-hairline"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
      )}

      <div className="pt-4 flex items-baseline justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-display text-card text-text leading-tight">
            {piece.name}
          </h3>
          <p className="font-sans text-small text-muted mt-1">
            {piece.material}
          </p>
        </div>
        <span className="font-display text-card text-text shrink-0">
          {piece.price}
        </span>
      </div>

      {piece.summary && (
        <p className="pt-3 font-sans text-small text-muted">{piece.summary}</p>
      )}

      {piece.isSold ? (
        <p className="mt-4 font-sans font-semibold text-small text-muted">
          Sold
        </p>
      ) : (
        <button
          type="button"
          onClick={() => (inCart ? open() : addItem(piece))}
          className={`mt-4 w-full py-3 font-sans font-semibold text-small cursor-pointer ${
            inCart
              ? "border border-accent text-accent bg-transparent"
              : "bg-accent text-on-accent"
          }`}
        >
          {inCart ? "In cart · View cart" : "Add to cart"}
        </button>
      )}
    </article>
  );
}

export default function NewPiecesSection({ onOpenArchive }) {
  const [viewMode, setViewMode] = useState("list");
  const [activeIndex, setActiveIndex] = useState(0);
  const [pieceViewIdx, setPieceViewIdx] = useState(0);
  const shouldReduceMotion = useReducedMotion();
  const { addItem, has, open } = useCart();

  const activePiece = featuredPieces[activeIndex] || featuredPieces[0];
  const activePieceView = resolveView(activePiece, pieceViewIdx);

  const activeInCart = activePiece ? has(activePiece.id) : false;

  if (!activePiece) {
    return (
      <section
        id="pieces"
        aria-labelledby="pieces-heading"
        className="relative z-10 bg-page py-16 md:py-28 border-b border-hairline"
      >
        <div className="mx-auto max-w-site px-5 md:px-10">
          <SplitMaskHeading
            as="h2"
            id="pieces-heading"
            className="font-display text-section text-text mb-6"
          >
            New pieces
          </SplitMaskHeading>
          <Button variant="outline" onClick={onOpenArchive}>
            See all pieces ({pieceCount})
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section
      id="pieces"
      aria-labelledby="pieces-heading"
      className="relative z-10 bg-page py-16 md:py-28 border-b border-hairline"
    >
      <div className="mx-auto max-w-site px-5 md:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10 md:mb-12">
          <div>
            <span className="block font-sans text-small text-muted mb-3">
              [E] Current bench
            </span>
            <SplitMaskHeading
              as="h2"
              id="pieces-heading"
              className="font-display text-section text-text"
            >
              New pieces
            </SplitMaskHeading>
          </div>

          <div
            role="group"
            aria-label="Pieces layout mode"
            className="hidden md:flex items-center border border-hairline"
          >
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-pressed={viewMode === "list"}
              className={`px-3.5 py-1.5 text-small font-sans font-semibold transition-colors duration-200 cursor-pointer ${
                viewMode === "list"
                  ? "bg-accent text-on-accent"
                  : "bg-transparent text-muted hover:text-text"
              }`}
            >
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-pressed={viewMode === "grid"}
              className={`px-3.5 py-1.5 text-small font-sans font-semibold border-l border-hairline transition-colors duration-200 cursor-pointer ${
                viewMode === "grid"
                  ? "bg-accent text-on-accent"
                  : "bg-transparent text-muted hover:text-text"
              }`}
            >
              Grid
            </button>
          </div>
        </div>

        {/* Desktop interactive 01-04 list + sticky studded preview swap */}
        {viewMode === "list" && (
          <div className="hidden md:grid md:grid-cols-12 gap-10 lg:gap-12 items-start">
            <ul className="md:col-span-7 border-t border-hairline divide-y divide-hairline">
              {featuredPieces.map((piece, idx) => {
                const isSelected = idx === activeIndex;
                const inCart = has(piece.id);
                return (
                  <li key={piece.id}>
                    <button
                      type="button"
                      onMouseEnter={() => {
                        setActiveIndex(idx);
                        setPieceViewIdx(0);
                      }}
                      onFocus={() => {
                        setActiveIndex(idx);
                        setPieceViewIdx(0);
                      }}
                      onClick={() => {
                        setActiveIndex(idx);
                        setPieceViewIdx(0);
                        if (!piece.isSold) addItem(piece);
                      }}
                      aria-current={isSelected ? "true" : undefined}
                      aria-label={
                        piece.isSold
                          ? `${piece.name}, sold`
                          : `${piece.name}, ${piece.price}. Add to cart`
                      }
                      className="group w-full text-left py-6 flex items-baseline justify-between gap-4 cursor-pointer"
                    >
                      <div className="flex items-baseline gap-4 min-w-0">
                        <span
                          className={`font-sans text-small shrink-0 transition-colors duration-200 ${
                            isSelected ? "text-accent" : "text-muted"
                          }`}
                        >
                          {piece.index}
                        </span>
                        <div className="min-w-0">
                          <span
                            className={`block font-display text-[1.45rem] lg:text-[1.75rem] leading-tight transition-colors duration-200 ${
                              isSelected
                                ? "text-accent"
                                : "text-text group-hover:text-accent"
                            }`}
                          >
                            {piece.name}
                          </span>
                          <span className="block font-sans text-small text-muted mt-1 truncate">
                            {piece.material}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-baseline gap-4 shrink-0">
                        <span className="font-display text-card text-text">
                          {piece.price}
                        </span>
                        <span
                          className={`font-sans text-small transition-colors duration-200 ${
                            isSelected ? "text-accent" : "text-muted"
                          }`}
                        >
                          {piece.isSold ? "Sold" : inCart ? "In cart" : "+ Add"}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="md:col-span-5 md:sticky md:top-24">
              <StuddedFrame size="lg" hovered={false}>
                <motion.div
                  key={`${activePiece.id}-${activePieceView?.id || "placeholder"}`}
                  initial={
                    shouldReduceMotion
                      ? { clipPath: "inset(0 0% 0 0)" }
                      : { clipPath: "inset(0 100% 0 0)" }
                  }
                  animate={{ clipPath: "inset(0 0% 0 0)" }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.4,
                    ease: EASE_WIPE,
                  }}
                  className="will-change-[clip-path]"
                >
                  <Placeholder
                    src={activePieceView?.src || null}
                    alt={activePiece.alt}
                    imgWidth={activePieceView?.width}
                    imgHeight={activePieceView?.height}
                    objectPosition="object-top"
                    caption={`${activePiece.name} — photograph pending`}
                    spiralSize={46}
                  />
                </motion.div>
              </StuddedFrame>

              {activePiece.views && (
                <div
                  role="group"
                  aria-label={`${activePiece.name} views`}
                  className="pt-3 flex flex-wrap gap-2"
                >
                  {activePiece.views.map((view, vIdx) => (
                    <button
                      key={view.id}
                      type="button"
                      onClick={() => setPieceViewIdx(vIdx)}
                      aria-pressed={pieceViewIdx === vIdx}
                      className={`px-2.5 py-1 font-sans text-small border cursor-pointer transition-colors duration-150 ${
                        pieceViewIdx === vIdx
                          ? "bg-accent text-on-accent border-accent font-semibold"
                          : "bg-transparent text-muted border-hairline hover:text-text hover:border-line"
                      }`}
                    >
                      {view.label}
                    </button>
                  ))}
                </div>
              )}

              <motion.p
                key={`desc-${activePiece.id}`}
                initial={shouldReduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.25 }}
                className="pt-4 font-sans text-small text-muted max-w-[44ch]"
              >
                {activePiece.summary}
              </motion.p>

              {!activePiece.isSold && (
                <button
                  type="button"
                  onClick={() => (activeInCart ? open() : addItem(activePiece))}
                  className={`mt-5 w-full py-3 font-sans font-semibold text-small cursor-pointer ${
                    activeInCart
                      ? "border border-accent text-accent bg-transparent"
                      : "bg-accent text-on-accent"
                  }`}
                >
                  {activeInCart ? "In cart · View cart" : "Add to cart"}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Desktop grid view */}
        {viewMode === "grid" && (
          <div className="hidden md:grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-x-8 gap-y-12">
            {featuredPieces.map((piece) => (
              <ProductCard key={piece.id} product={piece} layout />
            ))}
          </div>
        )}

        {/* Mobile: stacked cards with view switcher */}
        <div className="md:hidden flex flex-col gap-14">
          {featuredPieces.map((piece) => (
            <MobilePiece key={piece.id} piece={piece} />
          ))}
        </div>

        <div className="mt-12 pt-8 border-t border-hairline flex flex-wrap items-center justify-between gap-4">
          <Button variant="outline" onClick={onOpenArchive}>
            See all pieces ({pieceCount})
          </Button>
        </div>
      </div>
    </section>
  );
}
