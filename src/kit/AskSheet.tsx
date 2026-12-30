import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode, type SyntheticEvent } from "react";
import { X } from "lucide-react";
import { useModalFocus } from "../templates/distributor/useModalFocus";
import { ignoreSameSpot, type Tap } from "./sameSpot";
import { useScrollLock } from "./scrollLock";
import "./kit.css";

/**
 * Back closes the sheet. While it is open it owns the newest history entry, and every way out
 * leaves through that entry before `onClose` runs. So a site whose `onClose` steps back through
 * an entry of its own (?ask=...) works too.
 *
 * A second step inside the sheet (the message preview) gets one more entry, so Back returns to
 * the first step before it closes the sheet.
 *
 * If the current entry already belongs to a sheet (the page was reloaded, or Forward came back to
 * it), the sheet takes that entry over. A second one on top would make × and Escape look dead.
 */
function useBackCloses(onClose: () => void, step: boolean, onStepBack?: () => void): () => void {
  const close = useRef(onClose);
  const stepBack = useRef(onStepBack);
  const inStep = useRef(step);
  useEffect(() => {
    close.current = onClose;
    stepBack.current = onStepBack;
    inStep.current = step;
  });
  const key = useRef("");
  const leave = useRef(onClose);
  useEffect(() => {
    const state = window.history.state;
    if (step && key.current && state?.kitSheet === key.current && !state.kitStep) window.history.pushState({ ...state, kitStep: true }, "");
  }, [step]);
  useEffect(() => {
    let pushed = false;
    let leaving = false;
    const entries = () => (window.history.state?.kitStep ? -2 : -1);
    let undone = false;
    // Deferred so a mount that is undone at once (StrictMode) never touches history. A timer would let a quick Back in first.
    queueMicrotask(() => {
      if (undone) return;
      const state = window.history.state;
      key.current = state?.kitSheet ?? `${Date.now()}-${Math.random()}`;
      if (!state?.kitSheet) window.history.pushState({ ...state, kitSheet: key.current, kitStep: undefined }, "");
      pushed = true;
    });
    const onPop = () => {
      if (!pushed) return;
      if (window.history.state?.kitSheet === key.current) {
        if (!window.history.state.kitStep) stepBack.current?.();
        // Forward to a preview that Back already closed: step off that entry, so the next Back still closes the sheet.
        else if (!inStep.current) window.history.back();
        return;
      }
      pushed = false;
      close.current();
    };
    leave.current = () => {
      if (leaving) return;
      if (!pushed || window.history.state?.kitSheet !== key.current) {
        close.current();
        return;
      }
      leaving = true;
      window.history.go(entries());
    };
    window.addEventListener("popstate", onPop);
    return () => {
      undone = true;
      window.removeEventListener("popstate", onPop);
      // Closed some other way: drop our entry, unless a link has already moved on.
      if (pushed && !leaving && window.history.state?.kitSheet === key.current) window.history.go(entries());
    };
  }, []);
  return useCallback(() => leave.current(), []);
}

/**
 * A quick second tap on whatever opened the sheet lands inside it, where it would pick an office or put the cursor in a
 * field. So a finger or mouse can't press anything until the sheet has been up this long. The keyboard works at once.
 */
const SETTLES = 500;

/** Stops every tap that starts before the sheet has settled, from the first touch of it to its click. */
function useSettles() {
  const opened = useRef(Infinity);
  const early = useRef(false);
  useLayoutEffect(() => {
    opened.current = performance.now();
  }, []);
  const soon = (e: SyntheticEvent) => e.timeStamp - opened.current < SETTLES;
  const stop = (e: SyntheticEvent) => {
    e.stopPropagation();
    if (e.cancelable) e.preventDefault();
  };
  /** A click from the keyboard or a screen reader has no detail. */
  const blocks = (e: SyntheticEvent<Element, MouseEvent>) => e.nativeEvent.detail > 0 && (early.current || soon(e));
  return {
    blocks,
    stop,
    presses: {
      onPointerDownCapture: (e: SyntheticEvent) => {
        early.current = soon(e);
        if (early.current) e.stopPropagation();
      },
      // Without this a field takes the cursor, and a list of islands opens, before there's any click.
      onMouseDownCapture: (e: SyntheticEvent<Element, MouseEvent>) => {
        if (blocks(e)) stop(e);
      },
      onTouchEndCapture: (e: SyntheticEvent) => {
        if (early.current) stop(e);
      },
    },
  };
}

const LeaveSheet = createContext<() => void>(() => {});

