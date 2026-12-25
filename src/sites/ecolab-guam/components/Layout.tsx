import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink } from "react-router";
import { AskSheet } from "../../../kit/AskSheet";
import { ConceptShell, ShimizuCredit } from "../../../kit/ConceptShell";
import { AskContext, type AskAbout } from "../ask";
import { BASE, BRANCH } from "../data";

const NAV = [
  { to: `${BASE}/products`, label: "Products" },
  { to: `${BASE}/ranges`, label: "Ranges" },
  { to: `${BASE}/contact`, label: "Contact" },
];

/** The kit's reply field has no autocomplete of its own, and it comes back each time the message is edited. */
function useReplyAutocomplete(open: boolean) {
  useEffect(() => {
    if (!open) return;
    const fill = () =>
      document
        .querySelectorAll(".kit-panel input:not([autocomplete])")
        .forEach((input) => input.setAttribute("autocomplete", "email"));
    fill();
    const watch = new MutationObserver(fill);
    watch.observe(document.body, { childList: true, subtree: true });
    return () => watch.disconnect();
  }, [open]);
}

export function Layout({ title, page }: { title?: string; page: ReactNode }) {
  const [current, setCurrent] = useState<AskAbout | null>(null);
  useReplyAutocomplete(current !== null);

  return (
    <ConceptShell
      slug="ecolab-guam"
      businessName={BRANCH.legalName}
      themeColor="#0B2545"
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
      <AskContext value={setCurrent}>{page}</AskContext>
      {current && (
        <AskSheet
          title={current.title}
          about={current.about}
          question={current.question}
          contact={{ label: BRANCH.name, phone: BRANCH.phone }}
          onClose={() => setCurrent(null)}
        />
      )}
    </ConceptShell>
  );
}
