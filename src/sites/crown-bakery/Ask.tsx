import { useEffect, useRef, useState, type FormEvent } from "react";
import { Sheet } from "../../kit/AskSheet";
import { CALL } from "./Frame";
import { dated } from "./days";
import { clockTime, type OrderClock } from "./order-clock";
import { cautions, message, picked, question, withoutItem } from "./question";
import { crossed } from "./rules";
import { SIZES } from "./sizes";
import { useShop, type Asking } from "./state";

const CallShop = ({ quiet }: { quiet?: boolean }) => (
  <a className="kit-button" data-quiet={quiet ? "" : undefined} href={`tel:${CALL.tel}`}>
    Call {CALL.label}
  </a>
);

/** Who is asking, kept for the visit so nobody types it twice. Never stored. */
const asker = { name: "", reply: "" };

/** What they've filled in on a sheet. Nothing here is ever filled in for them. */
interface Draft {
  words?: string;
  day?: string;
  size?: string;
  flavor?: string;
  wording?: string;
  photo?: boolean;
  /** They took the item they tapped off the message. */
  off?: boolean;
  /** When they last changed the question, to tell whether 2 pm or closing has gone by since. */
  since?: OrderClock;
}
/** Half-filled sheets, kept until the visit ends or the message is done, so Back or Close loses nothing. */
const drafts = new Map<string, Draft>();
/** A draft belongs to one item and one search. Another search for the same cake starts with its own words. */
function draftKey(about: Asking): string {
  const thing = about.kind === "item" ? `${about.item.id}${about.kitchen ? " kitchen" : ""}` : about.kind === "size" ? about.size : about.kind === "search" ? about.page : "";
  return JSON.stringify([about.kind, thing, (about.kind === "search" ? about.words : (about.typed ?? "")).trim().toLowerCase()]);
}

/** A field the sheet's heading would cut through is brought down to start just under it. */
function clearHeading(form: HTMLFormElement | null) {
  const dialog = form?.closest("[role=dialog]");
  const edge = dialog?.querySelector("h2")?.parentElement?.getBoundingClientRect().bottom ?? 0;
  const cut = [...(form?.querySelectorAll(".kit-field, .cb-check") ?? [])].map((field) => field.getBoundingClientRect()).find((field) => field.top < edge && field.bottom > edge);
  for (let up = form?.parentElement; cut && up; up = up === dialog ? null : up.parentElement) up.scrollTop -= edge - cut.top + 8;
}

