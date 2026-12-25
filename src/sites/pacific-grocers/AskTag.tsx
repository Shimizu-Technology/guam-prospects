import { useEffect, useRef, useState, type FormEvent } from "react";
import { Sheet } from "../../kit/AskSheet";
import { type AskDraft } from "./ask";
import { BRANCHES, CONTACT, telHref } from "./data";

/**
 * The kit's ask sheet with one more line: which office, because Guam and Saipan answer different
 * phones and only Guam lists an email. One question about one thing, and nothing is sent.
 */
export function AskTag({ ask, onClose }: { ask: AskDraft; onClose: () => void }) {
  const [branch, setBranch] = useState(() => BRANCHES.find((b) => b.id === ask.office) ?? null);
  const [edited, setEdited] = useState<string | null>(null);
  const text = edited ?? (branch?.id === "guam" ? ask.guamQuestion : undefined) ?? ask.question;
  const [business, setBusiness] = useState("");
  const [reply, setReply] = useState("");
  const [preview, setPreview] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (preview) previewRef.current?.focus();
  }, [preview]);

  const office = `${CONTACT.businessName} ${branch?.island ?? ""}`.trim();
  const message = [`Office: ${branch?.island ?? ""}`, ...ask.about.map(([label, value]) => `${label}: ${value}`), "", text, "", `${business} · ${reply}`].join("\n").trim();

  function submit(e: FormEvent) {
    e.preventDefault();
    if (branch) setPreview(true);
  }

  return (
    <Sheet title={ask.title} onClose={onClose} step={preview} onStepBack={() => setPreview(false)}>
      {preview && branch ? (
        <div ref={previewRef} tabIndex={-1} style={{ outline: "none" }}>
          <p>
            <strong>Demo only. Nothing was sent.</strong>{" "}
            {branch.email ? `This is the message ${office} would get by email:` : `Our ${branch.island} office lists no email, so this would reach them by phone. Here’s what to say when you call:`}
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
      ) : (
        <form onSubmit={submit}>
          <fieldset className="pg-where">
            <legend>{branch ? "Which office?" : "Which office? Choose one first."}</legend>
            {BRANCHES.map((b) => (
              <label key={b.id}>
                <input type="radio" name="island" value={b.id} required checked={b.id === branch?.id} onChange={() => setBranch(b)} />
                <span>{b.island}</span>
              </label>
            ))}
          </fieldset>
          <dl className="kit-rows">
            {branch && (
              <div>
                <dt>Goes to</dt>
                <dd>
                  {office}
                  <span className="pg-where-email">{branch.email ? `By email, ${branch.email}` : "By phone. This office lists no email."}</span>
                  <a className="pg-where-phone" href={telHref(branch.primaryPhone)}>
                    Call {branch.primaryPhone}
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
          <label className="kit-field">
            <span>{ask.questionLabel ?? "Your question"}</span>
            <textarea rows={3} required value={text} onChange={(e) => setEdited(e.target.value)} />
          </label>
          <label className="kit-field">
            <span>Your business</span>
            <input type="text" required autoComplete="organization" value={business} onChange={(e) => setBusiness(e.target.value)} />
          </label>
          <label className="kit-field">
            <span>Phone or email for the reply</span>
            <input type="text" required autoComplete="off" value={reply} onChange={(e) => setReply(e.target.value)} />
          </label>
          <div className="kit-actions">
            <button type="submit" className="kit-button">
              Preview message
            </button>
          </div>
          <p className="kit-demo">Demo only. Nothing is sent.</p>
        </form>
      )}
    </Sheet>
  );
}
