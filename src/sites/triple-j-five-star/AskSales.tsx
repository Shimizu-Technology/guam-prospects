import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Sheet } from "../../kit/AskSheet";
import { draftOf, questionFor, rememberWho, type Ask, type Draft } from "./ask";
import { useIsland, type Island } from "./island";

const ISLANDS: Island[] = ["Guam", "Saipan"];

/** One field, with a short line under it once they've tried to go on without filling it in. */
function Field({ label, missing, children }: { label: string; missing: string | false; children: (props: { "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode }) {
  const id = useId();
  return (
    <div className="fs-field">
      <label className="kit-field">
        <span>{label}</span>
        {children(missing ? { "aria-invalid": true, "aria-describedby": id } : {})}
      </label>
      {missing && (
        <p id={id} className="fs-missed">
          {missing}
        </p>
      )}
    </div>
  );
}

/** The one question form, the same in the sheet and on the Ask page. Nothing is sent. */
export function QuestionForm({ draft, onDraft, fixed = false, onPreview }: { draft: Draft; onDraft: (next: Draft) => void; fixed?: boolean; onPreview: () => void }) {
  const [island, setIsland] = useIsland();
  const [tried, setTried] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const islandNote = useId();
  const set = (change: Partial<Draft>) => onDraft({ ...draft, ...change });
  const text = draft.text ?? questionFor(draft.item, island);
  const blank = (value: string) => tried && !value.trim();

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!island || [draft.item, text, draft.business, draft.reply].some((v) => !v.trim())) {
      setTried(true);
      // After the notes are on the page, go to the first one that needs an answer.
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    rememberWho(draft);
    onPreview();
  }
  return (
    <form ref={form} noValidate onSubmit={submit}>
      {fixed ? (
        <p className="fs-ask-item">{draft.item}</p>
      ) : (
        <Field label="Cut, brand or item" missing={blank(draft.item) && "Add a cut, brand or item."}>
          {(state) => <input type="text" required value={draft.item} onChange={(e) => set({ item: e.target.value })} {...state} />}
        </Field>
      )}
      <fieldset className="fs-islands" aria-describedby={tried && !island ? islandNote : undefined}>
        <legend>Where’s your kitchen or store?</legend>
        {ISLANDS.map((name) => (
          <label key={name}>
            <input type="radio" name="island" value={name} required checked={island === name} aria-invalid={(tried && !island) || undefined} onChange={() => setIsland(name)} />
            <span>{name}</span>
          </label>
        ))}
        {tried && !island && (
          <p id={islandNote} className="fs-missed">
            Pick Guam or Saipan.
          </p>
        )}
      </fieldset>
      <Field label="Your question" missing={blank(text) && "Write your question."}>
        {(state) => <textarea rows={3} required value={text} onChange={(e) => set({ text: e.target.value })} {...state} />}
      </Field>
      <Field label="Your business" missing={blank(draft.business) && "Add your business name."}>
        {(state) => <input type="text" required autoComplete="organization" value={draft.business} onChange={(e) => set({ business: e.target.value })} {...state} />}
      </Field>
      <Field label="Phone or email for the reply" missing={blank(draft.reply) && "Add a phone number or an email."}>
        {(state) => <input type="text" required autoComplete="email" value={draft.reply} onChange={(e) => set({ reply: e.target.value })} {...state} />}
      </Field>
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
  useEffect(() => {
    // Start the message at its first line, not wherever the form was scrolled to.
    message.current?.closest(".kit-panel-body")?.scrollTo(0, 0);
    message.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div ref={message} tabIndex={-1} className="fs-preview">
      <p>
        <strong>Demo only. Nothing was sent.</strong> This is what sales would get:
      </p>
      <p className="kit-message">{`About: ${draft.item}\nFor: ${island}\n\n${draft.text ?? questionFor(draft.item, island)}\n\n${draft.business} · ${draft.reply}`}</p>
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
