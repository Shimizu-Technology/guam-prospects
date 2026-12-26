import { useEffect, useRef, useState, type FormEvent } from "react";
import { Sheet } from "../../kit/AskSheet";
import { messageFor, QUESTION, type Ask } from "./ask";
import { BUSINESS } from "./data";

/** Who's asking, kept for the visit so they type it once. Never stored. */
let sender: { business: string; reply: string } | undefined;
/** A question they changed, kept for the visit. A new search or another item starts with its own words. */
const drafts = new Map<string, { question: string; values: Record<string, string> }>();
/** The messages whose item was taken off, kept the same way. */
const takenOff = new Set<string>();
/** Where our plain question starts in each box, or -1 once they change it. It's followed by place, because they can type the same words. */
const spot = new Map<string, number>();
/** What Remove took out of the box and what it left, so Put back restores it when nothing changed in between. */
const cut = new Map<string, { before: string; after: string; start: number }>();

/** Where a sentence that started at `start` is after an edit, or -1 if the edit touched it. */
function follow(before: string, after: string, start: number, length: number): number {
  let same = 0;
  while (same < before.length && same < after.length && before[same] === after[same]) same += 1;
  if (same >= start + length) return start;
  let tail = 0;
  while (tail < before.length && tail < after.length && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail += 1;
  return before.length - tail <= start ? start + after.length - before.length : -1;
}
/** What they tapped to get here, as the first row. */
const PICKED = new Set(["Item", "Closest item listed", "Brand", "Maker", "Printing"]);

/**
 * The kit's Ask sheet, with what this business's own machine form has and the kit's doesn't: a box for the model, and a hint beside the question.
 * One question about one thing. Nothing is sent.
 */
export function AskForm({ ask, onClose }: { ask: Ask; onClose: () => void }) {
  const { title, about, fields = [], hint, question, suggest, ours } = ask;
  const [key] = useState(() => JSON.stringify([title, about, question]));
  const [draft, setDraft] = useState(() => {
    if (!drafts.has(key) && !takenOff.has(key) && ours !== undefined && suggest === undefined && !spot.has(key)) spot.set(key, question.lastIndexOf(ours));
    return drafts.get(key) ?? { question, values: {} };
  });
  const [business, setBusiness] = useState(() => sender?.business || ask.business || "");
  const [reply, setReply] = useState(() => sender?.reply ?? "");
  const [preview, setPreview] = useState(false);
  // Someone taps Taro, then writes "no taro, just matcha". They can take the item off, and put it back.
  const [off, setOff] = useState(() => takenOff.has(key));
  const picked = about[0] && PICKED.has(about[0][0]) ? about[0][1] : undefined;
  const rows = off ? [] : about;
  const message = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const previewed = useRef(false);

  useEffect(() => {
    if (!preview) {
      // Back from the message lands on the button that opened it.
      if (previewed.current) button.current?.focus();
      return;
    }
    previewed.current = true;
    message.current?.closest(".kit-panel-body")?.scrollTo(0, 0);
    message.current?.focus({ preventScroll: true });
  }, [preview]);

  const start = () => spot.get(key) ?? -1;

  function write(next: typeof draft) {
    if (ours && start() >= 0) {
      const at = follow(draft.question, next.question, start(), ours.length);
      // Pasted back with something on both sides of it, it's still ours when it's there once.
      const only = next.question.indexOf(ours) === next.question.lastIndexOf(ours) ? next.question.indexOf(ours) : -1;
      spot.set(key, at >= 0 ? at : only);
    }
    setDraft(next);
    if (next.question === question && !Object.values(next.values).some(Boolean)) drafts.delete(key);
    else drafts.set(key, next);
  }

  function takeOff(next: boolean) {
    setOff(next);
    if (next) {
      takenOff.add(key);
      // Our own question asks about that item, so it goes too, wherever they wrote around it. Their words never do, even when they're the same.
      const before = draft.question;
      const at = start();
      if (ours && at >= 0) {
        const head = before.slice(0, at);
        const tail = before.slice(at + ours.length);
        const gap = head.trim() && tail.trim() ? (/\n\s*$/.test(head) || /^\s*\n/.test(tail) ? "\n" : " ") : "";
        const after = head.trimEnd() + gap + tail.trimStart();
        cut.set(key, { before, after, start: at });
        write({ ...draft, question: after });
        spot.set(key, -1);
      }
    } else {
      takenOff.delete(key);
      const gone = cut.get(key);
      if (gone?.after === draft.question) {
        write({ ...draft, question: gone.before });
        spot.set(key, gone.start);
      }
      cut.delete(key);
    }
    // The button they tapped is gone, so carry on in the box.
    box.current?.focus();
  }

  /** Kept as they type, so Back before the preview doesn't lose it. */
  function from(next: { business: string; reply: string }) {
    setBusiness(next.business);
    setReply(next.reply);
    sender = next;
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    sender = { business, reply };
    setPreview(true);
  }

  return (
    <Sheet title={off ? QUESTION : title} onClose={onClose} step={preview} onStepBack={() => setPreview(false)}>
      {preview ? (
        <div ref={message} tabIndex={-1} style={{ outline: "none" }}>
          <p>
            <strong>Demo only. Nothing was sent.</strong> This is the message {BUSINESS.name} would get:
          </p>
          <p className="kit-message">{messageFor({ ...ask, about: rows }, { ...draft, from: `${business} · ${reply}` })}</p>
          <div className="kit-actions">
            <a className="kit-button" href={BUSINESS.tel}>
              Call {BUSINESS.phone}
            </a>
            <button type="button" className="kit-button" data-quiet="" onClick={() => window.history.back()}>
              Edit
            </button>
            <button
              type="button"
              className="kit-button"
              data-quiet=""
              onClick={() => {
                drafts.delete(key);
                takenOff.delete(key);
                spot.delete(key);
                cut.delete(key);
                // Past the message and the sheet, the way × leaves.
                window.history.go(-2);
              }}
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit}>
          <dl className="kit-rows">
            {[...rows, ["Goes to", `${BUSINESS.name} · ${BUSINESS.email}`] as const].map(([label, value], i) => {
              const removable = i === 0 && !off && picked !== undefined;
              return (
                <div key={label} data-remove={removable || undefined}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                  {removable && (
                    <dd>
                      <button type="button" className="kit-remove" onClick={() => takeOff(true)} aria-label={`Remove ${value} from the message`}>
                        Remove
                      </button>
                    </dd>
                  )}
                </div>
              );
            })}
          </dl>
          {off && picked && (
            <button type="button" className="kit-suggest" onClick={() => takeOff(false)}>
              Put back “{picked}”
            </button>
          )}
          {fields.map(({ label, required }) => (
            <label className="kit-field" key={label}>
              <span>
                {label}
                {!required && <small> (optional)</small>}
              </span>
              <input type="text" name={label.toLowerCase()} autoComplete="off" required={required} value={draft.values[label] ?? ""} onChange={(e) => write({ ...draft, values: { ...draft.values, [label]: e.target.value } })} />
            </label>
          ))}
          <label className="kit-field">
            <span>Your question</span>
            {hint && <small>{hint}</small>}
            <textarea ref={box} name="question" rows={3} required value={draft.question} onChange={(e) => write({ ...draft, question: e.target.value })} />
          </label>
          {ours && !off && !draft.question.includes(ours) && (
            <button
              type="button"
              className="kit-suggest"
              onClick={() => {
                const next = [draft.question.trimEnd(), ours].filter(Boolean).join("\n");
                write({ ...draft, question: next });
                spot.set(key, next.length - ours.length);
                // The button goes once it's used, so the next thing to do is the box.
                box.current?.focus();
              }}
            >
              Add “{ours}”
            </button>
          )}
          <div className="kit-pair">
            <label className="kit-field">
              <span>Your business</span>
              <input type="text" name="organization" required autoComplete="organization" value={business} onChange={(e) => from({ business: e.target.value, reply })} />
            </label>
            <label className="kit-field">
              <span>Phone or email for the reply</span>
              <input type="text" name="reply" required autoComplete="email" value={reply} onChange={(e) => from({ business, reply: e.target.value })} />
            </label>
          </div>
          <div className="kit-actions">
            <button ref={button} type="submit" className="kit-button">
              Preview message
            </button>
          </div>
          <p className="kit-demo">Demo only. Nothing is sent.</p>
        </form>
      )}
    </Sheet>
  );
}
