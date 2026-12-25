import { useMemo } from "react";
import { useSearchParams } from "react-router";
import { searchItems } from "../../../kit/search";
import { CONTACT, HISTORICAL_LINES, HOLD_BY_ID, HOLDS, type HistoricalLine, type HoldId } from "../data";
import { QualityLayout } from "../Layout";
import { useAskState } from "../useAskState";

const VALID_HOLDS = new Set<string>(HOLDS.map((h) => h.id));

export function HoldsPage() {
  const [params, setParams] = useSearchParams();
  const { ask, openAsk, closeAsk } = useAskState();

  const rawHold = params.get("hold") ?? "all";
  const selectedHold: "all" | HoldId = VALID_HOLDS.has(rawHold) ? (rawHold as HoldId) : "all";
  const query = params.get("q") ?? "";

  function setHold(next: "all" | HoldId) {
    const nextParams = new URLSearchParams(params);
    if (next === "all") nextParams.delete("hold");
    else nextParams.set("hold", next);
    setParams(nextParams, { replace: false });
  }

  function setQuery(next: string) {
    const nextParams = new URLSearchParams(params);
    if (next.trim() === "") nextParams.delete("q");
    else nextParams.set("q", next);
    setParams(nextParams, { replace: true });
  }

  const filtered = useMemo(() => {
    const scoped = selectedHold === "all" ? HISTORICAL_LINES : HISTORICAL_LINES.filter((line) => line.hold === selectedHold);
    return searchItems(scoped, query, (line) => `${line.name} ${line.group} ${HOLD_BY_ID[line.hold].name} ${line.searchTerms}`);
  }, [selectedHold, query]);

  function askLine(line: HistoricalLine) {
    const holdName = HOLD_BY_ID[line.hold].name;
    openAsk({
      title: `Ask about ${line.name.toLowerCase()}`,
      about: [
        ["Category", line.name],
        ["Hold", holdName],
      ],
      question: `Is ${line.name.toLowerCase()} available in Harmon this week, and what cuts or case options are in?`,
    });
  }

  function askCustom(term: string) {
    const cleaned = term.trim();
    openAsk({
      title: cleaned ? `Ask about ${cleaned}` : "Ask sales what’s available",
      about: [
        ["Asking about", cleaned || "Weekly availability"],
        ...(selectedHold !== "all" ? ([["Hold", HOLD_BY_ID[selectedHold].name]] as [string, string][]) : []),
      ],
      question: cleaned
        ? `Do you have ${cleaned} available in Harmon this week, and what case options are in?`
        : "What is available in Harmon this week?",
    });
  }

  const activeHoldObj = selectedHold !== "all" ? HOLD_BY_ID[selectedHold] : null;

  return (
    <QualityLayout title="Four holds" ask={ask} onCloseAsk={closeAsk}>
      <section className="qd-band qd-band-paper" style={{ paddingBottom: "28px" }}>
        <div className="qd-wrap" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <h1 className="qd-h1">Four holds to ask about.</h1>
          <p className="qd-prose qd-muted">
            Quality Distributors does not publish a live price sheet online. Below are categories and items supplied in past wholesale orders—pick any
            line to ask sales about this week’s availability, cuts, and case options, or type anything else your kitchen needs.
          </p>
        </div>
      </section>

      {/* Sticky search & hold filter bar so controls stay in reach on long phone scrolls */}
      <div className="qd-sticky-tools" role="search" aria-label="Filter categories by hold or keyword">
        <div className="qd-wrap qd-tools-grid">
          <div className="qd-search-wrap">
            <label htmlFor="qd-hold-search" className="sr-only">
              Search categories or ask for an item
            </label>
            <input
              id="qd-hold-search"
              type="search"
              className="qd-search-input"
              placeholder="Search beef, shrimp, milk, paper…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button type="button" className="qd-search-clear" aria-label="Clear search" onClick={() => setQuery("")}>
                ×
              </button>
            )}
          </div>

          <div className="qd-filter-row" role="group" aria-label="Filter by hold">
            <button type="button" className="qd-filter-btn" aria-pressed={selectedHold === "all"} onClick={() => setHold("all")}>
              All
            </button>
            {HOLDS.map((hold) => (
              <button
                key={hold.id}
                type="button"
                className="qd-filter-btn"
                aria-pressed={selectedHold === hold.id}
                onClick={() => setHold(hold.id)}
              >
                {hold.shortName}
              </button>
            ))}
          </div>
        </div>
      </div>

      <section className="qd-band qd-band-paper" style={{ paddingTop: "28px" }}>
        <div className="qd-wrap">
          {activeHoldObj && (
            <div style={{ marginBottom: "24px", paddingBottom: "20px", borderBottom: "1px solid var(--qd-line)" }}>
              <h2 className="qd-h2" style={{ fontSize: "clamp(1.6rem, 1.3rem + 1.2vw, 2.2rem)", marginBottom: "8px" }}>
                {activeHoldObj.name}
              </h2>
              <p className="qd-prose qd-muted">{activeHoldObj.summary}</p>
            </div>
          )}

          {filtered.length > 0 ? (
            <ul className="qd-line-list">
              {filtered.map((line) => (
                <li key={line.id} className="qd-line-row">
                  <div className="qd-line-main">
                    <div className="qd-line-name">{line.name}</div>
                    <div className="qd-line-meta">
                      {line.group}
                      <span className="qd-line-hold-mobile"> · {HOLD_BY_ID[line.hold].name}</span>
                    </div>
                  </div>
                  <div className="qd-line-hold-desktop qd-line-meta">{HOLD_BY_ID[line.hold].name} hold</div>
                  <button type="button" className="qd-ask-inline" onClick={() => askLine(line)}>
                    Ask
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="qd-empty-state">
              <h2 className="qd-h2" style={{ fontSize: "clamp(1.5rem, 1.25rem + 1vw, 2rem)", marginBottom: "10px" }}>
                Not listed in these past categories.
              </h2>
              <p className="qd-prose qd-muted" style={{ marginBottom: "20px" }}>
                Past supply lists don’t show everything on the warehouse floor today. Ask Quality Distributors directly about “{query.trim()}”, or
                call <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
                <button type="button" className="qd-btn qd-btn-primary" onClick={() => askCustom(query)}>
                  Ask about “{query.trim()}”
                </button>
                <button
                  type="button"
                  className="qd-btn qd-btn-outline"
                  onClick={() => {
                    setParams({}, { replace: false });
                  }}
                >
                  Show all holds
                </button>
              </div>
            </div>
          )}

          <div style={{ marginTop: "36px", display: "flex", flexDirection: "column", gap: "12px" }}>
            <p className="qd-prose qd-muted">
              Looking for an item that isn’t named above? Ask sales directly or call{" "}
              <a href={CONTACT.phoneHref} style={{ fontWeight: 600, textDecoration: "underline", textUnderlineOffset: "4px" }}>
                {CONTACT.phone}
              </a>
              .
            </p>
            <div>
              <button type="button" className="qd-btn qd-btn-navy" onClick={() => askCustom(query)}>
                Ask about another item
              </button>
            </div>
          </div>
        </div>
      </section>
    </QualityLayout>
  );
}
