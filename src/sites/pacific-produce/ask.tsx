import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AskSheet } from "../../kit/AskSheet";
import { Art } from "./art";
import { CONTACT, message, PICTURES, recordOf, SLUG, type Item } from "./data";

/** A line on the list, what they typed, or both. `about` is for a whole kind of food, with its question already written. */
export type Asked = { item?: Item; typed?: string } | { about: string; question: string };

/** Mid-sentence, only names keep their capital. */
const inSentence = (name: string) => (/^(Pullman|Portuguese)\b|^.[A-Z]/.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1));

/** The food just picked, still in its compartment, beside the title of the sheet. */
function Picture({ id, within }: { id: string; within: HTMLElement | null }) {
  const art = PICTURES[id];
  const head = within?.querySelector(".kit-panel-head");
  if (!art || !head) return null;
  return createPortal(<Art desktop={art} sizes="112px" className={art.startsWith("can-") ? "ask-food is-can" : "ask-food"} />, head);
}

const AskContext = createContext<(asked: Asked) => void>(() => {});

// eslint-disable-next-line react-refresh/only-export-components
export const useAsk = () => useContext(AskContext);

/** One question, from anywhere on the site. The item stands on its own row and never replaces their words. */
export function AskProvider({ children }: { children: ReactNode }) {
  const [asked, setAsked] = useState<Asked | null>(null);
  const close = useCallback(() => setAsked(null), []);
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const item = asked && "item" in asked ? asked.item : undefined;
  const name = asked && "about" in asked ? asked.about : item?.name;
  const rows: [string, string][] = name ? [["Item", name]] : [];
  if (item) rows.push(["Public record", recordOf(item) || "Listed, with no pack size"]);
  return (
    <AskContext value={setAsked}>
      {children}
      {asked && (
        // The provider sits outside the page frame, so the sheet carries the site's own colors and type.
        <div ref={setRoot} data-site={SLUG} className="kit-root ask-root">
          <AskSheet
            title={name ? `Ask about ${inSentence(name)}` : "Ask a question"}
            about={rows}
            contact={{ label: CONTACT.label, email: CONTACT.email, phone: CONTACT.phone }}
            question={"about" in asked ? asked.question : message(asked.typed ?? "", item)}
            onClose={close}
          />
          {item && <Picture id={item.id} within={root} />}
        </div>
      )}
    </AskContext>
  );
}
