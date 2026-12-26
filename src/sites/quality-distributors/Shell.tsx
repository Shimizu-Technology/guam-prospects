import { useCallback, useContext, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, useLocation } from "react-router";
import { AskSheet } from "../../kit/AskSheet";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { Hatches } from "./art/Marks";
import { AskContext, BoxContext, askAnything, askWords, useAsk, type Ask, type Box } from "./ask";
import { BASE, CONTACT } from "./data";
import { searchNow } from "./loadSearch";

const TITLES: Record<string, string | undefined> = { "": undefined, holds: "Find an item", contact: "Contact" };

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

/** One frame for every page, so the ask sheet and the header never remount. */
export function Shell({ children }: { children: ReactNode }) {
  const page = useLocation().pathname.replace(/\/$/, "").slice(BASE.length + 1);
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
            <AskSheet
              // Another food, or the same one after another search, is another message.
              key={`${ask.title}\n${ask.question}\n${ask.typed}`}
              title={ask.title}
              about={ask.about}
              question={ask.question}
              suggest={ask.suggest}
              typed={ask.typed}
              messageLabel="Question from the website:"
              contact={{ label: `${CONTACT.name} sales`, email: CONTACT.email, phone: CONTACT.phone }}
              onClose={close}
            />
          )}
          {ask?.note && <Note>{ask.note}</Note>}
        </ConceptShell>
      </BoxContext>
    </AskContext>
  );
}
