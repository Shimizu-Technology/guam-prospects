import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import { ConceptShell, ShimizuCredit } from "../../kit/ConceptShell";
import { warmPhotos } from "../../kit/warmPhotos";
import { BUSINESS } from "./data";
import { OPENINGS, SLUG } from "./pictures";

const LINKS = [
  ["/pepsi-guam", "Counter"],
  ["/pepsi-guam/fountain", "Fountain"],
  ["/pepsi-guam/range", "Drinks"],
  ["/pepsi-guam/harmon", "Contact"],
] as const;

/** The counter and the fountain show one drink at a time. Whichever was picked last is the one the menu opens them on. */
const SHOWS_A_DRINK = /^\/pepsi-guam(?:\/fountain)?\/?$/;
function usePicked() {
  const { pathname, search } = useLocation();
  const [picked, setPicked] = useState("");
  const drink = new URLSearchParams(search).get("drink") ?? "";
  if (SHOWS_A_DRINK.test(pathname) && drink !== picked) setPicked(drink);
  return (to: string) => (picked && SHOWS_A_DRINK.test(to) ? `${to}?drink=${encodeURIComponent(picked)}` : to);
}

export function SiteFrame({ title, children }: { title?: string; children: ReactNode }) {
  const withDrink = usePicked();
  useEffect(() => warmPhotos(SLUG, OPENINGS), []);
  // The address of the first page can end in a slash or not
  const here = useLocation().pathname.replace(/\/$/, "");
  return (
    <ConceptShell
      slug="pepsi-guam"
      businessName={BUSINESS.tradeName}
      themeColor="#0a2a9c"
      title={title}
      header={
        <header className="pg-header">
          <div className="pg-wrap pg-header-in">
            <Link to="/pepsi-guam" className="pg-mark">
              Pepsi Guam Bottling
            </Link>
            <nav aria-label="Main">
              {LINKS.map(([to, label]) => (
                <Link key={to} to={withDrink(to)} aria-current={here === to ? "page" : undefined}>
                  {label}
                </Link>
              ))}
            </nav>
            <a className="pg-tel" href={BUSINESS.phoneHref}>
              {BUSINESS.phone}
            </a>
          </div>
        </header>
      }
      footer={
        <footer className="pg-footer">
          <div className="pg-wrap pg-footer-in">
            <p>
              {BUSINESS.tradeName}
              <br />
              {BUSINESS.street}, {BUSINESS.city}
            </p>
            <a href={BUSINESS.phoneHref}>{BUSINESS.phone}</a>
            <p>Brand names, logos and packages belong to their owners.</p>
            <ShimizuCredit slug="pepsi-guam" className="pg-credit" />
          </div>
        </footer>
      }
    >
      {children}
    </ConceptShell>
  );
}
