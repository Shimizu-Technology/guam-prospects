import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { AskSheet } from "../../kit/AskSheet";
import type { Ask } from "./asks";
import { SALES, SLUG } from "./data";
import { loadSearch, namesAnother } from "./search";

const AskContext = createContext<(ask: Ask) => void>(() => {});

// eslint-disable-next-line react-refresh/only-export-components
export const useAsk = () => useContext(AskContext);

/** One thing asked about from one search. Another search opens its own question, even about the same thing. */
const nameOf = (ask: Ask) => JSON.stringify([ask.title, (ask.typed ?? "").trim().toLowerCase()]);

/**
 * The shared sheet keeps an edited question, and remembers when an item was taken off, under everything it opened with.
 * Tapping Ask on that item again means they want it, so that's a new visit: the item is back, their own words stay, and our
 * question is only offered. The number rides along in the rows, where the sheet keeps it and shows nobody.
 */
const visits = new Map<string, { times: number; words?: string }>();
const TAKEN_OFF = "Ask a question";
const marked = (ask: Ask, name: string, times: number) => ask.about.map(([label, value], i) => (i === 0 ? [label, value, name, times] : [label, value])) as unknown as Ask["about"];

/** "Make that 2 cases of plain bagels only", written about the croissant they tapped. */
function StillThis({ name, answer }: { name: string; answer: (keep: boolean) => void }) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus({ preventScroll: true });
    // Down to the end of the form, so Preview, right below, is whole.
    const body = first.current?.closest(".kit-panel-body");
    body?.scrollTo(0, body.scrollHeight);
  }, []);
  return (
    <div className="still" role="group" aria-labelledby="still-this">
      <p id="still-this">Your question looks like it&rsquo;s about something else. Keep &ldquo;{name}&rdquo; on the message?</p>
      <button type="button" className="kit-button" data-quiet="" ref={first} onClick={() => answer(true)}>
        Keep
      </button>
      <button type="button" className="kit-button" data-quiet="" onClick={() => answer(false)}>
        Remove
      </button>
    </div>
  );
}

/** The box opened with what they wrote last time, not with what this tap brings, so it says so, with a way to start over. */
function FromBefore({ sheet, opens }: { sheet: RefObject<HTMLDivElement | null>; opens: string }) {
  const id = useId();
  const [note] = useState(() => document.createElement("div"));
  // Not a layout effect: those run before the wrapper around the sheet has its ref.
  useEffect(() => {
    const box = sheet.current?.querySelector("textarea");
    if (!box?.value.trim() || box.value.trim() === opens.trim()) return;
    note.className = "from-before";
    box.closest("label")?.before(note);
    box.setAttribute("aria-describedby", id);
    const gone = () => {
      note.remove();
      box.removeAttribute("aria-describedby");
    };
    box.addEventListener("input", gone);
    return () => {
      gone();
      box.removeEventListener("input", gone);
    };
  }, [sheet, opens, note, id]);
  const clear = () => {
    const box = sheet.current?.querySelector("textarea");
    if (!box) return;
    // The shared sheet owns the box, so this is the same as their deleting it.
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set?.call(box, "");
    box.dispatchEvent(new Event("input", { bubbles: true }));
    box.focus();
  };
  return createPortal(
    <p>
      <span id={id}>Your question from before is still here.</span>{" "}
      <button type="button" onClick={clear}>
        Clear it
      </button>
    </p>,
    note,
  );
}

/** One question about one thing, always to Sales. Nothing is sent. */
export function AskProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<{ ask: Ask; name: string; times: number; words?: string } | null>(null);
  const sheet = useRef<HTMLDivElement>(null);
  /** Their words as they went to Preview, where the box is gone. */
  const words = useRef("");
  const done = useRef(false);
  const now = useRef<Ask | null>(null);
  /** They tapped one thing and wrote about another. Before Preview, it's theirs to say whether the first one stays. */
  const [check, setCheck] = useState<HTMLElement | null>(null);
  const kept = useRef("");
  /** The line between the item and a question that came from a search. Without the item there's nothing to set apart. */
  const [apart, setApart] = useState(true);
  const start = useCallback((ask: Ask) => {
    words.current = "";
    done.current = false;
    now.current = ask;
    kept.current = "";
    setCheck(null);
    void loadSearch();
    const name = nameOf(ask);
    setOpen({ ask, name, times: 0, ...visits.get(name) });
  }, []);
  const close = useCallback(() => {
    const was = now.current;
    const heading = sheet.current?.querySelector("h2")?.textContent;
    if (was && was.about.length > 0) {
      const name = nameOf(was);
      const times = visits.get(name)?.times ?? 0;
      if (done.current) visits.set(name, { times: times + 1 });
      else if (heading === TAKEN_OFF) visits.set(name, { times: times + 1, words: (sheet.current?.querySelector("textarea")?.value ?? words.current).trim() });
    }
    setOpen(null);
  }, []);
  const fields = () => [...(sheet.current?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("textarea, input") ?? [])];
  const answer = (keep: boolean) => {
    const form = check?.closest("form");
    if (keep) kept.current = words.current;
    else sheet.current?.querySelector<HTMLButtonElement>(".kit-remove")?.click();
    setCheck(null);
    // Either answer goes on to the message they asked to see, once the sheet has taken it in.
    window.setTimeout(() => form?.requestSubmit(), 0);
  };
  const settled = () => fields().forEach((f) => f.setCustomValidity(""));
  return (
    <AskContext value={start}>
      {children}
      {open && (
        <div
          ref={sheet}
          data-site={SLUG}
          className="kit-root id-sheet"
          onSubmitCapture={(e) => {
            // Only spaces is the same as nothing.
            const empty = fields().find((f) => f.required && !f.value.trim());
            if (empty) {
              e.preventDefault();
              e.stopPropagation();
              empty.setCustomValidity(empty.name === "question" ? "Type your question first." : "Please fill this in.");
              empty.reportValidity();
              return;
            }
            words.current = sheet.current?.querySelector("textarea")?.value ?? "";
            const there = sheet.current?.querySelector(".kit-remove");
            setApart(Boolean(there));
            if (there && kept.current !== words.current && words.current.trim() !== open.ask.typed?.trim() && namesAnother(words.current, open.ask.about[0]?.[1] ?? "")) {
              e.preventDefault();
              e.stopPropagation();
              setCheck(sheet.current?.querySelector<HTMLElement>(".kit-actions") ?? null);
              return;
            }
            setCheck(null);
          }}
          onInputCapture={settled}
          // After the sheet has the new words. Any sooner, and drawing it again would put the old ones back.
          onInput={() => setCheck(null)}
          onClickCapture={(e) => {
            settled();
            if ((e.target as HTMLElement).closest(".kit-remove")) setCheck(null);
            done.current = (e.target as HTMLElement).closest("button")?.textContent === "Done";
          }}
          onKeyDownCapture={settled}
        >
          <AskSheet
            key={`${open.name} ${open.times}`}
            title={open.ask.title}
            about={marked(open.ask, open.name, open.times)}
            question={open.words ?? open.ask.question}
            messageLabel={open.ask.typed && apart ? "Question from the website:" : undefined}
            suggest={open.ask.suggest}
            typed={open.words !== undefined || Boolean(open.ask.typed?.trim())}
            contact={SALES}
            onClose={close}
          />
          <FromBefore key={`before ${open.name} ${open.times}`} sheet={sheet} opens={open.ask.question} />
          {check && createPortal(<StillThis name={open.ask.about[0]?.[1] ?? ""} answer={answer} />, check)}
        </div>
      )}
    </AskContext>
  );
}
