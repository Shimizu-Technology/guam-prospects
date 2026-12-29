import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type MouseEvent, type ReactNode } from "react";
import { createPortal, flushSync } from "react-dom";
import { Link, NavLink, useLocation } from "react-router";
import { AskSheet } from "../../kit/AskSheet";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { useOneTap } from "../../kit/oneTap";
import { useSiteIcon } from "../../kit/useSiteIcon";
import { Hatches } from "./art/Marks";
import { AskContext, BoxContext, askAnything, askWords, useAsk, type Ask, type Box } from "./ask";
import { BASE, CONTACT, said, type Food } from "./data";
import { load, searchNow } from "./loadSearch";

const TITLES: Record<string, string | undefined> = { "": undefined, holds: "Find an item", contact: "Contact" };

/** The tab: the cutaway at its smallest, a hull with three holds open and red below the waterline. */
const ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#fff" d="M0 0h32v32H0z"/><path fill="#0a2342" d="M1 5h30l-3.4 15H4.4z"/><path fill="#c72035" d="M4.4 20h23.2L26 27H6z"/><path fill="#d7e8f4" d="M6 9h5v8H7.8zM13.5 9h5v8h-5zM21 9h5l-1.8 8H21z"/></svg>';

function Footer({ page }: { page: string }) {
  const ask = useAsk();
  const box = useContext(BoxContext);
  function write() {
    const typed = box.current?.typed();
    ask(typed ? askWords(searchNow()?.find(typed) ?? { typed }) : askAnything);
  }
  return (
    <footer className="qd-foot">
      <div className="qd-wrap">
        {page !== "contact" && (
          <div className="qd-foot-main">
            <h2 className="qd-h2">Ask what’s in this week.</h2>
            <div className="qd-foot-lines">
              <a className="qd-foot-phone" href={CONTACT.phoneHref}>
                {CONTACT.phone}
              </a>
              <a href={CONTACT.emailHref}>{CONTACT.email}</a>
              <a href={CONTACT.map} target="_blank" rel="noopener noreferrer">
                {CONTACT.street}, {CONTACT.area}
              </a>
            </div>
            <button type="button" className="qd-btn" onClick={write}>
              Write a question
            </button>
          </div>
        )}
        <div className="qd-foot-end">
          <ShimizuCredit slug="quality-distributors" />
        </div>
      </div>
    </footer>
  );
}

/** Where our list comes from, at the foot of the Ask sheet. The buyer reads it; the message doesn't carry it. */
function Note({ children }: { children: string }) {
  const [panel, setPanel] = useState<Element | null>(null);
  useLayoutEffect(() => setPanel(document.querySelector(".kit-panel")), []);
  return panel && createPortal(<p className="qd-source">{children}</p>, panel);
}

/**
 * They tapped beef rib, then wrote "Just eggs, please. No beef." Before the message is shown, the page asks which they meant.
 * Their words stay as they are either way: Remove is the sheet's own.
 */
