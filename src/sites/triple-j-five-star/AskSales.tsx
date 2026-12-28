import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Sheet } from "../../kit/AskSheet";
import { addOurs, Drafts, itemLine, putBack, question, takeOff, retyped, unwanted, write, type Ask, type Draft, type Edit } from "./ask";
import { elsewhere, ISLANDS, tapped } from "./island";
import { loadSearch, ready } from "./search";

/** Their words name one island and the form says the other. Both screens say so, and one tap fixes it. The button goes then, so `onFixed` moves the keyboard somewhere that's still there. */
function WrongIsland({ draft, onDraft, onFixed }: { draft: Draft; onDraft: (next: Draft) => void; onFixed: () => void }) {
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
              onFixed();
            }}
          >
            Switch to {found.island}
          </button>
        </p>
      )}
    </div>
  );
}

/** Their words turned down the item they picked, or asked for another one only. The message leaves it out until they say to keep it. */
function StillWant({ draft, onDraft }: { draft: Draft; onDraft: (next: Draft) => void }) {
  const [, here] = useState(ready() !== null);
  const wrote = draft.about !== null && draft.text !== draft.start;
  useEffect(() => {
    if (wrote && !ready()) loadSearch().then(() => here(true), () => {});
  }, [wrote, draft.text]);
  return (
    <div role="status">
      {unwanted(draft) && (
        <p className="fs-wrong fs-still">
          <span>Do you still want {draft.about}?</span>
          <button type="button" onClick={() => onDraft({ ...draft, keep: true })} aria-label={`Keep ${draft.about} in the message`}>
            Keep
          </button>
          <button type="button" onClick={() => onDraft(takeOff(draft))} aria-label={`Remove ${draft.about} from the message`}>
            Remove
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
export function QuestionForm({ draft, onDraft, landing, onPreview }: { draft: Draft; onDraft: (next: Draft) => void; landing?: Landing; onPreview: () => void }) {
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
  const { text, island, suggest } = draft;
  const item = itemLine(draft);
  /** The button that was tapped is gone, so they carry on in the box. */
  const andWrite = (next: Draft) => {
    onDraft(next);
    form.current?.querySelector("textarea")?.focus();
  };
  const blank = (value: string) => tried && !value.trim();
  // What they had selected says whose words are whose, and only the browser's own events know it.
  const edit = useRef<Edit>(null);
  const latest = useRef({ draft, onDraft });
  useEffect(() => {
    latest.current = { draft, onDraft };
  });
  useEffect(() => {
    const box = form.current?.querySelector("textarea");
    if (!box) return;
    const before = (e: InputEvent) => {
      edit.current = { from: box.selectionStart, to: box.selectionEnd, kind: e.inputType };
    };
    const after = () => {
      const now = latest.current;
      const next = box.value === now.draft.text ? retyped(now.draft, edit.current) : null;
      if (next) now.onDraft(next);
    };
    box.addEventListener("beforeinput", before);
    box.addEventListener("input", after);
    return () => {
      box.removeEventListener("beforeinput", before);
      box.removeEventListener("input", after);
    };
  }, []);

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
      {item && (
        <p className="fs-ask-item">
          <span>
            {draft.near && <small>{item[0]}: </small>}
            {item[1]}
          </span>
          <button type="button" onClick={() => andWrite(takeOff(draft))} aria-label={`Remove ${item[1]} from the message`}>
            Remove
          </button>
        </p>
      )}
      <StillWant draft={draft} onDraft={andWrite} />
      {draft.off && (
        <button type="button" className="kit-suggest fs-back" onClick={() => andWrite(putBack(draft))}>
          Put back “{draft.about}”
        </button>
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
      <WrongIsland draft={draft} onDraft={onDraft} onFixed={() => requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[name="island"]:checked')?.focus())} />
      <Field label="Your question" hint={draft.start && !draft.off ? undefined : "Name the cut or brand, how much, and when."} missing={blank(text) && "Write your question."}>
        {(state) => <textarea name="question" rows={3} required value={text} onChange={(e) => {
              onDraft(write(draft, e.target.value, edit.current));
              edit.current = null;
            }} {...state} />}
      </Field>
      {suggest && !draft.off && !text.includes(suggest) && (
        <button
          type="button"
          className="kit-suggest"
          onClick={() => andWrite(addOurs(draft, suggest))}
        >
          Add “{suggest}”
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
      <StillWant
        draft={draft}
        onDraft={(next) => {
          onDraft(next);
          message.current?.focus({ preventScroll: true });
        }}
      />
      <WrongIsland draft={draft} onDraft={onDraft} onFixed={() => message.current?.focus({ preventScroll: true })} />
      <p className="kit-message">{[itemLine(draft)?.join(": ") ?? null, `For: ${draft.island}`, "", "Question from the website:", question(draft), "", `${draft.business} · ${draft.reply}`].filter((line) => line !== null).join("\n")}</p>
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
    <Sheet title={draft.off ? "Ask a question" : ask.title} onClose={onClose} step={preview} onStepBack={() => {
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
