import { useDeferredValue, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { Sheet } from "../../kit/AskSheet";
import { placesIn, searchProducts, sideFor } from "./find";
import { contactsFor, islandFor, ISLANDS, listed, tel, WHO, whole } from "./places";
import { messageOf, sheetFor, type Sheet as Inquiry } from "./sheet";
import { pickPlace, usePlace } from "./useAsk";

/** Who is asking, so a buyer with three questions types it once. Gone when the page closes. */
const who = { business: "", reply: "" };

/** What they wrote, kept for that item and that search only. A new search starts fresh. */
const drafts = new Map<string, string>();
/** Where they took the tapped item off, so reopening one doesn't bring it back. */
const takenOff = new Set<string>();
/** Where our plain question is in the box because they tapped Add. They can type the same words, and those stay. */
const added = new Set<string>();
/** What Remove cut, and what it left, so Put back restores it exactly if nothing changed in between. */
const cut = new Map<string, { before: string; after: string }>();

/** One question about one thing. The place decides which office gets it, and the message says so. */
function Form({ request, inquiry, onClose }: { request: string; inquiry: Inquiry; onClose: () => void }) {
  const known = usePlace();
  const [text, setText] = useState(drafts.get(request) ?? inquiry.question);
  // Read again as they edit, without holding up the typing.
  const words = useDeferredValue(text);
  const inText = placesIn(words);
  /** A place in their words beats one we remember, and it's read again as they edit. "Saipan and Guam" goes to both, unless they pick one here. */
  const named = inText.length > 0 ? inText : (inquiry.places ?? []);
  /** The place tapped here, until they write another one. */
  const [picked, setPicked] = useState<string | null>(null);
  // A place we remember isn't theirs once they write "Ebeye".
  const placeId = picked ?? (named.length > 1 ? "" : (named[0]?.id ?? (searchProducts(words).far ? "" : known?.id) ?? ""));
  const [business, setBusiness] = useState(who.business);
  const [reply, setReply] = useState(who.reply);
  const [preview, setPreview] = useState(false);
  const shown = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const seen = useRef(false);
  const picker = useId();

  useEffect(() => {
    if (!preview) {
      // Back from the message lands on the button that opened it.
      if (seen.current) opener.current?.focus();
      return;
    }
    seen.current = true;
    shown.current?.closest(".kit-panel-body")?.scrollTo(0, 0);
    shown.current?.focus({ preventScroll: true });
  }, [preview]);

  const place = islandFor(placeId);
  /** "No brisket, just Kraft": they can take the item they tapped off the message, and put it back. */
  const [off, setOff] = useState(() => takenOff.has(request));
  const item = off ? undefined : inquiry.product;
  const about = off ? [] : inquiry.about;
  const side = inquiry.product || about.length === 0 ? sideFor(item, words) : inquiry.side;
  const contacts = contactsFor(place ?? named, side);
  const offices = contacts.map((c) => whole(c.label)).join(" or ");
  const several = named.length > 1 ? listed(named.map((i) => i.name)) : undefined;
  const message = messageOf(about, place?.name ?? several, text, `${business} · ${reply}`);

  // Our plain question says "this", so it's only offered with the item it's about.
  const suggest = off ? undefined : inquiry.suggest;
  const endsWithOurs = (value: string) => inquiry.suggest !== undefined && (value === inquiry.suggest || value.endsWith(`\n${inquiry.suggest}`));
  function takeOff(next: boolean) {
    setOff(next);
    if (next) {
      takenOff.add(request);
      // Ours leaves with the item. The buyer's own words never do, even when they're the same.
      if (inquiry.suggest && endsWithOurs(text) && (inquiry.ours || added.has(request))) {
        const after = text.slice(0, -inquiry.suggest.length).trimEnd();
        cut.set(request, { before: text, after });
        write(after);
      }
    } else {
      takenOff.delete(request);
      const gone = cut.get(request);
      cut.delete(request);
      if (gone?.after === text) {
        write(gone.before);
        added.add(request);
      }
    }
    // The button they tapped is gone, so the next thing to do is the box.
    box.current?.focus();
  }
  function write(value: string) {
    if (!endsWithOurs(value)) added.delete(request);
    const now = placesIn(value);
    if (now.length > 0 && listed(now.map((i) => i.name)) !== listed(inText.map((i) => i.name))) setPicked(null);
    setText(value);
    drafts.set(request, value);
  }
  /** Kept as they type, so Back before the preview doesn't lose it. */
  function remember(next: Partial<typeof who>) {
    Object.assign(who, next);
    if (next.business !== undefined) setBusiness(next.business);
    if (next.reply !== undefined) setReply(next.reply);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    setPreview(true);
  }

  return (
    <Sheet title={off ? "Ask a question" : whole(inquiry.title)} onClose={onClose} step={preview} onStepBack={() => setPreview(false)}>
      {preview ? (
        <div ref={shown} tabIndex={-1} className="sent">
          <p>
            <strong>Demo only. Nothing was sent.</strong> This is your message for {whole(WHO[side])}. {contacts.length > 0 ? `Suggested office: ${offices}.` : "Pick your place to see which office to call."}
          </p>
          <p className="kit-message">{message}</p>
          <div className="kit-actions">
            {contacts.map((c) => (
              <a key={c.phone} className="kit-button" href={tel(c.phone)}>
                Call {side === "coke" ? whole(c.label) : c.office} {whole(c.phone)}
              </a>
            ))}
            <button type="button" className="kit-button" data-quiet="" onClick={() => window.history.back()}>
              Edit
            </button>
            {/* The kit's own way out also takes its step out of the browser's history. */}
            <button type="button" className="kit-button" data-quiet="" onClick={(e) => e.currentTarget.closest(".kit-panel")?.querySelector<HTMLButtonElement>(".kit-close")?.click()}>
              Done
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="inquiry">
          <dl className="kit-rows">
            {about.map(([label, value], i) => (
              <div key={label} data-remove={(item && i === 0) || undefined}>
                <dt>{label}</dt>
                <dd>{whole(value)}</dd>
                {item && i === 0 && (
                  <dd>
                    <button type="button" className="kit-remove" onClick={() => takeOff(true)} aria-label={`Remove ${value} from the message`}>
                      Remove
                    </button>
                  </dd>
                )}
              </div>
            ))}
            <div className="inquiry-place">
              <dt>
                <label htmlFor={picker}>Your place</label>
              </dt>
              <dd>
                <select
                  id={picker}
                  value={placeId}
                  onChange={(e) => {
                    // Only this menu or a tapped spot saves a place. One read from their words is for this message.
                    setPicked(e.target.value);
                    pickPlace(e.target.value);
                  }}
                >
                  <option value="">{several ?? "Pick your place"}</option>
                  {ISLANDS.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name}
                    </option>
                  ))}
                </select>
              </dd>
            </div>
            <div>
              <dt>{contacts.length > 1 ? "Suggested offices" : "Suggested office"}</dt>
              <dd aria-live="polite">
                {contacts.length === 0 && `${whole(WHO[side])}. Pick your place to see an office.`}
                {contacts.map((c) => (
                  <span key={c.phone} className="inquiry-to">
                    {whole(c.label)}
                    <span>
                      {whole(c.phone)}
                      {c.letters && ` (${whole(c.letters)})`}
                    </span>
                  </span>
                ))}
              </dd>
            </div>
          </dl>
          {off && inquiry.product && (
            <button type="button" className="kit-suggest" onClick={() => takeOff(false)}>
              Put back “{whole(inquiry.product.full ?? inquiry.product.name)}”
            </button>
          )}
          <label className="kit-field">
            <span>Your question</span>
            <textarea
              ref={box}
              name="question"
              rows={inquiry.question.length > 90 ? 4 : 3}
              required
              value={text}
              onChange={(e) => write(e.target.value)}
            />
          </label>
          {suggest && !text.includes(suggest) && (
            <button
              type="button"
              className="kit-suggest"
              onClick={() => {
                write([text.trimEnd(), suggest].filter(Boolean).join("\n"));
                added.add(request);
                // The button goes once it's used, so the next thing to do is the box.
                box.current?.focus();
              }}
            >
              Add “{suggest}”
            </button>
          )}
          <div className="kit-pair">
            <label className="kit-field">
              <span>Your business</span>
              <input type="text" name="organization" required autoComplete="organization" value={business} onChange={(e) => remember({ business: e.target.value })} />
            </label>
            <label className="kit-field">
              <span>Phone or email for the reply</span>
              <input type="text" name="reply" required autoComplete="email" value={reply} onChange={(e) => remember({ reply: e.target.value })} />
            </label>
          </div>
          <div className="kit-actions">
            <button ref={opener} type="submit" className="kit-button">
              Preview message
            </button>
          </div>
          <p className="kit-demo">Demo only. Nothing is sent.</p>
        </form>
      )}
    </Sheet>
  );
}

export function AskHost() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { state } = useLocation();
  const closing = useRef(false);
  const what = params.get("ask");
  const typed = params.get("q")?.trim() ?? "";
  const inquiry = what ? sheetFor(what, typed) : null;
  if (!inquiry) {
    closing.current = false;
    return null;
  }
  return (
    <Form
      key={`${what}|${typed}`}
      request={`${what}|${typed}`}
      inquiry={inquiry}
      onClose={() => {
        if (closing.current) return;
        closing.current = true;
        if ((state as { asked?: boolean } | null)?.asked) navigate(-1);
        else {
          const next = new URLSearchParams(params);
          next.delete("ask");
          setParams(next, { replace: true });
        }
      }}
    />
  );
}
