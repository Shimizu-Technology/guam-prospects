import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { AskSheet } from "../../kit/AskSheet";
import { CONTACT, SLUG, type Item } from "./data";

interface Asked {
  name: string;
  pack?: string;
  /** What the buyer typed, when it says more than the item's name. */
  searched?: string;
  /** "close": the item isn't quite what they typed. "size": their size falls inside the published range. */
  fit?: "close" | "size";
  question?: string;
}

/** Mid-sentence, only names keep their capital. */
const inSentence = (name: string) => (/^(Pullman|Portuguese)\b|^.[A-Z]/.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1));

/** Asks only for what the pack doesn't already say. */
function order(pack?: string): string {
  if (!pack) return "What case sizes does it come in, and what does a case cost?";
  if (/case|\d each/.test(pack)) return "What does a case cost?";
  if (/sack/.test(pack)) return "What does a sack cost?";
  if (/^5 gal/.test(pack)) return "What does it cost, and do you sell it by the case?";
  return "How many come in a case, and what does a case cost?";
}

function questionFor({ pack, searched, fit, question }: Asked): string {
  if (question) return question;
  if (fit === "close") return `I searched for “${searched}”. Can you supply that, or is this the closest you have? ${order(pack)}`;
  if (fit === "size") return `I searched for “${searched}”. Can you supply that size? ${order(pack)}`;
  return `Can you supply this item? ${order(pack)}`;
}

const AskContext = createContext<(about: Asked | Item) => void>(() => {});

// eslint-disable-next-line react-refresh/only-export-components
export const useAsk = () => useContext(AskContext);

/** One question about one item, from anywhere on the site. */
export function AskProvider({ children }: { children: ReactNode }) {
  const [about, setAbout] = useState<Asked | null>(null);
  const close = useCallback(() => setAbout(null), []);
  const rows: [string, string][] = about ? [["Item", about.name]] : [];
  if (about?.pack) rows.push(["Pack", about.pack]);
  if (about?.searched) rows.push(["Searched for", about.searched]);
  return (
    <AskContext value={setAbout}>
      {children}
      {about && (
        // The provider sits outside the page frame, so the sheet carries the site's own colors and type.
        <div data-site={SLUG} className="kit-root ask-root">
          <AskSheet
            key={about.name}
            title={`Ask about ${inSentence(about.name)}`}
            about={rows}
            contact={{ label: CONTACT.label, email: CONTACT.email, phone: CONTACT.phone }}
            question={questionFor(about)}
            onClose={close}
          />
        </div>
      )}
    </AskContext>
  );
}
