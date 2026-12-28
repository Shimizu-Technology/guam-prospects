import { useEffect, useRef, useState, type ReactNode, type SyntheticEvent } from "react";
import { Link, NavLink } from "react-router";
import { AskSheet } from "../../../kit/AskSheet";
import { ConceptShell, ShimizuCredit } from "../../../kit/ConceptShell";
import { AskContext } from "../ask";
import { BASE, BRANCH } from "../data";
import type { AskAbout } from "../questions";
import { useSiteIcon } from "../../../kit/useSiteIcon";
import { Limit } from "./Limit";
import { Sure } from "./Sure";

const NAV = [
  { to: `${BASE}/products`, label: "Products" },
  { to: `${BASE}/ranges`, label: "Ranges" },
  { to: `${BASE}/contact`, label: "Contact" },
];

/** What the buyer's own search has become, and the item it was changed on. */
interface Edit {
  text: string;
  on: string;
}
const itemOf = (ask: AskAbout) => JSON.stringify([ask.title, ask.about]);
const boxIn = (sheet: Element) => sheet.querySelector<HTMLTextAreaElement>("textarea[name=question]")?.value;
const timesIn = (text: string, words: string) => text.split(words).length - 1;

/** The box without our question, wherever the buyer has written around it. */
function without(text: string, ours: string): string {
  const at = text.lastIndexOf(ours);
  if (at < 0) return text;
  const head = text.slice(0, at);
  const tail = text.slice(at + ours.length);
  const gap = head.trim() && tail.trim() ? (/\n\s*$/.test(head) || /^\s*\n/.test(tail) ? "\n" : " ") : "";
  return head.trimEnd() + gap + tail.trimStart();
}

/**
 * The kit keeps an edited question with its own item. Two things are added here. An edit made after a
 * search goes along to the next item tapped from that search, until it's done with. And an item that was
 * taken off comes back when it's tapped again, with the buyer's words kept. Nothing outlives the page.
 */
function useSheet() {
  const [current, setCurrent] = useState<AskAbout | null>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const edits = useRef(new Map<string, Edit>());
  /** What each item's box opened with, so its own draft is found again. */
  const opened = useRef(new Map<string, string>());
  /** How often each item was off the message when the sheet closed. The kit remembers that by title, so the next title differs by a space nobody sees. */
  const turns = useRef(new Map<string, number>());
  /** The items whose box has our question in it. That one stays with its item. */
  const added = useRef(new Set<string>());
  /** The item that's open, and what its box last held. */
  const now = useRef({ search: "", item: "", key: "", title: "", text: "" });
  /** A tap changes the box a moment after it lands. Closing the sheet doesn't wait for that moment. */
  const due = useRef<(() => void) | null>(null);

  function open(next: AskAbout) {
    const search = next.typed ? next.question : "";
    const item = itemOf(next);
    const key = JSON.stringify([search, item]);
    now.current = { search, item, key, title: next.title, text: next.question };
    const edit = next.typed && edits.current.get(search);
    if (edit && edit.on !== item) opened.current.set(key, edit.text);
    const question = opened.current.get(key) ?? next.question;
    setCurrent({ ...next, question, typed: next.typed || question !== next.question, title: next.title + " ".repeat(turns.current.get(key) ?? 0) });
  }

  /** After typing, or a tap that changes the box. */
  function keep(e: SyntheticEvent<HTMLElement>) {
    if (!current || !sheet.current) return;
    const { suggest = "" } = current;
    const { search, item, key } = now.current;
    const tap = e.type === "click";
    if (tap && sheet.current.querySelector(".kit-message") && (e.target as Element).closest("button")?.textContent === "Done") {
      const mine = (k: string) => (search ? JSON.parse(k)[0] === search : k === key);
      edits.current.delete(search);
      for (const k of opened.current.keys()) if (mine(k)) opened.current.delete(k);
      for (const k of added.current) if (mine(k)) added.current.delete(k);
      return;
    }
    const before = boxIn(sheet.current);
    if (before !== undefined) now.current.text = before;
    due.current = () => {
      due.current = null;
      const text = sheet.current ? boxIn(sheet.current) : undefined;
      if (text === undefined || before === undefined) return;
      now.current.text = text;
      if (!search) return;
      if (tap && suggest) {
        const more = timesIn(text, suggest) - timesIn(before, suggest);
        if (more > 0) added.current.add(key);
        if (more < 0) added.current.delete(key);
      }
      if (!text.includes(suggest)) added.current.delete(key);
      const own = added.current.has(key) ? without(text, suggest) : text;
      if (own === search || !own.trim()) edits.current.delete(search);
      else edits.current.set(search, { text: own, on: item });
    };
    if (tap) requestAnimationFrame(() => due.current?.());
    else due.current();
  }

  function close() {
    due.current?.();
    const { key, title } = now.current;
    const off = title !== WHOLE && sheet.current?.querySelector("h2")?.textContent === WHOLE;
    if (off) {
      const text = boxIn(sheet.current!) ?? now.current.text;
      turns.current.set(key, (turns.current.get(key) ?? 0) + 1);
      if (text.trim()) opened.current.set(key, text);
      else opened.current.delete(key);
    }
    setCurrent(null);
  }

  return { current, sheet, open, keep, close };
}
/** The kit's own title once the item is off. */
const WHOLE = "Ask a question";