function DoneButton({ onDone }: { onDone: () => void }) {
  const leave = useContext(LeaveSheet);
  return (
    <button
      type="button"
      className="kit-button"
      data-quiet=""
      onClick={() => {
        onDone();
        leave();
      }}
    >
      Done
    </button>
  );
}

/**
 * An accessible modal: a bottom sheet on phones, a centered panel from 640px.
 * With a second step, set `step` while it shows and go back to the first in `onStepBack`.
 */
export function Sheet({
  title,
  onClose,
  step = false,
  onStepBack,
  children,
}: {
  title: string;
  onClose: () => void;
  step?: boolean;
  onStepBack?: () => void;
  children: ReactNode;
}) {
  const headingId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const leave = useBackCloses(onClose, step, onStepBack);
  useModalFocus(true, panel, leave);
  useEffect(() => heading.current?.focus(), []);
  useScrollLock();
  // A double tap on Close mustn't press what was behind it, which on a phone is often the header's Call.
  const { blocks, stop, presses } = useSettles();
  const lastTap = useRef<(Tap & { at: number }) | null>(null);
  useLayoutEffect(
    () => () => {
      const tap = lastTap.current;
      if (tap && performance.now() - tap.at < 1000) ignoreSameSpot(tap);
    },
    [],
  );
  return (
    <div
      className="kit-backdrop"
      {...presses}
      onClickCapture={(e) => {
        if (blocks(e)) return stop(e);
        lastTap.current = e.detail === 0 ? null : { x: e.clientX, y: e.clientY, at: performance.now() };
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) leave();
      }}
    >
      <div ref={panel} className="kit-panel" role="dialog" aria-modal="true" aria-labelledby={headingId} tabIndex={-1}>
        <div className="kit-panel-head">
          <h2 id={headingId} ref={heading} tabIndex={-1}>
            {title}
          </h2>
          <button type="button" className="kit-close" onClick={leave} aria-label="Close">
            <X size={22} aria-hidden="true" />
          </button>
        </div>
        <div className="kit-panel-body">
          <LeaveSheet value={leave}>{children}</LeaveSheet>
        </div>
      </div>
    </div>
  );
}

/** A Guam or Saipan number dials from anywhere with its country code. */
function telHref(phone: string): string {
  const digits = phone.replace(/[^+\d]/g, "");
  return `tel:${digits.length === 10 ? "+1" : ""}${digits}`;
}

export interface AskContact {
  /** Only a name, email or phone the business itself publishes. */
  label: string;
  email?: string;
  phone?: string;
}

/** Who is asking, kept for the visit so a buyer with three questions types it once. Never stored. */
const remembered = new Map<string, { business: string; reply: string }>();
/**
 * An edited question, kept for the visit so closing the sheet by accident doesn't lose it. The key is
 * everything the sheet opened with, so a new search or another item always starts with its own words.
 */
const drafts = new Map<string, string>();
/** The sheets whose picked item was taken off, kept like the drafts so reopening one doesn't bring it back. */
const takenOff = new Set<string>();
/** Where our plain question starts in each sheet's box, or -1 once the buyer changes it. It's followed by place, because a buyer can type the same words. */
const ours = new Map<string, number>();
/** What Remove cut from the box, and what it left, so Put back can restore it exactly if nothing changed in between. */
const cut = new Map<string, { before: string; after: string; start: number }>();

