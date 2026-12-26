import { useCallback, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { AskSheet } from "../../kit/AskSheet";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { AskContext, type Ask } from "./ask";
import { ADDRESS, BASE, COMPANY, EMAIL, HOURS, TEL } from "./facts";
import { BristleDefs } from "./Painted";
import { AboutPage, ContactPage, HomeBelow, MissingPage } from "./pages";
import { Truck, Wordmark } from "./Truck";
import site from "./site.json";
import "./theme.css";

const NAV = [
  { to: `${BASE}/list`, label: "The list" },
  { to: `${BASE}/about`, label: "About" },
  { to: `${BASE}/contact`, label: "Contact" },
];

/** The blue metal top of their building. Away from the truck it carries their sign. */
function Header({ signed }: { signed: boolean }) {
  return (
    <header className="lf-eave" data-signed={signed}>
      <div className="lf-eave-row">
        <nav aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to}>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <a className="lf-eave-phone" href={TEL}>
          646-7072
        </a>
      </div>
      {signed && (
        <Link to={BASE} className="lf-board" aria-label={`${COMPANY}, home`}>
          <Wordmark sizes="(min-width: 900px) 460px, 300px" />
        </Link>
      )}
    </header>
  );
}

/** `brief` on the contact page, which has already given the address and the hours. */
function Footer({ brief }: { brief: boolean }) {
  return (
    <footer className="lf-ground">
      <div className="lf-wrap lf-ground-grid">
        <div>
          <a className="lf-ground-phone" href={TEL}>
            646-7072
          </a>
          <a className="lf-ground-mail" href={`mailto:${EMAIL}`}>
            {EMAIL}
          </a>
        </div>
        {!brief && (
          <>
            <address>
              {ADDRESS[0]}
              <br />
              {ADDRESS[1]}
            </address>
            <dl>
              {HOURS.map((h) => (
                <div key={h.days}>
                  <dt>{h.days}</dt>
                  <dd>{h.time}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </div>
      <div className="lf-wrap lf-ground-base">
        <nav aria-label="Footer">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to}>
              {n.label}
            </Link>
          ))}
        </nav>
        <ShimizuCredit slug={site.slug} />
      </div>
    </footer>
  );
}

/** The slip you ask on. */
function Slip({ ask, onClose }: { ask: Ask; onClose: () => void }) {
  return (
    <div data-site={site.slug} className="kit-root lf lf-slip">
      <AskSheet
        title={ask.title}
        about={ask.about}
        question={ask.question}
        suggest={ask.suggest}
        // Whatever the box opens with, they typed it.
        typed={ask.question !== ""}
        messageLabel="Question from the website:"
        // The address is part of the name, so Preview says where the message goes too.
        contact={{ label: `${COMPANY} (${ask.to ?? EMAIL})`, phone: "+1 671-646-7072" }}
        onClose={onClose}
      />
    </div>
  );
}

export default function LuenFungSite() {
  const [ask, setAsk] = useState<Ask | null>(null);
  const open = useCallback((next: Ask) => setAsk(next), []);
  const { pathname, search } = useLocation();
  const page = pathname.replace(/^\/luen-fung\/?/, "").replace(/\/+$/, "");
  const truck = page === "" || page === "list";
  const listing = page === "list" || new URLSearchParams(search).has("q");
  const title = listing ? "The list" : { "": undefined, about: "About", contact: "Contact" }[page as "" | "about" | "contact"];

  return (
    <AskContext.Provider value={open}>
      <ConceptShell
        slug={site.slug}
        businessName={site.businessName}
        themeColor="#124f80"
        title={truck || page === "about" || page === "contact" ? title : "Page not found"}
        className="lf"
        header={<Header signed={!truck} />}
        footer={<Footer brief={page === "contact"} />}
      >
        <BristleDefs />
        {truck ? (
          <Truck home={page === ""}>
            <HomeBelow />
          </Truck>
        ) : page === "about" ? (
          <AboutPage />
        ) : page === "contact" ? (
          <ContactPage />
        ) : (
          <MissingPage />
        )}
      </ConceptShell>
      {ask && <Slip ask={ask} onClose={() => setAsk(null)} />}
    </AskContext.Provider>
  );
}
