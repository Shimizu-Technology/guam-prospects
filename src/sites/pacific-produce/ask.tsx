import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AskSheet } from "../../kit/AskSheet";
import { Art } from "./art";
import { CONTACT, PICTURES, SLUG, type Item } from "./data";

export interface Asked {
  /** The line, or the food in the buyer's words. Nothing for a question about something else. */
  name?: string;
  /** Set when it's a line on the list: a sheet for one of these shows its picture. */
  id?: string;
  pack?: string;
  /** A short search that says more than the item's name. */
  searched?: string;
  /** "close": the item isn't quite what they typed. "size": their size falls inside the published range. */
  fit?: "close" | "size";
  /** Their own sentence, or a question already written. It goes in as it is. */
  question?: string;
  title?: string;
}

/** Mid-sentence, only names keep their capital. */
const inSentence = (name: string) => (/^(Pullman|Portuguese)\b|^.[A-Z]/.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1));

/** The pack comes from public records, so the question asks if it's right before it asks for a price. */
function order(pack?: string): string {
  if (!pack) return "What case sizes does it come in, and what does a case cost?";
  const plain = pack.replace(/\.$/, "");
  const right = /,|\bct\./.test(pack) ? `Is this pack right (${plain})` : `Is ${/^\d+ lb\. (?:sack|package|box)$/.test(plain) ? "a " : ""}${plain} right`;
  if (/case|\d each/.test(pack)) return `${right}, and what does a case cost?`;
  if (/sack/.test(pack)) return `${right}, and what does a sack cost?`;
  if (/^5 gal/.test(pack)) return `${right}, what does it cost, and do you sell it by the case?`;
  return `${right}, how many come in a case, and what does a case cost?`;
}

function questionFor({ pack, searched, fit, question }: Asked): string {
  if (question !== undefined) return question;
  if (fit === "close") return `I searched for “${searched}”. Can you supply that, or is this the closest you have? ${order(pack)}`;
  if (fit === "size") return `I searched for “${searched}”. Can you supply that size? ${order(pack)}`;
  return `Can you supply this item? ${order(pack)}`;
}

/** The food just picked, still in its compartment, beside the title of the sheet. */
function Picture({ id, within }: { id: string; within: HTMLElement | null }) {
  const art = PICTURES[id];
  const head = within?.querySelector(".kit-panel-head");
  if (!art || !head) return null;
  return createPortal(<Art desktop={art} sizes="112px" className={art.startsWith("can-") ? "ask-food is-can" : "ask-food"} />, head);
}

const AskContext = createContext<(about: Asked | Item) => void>(() => {});

// eslint-disable-next-line react-refresh/only-export-components
export const useAsk = () => useContext(AskContext);

/** One question about one item, from anywhere on the site. */
export function AskProvider({ children }: { children: ReactNode }) {
  const [about, setAbout] = useState<Asked | null>(null);
  const close = useCallback(() => setAbout(null), []);
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const rows: [string, string][] = about?.name ? [["Item", about.name]] : [];
  if (about?.pack) rows.push(["Example pack", about.pack]);
  // A search already quoted in the question isn't said twice.
  if (about?.searched && !about.fit && !about.question) rows.push(["Searched for", about.searched]);
  return (
    <AskContext value={setAbout}>
      {children}
      {about && (
        // The provider sits outside the page frame, so the sheet carries the site's own colors and type.
        <div ref={setRoot} data-site={SLUG} className="kit-root ask-root">
          <AskSheet
            key={about.name}
            title={about.title ?? (about.name ? `Ask about ${inSentence(about.name)}` : "Ask Pacific Produce")}
            about={rows}
            contact={{ label: CONTACT.label, email: CONTACT.email, phone: CONTACT.phone }}
            question={questionFor(about)}
            onClose={close}
          />
          {about.id && <Picture id={about.id} within={root} />}
        </div>
      )}
    </AskContext>
  );
}
