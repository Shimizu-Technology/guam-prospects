import { useDeferredValue, useEffect, useId, useRef, useState, type FormEvent } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { Sheet } from "../../kit/AskSheet";
import { leavesOut, noToAnIngredient, placesIn, searchProducts, sideFor, sideOf } from "./find";
import { contactsFor, islandFor, ISLANDS, listed, tel, WHO, whole, type Island } from "./places";
import { messageOf, sheetFor, type Sheet as Inquiry } from "./sheet";
import { cut, decisions, drafts, keepDraft, keptOn, ours, pickPlace, putBack, requestOf, takenOff, usePlace, type Settled } from "./useAsk";

/** Who is asking, so a buyer with three questions types it once. Gone when the page closes. */
const who = { business: "", reply: "" };

/** Follows our question as they write around it: it moves with what's typed before it, and it's theirs once they change it. */
function follow(before: string, after: string, start: number, length: number): number {
  if (start < 0) return -1;
  let same = 0;
  while (same < before.length && same < after.length && before[same] === after[same]) same += 1;
  if (same >= start + length) return start;
  let tail = 0;
  while (tail < before.length && tail < after.length && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail += 1;
  if (before.length - tail <= start) return start + after.length - before.length;
  // A paste or autocorrect can change both sides at once. If it was the only copy and it's still whole, it's still ours.
  const ourWords = before.slice(start, start + length);
  return before.indexOf(ourWords) === before.lastIndexOf(ourWords) ? after.indexOf(ourWords) : -1;
}

/** What the buyer wrote, without our own question. */
const theirs = (text: string, at: number, length: number) => (at < 0 || length === 0 ? text : `${text.slice(0, at)} ${text.slice(at + length)}`).trim();
const names = (places: Island[]) => listed(places.map((i) => i.name));

/** The words they wrote since, in whole words. */
function written(before: string, after: string): string {
  let [start, end] = [0, 0];
  while (start < before.length && start < after.length && before[start] === after[start]) start += 1;
  while (end < before.length - start && end < after.length - start && before[before.length - 1 - end] === after[after.length - 1 - end]) end += 1;
  const head = after.slice(0, start).replace(/\S+$/, "");
  const tail = after.slice(after.length - end).replace(/^\S+/, "");
  return after.slice(head.length, after.length - tail.length).trim();
}
/** One question about one thing. The place decides which office gets it, and the message says so. */
function Form({ request, inquiry, onClose }: { request: string; inquiry: Inquiry; onClose: () => void }) {
  const known = usePlace();
  const [text, setText] = useState(drafts.get(request) ?? inquiry.question);
  const [settled, setSettled] = useState<Settled>(decisions.get(request) ?? { picked: null, heard: inquiry.places ?? [], read: takenOff.has(request) ? (drafts.get(request) ?? "") : inquiry.question });
  function decide(next: Partial<Settled>) {
    const all = { ...settled, ...next };
    decisions.set(request, all);
    setSettled(all);
  }
  // A place their words name beats one we remember. "Saipan and Guam" goes to both, unless they pick one here. Ebeye is neither.
  const placeId = settled.picked ?? (settled.heard.length > 1 ? "" : (settled.heard[0]?.id ?? (searchProducts(inquiry.question).far ? "" : known?.id) ?? ""));
  const [business, setBusiness] = useState(who.business);
  const [reply, setReply] = useState(who.reply);
  const [preview, setPreview] = useState(false);
  const [tried, setTried] = useState(false);
  const shown = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const seen = useRef(false);
  const still = useRef<HTMLDivElement>(null);
  /** Preview was tapped while "Still asking about ...?" waits for an answer. */
  const [asked, setAsked] = useState(0);
  const shownFor = useRef(0);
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

  useEffect(() => {
    // The question may come up a moment after the tap.
    if (asked === shownFor.current || !still.current) return;
    shownFor.current = asked;
    still.current.scrollIntoView({ block: "center" });
    still.current.querySelector("button")?.focus({ preventScroll: true });
  });

  const place = islandFor(placeId);
  /** "No brisket, just Kraft": they can take the item they tapped off the message, and put it back. */
  const [off, setOff] = useState(() => takenOff.has(request));
  const item = off ? undefined : inquiry.product;
  const words = useDeferredValue(text);
  // "Make that 2 cases of Sprite only", or "no Quench" after tapping Quench: they decide, and the item stays in the message until they do.
  const [kept, setKept] = useState(() => keptOn.get(request));
  const suggested = inquiry.suggest?.length ?? 0;
  const doubts = (now: string) => {
    const at = ours.get(request) ?? (inquiry.ours ? 0 : -1);
    if (item === undefined || now === kept) return false;
    const turnsDown = (said: string) => leavesOut(item, theirs(said, at, suggested), said !== inquiry.question && (at < 0 || suggested === 0));
    if (kept === undefined || !turnsDown(kept)) return turnsDown(now);
    // They kept it with those words there, so only a new no counts.
    const added = written(kept, now);
    return leavesOut(item, added) || (/\b(?:no|not|cancel|skip|stop|remove)\b/i.test(added) && turnsDown(now));
  };
  const doubted = doubts(words);
  const about = off ? [] : inquiry.about;
  // Once the item is off, the company follows the words that are left, until they pick one.
  const left = off && sideOf(searchProducts(words)) ? words : settled.read;
  const side = settled.chosen ?? (inquiry.product || about.length === 0 ? sideFor(item, left) : inquiry.side);
  const several = settled.heard.length > 1 ? names(settled.heard) : undefined;
  const contacts = contactsFor(place ?? (several ? settled.heard : undefined), side);
  const offices = contacts.length > 1 ? `${whole(WHO[side])}, ${contacts.map((c) => c.office).join(" or ")}` : whole(contacts[0]?.label ?? "");
  const message = messageOf(about, place?.name ?? several, text, `${business} · ${reply}`);

  // What their edits seem to change, read without holding up the typing. It's offered under the box, and nothing moves until they tap.
  const now = searchProducts(words);
  const inText = placesIn(words);
  const offers: [label: string, tap: Partial<Settled>][] = [];
  if (inText.length > 0 && names(inText) !== names(settled.heard) && !(inText.length === 1 && inText[0]?.id === placeId)) offers.push([`${placeId || several ? "Change" : "Set"} your place to ${names(inText)}`, { picked: null, heard: inText }]);
  if (now.far && place) offers.push([`Take ${place.name} off`, { picked: "" }]);
  const wanted = sideFor(item, words);
  const other = whole(WHO[side === "coke" ? "foremost" : "coke"]);
  // One question at a time: first whether the item stays.
  const forOther = !doubted && words !== settled.read && wanted !== side && (inquiry.product || about.length === 0) && (item || sideOf(now));
  if (forOther) offers.push([wanted === "both" ? `Include ${other} in this preview` : `Address this to ${whole(WHO[wanted])} only`, { read: words, chosen: wanted }]);

  // Our plain question says "this", so it's only offered with the item it's about.
  const suggest = off ? undefined : inquiry.suggest;
  const length = inquiry.suggest?.length ?? 0;
  const start = () => ours.get(request) ?? (inquiry.ours ? 0 : -1);
  function keep() {
    keptOn.set(request, text);
    setKept(text);
    box.current?.focus();
  }
  function takeOff(next: boolean) {
    setOff(next);
    let rest = text;
    if (next) {
      takenOff.add(request);
      // Ours leaves with the item, wherever it sits. The buyer's own words never do, even when they're the same.
      const at = start();
      if (at >= 0 && length > 0) {
        const head = text.slice(0, at);
        const tail = text.slice(at + length);
        // The space they left between their own paragraphs stays, on whichever side of the item it was.
        const lines = Math.max(...[/\s*$/.exec(head), /^\s*/.exec(tail)].map((s) => (s?.[0] ?? "").split("\n").length - 1));
        const gap = !head.trim() || !tail.trim() ? "" : "\n".repeat(lines) || " ";
        rest = head.trimEnd() + gap + tail.trimStart();
        cut.set(request, { before: text, after: rest, start: at });
        write(rest, -1);
      }
      keepDraft(request);
    } else {
      putBack(request);
      rest = drafts.get(request) ?? inquiry.question;
      setText(rest);
    }
    // Put back is a yes to the item, for the words there now.
    if (next) keptOn.delete(request);
    else keptOn.set(request, rest);
    setKept(next ? undefined : rest);
    // They changed what it's about, so the company is worked out again. One they picked stays, if it sells the item they put back.
    const own = sideFor(inquiry.product, "");
    decide({ read: rest, chosen: next || settled.chosen === "both" || settled.chosen === own ? settled.chosen : undefined });
    // The button they tapped is gone, so the next thing to do is the box.
    if (preview) shown.current?.focus({ preventScroll: true });
    else box.current?.focus();
  }
  const inside = item !== undefined && !doubted && noToAnIngredient(words) && <p className="sent-too">Ingredients aren’t listed on this site. Check with the office before you order.</p>;
  const choice = doubted && item && (
    <div className="sent-too" ref={still}>
      <p id={`${picker}-still`}>Still asking about {whole(item.full ?? item.name)}?</p>
      <div className="sent-pick">
        <button type="button" className="kit-suggest" aria-describedby={`${picker}-still`} onClick={keep}>
          Keep it
        </button>
        <button type="button" className="kit-suggest" aria-describedby={`${picker}-still`} onClick={() => takeOff(true)}>
          Remove it
        </button>
      </div>
    </div>
  );
  function write(value: string, at = follow(text, value, start(), length)) {
    ours.set(request, at);
    setText(value);
    drafts.set(request, value);
    keepDraft(request);
  }
  /** Kept as they type, so Back before the preview doesn't lose it. */
  function remember(next: Partial<typeof who>) {
    Object.assign(who, next);
    if (next.business !== undefined) setBusiness(next.business);
    if (next.reply !== undefined) setReply(next.reply);
  }

  /** Preview was tapped with nothing in the box. */
  const blank = tried && !text.trim();
  function submit(e: FormEvent) {
    e.preventDefault();
    // Every tap asks again until they answer, so the item never leaves by itself.
    if (text.trim() && doubts(text)) {
      setAsked((n) => n + 1);
      return;
    }
    if (text.trim()) return setPreview(true);
    setTried(true);
    box.current?.focus();
  }

  return (
    <Sheet title={off ? "Ask a question" : whole(inquiry.title)} onClose={onClose} step={preview} onStepBack={() => setPreview(false)}>
      {preview ? (
        <div ref={shown} tabIndex={-1} className="sent">
          <p>
            <strong>Demo only. Nothing was sent.</strong> This is your message for {whole(WHO[side])}. {contacts.length > 0 ? `Suggested office${contacts.length > 1 ? "s" : ""}: ${offices}.` : "Pick your place to see which office to call."}
          </p>
          {forOther && (
            <div className="sent-too">
              <p>{wanted === "both" ? <>Your question also names something from {other}.</> : <>Your question only names things from {whole(WHO[wanted])}.</>}</p>
              <button
                type="button"
                className="kit-suggest"
                onClick={() => {
                  decide({ read: words, chosen: wanted });
                  shown.current?.focus({ preventScroll: true });
                }}
              >
                {wanted === "both" ? <>Include {other} in this preview</> : <>Address this to {whole(WHO[wanted])} only</>}
              </button>
            </div>
          )}
          {inside}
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
                    decide({ picked: e.target.value, heard: inText });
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
              aria-describedby={blank ? `${picker}-blank` : undefined}
              aria-invalid={blank || undefined}
              value={text}
              onInvalid={() => setTried(true)}
              onChange={(e) => write(e.target.value)}
            />
          </label>
          <div role="alert">
            {blank && (
              <p id={`${picker}-blank`} className="inquiry-blank">
                {off && inquiry.product ? "Write your question first, or put the item back." : "Write your question first."}
              </p>
            )}
          </div>
          {suggest && !doubted && !text.includes(suggest) && (
            <button
              type="button"
              className="kit-suggest"
              onClick={() => {
                const next = [text.trimEnd(), suggest].filter(Boolean).join("\n");
                write(next, next.length - suggest.length);
                // The button goes once it's used, so the next thing to do is the box.
                box.current?.focus();
              }}
            >
              Add “{suggest}”
            </button>
          )}
          <div role="status">
            {choice}
            {inside}
            {offers.map(([label, tap]) => (
              <button
                key={label}
                type="button"
                className="kit-suggest"
                onClick={() => {
                  decide(tap);
                  box.current?.focus();
                }}
              >
                {label}
              </button>
            ))}
          </div>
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
  const request = requestOf(what ?? "", typed);
  if (!inquiry) {
    closing.current = false;
    return null;
  }
  return (
    <Form
      key={request}
      request={request}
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
