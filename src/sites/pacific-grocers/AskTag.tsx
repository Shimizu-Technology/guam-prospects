import { useEffect, useId, useRef, useState, type FocusEvent, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { Sheet } from "../../kit/AskSheet";
import { follow, messageFor, withoutItem, withoutOurs, type AskDraft } from "./ask";
import { BRANCHES, CONTACT, telHref, type BranchInfo } from "./data";
import { useSettled } from "./useSettled";
import { officeFor } from "./places";
import { hasPhoto, Thumb } from "./Pack";
import { useReading } from "./reading";
import { kept as unbroken } from "./Tag";

/** What to say on the phone when they have named nothing yet. It names nothing either. */
const EXAMPLE = "I’m looking for an item. Can I give you its name, the size, and how many cases?";

/** "Ask about Beef Stew", then "Ask Guam about Beef Stew" or "Call Saipan about Beef Stew". */
function titleOf(ask: AskDraft, branch: BranchInfo | null): string {
  const verb = branch && !branch.email ? "Call" : "Ask";
  return ask.title ?? (ask.subject ? `${verb} ${branch ? `${branch.island} ` : ""}about ${ask.subject}` : ask.question && !branch ? "Ask a question" : `${verb} ${branch?.island ?? CONTACT.businessName}`);
}

/**
 * The title changes with the office, and goes from two lines to one. Every title it could have stands unseen in the same
 * place, so there's always room for the longest and nothing below it moves under a finger.
 */
function TitleRoom({ ask }: { ask: AskDraft }) {
  const [head, setHead] = useState<Element | null>(null);
  const titles = new Set([ask, withoutItem(ask)].flatMap((each) => [null, ...BRANCHES].map((branch) => titleOf(each, branch))));
  return (
    <>
      <span hidden ref={(el) => setHead((now) => el?.closest("[role=dialog]")?.querySelector(".kit-panel-head") ?? now)} />
      {head &&
        createPortal(
          <span className="pg-title-room" aria-hidden="true">
            {[...titles].map((title) => (
              <span key={title}>{title}</span>
            ))}
          </span>,
          head,
        )}
    </>
  );
}

interface Draft {
  office?: BranchInfo["id"];
  text: string;
  off: boolean;
  /** Where our question starts in the box once they tap Add, or -1. It's followed by place, because they could type the same words. */
  ours: number;
  /** What Remove took out of the box and what it left, so Put back can restore it if nothing changed in between. */
  cut: { before: string; after: string; ours: number } | null;
  /** Their words when they tapped Keep. Only what they add after that can raise the question again. */
  keptAt: string | null;
}
/** Who is asking, typed once a visit and never stored. */
let asker = { business: "", reply: "" };
/** What was filled in, kept while the site is open, each under the ask it was written for. Another search or item starts fresh. */
const drafts = new Map<string, Draft>();

/**
 * The kit's ask sheet with one more line: which office. Guam takes a written question. Saipan lists
 * no email, so choosing it gives you the number and what to say. The words are in one box that stays
 * put for both, and typing in it never changes anything else on the form. Nothing is sent.
 */
export function AskTag({ ask: opened, onClose }: { ask: AskDraft; onClose: () => void }) {
  const own = JSON.stringify(opened);
  const [kept] = useState(() => drafts.get(own));
  // They may write "no treet, just rice" after tapping Treet, so what they tapped can come off the message, and go back.
  const [off, setOff] = useState(false);
  // They took it off, and these are the same words. Tapping the item again may mean they want it after all, so it's asked before it's back in anything.
  const [again, setAgain] = useState(kept !== undefined && kept.off && kept.text.trim() !== "");
  const ask = off ? withoutItem(opened) : opened;
  const [picked] = opened.about;
  const [branch, setBranch] = useState(() => BRANCHES.find((b) => b.id === (kept?.office ?? ask.office)) ?? null);
  const [unchosen, setUnchosen] = useState(false);
  const [text, setText] = useState(kept?.text ?? opened.question ?? "");
  const plain = opened.suggest;
  const [ours, setOurs] = useState(kept?.ours ?? -1);
  const [cut, setCut] = useState(kept?.off ? null : (kept?.cut ?? null));
  const [keptAt, setKeptAt] = useState(kept?.keptAt ?? null);
  const [{ business, reply }, setAsker] = useState(asker);
  /** Kept as they type, so Back doesn't lose it. */
  function sign(next: typeof asker) {
    asker = next;
    setAsker(next);
  }
  const [preview, setPreview] = useState(false);
  useEffect(() => {
    drafts.set(own, { office: branch?.id, text, off: off || again, ours, cut, keptAt });
  }, [own, branch, text, off, again, ours, cut, keptAt]);
  function write(next: string) {
    if (plain) setOurs(follow(text, next, ours, plain));
    setText(next);
    setMustAnswer(false);
  }

  // Writing an island or a village offers its office beside the choice. Only a tap changes it, and choosing against it settles that.
  const mentioned = officeFor(text);
  const [settledOn, setSettledOn] = useState(ask.office);
  const other = mentioned && mentioned !== branch?.id && mentioned !== settledOn ? BRANCHES.find((b) => b.id === mentioned) : undefined;
  function choose(next: BranchInfo) {
    setBranch(next);
    setSettledOn(mentioned);
  }
  // "No bleach, just paper towels" after tapping Clorox: ask whether it still belongs, and leave it to them.
  const { movedOn, refuses } = useReading(true);
  const theirs = plain ? withoutOurs(text, ours, plain.length) : text;
  function left(words: string): boolean {
    if (off || opened.item === undefined) return false;
    if (again) return true;
    // The search they tapped it from counts too: "Beef stew, no 22 oz cans".
    if (words === keptAt) return false;
    if (words === (opened.question ?? "")) return refuses(words, opened.item);
    const since = keptAt !== null && words.startsWith(keptAt) ? words.slice(keptAt.length) : words;
    return movedOn(since, opened.item, opened.question);
  }
  const settledWords = useSettled(theirs, 500);
  // It shows once they pause. Pressing Preview sooner asks at once.
  const [pressedAt, setPressedAt] = useState<string | null>(null);
  const unsure = left(settledWords) || (pressedAt === theirs && left(theirs));
  const [mustAnswer, setMustAnswer] = useState(false);
  // Pressing Preview with a box still empty says so beside each one. Each goes as soon as there's something in it.
  const [pressed, setPressed] = useState(false);
  const empty = { text: text.trim() === "", business: business.trim() === "", reply: reply.trim() === "" };
  const keepButton = useRef<HTMLButtonElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const previewButton = useRef<HTMLButtonElement>(null);
  const previewed = useRef(false);
  const box = useRef<HTMLTextAreaElement>(null);
  /** Until they've been in the box, Tab puts the cursor after the words already there. A tap puts it where they tap. */
  const entered = useRef(false);
  const businessBox = useRef<HTMLInputElement>(null);
  const replyBox = useRef<HTMLInputElement>(null);
  const officesRef = useRef<HTMLFieldSetElement>(null);
  const missingId = useId();
  const officesId = useId();
  const answerId = useId();
  const emptyId = useId();
  useEffect(() => {
    if (preview) {
      previewed.current = true;
      previewRef.current?.focus();
    } else if (previewed.current) previewButton.current?.focus();
  }, [preview]);

  // The item is in nobody's message from the letter that raised it, and back from the letter that settled it.
  const inDoubt = left(theirs);
  const byPhone = branch !== null && !branch.email;
  // While they haven't said whether they still want it, the title doesn't name it either.
  const titled = unsure ? withoutItem(opened) : ask;
  const title = titleOf(titled, branch);
  const office = `${CONTACT.businessName} ${branch?.island ?? ""}`.trim();
  const message = messageFor(branch?.island ?? "", inDoubt ? [] : ask.about, text, `${business} · ${reply}`);

  /** What's still missing is said beside each box, and the cursor goes to the first of them. The office comes first. */
  function check(e: { preventDefault: () => void }) {
    setPressed(true);
    if (!branch) {
      e.preventDefault();
      setUnchosen(true);
      officesRef.current?.querySelector("input")?.focus();
    } else if (left(theirs)) {
      // The message would still name what they've just turned down, so that's settled first.
      e.preventDefault();
      setPressedAt(theirs);
      setMustAnswer(true);
      if (unsure) keepButton.current?.focus();
    } else if (empty.text || empty.business || empty.reply) {
      e.preventDefault();
      (empty.text ? box : empty.business ? businessBox : replyBox).current?.focus();
    }
  }
  useEffect(() => {
    if (mustAnswer && unsure) keepButton.current?.focus();
  }, [mustAnswer, unsure]);
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!branch || byPhone || empty.text || empty.business || empty.reply || left(theirs)) return;
    setPressed(false);
    setPreview(true);
  }
  /** Keep changes nothing they wrote. They go on to Preview if that's what asked. */
  function keep() {
    setAgain(false);
    setKeptAt(theirs);
    setMustAnswer(false);
    (mustAnswer ? previewButton : box).current?.focus();
  }

  function toTheEnd(e: FocusEvent<HTMLTextAreaElement>) {
    if (entered.current) return;
    entered.current = true;
    const field = e.currentTarget;
    const end = () => field.setSelectionRange(text.length, text.length);
    end();
    // Safari puts the cursor back at the start once the focus has landed.
    setTimeout(() => field.selectionStart === 0 && field.selectionEnd === 0 && field.value === text && end(), 0);
  }
  /** Their own words stay first. The button goes once it's used, so the cursor moves to what it changed. */
  function addSuggestion() {
    if (!ask.suggest) return;
    const next = [text.trimEnd(), ask.suggest].filter(Boolean).join("\n");
    setText(next);
    setOurs(next.length - ask.suggest.length);
    box.current?.focus();
  }
  /** Our question asks about the item, so it leaves and comes back with it. Their own words never do. Putting it back says they want it, whatever they've written so far. The button they pressed is gone, so they carry on in the box. */
  function takeOff(next: boolean) {
    setOff(next);
    setAgain(false);
    if (next) setKeptAt(null);
    if (next && ours >= 0 && plain) {
      const after = withoutOurs(text, ours, plain.length);
      setCut({ before: text, after, ours });
      setText(after);
      setOurs(-1);
    } else if (!next) setKeptAt(theirs);
    if (!next && cut) {
      if (cut.after === text) {
        setText(cut.before);
        setOurs(cut.ours);
      }
      setCut(null);
    }
    (mustAnswer ? previewButton : box).current?.focus();
    setMustAnswer(false);
  }
  const missing = (which: keyof typeof empty) => pressed && !byPhone && empty[which];
  /** For the box itself, and what stands under it. */
  const flag = (which: keyof typeof empty) => ({ "aria-invalid": missing(which) || undefined, "aria-describedby": missing(which) ? `${emptyId}-${which}` : undefined });
  const say = (which: keyof typeof empty, words: string) =>
    missing(which) && (
      <p id={`${emptyId}-${which}`} className="pg-empty">
        {words}
      </p>
    );
  // On the phone they say what's in the box, and our question already stands there as the example. It asks for the item, so it waits while they say whether they still want that.
  const suggestion = !byPhone && !unsure && ask.suggest && !text.includes(ask.suggest) && (
    <button type="button" className="kit-suggest" onClick={addSuggestion}>
      Add “{ask.suggest}”
    </button>
  );

  const tall = Math.min(7, Math.max(3, text.split("\n").reduce((lines, each) => lines + Math.max(1, Math.ceil(each.length / 38)), 0)));
  const rows = ask.about.map(([label, value]) => (
    <div key={label} data-remove={label === picked?.[0] || undefined} data-asking={(unsure && label === picked?.[0]) || undefined}>
      {/* In the label's place, so nothing below moves while they write. */}
      <dt>
        {/* The one they picked, seen. A closest one keeps its label instead, so it isn't taken for theirs. */}
        {!unsure && label === "Item" && opened.item && hasPhoto(opened.item) ? (
          <>
            <span className="pg-sr">{label}</span>
            <Thumb id={opened.item} />
          </>
        ) : unsure && label === picked?.[0] ? (
          "Still asking about this?"
        ) : (
          label
        )}
      </dt>
      <dd>{unbroken(value)}</dd>
      {label === picked?.[0] && (
        <dd>
          {unsure && (
            <button ref={keepButton} type="button" className="kit-remove" onClick={keep} aria-label={byPhone ? `Keep ${value}` : `Keep ${value} in the message`} aria-describedby={mustAnswer ? answerId : undefined}>
              Keep
            </button>
          )}
          <button type="button" className="kit-remove" onClick={() => takeOff(true)} aria-label={byPhone ? `Remove ${value}` : `Remove ${value} from the message`}>
            Remove
          </button>
        </dd>
      )}
      {mustAnswer && unsure && label === picked?.[0] && (
        <dd id={answerId} className="pg-must">
          {byPhone ? "Keep it or remove it first, so you ask for what you want." : "Keep it or remove it first, so the message says what you want."}
        </dd>
      )}
    </div>
  ));
  const putBack = off && picked && (
    <button type="button" className="kit-suggest" onClick={() => takeOff(false)}>
      Put back “{unbroken(picked[1])}”
    </button>
  );

  if (preview && branch) {
    return (
      <Sheet title={title} onClose={onClose} step onStepBack={() => setPreview(false)}>
        <div ref={previewRef} tabIndex={-1} style={{ outline: "none" }}>
          <p>
            <strong>Demo only. Nothing was sent.</strong> This is the message {office} would get by email:
          </p>
          <p className="kit-message">{message}</p>
          <div className="kit-actions">
            <a className="kit-button" href={telHref(branch.primaryPhone)}>
              Call {branch.primaryPhone}
            </a>
            <button type="button" className="kit-button" data-quiet="" onClick={() => window.history.back()}>
              Edit
            </button>
            {/* The preview and the sheet each hold one history entry; Done steps back over both. */}
            <button type="button" className="kit-button" data-quiet="" onClick={() => window.history.go(-2)}>
              Done
            </button>
          </div>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet title={title} onClose={onClose} step={false} onStepBack={() => setPreview(false)}>
      <form onSubmit={submit} noValidate data-about={opened.about.length > 0}>
        <TitleRoom ask={opened} />
        <fieldset ref={officesRef} className="pg-where" data-missing={unchosen && !branch} aria-labelledby={officesId} aria-describedby={unchosen && !branch ? missingId : undefined}>
          <div>
            <p id={officesId}>Which office?</p>
            {other && (
              <button type="button" className="pg-where-other" onClick={() => choose(other)}>
                Ask {other.island}
                {branch ? " instead?" : "?"}
              </button>
            )}
          </div>
          {BRANCHES.map((b) => (
            <label key={b.id}>
              <input type="radio" name="island" value={b.id} checked={b.id === branch?.id} onChange={() => choose(b)} />
              <span>{b.island}</span>
            </label>
          ))}
          <p id={missingId} role="alert">
            {unchosen && !branch && "Choose Guam or Saipan first, so it goes to the right office."}
          </p>
        </fieldset>
        <span className="pg-sr" role="status">
          {[other && `You mentioned ${other.island}. There’s a button beside the offices to ask ${other.island}.`, unsure && picked && `Still asking about ${picked[1]}? Keep it or remove it.`].filter(Boolean).join(" ")}
        </span>
        {((branch && !byPhone) || rows.length > 0) && (
          <dl className="kit-rows">
            {branch && !byPhone && (
              <div>
                <dt>Goes to</dt>
                <dd className="pg-goes">
                  <span>
                    {office}
                    <span className="pg-where-email">By email, {branch.email}</span>
                  </span>
                  <a className="pg-where-phone" href={telHref(branch.primaryPhone)}>
                    Or call {branch.primaryPhone}
                  </a>
                </dd>
              </div>
            )}
            {rows}
          </dl>
        )}
        {putBack}
        <label className="kit-field">
          <span>{opened.question || picked ? "Your question" : "What do you need?"}</span>
          <textarea ref={box} rows={tall} required autoComplete="off" placeholder={picked ? "4 cases by Friday" : "Item, size, and how many cases"} value={text} onChange={(e) => write(e.target.value)} onPointerDown={() => (entered.current = true)} onFocus={toTheEnd} {...flag("text")} />
        </label>
        {say("text", "Write what you need first.")}
        {suggestion}
        {byPhone ? (
          <div className="pg-callup" data-item={picked !== undefined && !off}>
            <p>Call our {branch.island} office. {text.trim() ? "You could say:" : "For example:"}</p>
            <blockquote>
              {/* "2 cases by Friday" says nothing on its own, and our own question leaves out the size. All of the item goes beside the words, never in them. */}
              {picked && !off && !inDoubt && <span className="pg-callup-item">About {unbroken(picked[1])}:</span>}“{text.trim() || ask.suggest || EXAMPLE}”
            </blockquote>
            <div className="kit-actions">
              <a className="kit-button" href={telHref(branch.primaryPhone)}>
                Call {branch.primaryPhone}
              </a>
            </div>
          </div>
        ) : (
          <>
            <label className="kit-field">
              <span>Your business</span>
              <input ref={businessBox} type="text" required autoComplete="organization" value={business} onChange={(e) => sign({ business: e.target.value, reply })} {...flag("business")} />
            </label>
            {say("business", "Add your business, so we know who’s asking.")}
            <label className="kit-field">
              <span>Phone or email for the reply</span>
              <input ref={replyBox} type="text" required autoComplete="off" value={reply} onChange={(e) => sign({ business, reply: e.target.value })} {...flag("reply")} />
            </label>
            {say("reply", "Add a phone number or email, so we can answer.")}
            <div className="kit-actions">
              {/* Keep and Remove move the cursor here. A held Enter doesn't carry on into Preview. */}
              <button ref={previewButton} type="submit" className="kit-button" onClick={check} onKeyDown={(e) => e.repeat && e.preventDefault()}>
                Preview message
              </button>
            </div>
          </>
        )}
        <p className="kit-demo">{byPhone ? "Demo only. What you write isn’t sent. Call opens your phone." : "Demo only. Nothing is sent."}</p>
      </form>
    </Sheet>
  );
}
