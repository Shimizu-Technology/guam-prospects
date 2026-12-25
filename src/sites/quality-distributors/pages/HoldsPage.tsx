import type { CSSProperties } from "react";
import { useSearchParams } from "react-router";
import { GoodArt } from "../art";
import { askGood, askWords, useAsk } from "../ask";
import { HOLDS, find, holdOf, inHold, isHold, type Good, type HoldId } from "../data";

function Shelves({ goods }: { goods: Good[] }) {
  const ask = useAsk();
  return (
    <ul className="qd-shelves" style={{ "--n": Math.min(6, goods.length), "--m": goods.length > 5 ? 4 : goods.length } as CSSProperties}>
      {goods.map((good) => (
        <li key={good.id}>
          <button type="button" onClick={() => ask(askGood(good))} aria-label={`Ask about ${good.name.toLowerCase()}`}>
            <GoodArt good={good} />
            <span>{good.name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function HoldsPage() {
  const [params, setParams] = useSearchParams();
  const ask = useAsk();
  const wanted = params.get("hold");
  const only = isHold(wanted) ? wanted : null;
  const query = params.get("q") ?? "";
  const words = query.trim();

  function change(next: { hold?: HoldId | null; q?: string }, replace = false) {
    setParams(
      (now) => {
        const to = new URLSearchParams(now);
        const hold = next.hold === undefined ? only : next.hold;
        const q = next.q ?? query;
        if (hold) to.set("hold", hold);
        else to.delete("hold");
        if (q) to.set("q", q);
        else to.delete("q");
        return to;
      },
      { replace },
    );
  }

  const { goods: found, nearest } = words ? find(words) : { goods: [], nearest: undefined };
  const shown = only ? found.filter((good) => good.hold === only) : found;
  const elsewhere = shown.length === 0 ? found[0] : undefined;

  return (
    <div className="qd-find">
      <div className="qd-wrap qd-find-head">
        <h1 className="qd-h1">Find an item</h1>
        <p>We’ve supplied all of these before. Tap one and ask if it’s in this week.</p>
      </div>

      <div className="qd-tools" role="search">
        <div className="qd-wrap">
          <div className="qd-search">
            <label className="sr-only" htmlFor="qd-q">
              Search for a food or supply
            </label>
            <input
              id="qd-q"
              type="search"
              enterKeyHint="search"
              autoComplete="off"
              placeholder="Try prawns or rib eye"
              value={query}
              onChange={(e) => change({ q: e.target.value }, query !== "" && e.target.value !== "")}
            />
            {query && (
              <button type="button" onClick={() => change({ q: "" })}>
                Clear
              </button>
            )}
          </div>
          <div className="qd-tabs" role="group" aria-label="Show one hold">
            <button type="button" aria-pressed={!only} onClick={() => only && change({ hold: null })}>
              All
            </button>
            {HOLDS.map(({ id, name }) => (
              <button key={id} type="button" aria-pressed={only === id} onClick={() => only !== id && change({ hold: id })}>
                {name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {words ? (
        <section className="qd-hold" data-hold={shown.length ? "found" : (elsewhere?.hold ?? nearest?.id ?? "found")} aria-live="polite">
          {shown.length > 0 && (
            <div className="qd-wrap">
              <h2 className="qd-h2">“{words}”</h2>
              <div>
                <Shelves goods={shown} />
                <p className="qd-else">
                  Not what you meant?{" "}
                  <button type="button" className="qd-link" onClick={() => ask(askWords(words))}>
                    Ask about “{words}”
                  </button>
                </p>
              </div>
            </div>
          )}
          {elsewhere && (
            <div className="qd-wrap qd-none">
              <h2 className="qd-h2">
                {elsewhere.name}: in the {holdOf(elsewhere.hold).name.toLowerCase()} hold.
              </h2>
              <p>You’re looking at {holdOf(only ?? "frozen").asked} only.</p>
              <button type="button" className="qd-btn" onClick={() => change({ hold: elsewhere.hold })}>
                Look in {holdOf(elsewhere.hold).name.toLowerCase()}
              </button>
            </div>
          )}
          {found.length === 0 && (
            <div className="qd-wrap qd-none">
              <h2 className="qd-h2">“{words}” isn’t on our list of past orders.</h2>
              <button type="button" className="qd-btn" onClick={() => ask(askWords(words, nearest))}>
                Ask about “{words}”
              </button>
              {nearest && (
                <>
                  <p>It would be with the {nearest.asked}. We’ve supplied these:</p>
                  <Shelves goods={inHold(nearest.id)} />
                </>
              )}
            </div>
          )}
        </section>
      ) : (
        HOLDS.filter((hold) => !only || hold.id === only).map((hold) => (
            <section key={hold.id} className="qd-hold" data-hold={hold.id} aria-labelledby={`qd-${hold.id}`}>
              <div className="qd-wrap">
                <h2 id={`qd-${hold.id}`} className="qd-h2">
                  {hold.name}
                </h2>
                <Shelves goods={inHold(hold.id)} />
              </div>
            </section>
          ))
      )}
    </div>
  );
}
