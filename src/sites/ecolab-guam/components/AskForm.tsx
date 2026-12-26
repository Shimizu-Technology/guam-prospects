import { useEffect, useRef, useState, type FormEvent } from "react";
import { Sheet } from "../../../kit/AskSheet";
import { BRANCH } from "../data";
import { messageFor, NOT_SURE, type AskAbout } from "../questions";

/** Who is asking, kept for the visit so it's typed once. Never stored. */
const asker = { business: "", reply: "" };

/**
 * What was changed in a question that was closed before it was finished. The key is everything the
 * sheet opened with, so a new search or another product always starts with its own words.
 */
interface Draft {
  picked: string;
  filled: string;
  question: string;
}
const drafts = new Map<string, Draft>();

/**
 * The site's question form, on the kit's sheet. The kit's own form has one question; this one can
 * also ask which pack, or for a line the buyer fills in, like the number their kit read. Nothing is sent.
 */
export function AskForm({ ask, onClose }: { ask: AskAbout; onClose: () => void }) {
  const { pick, line } = ask;
  // The key the sheet opened with, even if the page changes under it.
  const [key] = useState(() => JSON.stringify(ask));
  const [{ picked, filled, question }, setDraft] = useState<Draft>(() => drafts.get(key) ?? { picked: pick?.chosen ?? NOT_SURE, filled: "", question: ask.question });
  const [business, setBusiness] = useState(asker.business);
  const [reply, setReply] = useState(asker.reply);
  const [preview, setPreview] = useState(false);
  const message = useRef<HTMLDivElement>(null);
  const previewButton = useRef<HTMLButtonElement>(null);
  const previewed = useRef(false);

  useEffect(() => {
    if (!preview) {
      // Back from the message lands on the button that opened it.
      if (previewed.current) previewButton.current?.focus();
      return;
    }
    previewed.current = true;
    message.current?.closest(".kit-panel-body")?.scrollTo(0, 0);
    message.current?.focus({ preventScroll: true });
  }, [preview]);

  function write(change: Partial<Draft>) {
    const next = { picked, filled, question, ...change };
    setDraft(next);
    drafts.set(key, next);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    Object.assign(asker, { business, reply });
    setPreview(true);
  }

  function done() {
    drafts.delete(key);
    onClose();
  }

  return (
    <Sheet title={ask.title} onClose={onClose} step={preview} onStepBack={() => setPreview(false)}>
      {preview ? (
        <div ref={message} tabIndex={-1} style={{ outline: "none" }}>
          <p>
            <strong>Demo only. Nothing was sent.</strong> This is the message {BRANCH.name} would get:
          </p>
          <p className="kit-message">{messageFor(ask, { pick: pick && picked, line: filled, question, from: `${business} · ${reply}` })}</p>
          <div className="kit-actions">
            <a className="kit-button" href={BRANCH.phoneHref}>
              Call {BRANCH.phone}
            </a>
            <button type="button" className="kit-button" data-quiet="" onClick={() => window.history.back()}>
              Edit
            </button>
            <button type="button" className="kit-button" data-quiet="" onClick={done}>
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit}>
          {line?.required && (
            <label className="kit-field eg-line">
              <span>{line.label}</span>
              <input type="text" required aria-describedby={line.hint && "ask-hint"} value={filled} onChange={(e) => write({ filled: e.target.value })} />
              {line.hint && <small id="ask-hint">{line.hint}</small>}
            </label>
          )}
          {ask.about.length > 0 && (
            <dl className="kit-rows">
              {ask.about.map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          )}
          {pick && (
            <fieldset className="eg-pick">
              <legend>{pick.label}</legend>
              {pick.options.map((option) => (
                <label key={option}>
                  <input type="radio" name="pick" checked={option === picked} onChange={() => write({ picked: option })} />
                  {option}
                </label>
              ))}
            </fieldset>
          )}
          {line && !line.required && (
            <label className="kit-field">
              <span>{line.label}</span>
              <input type="text" value={filled} onChange={(e) => write({ filled: e.target.value })} />
            </label>
          )}
          <label className="kit-field">
            <span>Your question</span>
            <textarea rows={3} required value={question} onChange={(e) => write({ question: e.target.value })} />
          </label>
          <div className="kit-pair">
            <label className="kit-field">
              <span>Your business</span>
              <input type="text" required autoComplete="organization" value={business} onChange={(e) => setBusiness(e.target.value)} />
            </label>
            <label className="kit-field">
              <span>Phone or email for the reply</span>
              <input type="text" required autoComplete="email" value={reply} onChange={(e) => setReply(e.target.value)} />
            </label>
          </div>
          <div className="kit-actions">
            <button ref={previewButton} type="submit" className="kit-button">
              Preview message
            </button>
          </div>
          <p className="kit-demo">
            Goes to {BRANCH.name}, {BRANCH.phone}. Demo only. Nothing is sent.
          </p>
        </form>
      )}
    </Sheet>
  );
}