/** One question about one thing, with a call link beside it. It shows a preview; nothing is sent. */
function Form({ asking, onClose }: { asking: Asking; onClose: () => void }) {
  const { now } = useShop();
  const key = draftKey(asking);
  const [draft, setDraft] = useState<Draft>(() => drafts.get(key) ?? {});
  function edit(change: Draft) {
    const next = { ...draft, ...change };
    drafts.set(key, next);
    setDraft(next);
  }
  const item = picked(asking);
  const off = item !== null && !!draft.off;
  const whole = question(asking, now);
  // Until they change it, the plain question follows the clock: an open sheet moves its own date at 2 and at 8.
  // It's about the item, so it leaves with it. Anything they typed stays.
  const opening = off && !(asking.kind !== "search" && asking.typed?.trim()) ? "" : whole.text;
  const { words = opening, day = "", size = "", flavor = "", wording = "", photo = false } = draft;
  const answers = { question: words, day, size, flavor, wording, photo };
  const { asking: asked, about } = off ? withoutItem(asking, now, answers) : { asking, about: whole };
  const { title, rows, terms, suggest, when, cake, to } = about;
  const [opened] = useState(now);
  const gone = draft.words === undefined ? null : crossed(draft.since ?? opened, now);
  // The 2 pm cutoff is about bread.
  const passed = gone === "cutoff" && !(asked.kind === "supply" || (asked.kind === "item" && asked.item.lead)) ? null : gone;
  // The bakery's own rules for the day they asked for. They stand beside the day and never change it.
  const beside = cautions(asked, now, answers);
  const [name, setName] = useState(asker.name);
  const [reply, setReply] = useState(asker.reply);
  const [preview, setPreview] = useState(false);
  const shownPreview = useRef<HTMLDivElement>(null);
  const previewButton = useRef<HTMLButtonElement>(null);
  const previewed = useRef(false);
  const form = useRef<HTMLFormElement>(null);
  const editing = useRef(false);
  useEffect(() => {
    if (!preview) {
      if (!previewed.current) return;
      // Edit starts at the first field. Back lands on the button that opened the message.
      if (editing.current) form.current?.querySelector<HTMLElement>("input, select, textarea")?.focus();
      else {
        previewButton.current?.focus();
        clearHeading(form.current);
        // Safari scrolls to the button a frame later.
        requestAnimationFrame(() => clearHeading(form.current));
      }
      editing.current = false;
      return;
    }
    previewed.current = true;
    const box = shownPreview.current;
    if (!box) return;
    // The form may have been scrolled; the preview is read from its first line.
    for (let up = box.parentElement; up && up.getAttribute("role") !== "dialog"; up = up.parentElement) up.scrollTop = 0;
    box.focus({ preventScroll: true });
  }, [preview]);

  /** "Tomorrow" becomes its date once they leave the field, so it still means the same day after midnight. */
  function fixDay() {
    const fixed = dated(day, now);
    if (fixed !== day) edit({ day: fixed });
  }
  const submit = (e: FormEvent) => {
    e.preventDefault();
    Object.assign(asker, { name, reply });
    fixDay();
    setPreview(true);
  };
  const box = useRef<HTMLTextAreaElement>(null);
  function addSuggestion() {
    edit({ words: `${words.trimEnd()}\n${suggest}`, since: now });
    // The button goes once it's used, so the next thing to do is the box.
    box.current?.focus();
  }
  function takeOff(next: boolean) {
    edit({ off: next });
    // The button that was tapped is gone, so carry on in the box.
    box.current?.focus();
  }
  const caution = (beside.length > 0 || passed) && (
    <div className="cb-moved" role="status">
      {beside.map((line) => (
        <p key={line}>{line}</p>
      ))}
      {passed && <p>{`It’s ${clockTime(now.minutes)} now, and ${passed === "cutoff" ? "the 2 pm cutoff has passed" : "the shop has closed"}. Check your question still fits.`}</p>}
    </div>
  );

  return (
    <Sheet title={title} onClose={onClose} step={preview} onStepBack={() => setPreview(false)}>
      {preview ? (
        <div ref={shownPreview} tabIndex={-1} style={{ outline: "none" }}>
          <p>
            <strong>Demo only. Nothing was sent.</strong> This message would go to <strong className="cb-address">{to}</strong>
          </p>
          {caution}
          <p className="kit-message">{message(about, { ...answers, name, reply })}</p>
          <div className="kit-actions">
            <CallShop />
            <button type="button" className="kit-button" data-quiet="" onClick={() => {
                editing.current = true;
                window.history.back();
              }}>
              Edit
            </button>
            <button
              type="button"
              className="kit-button"
              data-quiet=""
              onClick={() => {
                drafts.delete(key);
                onClose();
              }}
            >
              Done
            </button>
          </div>
        </div>
      ) : (
        <form ref={form} onSubmit={submit}>
          <div className="cb-facts">
            <dl className="kit-rows">
              {item && !off && (
                <div data-remove>
                  <dt>Item</dt>
                  <dd>{item}</dd>
                  <dd>
                    <button type="button" className="kit-remove" onClick={() => takeOff(true)} aria-label={`Remove ${item} from the message`}>
                      Remove
                    </button>
                  </dd>
                </div>
              )}
              {[...rows, ["Goes to", to] as [string, string]].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
            {item && off && (
              <button type="button" className="kit-suggest" onClick={() => takeOff(false)}>
                Put back “{item}”
              </button>
            )}
            {terms && (
              <details className="cb-terms-fold">
                <summary>{terms[0]![0] === "Photo" ? "Photo, delivery and deposit" : "Notice, photo, delivery and deposit"}</summary>
                <dl className="kit-rows">
                  {terms.map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </details>
            )}
          </div>
          <label className="kit-field">
            <span>Your question</span>
            <textarea ref={box} rows={3} required value={words} onChange={(e) => edit({ words: e.target.value, since: now })} />
          </label>
          {suggest && words.trim() && !words.includes(suggest) && (
            <button type="button" className="kit-suggest" onClick={addSuggestion}>
              Add “{suggest}”
            </button>
          )}
          {/* Beside whatever named the day: their words, or the field for it. */}
          {!day && caution}
          {when && (
            <fieldset className="cb-known">
              <legend>If you know it</legend>
              <div className="cb-pair">
                <label className="kit-field">
                  <span>{cake ? "Pickup or delivery day" : "Pickup day and time"}</span>
                  <input type="text" autoComplete="off" placeholder={cake ? "Pickup, Saturday 3 pm" : "Saturday, 3 pm"} value={day} onChange={(e) => edit({ day: e.target.value })} onBlur={fixDay} />
                </label>
                {cake?.size && (
                  <label className="kit-field cb-select">
                    <span>Size and servings</span>
                    <select value={size} onChange={(e) => edit({ size: e.target.value })}>
                      <option value="">Not sure yet</option>
                      {SIZES.map((s) => (
                        <option key={s.name} value={s.name}>
                          {s.name}, {s.serves}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {cake?.flavor && (
                  <label className="kit-field">
                    <span>Flavor</span>
                    <input type="text" autoComplete="off" placeholder="Carrot cake" value={flavor} onChange={(e) => edit({ flavor: e.target.value })} />
                  </label>
                )}
                {cake && (
                  <label className="kit-field">
                    <span>Wording and color</span>
                    <input type="text" autoComplete="off" placeholder="Happy 7th, in pink" value={wording} onChange={(e) => edit({ wording: e.target.value })} />
                  </label>
                )}
              </div>
              {day && caution}
              {cake && (
                <label className="cb-check">
                  <input type="checkbox" checked={photo} onChange={(e) => edit({ photo: e.target.checked })} />
                  <span>I’ll email a photo to print on top</span>
                </label>
              )}
            </fieldset>
          )}
          <div className="kit-pair">
            <label className="kit-field">
              <span>Name or business</span>
              <input type="text" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            </label>
            <label className="kit-field">
              <span>Phone or email</span>
              <input type="text" required autoComplete="email" value={reply} onChange={(e) => setReply(e.target.value)} />
            </label>
          </div>
          <div className="kit-actions">
            <button ref={previewButton} type="submit" className="kit-button">
              Preview message
            </button>
            <CallShop quiet />
          </div>
          <p className="kit-demo">Demo only. Nothing is sent.</p>
        </form>
      )}
    </Sheet>
  );
}

export function Ask({ about, onClose }: { about: Asking; onClose: () => void }) {
  return <Form asking={about} onClose={onClose} />;
}
