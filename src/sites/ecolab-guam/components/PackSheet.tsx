import { useEffect, useRef, useState, type FormEvent } from "react";
import { Sheet } from "../../../kit/AskSheet";
import type { AskAbout } from "../ask";
import { BRANCH } from "../data";

const ANY = "Not sure yet";

/** Who is asking, kept for the visit the way the kit's own sheet does. Never stored. */
const asker = { business: "", reply: "" };

/** The kit's question sheet with one more question in front: which pack. Nothing is sent. */
export function PackSheet({ ask, packs, onClose }: { ask: AskAbout; packs: string[]; onClose: () => void }) {
  const [pack, setPack] = useState(ask.pack ?? ANY);
  const [text, setText] = useState(ask.question);
  const [business, setBusiness] = useState(asker.business);
  const [reply, setReply] = useState(asker.reply);
  const [preview, setPreview] = useState(false);
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (preview) previewRef.current?.focus();
  }, [preview]);

  function submit(e: FormEvent) {
    e.preventDefault();
    Object.assign(asker, { business, reply });
    setPreview(true);
  }

  const rows = [...ask.about, ["Pack", pack] as const];
  const message = [...rows.map(([label, value]) => `${label}: ${value}`), "", text, "", `${business} · ${reply}`].join("\n");

  return (
    <Sheet title={ask.title} onClose={onClose} step={preview} onStepBack={() => setPreview(false)}>
      {preview ? (
        <div ref={previewRef} tabIndex={-1} style={{ outline: "none" }}>
          <p>
            <strong>Demo only. Nothing was sent.</strong> This is the message {BRANCH.name} would get:
          </p>
          <p className="kit-message">{message}</p>
          <div className="kit-actions">
            <a className="kit-button" href={BRANCH.phoneHref}>
              Call {BRANCH.phone}
            </a>
            <button type="button" className="kit-button" data-quiet="" onClick={() => window.history.back()}>
              Edit
            </button>
            <button type="button" className="kit-button" data-quiet="" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit}>
          <fieldset className="eg-pick">
            <legend>Which pack?</legend>
            {[...packs, ANY].map((p) => (
              <label key={p}>
                <input type="radio" name="pack" checked={p === pack} onChange={() => setPack(p)} />
                {p}
              </label>
            ))}
          </fieldset>
          <label className="kit-field">
            <span>Your question</span>
            <textarea rows={2} required value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <label className="kit-field">
            <span>Your business</span>
            <input type="text" required autoComplete="organization" value={business} onChange={(e) => setBusiness(e.target.value)} />
          </label>
          <label className="kit-field">
            <span>Phone or email for the reply</span>
            <input type="text" required autoComplete="email" value={reply} onChange={(e) => setReply(e.target.value)} />
          </label>
          <div className="kit-actions">
            <button type="submit" className="kit-button">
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
