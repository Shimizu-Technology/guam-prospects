import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { SixPadIndex } from "../components/SixPadIndex";
import type { AskPayload } from "../components/StripReader";
import { FOODSERVICE_SCOPE, PADS, PROGRAMS, type PadId } from "../data";

const VALID_PADS = new Set<string>(PADS.map((p) => p.id));

export function ProgramsPage({ onAsk }: { onAsk: (payload: AskPayload) => void }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const paramPad = searchParams.get("pad");
  const initialPad: PadId | "all" = paramPad && VALID_PADS.has(paramPad) ? (paramPad as PadId) : "all";

  const [selectedPad, setSelectedPad] = useState<PadId | "all">(initialPad);
  const [query, setQuery] = useState("");

  function handlePadChange(next: PadId | "all") {
    const resolved = next === selectedPad && next !== "all" ? "all" : next;
    setSelectedPad(resolved);
    if (resolved === "all") {
      searchParams.delete("pad");
    } else {
      searchParams.set("pad", resolved);
    }
    setSearchParams(searchParams, { replace: true });
  }

  const counts = useMemo(() => {
    const map: Record<PadId, number> = {
      "dish-machine": 0,
      "sinks-surfaces": 0,
      bar: 0,
      laundry: 0,
      hands: 0,
      pests: 0,
    };
    for (const item of PROGRAMS) map[item.pad] += 1;
    return map;
  }, []);

  const filtered = useMemo(() => {
    const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return PROGRAMS.filter((item) => {
      if (selectedPad !== "all" && item.pad !== selectedPad) return false;
      if (tokens.length === 0) return true;
      const hay = `${item.name} ${item.category} ${item.packOrScope} ${item.epaRegNo ?? ""} ${item.labelNote ?? ""}`.toLowerCase();
      return tokens.every((t) => hay.includes(t));
    });
  }, [selectedPad, query]);

  const padById = useMemo(
    () => Object.fromEntries(PADS.map((p) => [p.id, p])) as Record<PadId, (typeof PADS)[number]>,
    [],
  );

  return (
    <>
      <section style={{ background: "var(--eg-white)", borderBottom: "1px solid var(--eg-line)", paddingBlock: "clamp(20px, 3vw, 40px)" }}>
        <div className="eg-wrap">
          <h1 className="eg-h1" style={{ maxWidth: "22ch" }}>
            Programs, chemistry &amp; pick codes.
          </h1>
          <p className="eg-hero-lede" style={{ maxWidth: "60ch" }}>
            17 documented Ecolab U.S. lines from product labels, sell sheets, and GovGuam records. Ask Harmon about any
            single item to confirm Guam availability.
          </p>

          <div style={{ marginTop: "16px" }}>
            <SixPadIndex selectedPad={selectedPad} onSelect={(pad) => handlePadChange(pad)} counts={counts} />
          </div>

          <div className="eg-search-row">
            <div style={{ flex: "1 1 260px" }}>
              <label
                htmlFor="eg-program-search"
                className="eg-mono"
                style={{ display: "block", fontSize: "0.75rem", color: "var(--eg-muted)", marginBottom: "5px" }}
              >
                SEARCH PRODUCT, PICK CODE, OR EPA REG. NO.
              </label>
              <input
                id="eg-program-search"
                type="search"
                className="eg-search-input"
                placeholder="Oasis 146, 6117781, 1677-52-541…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>

            <div className="eg-search-meta">
              <p className="eg-mono" style={{ margin: 0, fontSize: "0.8125rem", color: "var(--eg-muted)" }}>
                Showing {filtered.length} of {PROGRAMS.length}
                {selectedPad !== "all" ? ` · ${padById[selectedPad].label}` : ""}
              </p>
              {(selectedPad !== "all" || query) && (
                <button
                  type="button"
                  className="eg-btn eg-btn-outline"
                  style={{ minHeight: "44px", padding: "6px 14px", fontSize: "0.875rem" }}
                  onClick={() => {
                    setQuery("");
                    handlePadChange("all");
                  }}
                >
                  Show all {PROGRAMS.length}
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      <section style={{ background: "var(--eg-paper)", paddingBlock: "clamp(24px, 4vw, 48px)" }}>
        <div className="eg-wrap">
          {filtered.length === 0 ? (
            <div
              style={{
                background: "var(--eg-white)",
                border: "1px solid var(--eg-line-strong)",
                borderRadius: "4px",
                padding: "28px 24px",
              }}
            >
              <h2 className="eg-display" style={{ margin: 0, fontSize: "1.45rem" }}>
                No matching item in these 17 documented lines.
              </h2>
              <p style={{ margin: "10px 0 0", color: "var(--eg-muted)", maxWidth: "56ch" }}>
                Nothing matched &ldquo;{query.trim()}&rdquo;
                {selectedPad !== "all" ? ` under ${padById[selectedPad].label}` : ""}. Ecolab&rsquo;s Guam branch does
                not publish a full warehouse catalog online—ask Harmon directly about the specific product or pick code
                you need.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginTop: "18px" }}>
                <button
                  type="button"
                  className="eg-btn eg-btn-primary"
                  onClick={() =>
                    onAsk({
                      title: "Ask Harmon about a specific item",
                      about: [
                        ["Item requested", query.trim() || "Unlisted Ecolab product"],
                        ["Station", selectedPad === "all" ? "Any station" : padById[selectedPad].label],
                      ],
                      question: `Do you stock or supply "${query.trim() || "this item"}" through Ecolab Guam at Harmon?`,
                    })
                  }
                >
                  Ask Harmon about &ldquo;{query.trim() || "this item"}&rdquo;
                </button>
                <button
                  type="button"
                  className="eg-btn eg-btn-outline"
                  onClick={() => {
                    setQuery("");
                    handlePadChange("all");
                  }}
                >
                  Show all 17 lines
                </button>
              </div>
            </div>
          ) : (
            <ul className="eg-program-list">
              {filtered.map((item) => {
                const pad = padById[item.pad];
                return (
                  <li key={item.id} className="eg-program-row">
                    <div>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "7px",
                          fontSize: "0.78rem",
                          color: "var(--eg-navy)",
                        }}
                        className="eg-mono"
                      >
                        <span
                          style={{ width: "10px", height: "10px", borderRadius: "1px", background: pad.color, flexShrink: 0 }}
                          aria-hidden="true"
                        />
                        {pad.code} · {pad.shortLabel}
                      </span>
                      {item.epaRegNo && (
                        <span
                          className="eg-mono"
                          style={{
                            display: "block",
                            marginTop: "6px",
                            fontSize: "0.75rem",
                            color: "var(--eg-blue-dark)",
                          }}
                        >
                          {item.epaRegNo}
                        </span>
                      )}
                    </div>

                    <div style={{ minWidth: 0 }}>
                      <h2 className="eg-display" style={{ margin: 0, fontSize: "1.22rem", fontWeight: 700, color: "var(--eg-navy)" }}>
                        {item.name}
                      </h2>
                      <p style={{ margin: "4px 0 0", fontSize: "0.9rem", color: "var(--eg-muted)" }}>{item.category}</p>
                      <p className="eg-mono" style={{ margin: "8px 0 0", fontSize: "0.84rem", color: "var(--eg-navy)" }}>
                        {item.packOrScope}
                      </p>
                      {item.labelNote && (
                        <p style={{ margin: "8px 0 0", fontSize: "0.9rem", color: "var(--eg-ink)", maxWidth: "66ch" }}>
                          {item.labelNote}
                        </p>
                      )}
                      <p
                        className="eg-mono"
                        style={{
                          margin: "8px 0 0",
                          fontSize: "0.78rem",
                          color: item.pad === "pests" ? "#9E1420" : "var(--eg-muted)",
                        }}
                      >
                        {item.availabilityNote}
                      </p>
                    </div>

                    <div>
                      <button
                        type="button"
                        className="eg-btn eg-btn-navy"
                        style={{ whiteSpace: "nowrap" }}
                        onClick={() =>
                          onAsk({
                            title: `Ask Guam branch: ${item.name}`,
                            about: [
                              ["Product / Program", item.name],
                              ...(item.epaRegNo
                                ? ([["EPA Reg. No.", item.epaRegNo.replace(/^EPA Reg\. No\.\s*/i, "")]] as [string, string][])
                                : []),
                              ["Pack / Scope", item.packOrScope],
                              ["Station", `${pad.code} · ${pad.label}`],
                            ],
                            question: `Can you confirm whether ${item.name} is stocked or serviced locally through Ecolab Guam in Harmon?`,
                          })
                        }
                      >
                        Ask Guam branch
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Parent U.S. Foodservice Program overview strip */}
      <section style={{ background: "var(--eg-white)", borderTop: "1px solid var(--eg-line)", paddingBlock: "44px" }}>
        <div className="eg-wrap">
          <h2 className="eg-display" style={{ margin: 0, fontSize: "1.45rem" }}>
            Full Ecolab U.S. Foodservice Program scope
          </h2>
          <p style={{ margin: "8px 0 0", color: "var(--eg-muted)", maxWidth: "62ch" }}>
            Ecolab&rsquo;s U.S. Foodservice Program brochure lists eleven program areas. Confirm with Harmon at (671)
            648-5221 which divisions are staffed and stocked directly on Guam.
          </p>
          <ul
            style={{
              listStyle: "none",
              padding: 0,
              margin: "18px 0 0",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "0",
              borderTop: "1px solid var(--eg-line)",
            }}
          >
            {FOODSERVICE_SCOPE.map((area, idx) => (
              <li
                key={area}
                style={{
                  padding: "12px 12px 12px 0",
                  borderBottom: "1px solid var(--eg-line)",
                  fontSize: "0.9375rem",
                  display: "flex",
                  gap: "10px",
                }}
              >
                <span className="eg-mono" style={{ fontSize: "0.78rem", color: "var(--eg-muted)" }}>
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span>{area}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
