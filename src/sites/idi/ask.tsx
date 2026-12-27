import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { AskSheet } from "../../kit/AskSheet";
import type { Ask } from "./asks";
import { SALES, SLUG } from "./data";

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

/** One question about one thing, always to Sales. Nothing is sent. */
export function AskProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<{ ask: Ask; name: string; times: number; words?: string } | null>(null);
  const sheet = useRef<HTMLDivElement>(null);
  /** Their words as they went to Preview, where the box is gone. */
  const words = useRef("");
  const done = useRef(false);
  const now = useRef<Ask | null>(null);
  const start = useCallback((ask: Ask) => {
    words.current = "";
    done.current = false;
    now.current = ask;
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
          }}
          onInputCapture={settled}
          onClickCapture={(e) => {
            settled();
            done.current = (e.target as HTMLElement).closest("button")?.textContent === "Done";
          }}
          onKeyDownCapture={settled}
        >
          <AskSheet
            key={`${open.name} ${open.times}`}
            title={open.ask.title}
            about={marked(open.ask, open.name, open.times)}
            question={open.words ?? open.ask.question}
            messageLabel={open.ask.typed ? "Question from the website:" : undefined}
            suggest={open.ask.suggest}
            typed={open.words !== undefined || Boolean(open.ask.typed?.trim())}
            contact={SALES}
            onClose={close}
          />
        </div>
      )}
    </AskContext>
  );
}