function Sure({ ask, children }: { ask: Ask; children: ReactNode }) {
  const [at, setAt] = useState<{ form: HTMLFormElement; actions: Element; food: Food } | null>(null);
  const kept = useRef("");
  const words = useRef<HTMLParagraphElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  // Tapped again, an item they'd removed is back on the message, and what they wrote stays as they left it.
  useLayoutEffect(() => {
    const at = document.activeElement;
    const back = sheet.current?.querySelector<HTMLButtonElement>(".kit-rows + .kit-suggest");
    back?.click();
    if (back && at instanceof HTMLElement) at.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    // Most of the time it's already here by the time they've written anything.
    if (ask.food) load().catch(() => {});
  }, [ask.food]);
  useEffect(() => {
    words.current?.focus({ preventScroll: true });
    // The question and both its answers, whole, however short the phone.
    words.current?.parentElement?.scrollIntoView({ block: "nearest" });
  }, [at]);

  function check(e: FormEvent) {
    const form = e.target as HTMLFormElement;
    const text = (form.elements.namedItem("question") as HTMLTextAreaElement | null)?.value ?? "";
    const actions = form.querySelector(".kit-actions");
    if (!ask.food || !actions || !form.querySelector(".kit-remove") || text === kept.current) return;
    // Untouched, it's our own question or the search that listed this food, so only a plain "no" to it counts.
    const search = searchNow();
    // Written after our own question, theirs is what counts.
    const theirs = ask.typed ? text : text.replace(ask.question, " ");
    if (text === ask.question ? !ask.typed || !search?.isRefused(ask.food, text) : !search?.isDropped(ask.food, text) && !search?.isDropped(ask.food, theirs)) return;
    e.preventDefault();
    e.stopPropagation();
    setAt({ form, actions, food: ask.food });
  }
  function choose(keep: boolean) {
    if (!at) return;
    if (keep) kept.current = (at.form.elements.namedItem("question") as HTMLTextAreaElement).value;
    flushSync(() => {
      // Kept, it's in the Preview, even if it was taken off some other way since we asked.
      at.form.querySelector<HTMLButtonElement>(keep ? ".kit-rows + .kit-suggest" : ".kit-remove")?.click();
      setAt(null);
    });
    at.form.requestSubmit();
  }
  /** Removed, there's nothing left to ask about. Put back, the same "no" is worth asking about again. */
  function forget(e: MouseEvent) {
    if (!(e.target instanceof Element && e.target.closest(".kit-remove"))) return;
    kept.current = "";
    setAt(null);
  }
  return (
    <div ref={sheet} className="qd-sure" onSubmitCapture={check} onClickCapture={forget} onInputCapture={() => at && setAt(null)}>
      {children}
      {at &&
        createPortal(
          <div className="qd-which" role="group" aria-labelledby="qd-which">
            <p id="qd-which" ref={words} tabIndex={-1}>
              Still asking about {said(at.food.name)}?
            </p>
            <button type="button" className="kit-button" data-quiet="" onClick={() => choose(true)}>
              Keep {said(at.food.name)}
            </button>
            <button type="button" className="kit-button" data-quiet="" onClick={() => choose(false)}>
              Remove {said(at.food.name)}
            </button>
          </div>,
          at.actions,
        )}
    </div>
  );
}

/** One frame for every page, so the ask sheet and the header never remount. */
export function Shell({ children }: { children: ReactNode }) {
  const page = useLocation().pathname.replace(/\/$/, "").slice(BASE.length + 1);
  useSiteIcon(ICON);
  useOneTap();
  const [ask, setAsk] = useState<Ask | null>(null);
  const close = useCallback(() => setAsk(null), []);
  const box = useRef<Box | null>(null);
  const open = useCallback((next: Ask) => {
    box.current?.settle();
    setAsk(next);
  }, []);
  // On a slow line theme.css holds the headline on screen until the page is here to take over.
  useLayoutEffect(() => {
    document.documentElement.dataset.qd = "";
  }, []);
  return (
    <AskContext value={open}>
      <BoxContext value={box}>
        <ConceptShell
          slug="quality-distributors"
          businessName={CONTACT.name}
          themeColor="#0a2342"
          title={page in TITLES ? TITLES[page] : "Page not found"}
          header={
            <header className="qd-head">
              <div className="qd-wrap">
                <Link to={BASE} className="qd-name">
                  {CONTACT.name}
                </Link>
                <nav aria-label="Main">
                  <NavLink to={`${BASE}/holds`} aria-label="Find an item">
                    Find<span className="qd-long">&nbsp;an item</span>
                  </NavLink>
                  <NavLink to={`${BASE}/contact`}>Contact</NavLink>
                  <a className="qd-head-phone" href={CONTACT.phoneHref} aria-label={`Call ${CONTACT.phone}`}>
                    <span>{CONTACT.phone}</span>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M7.2 2.5L10 8L7.6 10.2C8.8 12.9 11.1 15.2 13.8 16.4L16 14L21.5 16.8V20.4C21.5 21 21 21.5 20.4 21.5C10.8 21 3 13.2 2.5 3.6C2.5 3 3 2.5 3.6 2.5Z" />
                    </svg>
                  </a>
                </nav>
              </div>
            </header>
          }
          footer={<Footer page={page} />}
        >
          <Hatches />
          {children}
          {ask && (
            // Another food, or the same one after another search, is another message.
            <Sure key={`${ask.title}\n${ask.question}\n${ask.typed}`} ask={ask}>
              <AskSheet
                title={ask.title}
                about={ask.about}
                question={ask.question}
                suggest={ask.suggest}
                typed={ask.typed}
                messageLabel="Question from the website:"
                contact={{ label: `${CONTACT.name} sales`, email: CONTACT.email, phone: CONTACT.phone }}
                onClose={close}
              />
            </Sure>
          )}
          {ask?.note && <Note>{ask.note}</Note>}
        </ConceptShell>
      </BoxContext>
    </AskContext>
  );
}
