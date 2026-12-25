import { useEffect, useRef, useState, type FormEvent } from "react";
import { Sheet } from "../../kit/AskSheet";
import type { Ask } from "./ask";
import { useIsland, type Island } from "./island";

const ISLANDS: Island[] = ["Guam", "Saipan"];

/**
 * The one question form. It's the kit's sheet with the same steps as its AskSheet, plus the one
 * thing sales here has to know first: Guam or Saipan. Nothing is sent.
 */
export function AskSales({ ask, onClose }: { ask: Ask; onClose: () => void }) {
  const [island, setIsland] = useIsland();
  const [item, setItem] = useState(ask.item ?? "");
  const [text, setText] = useState(ask.question);
  const [business, setBusiness] = useState("");
  const [reply, setReply] = useState("");
  const [preview, setPreview] = useState(false);
  const message = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (preview) message.current?.focus();
  }, [preview]);

  function submit(e: FormEvent) {
    e.preventDefault();
    setPreview(true);
  }

  return (
    <Sheet title={ask.title} onClose={onClose} step={preview} onStepBack={() => setPreview(false)}>
      {preview ? (
        <div ref={message} tabIndex={-1} className="fs-preview">
          <p>
            <strong>Demo only. Nothing was sent.</strong> This is what sales would get:
          </p>
          <p className="kit-message">{`About: ${item}\nFor: ${island}\n\n${text}\n\n${business} · ${reply}`}</p>
          <div className="kit-actions">
            <button type="button" className="kit-button" data-quiet="" onClick={() => window.history.back()}>
              Edit
            </button>
            {/* The kit's own × knows how to leave through the browser history, so Done borrows it. */}
            <button type="button" className="kit-button" onClick={(e) => e.currentTarget.closest(".kit-panel")?.querySelector<HTMLButtonElement>(".kit-close")?.click()}>
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit}>
          {ask.item ? (
            <p className="fs-ask-item">{item}</p>
          ) : (
            <label className="kit-field">
              <span>Cut, brand or item</span>
              <input type="text" required value={item} onChange={(e) => setItem(e.target.value)} />
            </label>
          )}
          <fieldset className="fs-islands">
            <legend>Where’s your kitchen or store?</legend>
            {ISLANDS.map((name) => (
              <label key={name}>
                <input type="radio" name="island" value={name} checked={island === name} onChange={() => setIsland(name)} />
                <span>{name}</span>
              </label>
            ))}
          </fieldset>
          <label className="kit-field">
            <span>Your question</span>
            <textarea rows={3} required value={text} onChange={(e) => setText(e.target.value)} />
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
          <p className="kit-demo">Demo only. Nothing is sent.</p>
        </form>
      )}
    </Sheet>
  );
}
