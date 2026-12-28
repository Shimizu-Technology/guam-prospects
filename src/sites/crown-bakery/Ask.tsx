import { useEffect, useRef, useState, type FormEvent } from "react";
import { Sheet } from "../../kit/AskSheet";
import { CALL } from "./Frame";
import { clockTime } from "./order-clock";
import { addOffer, backToFirst, bringBack, formFor, keepIt, messageFor, sendTo, stillAsking, takeOff, tapAgain, typeWords, type Draft } from "./draft";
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
  const { now, shown, trial } = useShop();
  const key = draftKey(asking);
  const [draft, setDraft] = useState<Draft>(() => tapAgain(drafts.get(key) ?? {}));
  function edit(change: Draft) {
    const next = { ...draft, ...change };
    drafts.set(key, next);
    setDraft(next);
    setStill(false);
  }
  /** Their words may have moved on from the item, so it's asked before anything is shown as their message. */
  const [still, setStill] = useState(false);
  const keep = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (still) keep.current?.focus();
  }, [still]);
  const form = formFor(asking, draft, now, trial ? shown : undefined);
  const { about, asked, item, off, instead, first, elsewhere, words, offers, fields, notes, leave } = form;
  const { title, rows, terms, cake, to } = about;
  const { day, size, flavor, wording, photo } = fields;
  const [opened] = useState(now);
  const gone = draft.words === undefined ? null : crossed(draft.since ?? opened, now);
  // The 2 pm cutoff is about bread.
  const passed = gone === "cutoff" && !(asked.kind === "supply" || (asked.kind === "item" && asked.item.lead)) ? null : gone;
  const [name, setName] = useState(asker.name);
  const [reply, setReply] = useState(asker.reply);
  const [preview, setPreview] = useState(false);
  const shownPreview = useRef<HTMLDivElement>(null);
  const previewButton = useRef<HTMLButtonElement>(null);
  const previewed = useRef(false);
  const sheet = useRef<HTMLFormElement>(null);
  const editing = useRef(false);
  useEffect(() => {
    if (!preview) {
      if (!previewed.current) return;
      // Edit starts at the first field. Back lands on the button that opened the message.
      if (editing.current) sheet.current?.querySelector<HTMLElement>("input, select, textarea")?.focus();
      else {
        previewButton.current?.focus();
        clearHeading(sheet.current);
        // Safari scrolls to the button a frame later.
        requestAnimationFrame(() => clearHeading(sheet.current));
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

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (stillAsking(draft, form, now)) return still ? keep.current?.focus() : setStill(true);
    setPreview(true);
  };
  const box = useRef<HTMLTextAreaElement>(null);
  /** The button that was tapped goes, so the next thing to do is the box. */
  function change(next: Draft) {
    edit(next);
    box.current?.focus();
  }
  // How we read their day and the bakery's own rules for it. They stand beside the day and never change it.
  const caution = (notes.length > 0 || passed) && (
    <div className="cb-moved" role="status">
      {notes.map((line) => (
        <p key={line}>{line}</p>
      ))}
      {passed && <p>{`It’s ${clockTime(now.minutes)} now, and ${passed === "cutoff" ? "the 2 pm cutoff has passed" : "the shop has closed"}. Check your question still fits.`}</p>}
    </div>
  );

  const without = leave.length > 0 && (
    <div className="cb-moved" role="status">
      {leave.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </div>
  );

  return (
    <Sheet title={title} onClose={onClose} step={preview} onStepBack={() => setPreview(false)}>
      {preview ? (
        <div ref={shownPreview} tabIndex={-1} style={{ outline: "none" }}>
          <p>
            <strong>Demo only. Nothing was sent.</strong> This message would go to <strong className="cb-address">{to}</strong>
          </p>
          {without}
          {caution}
          <p className="kit-message">{messageFor(form, { name, reply })}</p>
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
        <form ref={sheet} onSubmit={submit} data-one={(rows.length === 0 && !terms) || undefined}>
          <div className="cb-facts">
            <dl className="kit-rows">
              {item && !off && (
                <div data-remove>
                  <dt>{asked.kind === "item" && asked.closest && asked.typed ? "Closest item" : "Item"}</dt>
                  <dd>{item}</dd>
                  <dd>
                    <button type="button" className="kit-remove" onClick={() => change(takeOff(draft, form))} aria-label={`Remove ${item} from the message`}>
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
              <button type="button" className="kit-suggest" onClick={() => change(bringBack(draft, form))}>
                Put back “{item}”
              </button>
            )}
            {instead && <p className="cb-instead">{instead}</p>}
            {first && (
              <button type="button" className="kit-suggest" onClick={() => change(backToFirst(draft))}>
                Go back to {first}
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
            <textarea ref={box} rows={3} required value={words} onChange={(e) => edit(typeWords(draft, form, e.target.value, now))} />
          </label>
          {without}
          {elsewhere && (
            <button type="button" className="kit-suggest" onClick={() => change(sendTo(draft, elsewhere))}>
              Send to {elsewhere} instead
            </button>
          )}
          {offers.map((offer) => (
            <button key={offer} type="button" className="kit-suggest" onClick={() => change(addOffer(draft, form, offer, now))}>
              Add “{offer}”
            </button>
          ))}
          {/* Beside whatever named the day: their words, or the field for it. */}
          {!day && caution}
          {day !== undefined && (
            <fieldset className="cb-known">
              <legend>If you know it</legend>
              <div className="cb-pair">
                <label className="kit-field">
                  <span>{cake ? "Pickup or delivery day" : "Pickup day and time"}</span>
                  <input type="text" autoComplete="off" placeholder={cake ? "Pickup, Saturday 3 pm" : "Saturday, 3 pm"} value={day} onChange={(e) => edit({ day: e.target.value, dayAt: now })} />
                </label>
                {size !== undefined && (
                  <label className="kit-field cb-select">
                    <span>Size and servings</span>
                    <select value={size} onChange={(e) => edit({ size: e.target.value })}>
                      {asked.kind !== "size" && <option value="">Not sure yet</option>}
                      {SIZES.map((s) => (
                        <option key={s.name} value={s.name}>
                          {s.name}, {s.serves}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {flavor !== undefined && (
                  <label className="kit-field">
                    <span>Flavor</span>
                    <input type="text" autoComplete="off" placeholder="Carrot cake" value={flavor} onChange={(e) => edit({ flavor: e.target.value })} />
                  </label>
                )}
                {wording !== undefined && (
                  <label className="kit-field">
                    <span>Wording and color</span>
                    <input type="text" autoComplete="off" placeholder="Happy 7th, in pink" value={wording} onChange={(e) => edit({ wording: e.target.value })} />
                  </label>
                )}
              </div>
              {day && caution}
              {photo !== undefined && (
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
              <input type="text" required autoComplete="name" value={name} onChange={(e) => setName((asker.name = e.target.value))} />
            </label>
            <label className="kit-field">
              <span>Phone or email</span>
              <input type="text" required autoComplete="email" value={reply} onChange={(e) => setReply((asker.reply = e.target.value))} />
            </label>
          </div>
          {still && item && (
            <div className="cb-still" role="group" aria-labelledby="cb-still">
              <p id="cb-still">Still asking about {item}?</p>
              <button
                ref={keep}
                type="button"
                className="kit-button"
                onClick={() => {
                  edit(keepIt(draft, form));
                  setPreview(true);
                }}
              >
                Keep it
              </button>
              <button type="button" className="kit-button" data-quiet="" onClick={() => change(takeOff(draft, form))}>
                Remove it
              </button>
            </div>
          )}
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
