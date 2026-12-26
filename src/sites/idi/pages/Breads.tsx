import { useMemo, useState } from "react";
import { useSearchParams } from "react-router";
import { useAsk } from "../ask";
import { askBread, askLoaf, askSheet, askWord } from "../asks";
import { BREAD_GROUPS, BREADS, HOME, sheetById, type Bread, type Sheet } from "../data";
import { find, type Found } from "../find";
import { Page, Strip } from "../parts";
import { Sticker } from "../peel/Sticker";

const lechef = sheetById("lechef") as Sheet;

function Row({ bread, wanted }: { bread: Bread; wanted?: string }) {
  const ask = useAsk();
  return (
    <li className="row">
      <div>
        <h3>{bread.name}</h3>
        <p>{[bread.brand, bread.size].filter(Boolean).join(", ")}</p>
      </div>
      <p className="row-pack">{bread.pack}</p>
      <button type="button" className="press press-small" aria-label={`Ask about ${bread.name}`} onClick={() => ask(askBread(bread, wanted))}>
        Ask
      </button>
    </li>
  );
}

/** Where to go when the list doesn't have it, or only has it as a filling. What was typed goes along. */
function Elsewhere({ wanted, thing, where, flavor }: Found) {
  const ask = useAsk();
  if (where === "bakery")
    return (
      <div className="elsewhere">
        <Sticker id="lechef" />
        <div>
          <p>We don&rsquo;t list {thing}. Ask sales, or ask for the Le Chef bakery sheet.</p>
          <div className="elsewhere-two">
            <button type="button" className="press" onClick={() => ask(askLoaf(wanted))}>
              Ask sales
            </button>
            <button type="button" className="press" onClick={() => ask(askSheet(lechef, wanted))}>
              Ask for the bakery sheet
            </button>
          </div>
        </div>
      </div>
    );
  const sheet = where && sheetById(where);
  if (sheet)
    return (
      <div className="elsewhere">
        <Sticker id={sheet.id} />
        <div>
          <p>
            We don&rsquo;t list {sheet.id === "freeze" ? "frozen food" : sheet.id === "snack" ? "snacks" : sheet.inline} item by item here. Ask for the current {sheet.inline} sheet.
          </p>
          <button type="button" className="press" onClick={() => ask(askSheet(sheet, wanted))}>
            Ask for today&rsquo;s {sheet.inline} sheet
          </button>
        </div>
      </div>
    );
  return (
    <div className="elsewhere elsewhere-any">
      <p>
        {flavor ? (
          <>Looking for {thing} by itself? This list covers breads and pastries only.</>
        ) : (
          <>&ldquo;{wanted}&rdquo; isn&rsquo;t in this list, which covers breads and pastries only.</>
        )}{" "}
        Ask sales which price sheet to look at.
      </p>
      <button type="button" className="press" onClick={() => ask(askWord(wanted))}>
        Ask sales about &ldquo;{wanted}&rdquo;
      </button>
    </div>
  );
}

function count({ items, flavor, wanted }: Found): string {
  if (items.length === 0) return `Nothing here for “${wanted}”`;
  return flavor ? `${items.length} with “${wanted}” in the name` : `${items.length} for “${wanted}”`;
}

export function BreadsPage() {
  const [params] = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const typed = query.trim();
  const found = useMemo(() => (typed ? find(typed) : null), [typed]);

  const type = (next: string) => {
    setQuery(next);
    const q = next.trim();
    window.history.replaceState(window.history.state, "", `${HOME}/breads${q ? `?q=${encodeURIComponent(q)}` : ""}`);
  };

  return (
    <Page title="Breads and pastries" sheet={lechef}>
      <Strip sheet={lechef} title="Breads and pastries">
        <p>{BREADS.length} items, with the brand and the pack. Ask about any one and it goes to our sales team.</p>
      </Strip>
      <div className="find">
        <div className="id-wrap" role="search">
          <label htmlFor="find">Find an item</label>
          <input id="find" type="search" value={query} onChange={(e) => type(e.target.value)} placeholder="Croissant, bagel" autoComplete="off" enterKeyHint="search" />
          {typed && (
            <button type="button" className="find-clear" onClick={() => type("")}>
              Clear
            </button>
          )}
        </div>
      </div>
      <div className="id-wrap list">
        <p className="list-count" role="status">
          {found ? count(found) : ""}
        </p>
        {found ? (
          <>
            {found.items.length > 0 && (
              <ul>
                {found.items.map((b) => (
                  <Row key={b.id} bread={b} wanted={found.detail ? found.wanted : undefined} />
                ))}
              </ul>
            )}
            {(found.items.length === 0 || found.flavor) && <Elsewhere {...found} />}
            {found.near.length > 0 && (
              <section className="near">
                <h2>Not the same, but close</h2>
                <ul>
                  {found.near.map((b) => (
                    <Row key={b.id} bread={b} wanted={found.wanted} />
                  ))}
                </ul>
              </section>
            )}
          </>
        ) : (
          BREAD_GROUPS.map((g) => (
            <section key={g} className="group">
              <h2>{g}</h2>
              <ul>
                {BREADS.filter((b) => b.group === g).map((b) => (
                  <Row key={b.id} bread={b} />
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </Page>
  );
}
