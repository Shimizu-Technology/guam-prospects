import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Sheet } from "../../kit/AskSheet";
import { doYouCarry, type AskDraft } from "./ask";
import { BRANCHES, CONTACT, telHref } from "./data";

/**
 * The kit's ask sheet with one more line: which office. Guam takes a written question. Saipan lists
 * no email, so choosing it gives you the number and what to say. Nothing is sent.
 */
export function AskTag({ ask, onClose }: { ask: AskDraft; onClose: () => void }) {
  const [branch, setBranch] = useState(() => BRANCHES.find((b) => b.id === ask.office) ?? null);
  const [unchosen, setUnchosen] = useState(false);
  const [item, setItem] = useState("");
  const [edited, setEdited] = useState<string | null>(null);
  const needed = item.trim();
  const question = ask.question ?? (needed ? doYouCarry(needed) : null);
  const text = edited ?? question ?? "";
  const [business, setBusiness] = useState("");
  const [reply, setReply] = useState("");
  const [preview, setPreview] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);
  const previewButton = useRef<HTMLButtonElement>(null);
  const previewed = useRef(false);
  const officesRef = useRef<HTMLFieldSetElement>(null);
  const missingId = useId();
  useEffect(() => {
    if (preview) {
      previewed.current = true;
      previewRef.current?.focus();
    } else if (previewed.current) previewButton.current?.focus();
  }, [preview]);

  const byPhone = branch !== null && !branch.email;
  const title = `${byPhone ? "Call" : "Ask"} ${branch?.island ?? (ask.subject ? "" : CONTACT.businessName)}${ask.subject ? ` about ${ask.subject}` : ""}`.replace("  ", " ");
  const office = `${CONTACT.businessName} ${branch?.island ?? ""}`.trim();
  const about: [string, string][] = ask.question ? ask.about : [["Looking for", needed]];
  const message = [`Office: ${branch?.island ?? ""}`, ...about.map(([label, value]) => `${label}: ${value}`), "", text, "", `${business} · ${reply}`].join("\n").trim();

  /** The office comes first, and says so beside the choice, before the browser points at any other box. */
  function check(e: { preventDefault: () => void }) {
    if (branch) return;
    e.preventDefault();
    setUnchosen(true);
    officesRef.current?.querySelector("input")?.focus();
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (branch && !byPhone && text.trim()) setPreview(true);
  }

  if (preview && branch) {
    return (
      <Sheet title={title} onClose={onClose} step onStepBack={() => setPreview(false)}>
        <div ref={previewRef} tabIndex={-1} style={{ outline: "none" }}>
          <p>
            <strong>Demo only. Nothing was sent.</strong> This is the message {office} would get by email:
          </p>
          <p className="kit-message">{message}</p>
          <div className="kit-actions">
            <a className="kit-button" href={telHref(branch.primaryPhone)}>
              Call {branch.primaryPhone}
            </a>
            <button type="button" className="kit-button" data-quiet="" onClick={() => window.history.back()}>
              Edit
            </button>
            {/* The preview and the sheet each hold one history entry; Done steps back over both. */}
            <button type="button" className="kit-button" data-quiet="" onClick={() => window.history.go(-2)}>
              Done
            </button>
          </div>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet title={title} onClose={onClose} step={false} onStepBack={() => setPreview(false)}>
      <form onSubmit={submit}>
        <fieldset ref={officesRef} className="pg-where" data-missing={unchosen && !branch} aria-describedby={unchosen && !branch ? missingId : undefined}>
          <legend>Which office?</legend>
          {BRANCHES.map((b) => (
            <label key={b.id}>
              <input type="radio" name="island" value={b.id} checked={b.id === branch?.id} onChange={() => setBranch(b)} />
              <span>{b.island}</span>
            </label>
          ))}
          <p id={missingId} role="alert">
            {unchosen && !branch && "Choose Guam or Saipan first, so it goes to the right office."}
          </p>
        </fieldset>
        {!ask.question && (
          <label className="kit-field">
            <span>What do you need?</span>
            <input type="text" required pattern=".*\S.*" autoComplete="off" placeholder="Calrose rice, 50 lb bags" value={item} onChange={(e) => setItem(e.target.value)} />
          </label>
        )}
        {byPhone ? (
          <div className="pg-callup">
            <p>Our {branch.island} office takes questions by phone. {question ? "You could say:" : "For example:"}</p>
            <blockquote>“Hi, {(question ?? doYouCarry("calrose rice")).replace(/^D/, "d")}”</blockquote>
            <div className="kit-actions">
              <a className="kit-button" href={telHref(branch.primaryPhone)}>
                Call {branch.primaryPhone}
              </a>
            </div>
          </div>
        ) : (
          <>
            {(branch || ask.about.length > 0) && (
              <dl className="kit-rows">
                {branch && (
                  <div>
                    <dt>Goes to</dt>
                    <dd>
                      {office}
                      <span className="pg-where-email">By email, {branch.email}</span>
                      <a className="pg-where-phone" href={telHref(branch.primaryPhone)}>
                        Or call {branch.primaryPhone}
                      </a>
                    </dd>
                  </div>
                )}
                {ask.about.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {ask.question && (
              <label className="kit-field">
                <span>Your question</span>
                <textarea rows={3} required value={text} onChange={(e) => setEdited(e.target.value)} />
              </label>
            )}
            <label className="kit-field">
              <span>Your business</span>
              <input type="text" required autoComplete="organization" value={business} onChange={(e) => setBusiness(e.target.value)} />
            </label>
            <label className="kit-field">
              <span>Phone or email for the reply</span>
              <input type="text" required autoComplete="off" value={reply} onChange={(e) => setReply(e.target.value)} />
            </label>
            <div className="kit-actions">
              <button ref={previewButton} type="submit" className="kit-button" onClick={check}>
                Preview message
              </button>
            </div>
          </>
        )}
        <p className="kit-demo">Demo only. Nothing is sent.</p>
      </form>
    </Sheet>
  );
}
