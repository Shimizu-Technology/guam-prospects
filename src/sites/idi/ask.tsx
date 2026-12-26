import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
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

/** One question about one thing, always to Sales. Nothing is sent. */
export function AskProvider({ children }: { children: ReactNode }) {
  const [ask, setAsk] = useState<Ask | null>(null);
  const close = useCallback(() => setAsk(null), []);
  return (
    <AskContext value={setAsk}>
      {children}
      {ask && (
        <div data-site={SLUG} className="kit-root id-sheet">
          <AskSheet title={ask.title + own(ask.typed ?? "")} about={ask.about} question={ask.question} messageLabel={ask.typed ? "Question from the website:" : undefined} suggest={ask.suggest} contact={SALES} onClose={close} />
        </div>
      )}
    </AskContext>
  );
}
