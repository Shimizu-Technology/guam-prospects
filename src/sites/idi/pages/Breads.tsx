import { useMemo, useState, type CSSProperties } from "react";
import { useSearchParams } from "react-router";
import { searchItems } from "../../../kit/search";
import { useAsk } from "../ask";
import { askBread, askLoaf, askSheet, askWord } from "../asks";
import { BREAD_GROUPS, BREADS, breadText, HOME, sheetById, SHEETS, type Bread, type Sheet, whereElse } from "../data";
import { Page, Strip } from "../parts";
import { Sticker } from "../peel/Sticker";

const lechef = sheetById("lechef") as Sheet;

function Row({ bread }: { bread: Bread }) {
  const ask = useAsk();
  return (
    <li className="row">
      <div>
        <h3>{bread.name}</h3>
        <p>{[bread.brand, bread.size].filter(Boolean).join(", ")}</p>
      </div>
      <p className="row-pack">{bread.pack}</p>
      <button type="button" className="press press-small" aria-label={`Ask about ${bread.name}`} onClick={() => ask(askBread(bread))}>
        Ask
      </button>
    </li>
  );
}

function Elsewhere({ query, where }: { query: string; where: ReturnType<typeof whereElse> }) {
  const ask = useAsk();
  if (where === "bakery")
    return (
      <div className="elsewhere">
        <Sticker id="lechef" />
        <div>
          <p>We don&rsquo;t list {query}. Ask sales, or ask for the Le Chef bakery sheet.</p>
          <div className="elsewhere-two">
            <button type="button" className="press" onClick={() => ask(askLoaf(query))}>
              Ask sales
            </button>
            <button type="button" className="press" onClick={() => ask(askSheet(lechef))}>
              Ask for the bakery sheet
            </button>
          </div>
        </div>
      </div>
    );
  const sheet = where && sheetById(where);
  if (sheet)
    return (
      <div className="elsewhere" style={{ "--print": sheet.print } as CSSProperties}>
        <Sticker id={sheet.id} />
        <div>
          <p>
            We don&rsquo;t list {sheet.id === "freeze" ? "frozen food" : sheet.id === "snack" ? "snacks" : sheet.inline} item by item here. Ask for the current {sheet.inline} sheet.
          </p>
          <button type="button" className="press" onClick={() => ask(askSheet(sheet))}>
            Ask for today&rsquo;s {sheet.inline} sheet
          </button>
        </div>
      </div>
    );
  return (
    <div className="elsewhere elsewhere-any">
      <div>
        <p>
          &ldquo;{query}&rdquo; isn&rsquo;t in this list, which covers breads and pastries only. Try the produce, freeze or specialty sheet, or ask sales which one to look at.
        </p>
        <div className="elsewhere-three">
          {SHEETS.filter((s) => ["produce", "freeze", "specialty"].includes(s.id)).map((s) => (
            <button key={s.id} type="button" onClick={() => ask(askSheet(s))} aria-label={`Ask for today’s ${s.inline} sheet`}>
              <Sticker id={s.id} />
            </button>
          ))}
        </div>
        <button type="button" className="press" onClick={() => ask(askWord(query))}>
          Ask sales about &ldquo;{query}&rdquo;
        </button>
      </div>
    </div>
  );
}

export function BreadsPage() {
  const [params] = useSearchParams();
  const [query, setQuery] = useState(params.get("q") ?? "");
  const typed = query.trim();
  const found = useMemo(() => searchItems(BREADS, typed, breadText), [typed]);
  const where = useMemo(() => (typed ? whereElse(typed) : undefined), [typed]);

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
          {typed ? (found.length === 0 ? `Nothing here for “${typed}”` : `${found.length} for “${typed}”`) : ""}
        </p>
        {typed ? (
          <>
            {found.length > 0 && (
              <ul>
                {found.map((b) => (
                  <Row key={b.id} bread={b} />
                ))}
              </ul>
            )}
            {(found.length === 0 || (where && where !== "bakery")) && <Elsewhere query={typed} where={where} />}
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
