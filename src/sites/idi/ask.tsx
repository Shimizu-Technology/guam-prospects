import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { AskSheet } from "../../kit/AskSheet";
import type { Ask } from "./asks";
import { SALES, SLUG } from "./data";

const AskContext = createContext<(ask: Ask) => void>(() => {});

// eslint-disable-next-line react-refresh/only-export-components
export const useAsk = () => useContext(AskContext);

/** One question about one thing, always to Sales. Nothing is sent. */
export function AskProvider({ children }: { children: ReactNode }) {
  const [ask, setAsk] = useState<Ask | null>(null);
  const close = useCallback(() => setAsk(null), []);
  return (
    <AskContext value={setAsk}>
      {children}
      {ask && (
        <div data-site={SLUG} className="kit-root id-sheet">
          <AskSheet title={ask.title} about={ask.about} question={ask.question} contact={SALES} onClose={close} />
        </div>
      )}
    </AskContext>
  );
}
