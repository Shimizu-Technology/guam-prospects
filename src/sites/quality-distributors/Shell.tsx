import { useCallback, useLayoutEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, useLocation } from "react-router";
import { AskSheet } from "../../kit/AskSheet";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { Hatches } from "./art/Marks";
import { AskContext, askAnything, useAsk, type Ask } from "./ask";
import { BASE, CONTACT } from "./data";

const TITLES: Record<string, string | undefined> = { "": undefined, holds: "Find an item", contact: "Contact" };

function Footer({ page }: { page: string }) {
  const ask = useAsk();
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
            <button type="button" className="qd-btn" onClick={() => ask(askAnything)}>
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
  // On a slow line theme.css holds the headline on screen until the page is here to take over.
  useLayoutEffect(() => {
    document.documentElement.dataset.qd = "";
  }, []);
  return (
    <AskContext value={setAsk}>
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
                <NavLink to={`${BASE}/holds`}>Find an item</NavLink>
                <NavLink to={`${BASE}/contact`}>Contact</NavLink>
                <a className="qd-head-phone" href={CONTACT.phoneHref}>
                  {CONTACT.phone}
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
            key={`${ask.title}\n${ask.question}`}
            title={ask.title}
            about={ask.about}
            question={ask.question}
            contact={{ label: `${CONTACT.name} sales`, email: CONTACT.email, phone: CONTACT.phone }}
            onClose={close}
          />
        )}
        {ask?.note && <Note>{ask.note}</Note>}
      </ConceptShell>
    </AskContext>
  );
}
