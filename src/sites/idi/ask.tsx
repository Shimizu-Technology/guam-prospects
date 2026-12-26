import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { AskSheet } from "../../kit/AskSheet";
import type { Ask } from "./asks";
import { SALES, SLUG } from "./data";

const AskContext = createContext<(ask: Ask) => void>(() => {});

// eslint-disable-next-line react-refresh/only-export-components
export const useAsk = () => useContext(AskContext);

/**
 * The shared sheet keeps an edited question under everything it opened with. Two searches can open the same item with
 * the same short question, and a new search has to start fresh, so each search gets its own count of trailing spaces
 * in the title. HTML drops them, so nobody sees or hears them.
 */
const searches: string[] = [];
const own = (typed: string) => {
  const key = typed.trim().toLowerCase();
  if (!key) return "";
  if (!searches.includes(key)) searches.push(key);
  return " ".repeat(searches.indexOf(key) + 1);
};

/**
 * The shared sheet also remembers that an item was taken off. Tapping Ask on that item again means they want it, so
 * that opening gets a new name (more unseen spaces) and starts with the item in place and whatever they had written.
 */
const again = new Map<string, { times: number; words: string }>();
const nameOf = (ask: Ask) => ask.title + own(ask.typed ?? "");
const TAKEN_OFF = "Ask a question";

/** One question about one thing, always to Sales. Nothing is sent. */
export function AskProvider({ children }: { children: ReactNode }) {
  const [ask, setAsk] = useState<Ask | null>(null);
  const sheet = useRef<HTMLDivElement>(null);
  /** Their words as they went to Preview, where the box is gone. */
  const words = useRef("");
  const done = useRef(false);
  const now = useRef<Ask | null>(null);
  const open = useCallback((next: Ask) => {
    words.current = "";
    done.current = false;
    now.current = next;
    setAsk(next);
  }, []);
  const close = useCallback(() => {
    const was = now.current;
    const heading = sheet.current?.querySelector("h2")?.textContent?.trim();
    if (was && was.about.length > 0 && heading === TAKEN_OFF) {
      const name = nameOf(was);
      const left = done.current ? "" : (sheet.current?.querySelector("textarea")?.value ?? words.current).trim();
      again.set(name, { times: (again.get(name)?.times ?? 0) + 1, words: left });
    }
    setAsk(null);
  }, []);
  const fields = () => [...(sheet.current?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("textarea, input") ?? [])];
  const settled = () => fields().forEach((f) => f.setCustomValidity(""));
  const back = ask && again.get(nameOf(ask));
  return (
    <AskContext value={open}>
      {children}
      {ask && (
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
          <AskSheet title={nameOf(ask) + "\u200b".repeat(back?.times ?? 0)} about={ask.about} question={back?.words || ask.question} messageLabel={ask.typed ? "Question from the website:" : undefined} suggest={ask.suggest} typed={Boolean(back?.words || ask.typed?.trim())} contact={SALES} onClose={close} />
        </div>
      )}
    </AskContext>
  );
}
