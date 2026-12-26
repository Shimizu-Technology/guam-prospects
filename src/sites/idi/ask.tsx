import { createContext, useCallback, useContext, useState, type FormEvent, type ReactNode } from "react";
import { AskSheet } from "../../kit/AskSheet";
import type { Ask } from "./asks";
import { SALES, SLUG } from "./data";

const AskContext = createContext<(ask: Ask) => void>(() => {});

// eslint-disable-next-line react-refresh/only-export-components
export const useAsk = () => useContext(AskContext);

/** What someone wrote, kept for this visit under the exact request it was written for. A new search or item starts fresh. */
const drafts = new Map<string, string>();
const keyOf = (ask: Ask) => JSON.stringify([ask.title, ask.about, ask.question]);

/** One question about one thing, always to Sales. Nothing is sent. */
export function AskProvider({ children }: { children: ReactNode }) {
  const [ask, setAsk] = useState<Ask | null>(null);
  const close = useCallback(() => setAsk(null), []);
  const keep = (e: FormEvent) => {
    if (ask && e.target instanceof HTMLTextAreaElement) drafts.set(keyOf(ask), e.target.value);
  };
  return (
    <AskContext value={setAsk}>
      {children}
      {ask && (
        <div data-site={SLUG} className="kit-root id-sheet" onInput={keep}>
          <AskSheet title={ask.title} about={ask.about} question={drafts.get(keyOf(ask)) ?? ask.question} contact={SALES} onClose={close} />
        </div>
      )}
    </AskContext>
  );
}
