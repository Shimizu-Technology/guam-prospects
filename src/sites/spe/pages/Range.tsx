import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { range as copy } from "../copy";
import { find } from "../find";
import type { Line } from "../goods";
import { useSite } from "../lang";
import { Masthead } from "../parts";
import { OtherAsk, Shelf } from "../Shelf";
import { Goods } from "../art/Goods";

type Group = "all" | Line["group"];
const GROUPS: [Group, "everything" | "food" | "goods"][] = [
  ["all", "everything"],
  ["food", "food"],
  ["goods", "goods"],
];

/**
 * What is in the search box. It lives here, and the address follows: the router can answer a letter
 * late, and a box that waited for it would drop letters or break a half-typed Japanese word.
 */
function useQuery(inUrl: string) {
  const [query, setQuery] = useState(inUrl);
  const sent = useRef({ last: inUrl, waiting: new Set<string>() });
  useEffect(() => {
    const { last, waiting } = sent.current;
    if (inUrl === last) waiting.clear();
    else if (!waiting.has(inUrl)) {
      // Changed from outside, such as the menu's link to the plain list.
      sent.current.last = inUrl;
      setQuery(inUrl);
    }
  }, [inUrl]);
  const type = (value: string) => {
    sent.current.last = value;
    sent.current.waiting.add(value);
    setQuery(value);
  };
  return [query, type] as const;
}

export function Range() {
  const { t, plain, ask } = useSite();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useQuery(params.get("q") ?? "");
  const show = params.get("show");
  const group: Group = show === "food" || show === "goods" ? show : "all";
  const typed = query.trim();
  const everywhere = find(query);
  // A search looks past the filter rather than say a line isn't there when it is.
  const inGroup = everywhere.filter(({ line }) => group === "all" || line.group === group);
  const found = inGroup.length > 0 ? inGroup : everywhere;
  // The underline always sits under what is really showing.
  const shown: Group = inGroup.length > 0 ? group : "all";
  const named = found.some((entry) => entry.word);
  const searching = typed !== "";

  // On a phone the masthead folds away for a search. Start at the top, so the box stays in view above its results.
  useLayoutEffect(() => {
    if (searching && window.scrollY > 0 && window.matchMedia("(max-width: 899px)").matches) window.scrollTo(0, 0);
  }, [searching]);

  function search(value: string) {
    setQuery(value);
    setParams(
      (now) => {
        if (value) now.set("q", value);
        else now.delete("q");
        return now;
      },
      { replace: true },
    );
  }

  /** A filter the search has nothing in clears the search, so the button always does something. */
  function filter(value: Group) {
    const nothing = value !== "all" && !everywhere.some(({ line }) => line.group === value);
    if (nothing) setQuery("");
    setParams(
      (now) => {
        if (value === "all") now.delete("show");
        else now.set("show", value);
        if (nothing) now.delete("q");
        return now;
      },
      { replace: true },
    );
  }

  /** What the search found, in a sentence that never says more than the parent's list does. */
  function status() {
    const [first] = found;
    if (!searching || !first) return "";
    const one = found.length === 1;
    const sentence = named ? (!one ? copy.foundWords : first.maybe ? copy.foundMaybe : copy.foundWord) : one ? copy.foundOne : copy.found;
    return t(sentence, { n: String(found.length), q: typed, line: plain(first.line.name) });
  }

  // Seventeen lines, or the five supplies, leave one place free at two, three and six across.
  const roomForOne = (found.length + 1) % 6 === 0;
  const other = (strip: boolean) => (
    <OtherAsk strip={strip} title={t(copy.elseTitle)} label={t(copy.elseAsk)} onClick={() => ask({ product: "" })} />
  );
  return (
    <>
      <Masthead
        low
        folded={searching}
        title={t(copy.title)}
        lead={t(copy.lead)}
        art={
          <div className="spe-row">
            <Goods id="produce" />
            <Goods id="soy" />
            <Goods id="noodles" />
            <Goods id="kitchen" />
          </div>
        }
      />
      <section className="spe-range" data-place="range">
        <div className="spe-tools">
          <label className="spe-search">
            <span>{t(copy.search)}</span>
            <input
              type="search"
              value={query}
              placeholder={plain(copy.placeholder)}
              onChange={(e) => search(e.target.value)}
              enterKeyHint="search"
              autoComplete="off"
            />
          </label>
          <div className="spe-groups" role="group" aria-label={plain(copy.show)}>
            {GROUPS.map(([value, label]) => (
              <button key={value} type="button" aria-pressed={shown === value} onClick={() => filter(value)}>
                {t(copy[label])}
              </button>
            ))}
          </div>
          <p className="spe-count" role="status">
            <span>{status()}</span>
          </p>
        </div>
        {found.length > 0 ? (
          <>
            <Shelf found={found} extra={roomForOne ? other(false) : undefined} />
            {!roomForOne && other(true)}
          </>
        ) : (
          <div className="spe-empty">
            <h2>{t(copy.emptyTitle, { q: typed })}</h2>
            <p>{t(copy.emptyBody)}</p>
            <div className="spe-actions">
              <button type="button" className="spe-button" onClick={() => ask({ product: typed })}>
                {t(copy.emptyAsk, { q: typed })}
              </button>
              <button
                type="button"
                className="spe-link"
                onClick={() => {
                  setQuery("");
                  setParams(
                    (now) => {
                      now.delete("q");
                      now.delete("show");
                      return now;
                    },
                    { replace: true },
                  );
                }}
              >
                {t(copy.emptyBack)}
              </button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
