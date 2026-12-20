import { useState } from "react";
import { SplitMaskHeading } from "./SplitMaskHeading";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function StayInLoop() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState({ type: "idle", message: "" });

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!EMAIL_RE.test(trimmed)) {
      setStatus({
        type: "error",
        message: "Enter a valid email address before submitting.",
      });
      return;
    }
    setStatus({
      type: "success",
      message: `Recorded locally for ${trimmed} (for admin: no network dispatch wired yet).`,
    });
    setEmail("");
  };

  return (
    <section
      id="stay-in-loop"
      aria-labelledby="loop-heading"
      className="relative z-10 bg-page py-16 md:py-24 border-b border-hairline"
    >
      <div className="mx-auto max-w-site px-5 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5">
          <span className="block font-sans text-small text-muted mb-3">
            [I] Stay in the loop
          </span>
          <SplitMaskHeading
            as="h2"
            id="loop-heading"
            className="font-display text-section text-text"
          >
            Studio dispatch
          </SplitMaskHeading>
        </div>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-7 flex flex-col gap-3 max-w-[52ch]"
        >
          <label
            htmlFor="newsletter-email"
            className="font-sans text-small font-semibold text-text"
          >
            Email address for finished-piece notes
          </label>

          <div className="flex items-stretch border border-hairline bg-surface">
            <input
              id="newsletter-email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (status.type !== "idle") {
                  setStatus({ type: "idle", message: "" });
                }
              }}
              placeholder="name@example.com"
              aria-invalid={status.type === "error" ? "true" : undefined}
              aria-describedby="newsletter-note newsletter-status"
              className="flex-1 min-w-0 bg-transparent px-4 py-3 font-sans text-body text-text placeholder:text-muted focus-visible:outline-none"
            />
            <button
              type="submit"
              aria-label="Submit email for studio dispatch"
              className="px-5 py-3 border-l border-hairline bg-transparent text-text hover:bg-accent hover:text-on-accent transition-colors duration-200 font-sans font-semibold text-body cursor-pointer shrink-0"
            >
              →
            </button>
          </div>

          <p id="newsletter-note" className="font-sans text-small text-muted">
            One dispatch when a batch leaves the bench. No analytics or
            third-party lists.
          </p>

          <p
            id="newsletter-status"
            role="status"
            aria-live="polite"
            className={`font-sans text-small min-h-[1.4em] ${
              status.type === "error" ? "text-accent" : "text-text"
            }`}
          >
            {status.message}
          </p>
        </form>
      </div>
    </section>
  );
}
