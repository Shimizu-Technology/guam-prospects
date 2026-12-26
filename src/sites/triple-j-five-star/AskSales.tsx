import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Sheet } from "../../kit/AskSheet";
import { Drafts, type Ask, type Draft } from "./ask";
import { elsewhere, ISLANDS, tapped } from "./island";

/** Their words name one island and the form says the other. Both screens say so, and one tap fixes it. */
function WrongIsland({ draft, onDraft }: { draft: Draft; onDraft: (next: Draft) => void }) {
  const found = elsewhere(draft.text, draft.island);
  return (
    <div role="status">
      {found && (
        <p className="fs-wrong">
          <span>
            Your question says {found.place}
            {found.place === found.island ? "" : `, on ${found.island}`}. This is set to {draft.island}.
          </span>
          <button
            type="button"
            onClick={() => {
              tapped(found.island);
              onDraft({ ...draft, island: found.island });
            }}
          >
            Switch to {found.island}
          </button>
        </p>
      )}
    </div>
  );
}

/** One field, with a short line under it once they've tried to go on without filling it in. */
function Field({ label, hint, missing, children }: { label: string; hint?: string; missing: string | false; children: (props: { "aria-invalid"?: true; "aria-describedby"?: string }) => ReactNode }) {
  const id = useId();
  return (
    <div className="fs-field">
      <label className="kit-field">
        <span>{label}</span>
        {hint && <small>{hint}</small>}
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

export type Landing = "preview" | "question" | undefined;

/** The one question form, the same in the sheet and on the Ask page. What they write is what sales reads. Nothing is sent. */
export function QuestionForm({ draft, onDraft, onClear, landing, onPreview }: { draft: Draft; onDraft: (next: Draft) => void; onClear?: () => void; landing?: Landing; onPreview: () => void }) {
  const [tried, setTried] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const islandNote = useId();
  const button = useRef<HTMLButtonElement>(null);
  // Back from the message lands on the button that opened it, not on the page.
  useEffect(() => {
    if (landing === "preview") button.current?.focus();
    if (landing === "question") form.current?.querySelector("textarea")?.focus();
  }, [landing]);
  const set = (change: Partial<Draft>) => onDraft({ ...draft, ...change });
  const { text, island } = draft;
  const blank = (value: string) => tried && !value.trim();

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!island || [text, draft.business, draft.reply].some((v) => !v.trim())) {
      setTried(true);
      // After the notes are on the page, go to the first one that needs an answer.
      requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
      return;
    }
    onPreview();
  }
  return (
    <form ref={form} noValidate onSubmit={submit}>
      {draft.about && (
        <p className="fs-ask-item">
          <span>{draft.about}</span>
          {onClear && (
            <button type="button" onClick={onClear}>
              Remove
            </button>
          )}
        </p>
      )}
      <fieldset className="fs-islands" aria-describedby={tried && !island ? islandNote : undefined}>
        <legend>Where’s your kitchen or store?</legend>
        {ISLANDS.map((name) => (
          <label key={name}>
            <input type="radio" name="island" value={name} required checked={island === name} aria-invalid={(tried && !island) || undefined} onChange={() => {
              tapped(name);
              set({ island: name });
            }} />
            <span>{name}</span>
          </label>
        ))}
        {tried && !island && (
          <p id={islandNote} className="fs-missed">
            Pick Guam or Saipan.
          </p>
        )}
      </fieldset>
      <WrongIsland draft={draft} onDraft={onDraft} />
      <Field label="Your question" hint={draft.start ? undefined : "Name the cut or brand, how much, and when."} missing={blank(text) && "Write your question."}>
        {(state) => <textarea name="question" rows={3} required value={text} onChange={(e) => set({ text: e.target.value })} {...state} />}
      </Field>
      {draft.suggest && !text.includes(draft.suggest) && (
        <button
          type="button"
          className="kit-suggest"
          onClick={() => {
            set({ text: [text.trimEnd(), draft.suggest].filter(Boolean).join("\n") });
            // The button goes once it's used, so the next thing to do is the box.
            form.current?.querySelector("textarea")?.focus();
          }}
        >
          Add “{draft.suggest}”
        </button>
      )}
      <Field label="Your business" missing={blank(draft.business) && "Add your business name."}>
        {(state) => <input type="text" name="business" required autoComplete="organization" value={draft.business} onChange={(e) => set({ business: e.target.value })} {...state} />}
      </Field>
      <Field label="Phone or email for the reply" missing={blank(draft.reply) && "Add a phone number or an email."}>
        {(state) => <input type="text" name="reply" required autoComplete="email" value={draft.reply} onChange={(e) => set({ reply: e.target.value })} {...state} />}
      </Field>
      <div className="kit-actions">
        <button ref={button} type="submit" className="kit-button">
          Preview message
        </button>
      </div>
      <p className="kit-demo">Demo only. Nothing is sent.</p>
    </form>
  );
}

export function Preview({ draft, onDraft, onEdit, onDone, done }: { draft: Draft; onDraft: (next: Draft) => void; onEdit: () => void; onDone: (button: HTMLButtonElement) => void; done: string }) {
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
      <WrongIsland draft={draft} onDraft={onDraft} />
      <p className="kit-message">{[draft.about && `About: ${draft.about}`, `For: ${draft.island}`, "", "Question from the website:", draft.text, "", `${draft.business} · ${draft.reply}`].filter((line) => line !== null).join("\n")}</p>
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

const drafts = new Drafts();

export function AskSales({ ask, onClose }: { ask: Ask; onClose: () => void }) {
  const [draft, setDraft] = useState(() => drafts.open(ask));
  const change = (next: Draft) => {
    setDraft(next);
    drafts.save(next);
  };
  const [preview, setPreview] = useState(false);
  const [landing, setLanding] = useState<Landing>();
  return (
    <Sheet title={ask.title} onClose={onClose} step={preview} onStepBack={() => {
        setPreview(false);
        setLanding("preview");
      }}>
      {preview ? (
        // The kit's own × knows how to leave through the browser history, so Done borrows it.
        <Preview draft={draft} onDraft={change} done="Done" onEdit={() => window.history.back()} onDone={(b) => b.closest(".kit-panel")?.querySelector<HTMLButtonElement>(".kit-close")?.click()} />
      ) : (
        <QuestionForm draft={draft} onDraft={change} landing={landing} onPreview={() => setPreview(true)} />
      )}
    </Sheet>
  );
}
