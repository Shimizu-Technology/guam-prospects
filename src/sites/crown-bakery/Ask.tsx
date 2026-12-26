import { useEffect, useRef, useState, type FormEvent } from "react";
import { Sheet } from "../../kit/AskSheet";
import { CALL } from "./Frame";
import { question, message, SHOP_EMAIL } from "./question";
import { clockTime, doors, type OrderClock } from "./order-clock";
import { SIZES } from "./sizes";
import { useShop, type Asking } from "./state";

const CallShop = ({ quiet }: { quiet?: boolean }) => (
  <a className="kit-button" data-quiet={quiet ? "" : undefined} href={`tel:${CALL.tel}`}>
    Call {CALL.label}
  </a>
);

/** Who is asking, kept for the visit so nobody types it twice. Never stored. */
const asker = { name: "", reply: "" };

/** What they've typed on a sheet. Anything left out still shows what the sheet suggests. */
interface Draft {
  words?: string;
  day?: string;
  size?: string;
  flavor?: string;
  wording?: string;
  photo?: boolean;
  /** When they first changed the question, to tell whether its dates have moved since. */
  since?: OrderClock;
}
/** Half-filled sheets, kept until the visit ends or the message is done, so Back or Close loses nothing. */
const drafts = new Map<string, Draft>();
const sheetKey = (about: Asking) =>
  about.kind === "item" ? `${about.item.id} ${about.kitchen || about.bulk ? "kitchen" : ""}` : about.kind === "size" ? `size ${about.size}` : about.kind === "search" ? `search ${about.words.trim().toLowerCase()}` : "supply";

const datesIn = (text = "") => (text.match(/\w+day,\s\w+\s\d+/g) ?? []).join();

/** One question about one thing, with a call link beside it. It shows a preview; nothing is sent. */
function Form({ asking, onClose }: { asking: Asking; onClose: () => void }) {
  const { now } = useShop();
  const about = question(asking, now);
  const { title, rows, text = "", hint = "Your question", example, when, cake, to = SHOP_EMAIL } = about;
  const key = sheetKey(asking);
  const [draft, setDraft] = useState<Draft>(() => drafts.get(key) ?? {});
  function edit(change: Draft) {
    const next = { ...draft, ...change };
    drafts.set(key, next);
    setDraft(next);
  }
  // Until they change a field it follows the clock: an open sheet moves its own date at 2 and at 8.
  const { words = text, day = about.day ?? "", size = about.size ?? "", flavor = about.flavor ?? "", wording = "", photo = false } = draft;
  const before = draft.words !== undefined && draft.since !== undefined ? question(asking, draft.since).text : text;
  const moved = before !== text;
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
      else previewButton.current?.focus();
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
    Object.assign(asker, { name, reply });
    setPreview(true);
  };
  const pickup = when && (
    <label className="kit-field">
      <span>
        {cake ? (
          <>
            Pickup or delivery<span className="cb-long">, day and time</span>
          </>
        ) : (
          "Pickup day and time"
        )}
        {when === "optional" && ", if you know it"}
      </span>
      <input type="text" required={when === "needed"} autoComplete="off" placeholder={cake ? "Pickup, Saturday 3 pm" : "Saturday, 3 pm"} value={day} onChange={(e) => edit({ day: e.target.value })} />
    </label>
  );
  const flavorField = (
    <label className="kit-field">
      <span>Flavor</span>
      <input type="text" required autoComplete="off" placeholder="Carrot cake" value={flavor} onChange={(e) => edit({ flavor: e.target.value })} />
    </label>
  );
  const changed = moved && (
    <p className="cb-moved" role="status">
      {datesIn(before) === datesIn(text)
        ? `It’s ${clockTime(now.minutes)} now${doors(now) === "holiday" ? "" : `, and the shop is ${doors(now)}`}. Check your question still fits.`
        : `It’s ${clockTime(now.minutes)} now, and the pickup dates have changed. Check the day in your question.`}
    </p>
  );
  // On a cake that already has its size and flavor, the box is for anything extra.
  const extra = cake && (cake.size || cake.flavor) && !cake.custom;

  return (
    <Sheet title={title} onClose={onClose} step={preview} onStepBack={() => setPreview(false)}>
      {preview ? (
        <div ref={shownPreview} tabIndex={-1} style={{ outline: "none" }}>
          <p>
            <strong>Demo only. Nothing was sent.</strong> This message would go to <strong className="cb-address">{to}</strong>
          </p>
          {changed}
          <p className="kit-message">{message(about, { question: words, day, size, flavor, wording, photo, name, reply })}</p>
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
          <dl className="kit-rows">
            {[...rows, ["Goes to", to] as [string, string]].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {pickup && (cake?.size || cake?.flavor) ? (
            <div className="cb-pair">
              {pickup}
              {cake.size ? (
                <label className="kit-field cb-select">
                  <span>Size and servings</span>
                  <select required value={size} onChange={(e) => edit({ size: e.target.value })}>
                    <option value="" disabled>
                      Pick one
                    </option>
                    {SIZES.map((s) => (
                      <option key={s.name} value={s.name}>
                        {s.name}, {s.serves}
                      </option>
                    ))}
                    <option>Not sure yet</option>
                  </select>
                </label>
              ) : (
                flavorField
              )}
            </div>
          ) : (
            pickup
          )}
          {cake && (cake.size || cake.flavor) && (
            <>
              <div className="cb-pair" data-wide="">
                {cake.size && cake.flavor && flavorField}
                <label className="kit-field">
                  <span>Wording and color, if any</span>
                  <input type="text" autoComplete="off" placeholder="Happy 7th, in pink" value={wording} onChange={(e) => edit({ wording: e.target.value })} />
                </label>
              </div>
              <label className="cb-check">
                <input type="checkbox" checked={photo} onChange={(e) => edit({ photo: e.target.checked })} />
                <span>I’ll email a photo to print on top</span>
              </label>
            </>
          )}
          <label className="kit-field">
            <span>{extra ? "Anything else, if you need it" : hint}</span>
            <textarea rows={extra ? 2 : 3} required={!extra} placeholder={example} value={words} onChange={(e) => edit({ words: e.target.value, since: moved ? now : (draft.since ?? now) })} />
          </label>
          {changed}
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
