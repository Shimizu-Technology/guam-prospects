import { useEffect, useRef, useState, type FormEvent } from "react";
import { Sheet } from "../../kit/AskSheet";
import { draftOf, type Ask, type Draft } from "./ask";
import { useIsland, type Island } from "./island";

const ISLANDS: Island[] = ["Guam", "Saipan"];

/** The one question form, the same in the sheet and on the Ask page. Nothing is sent. */
export function QuestionForm({ draft, onDraft, fixed = false, onPreview }: { draft: Draft; onDraft: (next: Draft) => void; fixed?: boolean; onPreview: () => void }) {
  const [island, setIsland] = useIsland();
  const set = (change: Partial<Draft>) => onDraft({ ...draft, ...change });
  function submit(e: FormEvent) {
    e.preventDefault();
    onPreview();
  }
  return (
    <form onSubmit={submit}>
      {fixed ? (
        <p className="fs-ask-item">{draft.item}</p>
      ) : (
        <label className="kit-field">
          <span>Cut, brand or item</span>
          <input type="text" required value={draft.item} onChange={(e) => set({ item: e.target.value })} />
        </label>
      )}
      <fieldset className="fs-islands">
        <legend>Where’s your kitchen or store?</legend>
        {ISLANDS.map((name) => (
          <label key={name}>
            <input type="radio" name="island" value={name} required checked={island === name} onChange={() => setIsland(name)} />
            <span>{name}</span>
          </label>
        ))}
      </fieldset>
      <label className="kit-field">
        <span>Your question</span>
        <textarea rows={3} required value={draft.text} onChange={(e) => set({ text: e.target.value })} />
      </label>
      <label className="kit-field">
        <span>Your business</span>
        <input type="text" required autoComplete="organization" value={draft.business} onChange={(e) => set({ business: e.target.value })} />
      </label>
      <label className="kit-field">
        <span>Phone or email for the reply</span>
        <input type="text" required autoComplete="email" value={draft.reply} onChange={(e) => set({ reply: e.target.value })} />
      </label>
      <div className="kit-actions">
        <button type="submit" className="kit-button">
          Preview message
        </button>
      </div>
      <p className="kit-demo">Demo only. Nothing is sent.</p>
    </form>
  );
}

export function Preview({ draft, onEdit, onDone, done }: { draft: Draft; onEdit: () => void; onDone: (button: HTMLButtonElement) => void; done: string }) {
  const [island] = useIsland();
  const message = useRef<HTMLDivElement>(null);
  useEffect(() => message.current?.focus(), []);
  return (
    <div ref={message} tabIndex={-1} className="fs-preview">
      <p>
        <strong>Demo only. Nothing was sent.</strong> This is what sales would get:
      </p>
      <p className="kit-message">{`About: ${draft.item}\nFor: ${island}\n\n${draft.text}\n\n${draft.business} · ${draft.reply}`}</p>
      <div className="kit-actions">
        <button type="button" className="kit-button" data-quiet="" onClick={onEdit}>
          Edit
        </button>
        <button type="button" className="kit-button" onClick={(e) => onDone(e.currentTarget)}>
          {done}
        </button>
      </div>
    </div>
  );
}

export function AskSales({ ask, onClose }: { ask: Ask; onClose: () => void }) {
  const [draft, setDraft] = useState(() => draftOf(ask));
  const [preview, setPreview] = useState(false);
  return (
    <Sheet title={ask.title} onClose={onClose} step={preview} onStepBack={() => setPreview(false)}>
      {preview ? (
        // The kit's own × knows how to leave through the browser history, so Done borrows it.
        <Preview draft={draft} done="Done" onEdit={() => window.history.back()} onDone={(b) => b.closest(".kit-panel")?.querySelector<HTMLButtonElement>(".kit-close")?.click()} />
      ) : (
        <QuestionForm draft={draft} onDraft={setDraft} fixed={ask.item !== null} onPreview={() => setPreview(true)} />
      )}
    </Sheet>
  );
}