/** Tab and Shift+Tab: what has the focus is never behind the search or the reading that stays at the top. */
function useClearOfTop() {
  useEffect(() => {
    const clear = (e: FocusEvent) => {
      const on = e.target as HTMLElement;
      if (!on.matches(":focus-visible")) return;
      for (const bar of document.querySelectorAll<HTMLElement>(".eg-finder, .eg-search, .eg-top")) {
        if (bar.contains(on) || getComputedStyle(bar).position !== "sticky") continue;
        const { top, bottom } = bar.getBoundingClientRect();
        const box = on.getBoundingClientRect();
        // The finder and the search in it are one bar, wherever the screen has it.
        if (top <= 1 && box.top < bottom + 6 && box.bottom > 0) window.scrollBy({ top: box.top - bottom - 10, behavior: "instant" });
      }
    };
    document.addEventListener("focusin", clear);
    return () => document.removeEventListener("focusin", clear);
  }, []);
}

/** A test strip with its pad turning, in the chlorine chart's own colors. */
const ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#0062c4"/><path fill="#fdfcf9" d="M9 4h14v28H9z"/><path fill="#b5a8c8" d="M9 7h14v6H9z"/><path fill="#685990" d="M9 13h14v6H9z"/><path fill="#211b44" d="M9 19h14v6H9z"/></svg>';

export function Layout({ title, page }: { title?: string; page: ReactNode }) {
  const { current, sheet, open, keep, close } = useSheet();
  useSiteIcon(ICON);
  useClearOfTop();

  return (
    <ConceptShell
      slug="ecolab-guam"
      businessName={BRANCH.legalName}
      themeColor="#0062C4"
      title={title}
      header={
        <header className="eg-header">
          <Link to={BASE} className="eg-brand">
            {BRANCH.name}
          </Link>
          <nav className="eg-nav" aria-label="Main">
            {NAV.map(({ to, label }) => (
              <NavLink key={to} to={to}>
                {label}
              </NavLink>
            ))}
          </nav>
          <a className="eg-header-phone" href={BRANCH.phoneHref}>
            {BRANCH.phone}
          </a>
        </header>
      }
      footer={
        <footer className="eg-footer">
          <nav aria-label="Footer">
            <Link to={BASE}>Strip check</Link>
            {NAV.map(({ to, label }) => (
              <Link key={to} to={to}>
                {label}
              </Link>
            ))}
          </nav>
          <ShimizuCredit slug="ecolab-guam" />
        </footer>
      }
    >
      <AskContext value={open}>{page}</AskContext>
      {current && (
        // A limit on the label is for the buyer to read. It shows with the item and stays out of the message.
        <div ref={sheet} className="eg-ask-sheet" onInput={keep} onClick={keep}>
          <Limit note={current.note}>
            <Sure ask={current}>
              <AskSheet
                title={current.title}
                about={current.about}
                question={current.question}
                suggest={current.suggest}
                typed={current.typed}
                contact={{ label: BRANCH.name, phone: BRANCH.phone }}
                messageLabel="Question from the website:"
                onClose={close}
              />
            </Sure>
          </Limit>
        </div>
      )}
    </ConceptShell>
  );
}
