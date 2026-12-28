import { useEffect, useRef, useState, type FormEvent } from "react";
import { Sheet } from "../../kit/AskSheet";
import { messageFor, NEEDS, QUESTION, type Ask, type Need } from "./ask";
import { BUSINESS } from "./data";
import { loadSearch, searching } from "./search";

/** Who's asking, kept for the visit so they type it once. Never stored. */
let sender: { business: string; reply: string } | undefined;
/** A question they changed, kept for the visit. A new search or another item starts with its own words. */
const drafts = new Map<string, { question: string; values: Record<string, string> }>();
/** What they need from a machine, when they changed it here. */
const picks = new Map<string, Need | undefined>();
/** The messages whose item was taken off, kept the same way. */
const takenOff = new Set<string>();
/** Where our plain question starts in each box, or -1 once they change it. It's followed by place, because they can type the same words. */
const spot = new Map<string, number>();
/** What Remove took out of the box and what it left, so Put back restores it when nothing changed in between. */
const cut = new Map<string, { before: string; after: string; start: number }>();

/** Said before they tap Preview, so nothing stops them there. */
const listNeeds = (more: string[]) => `We need ${[...more, "your question"].join(", ")} and a phone or email.`;

/** Where a sentence that started at `start` is after an edit, or -1 if the edit touched it. */
function follow(before: string, after: string, start: number, length: number): number {
  let same = 0;
  while (same < before.length && same < after.length && before[same] === after[same]) same += 1;
  if (same >= start + length) return start;
  let tail = 0;
  while (tail < before.length && tail < after.length && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail += 1;
  return before.length - tail <= start ? start + after.length - before.length : -1;
}
/** A phone number or an email. */
const REPLY = /@|(?:\d\D*){7}/;
/** What they tapped to get here, as the first row. */
const PICKED = new Set(["Item", "Closest item listed", "Brand", "Maker", "Printing"]);
/** Rows they chose or typed themselves. Taking the item off leaves these. */
const THEIRS = new Set(["Need"]);

/** They tapped Ask on it again, so it's back in the message, however they left it. What they wrote stays. */
function reopen(key: string, question: string) {
  if (!takenOff.delete(key)) return;
  const gone = cut.get(key);
  cut.delete(key);
  const draft = drafts.get(key);
  if (gone === undefined || draft?.question !== gone.after) return;
  spot.set(key, gone.start);
  if (gone.before === question && !Object.values(draft.values).some(Boolean)) drafts.delete(key);
  else drafts.set(key, { ...draft, question: gone.before });
}

/**
 * The kit's Ask sheet, with what this business's own machine form has and the kit's doesn't: a box for the model, and a hint beside the question.
 * One question about one thing. Nothing is sent.
 */
export function AskForm({ ask: first, onClose }: { ask: Ask; onClose: () => void }) {
  const { question, suggest } = first;
  const [key] = useState(() => JSON.stringify([first.title, first.about, question]));
  const [need, setNeed] = useState(() => (picks.has(key) ? picks.get(key) : first.need));
  const ask = first.withNeed?.(need) ?? first;
  const { title, about, fields = [], hint, ours } = ask;
  const [draft, setDraft] = useState(() => {
    reopen(key, question);
    if (!drafts.has(key) && first.ours !== undefined && suggest === undefined && !spot.has(key)) spot.set(key, question.lastIndexOf(first.ours));
    return drafts.get(key) ?? { question, values: {} };
  });
  const [business, setBusiness] = useState(() => sender?.business ?? "");
  const [reply, setReply] = useState(() => sender?.reply ?? "");
  const [preview, setPreview] = useState(false);
  // Someone taps Taro, then writes "no taro, just matcha". They can take the item off, and put it back.
  const [off, setOff] = useState(false);
  const picked = about[0] && PICKED.has(about[0][0]) ? about[0][1] : undefined;
  // The name goes on the thing they print, so it leaves and comes back with it. Its own Remove is for keeping the thing and not the name.
  const toPrint = about.find(([label]) => label === "Name to print")?.[1];
  const [nameless, setNameless] = useState(false);
  const rows = about.filter(([label]) => (!off || THEIRS.has(label)) && !(nameless && label === "Name to print"));
  // What Preview still needs, by box.
  const [asked, setAsked] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const needs: Record<string, string> = {
    ...Object.fromEntries(fields.filter(({ label, required }) => required && !draft.values[label]?.trim()).map(({ label }) => [label, `Tell us the ${label.toLowerCase()}.`])),
    ...(draft.question.trim() ? {} : { question: "Write your question." }),
    ...(REPLY.test(reply) ? {} : { reply: "Add a phone number or an email, so we can answer." }),
  };
  /** The message beside a box that's still empty after they asked for the preview. */
  const blank = (name: string) =>
    asked && needs[name] ? (
      <small id={`tbs-need-${name}`} className="tbs-blank">
        {needs[name]}
      </small>
    ) : null;
  const marks = (name: string) => ({ "aria-required": true, "data-needs": needs[name] ? "" : undefined, "aria-invalid": (asked && Boolean(needs[name])) || undefined, "aria-describedby": asked && needs[name] ? `tbs-need-${name}` : undefined });
  const message = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const previewed = useRef(false);
  /** Asking "Still asking about ...?", and the words it was settled for. Changing them can raise it again. */
  const [still, setStill] = useState(false);
  const settled = useRef<string | null>(null);
  const stillAsking = useRef<HTMLParagraphElement>(null);

  // It reads their words the way the search does, so that's here before they've written any.
  useEffect(() => {
    if (!searching()) void loadSearch().catch(() => undefined);
  }, []);
  useEffect(() => {
    if (!still) return;
    stillAsking.current?.focus({ preventScroll: true });
    stillAsking.current?.parentElement?.scrollIntoView({ block: "nearest" });
  }, [still]);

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
    setStill(false);
    if (next.question === question && !Object.values(next.values).some(Boolean)) drafts.delete(key);
    else drafts.set(key, next);
  }

  function takeOff(next: boolean) {
    setOff(next);
    // An empty box is only a mistake once they ask for the preview again.
    setAsked(false);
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

  /** A need of their own to pick, change or drop, with or without the maker. Our question about the old one goes, and what they wrote stays. */
  function changeNeed(next: Need | undefined) {
    const usual = first.withNeed?.(next).ours;
    const said = draft.question;
    const at = start();
    if (off) cut.delete(key);
    else if (ours && at >= 0) {
      const text = usual ? said.slice(0, at) + usual + said.slice(at + ours.length) : [said.slice(0, at).trimEnd(), said.slice(at + ours.length).trimStart()].filter(Boolean).join(" ");
      keep(text, usual ? at : -1);
    } else if (usual && !said.trim()) keep(usual, 0);
    setNeed(next);
    picks.set(key, next);
    setAsked(false);
  }
  function keep(text: string, at: number) {
    const next = { ...draft, question: text };
    setDraft(next);
    drafts.set(key, next);
    spot.set(key, at);
  }

  function dropName(next: boolean) {
    setNameless(next);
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
    if (Object.keys(needs).length > 0) {
      setAsked(true);
      form.current?.querySelector<HTMLElement>("[data-needs]")?.focus();
      return;
    }
    sender = { business, reply };
    setAsked(false);
    // Untouched, it's our own question, or the search that listed this item.
    const text = draft.question;
    const own = ours && start() >= 0 ? text.slice(0, start()) + text.slice(start() + ours.length) : text;
    if (picked && !off && text !== question && text !== settled.current && searching()?.turnsDown(own, picked, ask.item)) setStill(true);
    else setPreview(true);
  }

  function settle(keep: boolean) {
    if (keep) settled.current = draft.question;
    else takeOff(true);
    setStill(false);
    setPreview(true);
  }

  return (
    <Sheet title={off ? QUESTION : title} onClose={onClose} step={preview} onStepBack={() => setPreview(false)}>
      {preview ? (
        <div ref={message} tabIndex={-1} style={{ outline: "none" }}>
          <p>
            <strong>Demo only. Nothing was sent.</strong> This is the message {BUSINESS.name} would get:
          </p>
          <p className="kit-message">{messageFor({ ...ask, about: rows }, { ...draft, from: [business, reply].filter((said) => said.trim()).join(" · ") })}</p>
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
                picks.delete(key);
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
        <form ref={form} onSubmit={submit} noValidate>
          <dl className="kit-rows">
            {[...rows.filter(([label]) => label !== "Need"), ["Goes to", `${BUSINESS.name} · ${BUSINESS.email}`] as const].map(([label, value], i) => {
              const isName = label === "Name to print";
              const removable = isName || (i === 0 && !off && picked !== undefined);
              return (
                <div key={label} data-remove={removable || undefined}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                  {removable && (
                    <dd>
                      <button type="button" className="kit-remove" onClick={() => (isName ? dropName(true) : takeOff(true))} aria-label={`Remove ${value} from the message`}>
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
          {nameless && !off && toPrint && (
            <button type="button" className="kit-suggest" onClick={() => dropName(false)}>
              Put back “{toPrint}”
            </button>
          )}
          {first.withNeed && (
            <div className="tbs-ask-need">
              <p>
                <span id="tbs-ask-need">
                  What do you need?<small> (optional)</small>
                </span>
                {need && (
                  <button
                    type="button"
                    className="kit-remove"
                    aria-label={`Clear ${need}`}
                    onClick={() => {
                      changeNeed(undefined);
                      box.current?.focus();
                    }}
                  >
                    Clear
                  </button>
                )}
              </p>
              <div role="group" aria-labelledby="tbs-ask-need">
                {NEEDS.map(({ label }) => (
                  <button key={label} type="button" aria-pressed={label === need} onClick={() => changeNeed(label === need ? undefined : label)}>
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}
          {fields.map(({ label, required }) => (
            <label className="kit-field" key={label}>
              <span>
                {label}
                {!required && <small> (optional)</small>}
              </span>
              <input type="text" name={label.toLowerCase()} autoComplete="off" {...(required ? marks(label) : {})} value={draft.values[label] ?? ""} onChange={(e) => write({ ...draft, values: { ...draft.values, [label]: e.target.value } })} />
              {blank(label)}
            </label>
          ))}
          <label className="kit-field">
            <span>Your question</span>
            {hint && <small>{hint}</small>}
            <textarea ref={box} name="question" rows={3} {...marks("question")} value={draft.question} onChange={(e) => write({ ...draft, question: e.target.value })} />
            {blank("question")}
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
              <span>
                Your business<small> (optional)</small>
              </span>
              <input type="text" name="organization" autoComplete="organization" value={business} onChange={(e) => from({ business: e.target.value, reply })} />
            </label>
            <label className="kit-field">
              <span>Phone or email for the reply</span>
              <input type="text" name="reply" {...marks("reply")} autoComplete="email" value={reply} onChange={(e) => from({ business, reply: e.target.value })} />
              {blank("reply")}
            </label>
          </div>
          <p className="tbs-needed">{listNeeds(fields.filter(({ required }) => required).map(({ label }) => `the ${label.toLowerCase()}`))}</p>
          {still && picked && (
            <div role="group" aria-labelledby="tbs-still">
              <p id="tbs-still" ref={stillAsking} tabIndex={-1} style={{ outline: "none" }}>
                Still asking about {picked}?
              </p>
              <div className="kit-actions">
                <button type="button" className="kit-button" data-quiet="" onClick={() => settle(true)}>
                  Keep it
                </button>
                <button type="button" className="kit-button" data-quiet="" onClick={() => settle(false)}>
                  Remove it
                </button>
              </div>
            </div>
          )}
          <div className="kit-actions" style={still ? { display: "none" } : undefined}>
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
