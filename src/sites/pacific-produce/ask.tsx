import { createContext, useCallback, useContext, useEffect, useRef, useState, type MouseEvent, type ReactNode, type SyntheticEvent } from "react";
import { createPortal } from "react-dom";
import { AskSheet } from "../../kit/AskSheet";
import { Art } from "./art";
import { CONTACT, PICTURES, recordLine, shownCooked, SLUG, type Item } from "./data";
import { asksInside, loadReader, namesAnother } from "./useReader";

/** A line on the list, what they typed, or both. `typed` is sent as it stands. `closest` says the line is only near what they typed. `about` is for a whole kind of food, with its question already written. */
export type Asked = { item?: Item; typed?: string; closest?: boolean; canSize?: boolean } | { about: string; question: string };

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
function Record({ item, typed, inside, within }: { item: Item; typed?: string; inside: boolean; within: HTMLElement | null }) {
  const [host] = useState(() => document.createElement("div"));
  // Ahead of the form in the page as well as on the screen, so it's read out before the boxes it's about.
  useEffect(() => {
    within?.querySelector(".kit-panel-body")?.prepend(host);
    return () => host.remove();
  }, [within, host]);
  return createPortal(
    <>
      <p className="ask-record">
        <strong>{[recordLine(item, typed), shownCooked(item)].filter(Boolean).join(" · ")}</strong>
        <span>From public supply records, not Pacific Produce’s own catalog. Ask what’s available today.</span>
      </p>
      {/* "No onions" about beef patties keeps the patties. Only the company can say what's in them. */}
      <div role="status">{inside && <p className="ask-note">The records don’t say what’s in it. Pacific Produce would need to check.</p>}</div>
    </>,
    host,
  );
}

/** What the box opens with when they only tapped a food. When they typed something, it's offered under the box and never added for them. */
const ABOUT_ITEM = "Do you have this now? What pack sizes does it come in, and what do they cost?";
/** For a buyer who said #10, which the records don't. */
const ABOUT_CAN = "Is this a #10 can? Please confirm the can size, how many come in a case, and the price.";
/** Offered when no one food is picked. It fits an order, an allergy or a question about delivery. */
const ABOUT_ANY = "What do you have now? What are the pack sizes and prices?";

/** True once they've taken the food off the message. The sheet's title says so, and the picture and the record go with it. */
function useTakenOff(root: HTMLElement | null, title: string) {
  const [off, setOff] = useState(false);
  useEffect(() => {
    if (!root) return;
    const look = () => {
      const now = root.querySelector(".kit-panel-head h2")?.textContent;
      setOff(now !== undefined && now !== title);
    };
    look();
    const watch = new MutationObserver(look);
    watch.observe(root, { childList: true, subtree: true, characterData: true });
    return () => watch.disconnect();
  }, [root, title]);
  return off;
}

/**
 * Foods taken off a message on a sheet that was then closed, with the words left in its box. Tapping Ask on one again is asking
 * about it again, so it goes back on. If they'd typed something, their words are kept and our question is only offered.
 */
const again = new Map<string, { times: number; words: string | null }>();

/** The sheet prints "Pacific Produce · info@…" on one line, and on a phone the line breaks right after the dot. The address gets a line of its own. */
function useOwnLine(root: HTMLElement | null, email: string) {
  useEffect(() => {
    if (!root) return;
    const look = () => {
      for (const dd of root.querySelectorAll(".kit-rows dd")) {
        const text = [...dd.childNodes].find((node): node is Text => node instanceof Text && node.data.includes(`· ${email}`));
        if (text) text.data = `\n${email}`;
      }
    };
    look();
    const watch = new MutationObserver(look);
    watch.observe(root, { childList: true, subtree: true });
    return () => watch.disconnect();
  }, [root, email]);
}

/** "Make that 2 cs kiwi only", written about the bananas they picked. Whether the bananas stay is up to them. */
function StillThis({ name, no, answer }: { name: string; no: boolean; answer: (keep: boolean) => void }) {
  const keep = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    keep.current?.focus({ preventScroll: true });
    keep.current?.parentElement?.scrollIntoView({ block: "nearest" });
  }, []);
  return (
    <div className="ask-still" role="group" aria-labelledby="ask-still">
      <p id="ask-still">
        {no ? "Your question says no to this." : "Your question names something else."} Keep “{name}” on the message?
      </p>
      <button ref={keep} type="button" className="kit-button" data-quiet="" onClick={() => answer(true)}>
        Keep
      </button>
      <button type="button" className="kit-button" data-quiet="" onClick={() => answer(false)}>
        Remove
      </button>
    </div>
  );
}

const AskContext = createContext<(asked: Asked) => void>(() => {});

// eslint-disable-next-line react-refresh/only-export-components
export const useAsk = () => useContext(AskContext);

