import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { AskSheet } from "../../kit/AskSheet";
import { CONTACT, SLUG, type Item } from "./data";

type Asked = Item | { name: string; pack?: undefined; question?: string };

/** Mid-sentence, only names keep their capital. */
const inSentence = (name: string) => (/^(Pullman|Portuguese)\b/.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1));

const AskContext = createContext<(about: Asked) => void>(() => {});

// eslint-disable-next-line react-refresh/only-export-components
export const useAsk = () => useContext(AskContext);

/** One question about one item, from anywhere on the site. */
export function AskProvider({ children }: { children: ReactNode }) {
  const [about, setAbout] = useState<Asked | null>(null);
  const close = useCallback(() => setAbout(null), []);
  return (
    <AskContext value={setAbout}>
      {children}
      {about && (
        // The provider sits outside the page frame, so the sheet carries the site's own colors and type.
        <div data-site={SLUG} className="kit-root ask-root">
          <AskSheet
            key={about.name}
            title={`Ask about ${inSentence(about.name)}`}
            about={[["Item", about.name], ...(about.pack ? [["Pack", about.pack] as [string, string]] : [])]}
            contact={{ label: CONTACT.label, email: CONTACT.email, phone: CONTACT.phone }}
            question={
              "question" in about && about.question
                ? about.question
                : about.pack
                ? "Can you supply this item, and what does a case cost?"
                : "Can you supply this item? What case sizes does it come in, and what does a case cost?"
            }
            onClose={close}
          />
        </div>
      )}
    </AskContext>
  );
}
