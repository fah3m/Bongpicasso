import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { EASE_ENTRANCE } from "../motionTokens";
import { Button } from "./Button";
import { SpiralDivider } from "./Ornament";
import { SplitMaskHeading } from "./SplitMaskHeading";
import {
  INSTAGRAM_USERNAME,
  instagramLink,
  whatsappLink,
} from "./contactConfig";

const TEMPLATE = [
  "Hi! I'd like to commission a piece from BongPicasso.",
  "",
  "Item (jacket / satchel / blank hide): ",
  "Motif or theme: ",
  "Size / measurements: ",
  "Budget: ",
  "Needed by: ",
  "",
  "Please let me know the next steps.",
].join("\n");

export default function CommissionBand() {
  const shouldReduceMotion = useReducedMotion();
  const [panelOpen, setPanelOpen] = useState(false);
  const [channel, setChannel] = useState("whatsapp"); // 'whatsapp' | 'instagram'
  const [draft, setDraft] = useState(TEMPLATE);
  const [launched, setLaunched] = useState(false);
  const [copied, setCopied] = useState(null); // null | true | false

  const channelName = channel === "whatsapp" ? "WhatsApp" : "Instagram";
  const targetUrl =
    channel === "whatsapp" ? whatsappLink(draft) : instagramLink;

  const copyDraft = () => {
    if (!navigator.clipboard?.writeText) {
      setCopied(false);
      return;
    }
    navigator.clipboard
      .writeText(draft)
      .then(() => setCopied(true))
      .catch(() => setCopied(false));
  };

  const pickChannel = (ch) => {
    setChannel(ch);
    setLaunched(false);
    setCopied(null);
  };

  // Redirect only happens here, after the visitor has seen the message.
  const confirmSend = () => {
    if (channel === "instagram") {
      // Instagram DMs can't be pre-filled by URL, so copy first.
      copyDraft();
    }
    window.open(targetUrl, "_blank", "noopener");
    setLaunched(true);
  };

  const closePanel = () => {
    setPanelOpen(false);
    setLaunched(false);
    setCopied(null);
  };

  const toggleBtn = (ch, label) => (
    <button
      type="button"
      onClick={() => pickChannel(ch)}
      aria-pressed={channel === ch}
      className={`flex-1 px-3.5 py-2 text-small font-sans font-semibold transition-colors duration-200 cursor-pointer ${
        channel === ch
          ? "bg-accent text-on-accent"
          : "bg-transparent text-muted hover:text-text"
      } ${ch === "instagram" ? "border-l border-hairline" : ""}`}
    >
      {label}
    </button>
  );

  return (
    <section
      id="commission"
      aria-labelledby="commission-heading"
      className="relative z-10 bg-surface py-16 md:py-28 border-b border-hairline"
    >
      <div className="mx-auto max-w-site px-5 md:px-10 flex flex-col items-center text-center">
        <span className="font-sans text-small text-muted mb-5">
          [H] Commissions
        </span>

        <SpiralDivider maxWidthClass="max-w-xs w-full mb-8" />

        <SplitMaskHeading
          as="h2"
          id="commission-heading"
          className="font-display text-section text-text mb-4"
        >
          Commission a single piece
        </SplitMaskHeading>

        <p className="font-sans text-body text-muted max-w-[50ch] mb-8">
          Bring a jacket, satchel, or blank hide. Pattern, pigment, and stud
          placement are agreed upon before paint touches leather.
        </p>

        {/* Sole solid button inside this band arrives last */}
        {!panelOpen && (
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55, delay: 0.28, ease: EASE_ENTRANCE }}
          >
            <Button
              variant="solid"
              surface="surface"
              onClick={() => setPanelOpen(true)}
            >
              Request a commission
            </Button>
          </motion.div>
        )}

        {panelOpen && (
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: EASE_ENTRANCE }}
            role="region"
            aria-label="Commission request"
            className="w-full max-w-xl border border-hairline bg-page p-5 md:p-6 text-left space-y-4"
          >
            <p className="font-display text-card text-text">
              {launched
                ? `Finish your request on ${channelName}`
                : "Review your commission message"}
            </p>

            {!launched && (
              <>
                <div
                  role="group"
                  aria-label="Send via"
                  className="flex border border-hairline"
                >
                  {toggleBtn("whatsapp", "WhatsApp")}
                  {toggleBtn("instagram", "Instagram")}
                </div>

                <p className="font-sans text-small text-muted">
                  Fill in the blanks below. This is exactly what we'll send to{" "}
                  {channelName}.
                </p>
              </>
            )}

            <textarea
              value={draft}
              readOnly={launched}
              onChange={(e) => setDraft(e.target.value)}
              onFocus={(e) => launched && e.target.select()}
              rows={10}
              aria-label="Commission message"
              className="w-full bg-transparent border border-hairline p-3 font-sans text-small text-text leading-relaxed"
            />

            {!launched && (
              <>
                <ol className="list-decimal pl-5 space-y-1.5 font-sans text-small text-text">
                  {channel === "whatsapp" ? (
                    <>
                      <li>
                        Tap <strong>Continue to WhatsApp</strong>.
                      </li>
                      <li>WhatsApp opens with this message already typed.</li>
                      <li>
                        Tap <strong>Send</strong> there to start your
                        commission.
                      </li>
                    </>
                  ) : (
                    <>
                      <li>
                        Tap <strong>Copy &amp; open Instagram</strong>. The
                        message is copied.
                      </li>
                      <li>
                        A chat with <strong>@{INSTAGRAM_USERNAME}</strong>{" "}
                        opens.
                      </li>
                      <li>
                        Paste the message (long-press → Paste) and tap{" "}
                        <strong>Send</strong>.
                      </li>
                    </>
                  )}
                </ol>

                <button
                  type="button"
                  onClick={confirmSend}
                  disabled={!draft.trim()}
                  className="w-full py-3 bg-accent text-on-accent font-sans font-semibold text-small cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {channel === "whatsapp"
                    ? "Continue to WhatsApp"
                    : "Copy & open Instagram"}
                </button>
                <button
                  type="button"
                  onClick={closePanel}
                  className="w-full font-sans text-small text-muted hover:text-text underline cursor-pointer"
                >
                  Cancel
                </button>
              </>
            )}

            {launched && (
              <div role="status" aria-live="polite" className="space-y-3">
                {channel === "whatsapp" ? (
                  <ol className="list-decimal pl-5 space-y-1.5 font-sans text-small text-text">
                    <li>WhatsApp should now be open with your message.</li>
                    <li>
                      Tap <strong>Send</strong>. Your request isn't sent until
                      you do.
                    </li>
                    <li>
                      We'll reply to discuss pattern, pigment, and pricing.
                    </li>
                  </ol>
                ) : (
                  <ol className="list-decimal pl-5 space-y-1.5 font-sans text-small text-text">
                    <li>
                      {copied === false
                        ? "Copying failed. Tap the message above and copy it by hand."
                        : "Your message is copied."}
                    </li>
                    <li>
                      In the chat with <strong>@{INSTAGRAM_USERNAME}</strong>,
                      paste it and tap <strong>Send</strong>. Your request isn't
                      sent until you do.
                    </li>
                    <li>
                      We'll reply to discuss pattern, pigment, and pricing.
                    </li>
                  </ol>
                )}

                <p className="font-sans text-small text-muted">
                  Nothing opened?{" "}
                  <a
                    href={targetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent underline"
                  >
                    Open {channelName}
                  </a>
                  {channel === "instagram" && (
                    <>
                      {" · "}
                      <button
                        type="button"
                        onClick={copyDraft}
                        className="text-accent underline cursor-pointer"
                      >
                        Copy message again
                      </button>
                    </>
                  )}
                </p>

                <button
                  type="button"
                  onClick={() => setLaunched(false)}
                  className="font-sans text-small text-muted hover:text-text underline cursor-pointer"
                >
                  Edit message
                </button>
                {" · "}
                <button
                  type="button"
                  onClick={closePanel}
                  className="font-sans text-small text-muted hover:text-text underline cursor-pointer"
                >
                  Done
                </button>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </section>
  );
}
