import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AskSheet } from "../../kit/AskSheet";
import { Art } from "./art";
import { CONTACT, PICTURES, recordLine, SLUG, type Item } from "./data";

/** A line on the list, what they typed, or both. `typed` is sent as it stands. `about` is for a whole kind of food, with its question already written. */
export type Asked = { item?: Item; typed?: string } | { about: string; question: string };

/** Mid-sentence, only names keep their capital. */
const inSentence = (name: string) => (/^(Pullman|Portuguese)\b|^.[A-Z]/.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1));

/** The title leaves off how it comes ("frozen", "cooked"). The full name is on the item's row. */
const titleOf = (name: string) => inSentence(/ or /.test(name) ? name : name.replace(/, (?:frozen|cooked|pre-cooked|enriched|regular)$/, ""));

/** The food just picked, still in its compartment, beside the title of the sheet. */
function Picture({ id, within }: { id: string; within: HTMLElement | null }) {
  const art = PICTURES[id];
  const head = within?.querySelector(".kit-panel-head");
  if (!art || !head) return null;
  return createPortal(<Art desktop={art} sizes="112px" className={art.startsWith("can-") ? "ask-food is-can" : "ask-food"} />, head);
}

/** What the public record prints about the food. It's for the buyer to see, so it stays out of the message. */
function Record({ item, within }: { item: Item; within: HTMLElement | null }) {
  const body = within?.querySelector(".kit-panel-body");
  if (!body) return null;
  return createPortal(
    <p className="ask-record">
      <strong>{recordLine(item)}</strong>
      <span>From public supply records, not Pacific Produce’s own catalog. Ask what’s available today.</span>
    </p>,
    body,
  );
}

/** What the box opens with when they only tapped a food. When they typed something, it's offered under the box and never added for them. */
const ABOUT_ITEM = "Do you have this now? What pack sizes does it come in, and what do they cost?";
/** Offered when no one food is picked. It fits an order, an allergy or a question about delivery. */
const ABOUT_ANY = "What do you have now? What are the pack sizes and prices?";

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
  const typed = asked && "typed" in asked ? asked.typed : undefined;
  const plain = item ? ABOUT_ITEM : ABOUT_ANY;
  // Anything here is printed in the message, so it's only the food's name.
  const rows: [string, string][] = name ? [["Item", name]] : [];
  return (
    <AskContext value={setAsked}>
      {children}
      {asked && (
        // The provider sits outside the page frame, so the sheet carries the site's own colors and type.
        <div ref={setRoot} data-site={SLUG} className="kit-root ask-root">
          <AskSheet
            title={name ? `Ask about ${titleOf(name)}` : "Ask a question"}
            about={rows}
            contact={{ label: CONTACT.label, email: CONTACT.email, phone: CONTACT.phone }}
            question={"about" in asked ? asked.question : typed || plain}
            suggest={typed ? plain : undefined}
            messageLabel="Question from the website:"
            onClose={close}
          />
          {item && <Picture id={item.id} within={root} />}
          {item && <Record item={item} within={root} />}
        </div>
      )}
    </AskContext>
  );
}