/** One question, from anywhere on the site. The item stands on its own row and never replaces their words. */
export function AskProvider({ children }: { children: ReactNode }) {
  const [asked, setAsked] = useState<Asked | null>(null);
  const [root, setRoot] = useState<HTMLElement | null>(null);
  const item = asked && "item" in asked ? asked.item : undefined;
  const name = asked && "about" in asked ? asked.about : item?.name;
  const typed = asked && "typed" in asked ? asked.typed : undefined;
  const plain = asked && "about" in asked ? asked.question : item ? (asked && "canSize" in asked && asked.canSize ? ABOUT_CAN : ABOUT_ITEM) : ABOUT_ANY;
  // Anything here is printed in the message, so it's only the food's name. A food that's only near what they typed says so.
  const rows: [string, string][] = name ? [[asked && "closest" in asked && asked.closest ? "Closest item listed" : "Item", name]] : [];
  const key = JSON.stringify([name, rows, typed]);
  const before = again.get(key);
  // The kit remembers a sheet by what it opened with, so one opened again needs something new in it. Spaces at the end don't show.
  const title = name ? `Ask about ${titleOf(name)}${" ".repeat(before?.times ?? 0)}` : "Ask a question";
  const off = useTakenOff(root, title);
  useOwnLine(root, CONTACT.email);
  /** What's in the box, read as it changes. The box is gone by the time the sheet closes from its preview. */
  const words = useRef("");
  const done = useRef(false);
  useEffect(() => {
    if (!root) return;
    const look = () => {
      const box = root.querySelector<HTMLTextAreaElement>('textarea[name="question"]');
      if (box) words.current = box.value;
    };
    // "Done" after the preview finishes with this message, so its words don't come back.
    const press = (e: Event) => {
      done.current = (e.target as HTMLElement).closest("button")?.textContent === "Done";
    };
    look();
    const watch = new MutationObserver(look);
    watch.observe(root, { childList: true, subtree: true });
    root.addEventListener("input", look);
    root.addEventListener("click", press, true);
    return () => {
      watch.disconnect();
      root.removeEventListener("input", look);
      root.removeEventListener("click", press, true);
    };
  }, [root]);
  /** Where the question about the picked food goes, while it's being asked. */
  const [check, setCheck] = useState<HTMLElement | null>(null);
  const [saysNo, setSaysNo] = useState(false);
  /** They turned down something that could be inside the picked food. */
  const [inside, setInside] = useState(false);
  /** The words they've already said Keep to. */
  const kept = useRef<string | null>(null);
  const open = useCallback((next: Asked) => {
    kept.current = null;
    setCheck(null);
    setInside(false);
    loadReader();
    setAsked(next);
  }, []);
  /** What's in the box without our own question. */
  const theirs = () => (root?.querySelector<HTMLTextAreaElement>('textarea[name="question"]')?.value ?? "").replace(plain, () => "").trim();
  const onSubmit = (e: SyntheticEvent) => {
    const own = theirs();
    const asIs = !own || own === typed?.trim() || own === before?.words?.trim() || own === kept.current;
    setInside(Boolean(item) && asksInside(own, item!));
    const why = !asIs && name && root?.querySelector(".kit-remove") && namesAnother(own, item ? { item } : { about: name });
    if (!root || !why) return setCheck(null);
    setSaysNo(why === "no");
    e.preventDefault();
    e.stopPropagation();
    setCheck(root.querySelector<HTMLElement>(".kit-actions"));
  };
  /** Either answer goes on to the message they asked to see. */
  const answer = (keep: boolean) => {
    const form = check?.closest("form");
    if (keep) kept.current = theirs();
    else root?.querySelector<HTMLButtonElement>(".kit-remove")?.click();
    setCheck(null);
    window.setTimeout(() => form?.requestSubmit(), 0);
  };
  const onClick = (e: MouseEvent) => {
    const button = (e.target as HTMLElement).closest("button");
    if (button?.matches(".kit-remove")) setCheck(null);
    // Putting it back is a Keep, for the words as they stand.
    if (button?.textContent?.startsWith("Put back")) kept.current = theirs();
  };
  const close = useCallback(() => {
    // Nothing in the box, or only our own question, is nothing typed. Then a new tap on Ask opens it the way it opened the first time.
    const typedNothing = ["", plain].includes(words.current.trim());
    if (off && name) again.set(key, { times: (again.get(key)?.times ?? 0) + 1, words: done.current || typedNothing ? null : words.current });
    setAsked(null);
  }, [off, name, key, plain]);
  return (
    <AskContext value={open}>
      {children}
      {asked && (
        // The provider sits outside the page frame, so the sheet carries the site's own colors and type.
        <div ref={setRoot} data-site={SLUG} className="kit-root ask-root" onSubmitCapture={onSubmit} onInput={() => setCheck(null)} onClickCapture={onClick}>
          <AskSheet
            title={title}
            about={rows}
            contact={{ label: CONTACT.label, email: CONTACT.email, phone: CONTACT.phone }}
            question={before?.words ?? (typed || plain)}
            suggest={plain}
            typed={Boolean(typed) || typeof before?.words === "string"}
            messageLabel="Question from the website:"
            onClose={close}
          />
          {item && !off && <Picture id={item.id} within={root} />}
          {item && !off && <Record item={item} typed={typed} inside={inside} within={root} />}
          {check && name && createPortal(<StillThis no={saysNo} name={name} answer={answer} />, check)}
        </div>
      )}
    </AskContext>
  );
}
