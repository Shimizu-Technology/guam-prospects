import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { Sheet } from "../../kit/AskSheet";
import { placesIn } from "./find";
import { contactsFor, islandFor, ISLANDS, listed, tel, whole } from "./places";
import { messageOf, sheetFor, type Sheet as Inquiry } from "./sheet";
import { pickPlace, usePlace } from "./useAsk";

/** Who is asking, so a buyer with three questions types it once. Gone when the page closes. */
const who = { business: "", reply: "" };

/** What they wrote, kept for that item and that search only. A new search starts fresh. */
const drafts = new Map<string, string>();

/** One question about one thing. The place decides which office gets it, and the message says so. */
function Form({ request, inquiry, onClose }: { request: string; inquiry: Inquiry; onClose: () => void }) {
  const known = usePlace();
  const [text, setText] = useState(drafts.get(request) ?? inquiry.question);
  const inText = placesIn(text);
  /** A place in their words beats one we remember, and it's read again as they edit. "Saipan and Guam" goes to both, unless they pick one here. */
  const named = inText.length > 0 ? inText : (inquiry.places ?? []);
  /** The place tapped here, until they write another one. */
  const [picked, setPicked] = useState<string | null>(null);
  const placeId = picked ?? (named.length > 1 ? "" : (named[0]?.id ?? known?.id ?? ""));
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
  const contacts = contactsFor(place ?? named, inquiry.side);
  const several = named.length > 1 ? listed(named.map((i) => i.name)) : undefined;
  const message = messageOf(inquiry.about, place?.name ?? several, text, `${business} · ${reply}`);

  const { suggest } = inquiry;
  function write(value: string) {
    const now = placesIn(value);
    if (now.length > 0 && listed(now.map((i) => i.name)) !== listed(inText.map((i) => i.name))) setPicked(null);
    setText(value);
    drafts.set(request, value);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    Object.assign(who, { business, reply });
    if (place) pickPlace(place.id);
    setPreview(true);
  }

  return (
    <Sheet title={whole(inquiry.title)} onClose={onClose} step={preview} onStepBack={() => setPreview(false)}>
      {preview ? (
        <div ref={shown} tabIndex={-1} className="sent">
          <p>
            <strong>Demo only. Nothing was sent.</strong> This is the message {contacts.length > 1 ? `the Guam and Saipan offices of ${whole(contacts[0]?.label.split(", ")[0] ?? "")}` : whole(contacts[0]?.label ?? "")} would get:
          </p>
          <p className="kit-message">{message}</p>
          <div className="kit-actions">
            {contacts.map((c) => (
              <a key={c.phone} className="kit-button" href={tel(c.phone)}>
                Call {inquiry.side === "coke" ? whole(c.label) : c.office} {whole(c.phone)}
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
            {inquiry.about.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{whole(value)}</dd>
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
              <dt>Goes to</dt>
              <dd aria-live="polite">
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
              <input type="text" name="organization" required autoComplete="organization" value={business} onChange={(e) => setBusiness(e.target.value)} />
            </label>
            <label className="kit-field">
              <span>Phone or email for the reply</span>
              <input type="text" name="reply" required autoComplete="email" value={reply} onChange={(e) => setReply(e.target.value)} />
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
