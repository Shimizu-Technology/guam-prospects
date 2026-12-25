import type { CSSProperties } from "react";
import { useSearchParams } from "react-router";
import { GoodArt } from "../art";
import { askFood, askHold, askWords, useAsk } from "../ask";
import { HOLDS, PAPER_LINE, SOURCE_LINE, goodOf, holdOf, inHold, isGood, isHold, said, type Food, type HoldId } from "../data";
import { find, type Found } from "../search";

/** Drawn foods stand on shelves. The rest are names on the same white boards, folded away when `fold` says so. */
function Foods({ foods, fold }: { foods: Food[]; fold?: { label: string; open: boolean; toggle: () => void } }) {
  const ask = useAsk();
  const drawn = foods.filter(isGood);
  const named = foods.filter((food) => !isGood(food));
  const groups = [...new Set(named.map((food) => food.group))];
  const grouped = groups.length > 1 && named.length > 8;
  return (
    <div className="qd-foods">
      {drawn.length > 0 && (
        <ul className="qd-shelves" style={{ "--n": Math.min(6, drawn.length), "--m": drawn.length > 5 ? 4 : drawn.length } as CSSProperties}>
          {drawn.map((good) => (
            <li key={good.id}>
              <button type="button" onClick={() => ask(askFood(good))} aria-label={`Ask about ${said(good.name)}`}>
                <GoodArt good={good} />
                <span>{good.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {fold && (
        <button type="button" className="qd-more" aria-expanded={fold.open} onClick={fold.toggle}>
          {fold.open ? "Show fewer" : `See ${named.length} more ${fold.label}`}
        </button>
      )}
      {fold && !fold.open ? null : (grouped ? groups : named.length > 0 ? [undefined] : []).map((group) => (
        <div key={group ?? "all"} className="qd-names">
          {grouped && <h3 className="qd-h3">{group}</h3>}
          <ul>
            {named
              .filter((food) => !grouped || food.group === group)
              .map((food) => (
                <li key={food.id}>
                  <button type="button" onClick={() => ask(askFood(food))} aria-label={`Ask about ${said(food.name)}`}>
                    {food.name}
                  </button>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function Paper() {
  const ask = useAsk();
  const paper = goodOf("paper-products");
  return (
    <div className="qd-paper">
      {paper && <GoodArt good={paper} />}
      <div>
        <p>{PAPER_LINE}</p>
        <button type="button" className="qd-btn" onClick={() => ask(askHold(holdOf("paper")))}>
          Ask about paper products
        </button>
      </div>
    </div>
  );
}

export function HoldsPage() {
  const [params, setParams] = useSearchParams();
  const ask = useAsk();
  const wanted = params.get("hold");
  const only = isHold(wanted) ? wanted : null;
  const query = params.get("q") ?? "";
  const words = query.trim();
  const opened = (params.get("more") ?? "").split(".").filter(isHold);

  function change(next: { hold?: HoldId | null; q?: string; more?: HoldId[] }, replace = false) {
    setParams(
      (now) => {
        const to = new URLSearchParams(now);
        const hold = next.hold === undefined ? only : next.hold;
        const q = next.q ?? query;
        if (hold) to.set("hold", hold);
        else to.delete("hold");
        if (q) to.set("q", q);
        else to.delete("q");
        if (next.more?.length) to.set("more", next.more.join("."));
        else if (next.more) to.delete("more");
        return to;
      },
      { replace },
    );
  }

  const { foods: found, closest, hold: nearest, dish, supplies }: Found = words ? find(words) : { foods: [], closest: [] };
  const shown = only ? found.filter((food) => food.hold === only) : found;
  const elsewhere = shown.length === 0 ? found[0] : undefined;
  const paperOnly = shown.length > 0 && shown.every((food) => food.hold === "paper");

  return (
    <div className="qd-find">
      <div className="qd-wrap qd-find-head">
        <h1 className="qd-h1">Find an item</h1>
        <p>We’ve supplied all this food before. Tap one and ask if it’s in this week. {SOURCE_LINE}</p>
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
              placeholder="Try chicken or prawns"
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
        <section className="qd-hold" data-hold={paperOnly ? "paper" : shown.length ? "found" : (elsewhere?.hold ?? nearest?.id ?? "found")} aria-live="polite">
          {shown.length > 0 && (
            <div className="qd-wrap">
              <h2 className="qd-h2">“{words}”</h2>
              {paperOnly ? (
                <Paper />
              ) : (
                <div>
                  <Foods foods={shown} />
                  <p className="qd-else">
                    Not what you meant?{" "}
                    <button type="button" className="qd-link" onClick={() => ask(askWords(words))}>
                      Ask about “{words}”
                    </button>
                  </p>
                </div>
              )}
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
              <h2 className="qd-h2">We don’t have “{words}” listed. Ask us.</h2>
              <button type="button" className="qd-btn" onClick={() => ask(askWords(words))}>
                Ask about “{words}”
              </button>
              {nearest?.id === "paper" ? (
                <p>{PAPER_LINE}</p>
              ) : (
                <>
                  {supplies && <p>Our lists only cover food and paper products.</p>}
                  {closest.length > 0 && (
                    <>
                      <p>{dish ? `For ${dish}, we’ve supplied:` : "The closest we’ve supplied:"}</p>
                      <Foods foods={closest} />
                    </>
                  )}
                  {nearest && (
                    <button type="button" className="qd-link" onClick={() => change({ hold: nearest.id, q: "" })}>
                      See the {nearest.asked} we’ve supplied
                    </button>
                  )}
                </>
              )}
            </div>
          )}
        </section>
      ) : (
        HOLDS.filter((hold) => !only || hold.id === only).map((hold) => {
          const foods = inHold(hold.id);
          const rest = foods.filter((food) => !isGood(food)).length;
          return (
            <section key={hold.id} className="qd-hold" data-hold={hold.id} aria-labelledby={`qd-${hold.id}`}>
              <div className="qd-wrap">
                <h2 id={`qd-${hold.id}`} className="qd-h2">
                  {hold.name}
                </h2>
                {hold.id === "paper" ? (
                  <Paper />
                ) : (
                  <Foods
                    foods={foods}
                    fold={
                      only || rest < 8
                        ? undefined
                        : {
                            label: hold.id === "frozen" ? "frozen foods" : hold.asked,
                            open: opened.includes(hold.id),
                            toggle: () => change({ more: opened.includes(hold.id) ? opened.filter((id) => id !== hold.id) : [...opened, hold.id] }, true),
                          }
                    }
                  />
                )}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}
