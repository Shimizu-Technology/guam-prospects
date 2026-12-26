import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Sheet } from "../../kit/AskSheet";
import { follow, messageFor, withoutItem, withoutOurs, type AskDraft } from "./ask";
import { BRANCHES, CONTACT, telHref, type BranchInfo } from "./data";
import { useSettled } from "./useSettled";
import { officeFor } from "./places";
import { useReading } from "./reading";

const EXAMPLE = "Do you have Armour Beef Stew in stock? How much is a case?";

interface Draft {
  office?: BranchInfo["id"];
  text: string;
  off: boolean;
  /** Where our question starts in the box once they tap Add, or -1. It's followed by place, because they could type the same words. */
  ours: number;
  /** What Remove took out of the box and what it left, so Put back can restore it if nothing changed in between. */
  cut: { before: string; after: string; ours: number } | null;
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
  const [off, setOff] = useState(kept?.off ?? false);
  const ask = off ? withoutItem(opened) : opened;
  const [picked] = opened.about;
  const [branch, setBranch] = useState(() => BRANCHES.find((b) => b.id === (kept?.office ?? ask.office)) ?? null);
  const [unchosen, setUnchosen] = useState(false);
  const [text, setText] = useState(kept?.text ?? opened.question ?? "");
  const plain = opened.suggest;
  const [ours, setOurs] = useState(kept?.ours ?? -1);
  const [cut, setCut] = useState(kept?.cut ?? null);
  const [{ business, reply }, setAsker] = useState(asker);
  /** Kept as they type, so Back doesn't lose it. */
  function sign(next: typeof asker) {
    asker = next;
    setAsker(next);
  }
  const [preview, setPreview] = useState(false);
  useEffect(() => {
    drafts.set(own, { office: branch?.id, text, off, ours, cut });
  }, [own, branch, text, off, ours, cut]);
  function write(next: string) {
    if (plain) setOurs(follow(text, next, ours, plain));
    setText(next);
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
  const { movedOn } = useReading(true);
  const theirs = useSettled(plain ? withoutOurs(text, ours, plain.length) : text, 500);
  const unsure = !off && opened.item !== undefined && theirs !== (opened.question ?? "") && movedOn(theirs, opened.item);
  const previewRef = useRef<HTMLDivElement>(null);
  const previewButton = useRef<HTMLButtonElement>(null);
  const previewed = useRef(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const officesRef = useRef<HTMLFieldSetElement>(null);
  const missingId = useId();
  const officesId = useId();
  useEffect(() => {
    if (preview) {
      previewed.current = true;
      previewRef.current?.focus();
    } else if (previewed.current) previewButton.current?.focus();
  }, [preview]);

  const byPhone = branch !== null && !branch.email;
  const verb = byPhone ? "Call" : "Ask";
  const title = ask.title ?? (ask.subject ? `${verb} ${branch ? `${branch.island} ` : ""}about ${ask.subject}` : opened.question && !byPhone ? "Ask a question" : `${verb} ${branch?.island ?? CONTACT.businessName}`);
  const office = `${CONTACT.businessName} ${branch?.island ?? ""}`.trim();
  const message = messageFor(branch?.island ?? "", ask.about, text, `${business} · ${reply}`);

  /** The office comes first, and says so beside the choice, before the browser points at any other box. */
  function check(e: { preventDefault: () => void }) {
    if (branch) return;
    e.preventDefault();
    setUnchosen(true);
    officesRef.current?.querySelector("input")?.focus();
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (branch && !byPhone && text.trim()) setPreview(true);
  }

  /** Their own words stay first. The button goes once it's used, so the cursor moves to what it changed. */
  function addSuggestion() {
    if (!ask.suggest) return;
    const next = [text.trimEnd(), ask.suggest].filter(Boolean).join("\n");
    setText(next);
    setOurs(next.length - ask.suggest.length);
    box.current?.focus();
  }
  /** Our question asks about the item, so it leaves and comes back with it. Their own words never do. The button they pressed is gone, so they carry on in the box. */
  function takeOff(next: boolean) {
    setOff(next);
    if (next && ours >= 0 && plain) {
      const after = withoutOurs(text, ours, plain.length);
      setCut({ before: text, after, ours });
      setText(after);
      setOurs(-1);
    } else if (!next && cut) {
      if (cut.after === text) {
        setText(cut.before);
        setOurs(cut.ours);
      }
      setCut(null);
    }
    box.current?.focus();
  }
  const suggestion = ask.suggest && !text.includes(ask.suggest) && (
    <button type="button" className="kit-suggest" onClick={addSuggestion}>
      Add “{ask.suggest}”
    </button>
  );

  const tall = Math.min(7, Math.max(3, text.split("\n").reduce((lines, each) => lines + Math.max(1, Math.ceil(each.length / 38)), 0)));
  const rows = ask.about.map(([label, value]) => (
    <div key={label} data-remove={label === picked?.[0] || undefined}>
      {/* In the label's place, so nothing below moves while they write. */}
      <dt>{unsure && label === picked?.[0] ? "Still asking about this?" : label}</dt>
      <dd>{value}</dd>
      {label === picked?.[0] && (
        <dd>
          <button type="button" className="kit-remove" onClick={() => takeOff(true)} aria-label={`Remove ${value} from the message`}>
            Remove
          </button>
        </dd>
      )}
    </div>
  ));
  const putBack = off && picked && (
    <button type="button" className="kit-suggest" onClick={() => takeOff(false)}>
      Put back “{picked[1]}”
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
      <form onSubmit={submit}>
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
          {[other && `You mentioned ${other.island}. There’s a button beside the offices to ask ${other.island}.`, unsure && picked && `Still asking about ${picked[1]}?`].filter(Boolean).join(" ")}
        </span>
        {((branch && !byPhone) || rows.length > 0) && (
          <dl className="kit-rows">
            {branch && !byPhone && (
              <div>
                <dt>Goes to</dt>
                <dd>
                  {office}
                  <span className="pg-where-email">By email, {branch.email}</span>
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
          <textarea ref={box} rows={tall} required autoComplete="off" placeholder={picked ? "4 cases by Friday" : "Item, size and how many cases"} value={text} onChange={(e) => write(e.target.value)} />
        </label>
        {suggestion}
        {byPhone ? (
          <div className="pg-callup">
            <p>Call our {branch.island} office. {text.trim() ? "You could say:" : "For example:"}</p>
            <blockquote>“{text.trim() || ask.suggest || EXAMPLE}”</blockquote>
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
              <input type="text" required autoComplete="organization" value={business} onChange={(e) => sign({ business: e.target.value, reply })} />
            </label>
            <label className="kit-field">
              <span>Phone or email for the reply</span>
              <input type="text" required autoComplete="off" value={reply} onChange={(e) => sign({ business, reply: e.target.value })} />
            </label>
            <div className="kit-actions">
              <button ref={previewButton} type="submit" className="kit-button" onClick={check}>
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