/** Where a sentence that started at `start` is after an edit, or -1 if the edit touched it. */
function follow(before: string, after: string, start: number, length: number): number {
  let same = 0;
  while (same < before.length && same < after.length && before[same] === after[same]) same++;
  if (same >= start + length) return start;
  let tail = 0;
  while (tail < before.length && tail < after.length && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail++;
  return before.length - tail <= start ? start + after.length - before.length : -1;
}
/** Rows that say who gets the message or where it goes. They stay when the picked item comes off. */
const STAYS = /^(?:island|office|store|branch|company|for|to|deliver\w*|ship\w*)\b/i;
const conceptKey = () => window.location.pathname.split("/")[1] ?? "";

/**
 * One question about one thing, with what the buyer was looking at already filled in.
 * Never a cart: no quantities, saved lists or multi-item requests. Nothing is sent.
 */
export function AskSheet({
  title,
  about,
  contact,
  question = "",
  questionLabel = "Your question",
  messageLabel,
  suggest,
  typed = false,
  nameLabel = "Your business",
  removable = true,
  refused,
  onClose,
}: {
  title: string;
  /** What the buyer is asking about, as label and value pairs. */
  about: [label: string, value: string][];
  contact: AskContact;
  question?: string;
  questionLabel?: string;
  /** A line above the buyer's text in the message, such as "Question from the website:". Never part of what they can edit. */
  messageLabel?: string;
  /** A plain question the buyer can add with one tap, for when the box opens with only what they typed. It's never added for them. */
  suggest?: string;
  /** True when the box opens with the buyer's own search, so Remove never takes it out, even if they typed our plain question word for word. */
  typed?: boolean;
  /** Use "Name or business" where shoppers ask too. */
  nameLabel?: string;
  /** The buyer can take the picked item off the message. Set false when the rows are choices they made themselves, such as a cut they built. */
  removable?: boolean;
  /**
   * True when their words turn down the picked item: `(text) => turnsAway(text, "OMO Lavender 1 kg")`. Before Preview the sheet then asks whether to
   * keep it. Called with what they typed, without our plain question. Leave it out if the site does this itself.
   */
  refused?: (text: string) => boolean;
  onClose: () => void;
}) {
  // The key the sheet opened with, even if the site changes its props while it's open.
  const [draftKey] = useState(() => JSON.stringify([conceptKey(), title, about, question, typed]));
  const [text, setText] = useState(() => drafts.get(draftKey) ?? question);
  const [business, setBusiness] = useState(() => remembered.get(conceptKey())?.business ?? "");
  const [reply, setReply] = useState(() => remembered.get(conceptKey())?.reply ?? "");
  const [preview, setPreview] = useState(false);
  // A buyer who rewrites the question ("no brisket, just Kraft") can take the item they tapped off the message.
  const [off, setOff] = useState(() => takenOff.has(draftKey));
  /** Asking "Still asking about ...?", and the words it was settled for. Changing them can raise it again. */
  const [still, setStill] = useState(false);
  const settled = useRef<string | null>(null);
  const picked = removable ? about.filter(([label]) => !STAYS.test(label)) : [];
  const rows = off ? about.filter((row) => !picked.includes(row)) : about;
  const previewRef = useRef<HTMLDivElement>(null);
  const previewButton = useRef<HTMLButtonElement>(null);
  const previewed = useRef(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const stillRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (!still) return;
    stillRef.current?.focus({ preventScroll: true });
    stillRef.current?.parentElement?.scrollIntoView({ block: "nearest" });
  }, [still]);

  useEffect(() => {
    if (!preview) {
      // Back from the message lands on the button that opened it, not on the page body.
      if (previewed.current) previewButton.current?.focus();
      return;
    }
    previewed.current = true;
    // Start the message at its first line, not wherever the form was scrolled to.
    previewRef.current?.closest(".kit-panel-body")?.scrollTo(0, 0);
    previewRef.current?.focus({ preventScroll: true });
  }, [preview]);

  const message = [...rows.map(([label, value]) => `${label}: ${value}`), "", ...(messageLabel ? [messageLabel] : []), text, "", `${business} · ${reply}`].join("\n").trim();

  function write(value: string) {
    if (suggest && ourStart() >= 0) {
      const at = follow(text, value, ourStart(), suggest.length);
      // A paste or autocorrect can change both sides at once. If our sentence is still there whole, keep hold of it.
      // Only when it was the one copy: a second one is the buyer's own words.
      const once = text.indexOf(suggest) === text.lastIndexOf(suggest);
      ours.set(draftKey, at < 0 && once ? value.indexOf(suggest) : at);
    }
    setText(value);
    setStill(false);
    if (value === question) drafts.delete(draftKey);
    else drafts.set(draftKey, value);
  }

  /** Where our plain question starts in the box, or -1. The box opens with it when the site puts it there. */
  function ourStart(): number {
    const opensWithIt = suggest && !typed && (question === suggest || question.endsWith(`\n${suggest}`));
    return ours.get(draftKey) ?? (opensWithIt ? question.length - suggest.length : -1);
  }

  function takeOff(next: boolean) {
    setOff(next);
    if (next) {
      takenOff.add(draftKey);
      // Our plain question says "this", so it leaves with the item, wherever the buyer wrote around it. Their own words never do, even when they're the same.
      const start = ourStart();
      if (suggest && start >= 0) {
        const head = text.slice(0, start);
        const tail = text.slice(start + suggest.length);
        const gap = head.trim() && tail.trim() ? (/\n\s*$/.test(head) || /^\s*\n/.test(tail) ? "\n" : " ") : "";
        const after = head.trimEnd() + gap + tail.trimStart();
        cut.set(draftKey, { before: text, after, start });
        write(after);
        ours.set(draftKey, -1);
      }
    } else {
      takenOff.delete(draftKey);
      const gone = cut.get(draftKey);
      if (gone?.after === text) {
        write(gone.before);
        ours.set(draftKey, gone.start);
      }
      cut.delete(draftKey);
    }
    // The button that was tapped is gone, so carry on in the box.
    box.current?.focus();
  }

  function addSuggestion() {
    if (!suggest) return;
    const next = [text.trimEnd(), suggest].filter(Boolean).join("\n");
    write(next);
    ours.set(draftKey, next.length - suggest.length);
    // The button goes once it's used, so the next thing to do is the box.
    box.current?.focus();
  }

  /** Kept as they type, so Back before the preview doesn't lose it. */
  function remember(next: { business: string; reply: string }) {
    setBusiness(next.business);
    setReply(next.reply);
    remembered.set(conceptKey(), next);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const own = suggest && ourStart() >= 0 ? text.slice(0, ourStart()) + text.slice(ourStart() + suggest.length) : text;
    // Untouched, it's our own question, or the search that listed this item.
    if (refused && !off && picked[0] && text !== question && text !== settled.current && refused(own)) setStill(true);
    else setPreview(true);
  }

  function settle(keep: boolean) {
    if (keep) settled.current = text;
    else takeOff(true);
    setStill(false);
    setPreview(true);
  }

  return (
    <Sheet title={off ? "Ask a question" : title} onClose={onClose} step={preview} onStepBack={() => setPreview(false)}>
      {preview ? (
        <div ref={previewRef} tabIndex={-1} style={{ outline: "none" }}>
          <p>
            <strong>Demo only. Nothing was sent.</strong> This is the message {contact.label} would get:
          </p>
          <p className="kit-message">{message}</p>
          <div className="kit-actions">
            {contact.phone && (
              <a className="kit-button" href={telHref(contact.phone)}>
                Call {contact.phone}
              </a>
            )}
            <button type="button" className="kit-button" data-quiet="" onClick={() => window.history.back()}>
              Edit
            </button>
            <DoneButton
              onDone={() => {
                drafts.delete(draftKey);
                takenOff.delete(draftKey);
                ours.delete(draftKey);
                cut.delete(draftKey);
              }}
            />
          </div>
        </div>
      ) : (
        <form onSubmit={submit}>
          <dl className="kit-rows">
            {rows.map((row) => (
              <div key={row[0]} data-remove={row === picked[0] || undefined}>
                <dt>{row[0]}</dt>
                <dd>{row[1]}</dd>
                {row === picked[0] && (
                  <dd>
                    <button type="button" className="kit-remove" onClick={() => takeOff(true)} aria-label={`Remove ${row[1]} from the message`}>
                      Remove
                    </button>
                  </dd>
                )}
              </div>
            ))}
            <div>
              <dt>Goes to</dt>
              <dd>
                {contact.label}
                {contact.email ? ` · ${contact.email}` : contact.phone && <> &middot; <span style={{ whiteSpace: "nowrap" }}>{contact.phone}</span></>}
              </dd>
            </div>
          </dl>
          {off && picked[0] && (
            <button type="button" className="kit-suggest" onClick={() => takeOff(false)}>
              Put back &ldquo;{picked[0][1]}&rdquo;
            </button>
          )}
          <label className="kit-field">
            <span>{questionLabel}</span>
            <textarea ref={box} name="question" rows={3} required value={text} onChange={(e) => write(e.target.value)} />
          </label>
          {suggest && !off && !text.includes(suggest) && (
            <button type="button" className="kit-suggest" onClick={addSuggestion}>
              Add &ldquo;{suggest}&rdquo;
            </button>
          )}
          <div className="kit-pair">
            <label className="kit-field">
              <span>{nameLabel}</span>
              <input type="text" name="organization" required autoComplete="organization" value={business} onChange={(e) => remember({ business: e.target.value, reply })} />
            </label>
            <label className="kit-field">
              <span>Phone or email for the reply</span>
              <input type="text" name="reply" required pattern=".*(@|(\d\D*){7}).*" title="A phone number with at least 7 digits, or an email address" autoComplete="email" value={reply} onChange={(e) => remember({ business, reply: e.target.value })} />
            </label>
          </div>
          {still && picked[0] && (
            <div role="group" aria-labelledby="kit-still">
              <p id="kit-still" ref={stillRef} tabIndex={-1} style={{ outline: "none" }}>
                Still asking about {picked[0][1]}?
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
            <button ref={previewButton} type="submit" className="kit-button">
              Preview message
            </button>
          </div>
          <p className="kit-demo">Demo only. Nothing is sent.</p>
        </form>
      )}
    </Sheet>
  );
}
