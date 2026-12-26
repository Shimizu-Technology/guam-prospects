import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useLocation, useSearchParams } from "react-router";
import { CONTACT, contact, range as copy, store, type Pair } from "../copy";
import { search as look } from "../find";
import type { Line } from "../goods";
import { addressNow, useSite } from "../lang";
import { Masthead } from "../parts";
import { OtherAsk, Shelf } from "../Shelf";
import { SiteLink } from "../SiteLink";
import { Goods } from "../art/Goods";

type Group = "all" | Line["group"];
const GROUPS: [Group, "everything" | "food" | "goods"][] = [
  ["all", "everything"],
  ["food", "food"],
  ["goods", "goods"],
];

/**
 * What is in the search box. It lives here, and the address follows: the router can answer a letter
 * late, and a box that waited for it would drop letters or break a half-typed Japanese word. The
 * address waits for a pause, because Safari stops a page that rewrites it about 100 times in 10 seconds.
 */
function useQuery(inUrl: string, write: (value: string) => void) {
  const [query, setQuery] = useState(inUrl);
  // Each step the router takes has its own key, so a link back to the plain list is seen even if the last search never reached the page.
  const { key } = useLocation();
  const sent = useRef({ last: inUrl, waiting: new Set<string>() });
  useEffect(() => {
    const { last, waiting } = sent.current;
    if (inUrl === last) waiting.clear();
    else if (!waiting.has(inUrl)) {
      // Changed from outside, such as the menu's link to the plain list.
      sent.current.last = inUrl;
      setQuery(inUrl);
    }
  }, [inUrl, key]);
  const pause = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(pause.current), []);
  /** Put what is in the box in the address now. Leaving the box does this too, so nothing pressed next is a step behind. */
  const settle = () => {
    window.clearTimeout(pause.current);
    const { last, waiting } = sent.current;
    if (last === inUrl) return;
    waiting.add(last);
    write(last);
  };
  const latest = useRef(settle);
  useEffect(() => {
    latest.current = settle;
  });
  const type = (value: string) => {
    sent.current.last = value;
    setQuery(value);
    window.clearTimeout(pause.current);
    pause.current = window.setTimeout(() => latest.current(), 250);
  };
  return { query, type, settle };
}

export function Range() {
  const { t, plain, ask, lang } = useSite();
  const [params, setParams] = useSearchParams();
  /** Change these parts of the address and leave the rest. An empty value takes that part out. */
  const write = (parts: Record<string, string>) => {
    const now = addressNow();
    for (const [name, value] of Object.entries(parts)) {
      if (value) now.set(name, value);
      else now.delete(name);
    }
    setParams(now, { replace: true });
  };
  const { query, type, settle } = useQuery(params.get("q") ?? "", (q) => write({ q }));
  const show = params.get("show");
  const group: Group = show === "food" || show === "goods" ? show : "all";
  const typed = query.trim();
  const box = useRef<HTMLInputElement>(null);
  const result = look(query);
  const everywhere = result.found;
  // A search looks past the filter rather than say a line isn't there when it is.
  const inGroup = everywhere.filter(({ line }) => group === "all" || line.group === group);
  const found = inGroup.length > 0 ? inGroup : everywhere;
  // The underline always sits under what is really showing.
  const shown: Group = inGroup.length > 0 ? group : "all";
  const searching = typed !== "";

  // On a phone the masthead folds away for a search. Start at the top, so the box stays in view above its results.
  useLayoutEffect(() => {
    if (searching && window.scrollY > 0 && window.matchMedia("(max-width: 899px)").matches) window.scrollTo(0, 0);
  }, [searching]);

  /** A filter the search has nothing in clears the search, so the button always does something. */
  function filter(value: Group) {
    const nothing = value !== "all" && !everywhere.some(({ line }) => line.group === value);
    if (nothing) type("");
    write({ show: value === "all" ? "" : value, ...(nothing && { q: "" }) });
  }

  /** How many, and how sure. The heading only counts and quotes; the note says what was matched. */
  function status(): ReactNode {
    const [first] = found;
    if (!searching || !first) return null;
    const one = found.length === 1;
    const { exact, diet, on } = result;
    const heading = exact ? (one ? copy.match : copy.matches) : one ? copy.close : copy.closest;
    const maybe = found.some((entry) => entry.maybe);
    let note: Pair | null = null;
    if (diet) note = copy.cantTell;
    else if (on && on.length > 1) note = copy.several;
    else if (on) note = maybe ? (one ? copy.couldWord : copy.couldWordMany) : one ? copy.belongsWord : copy.belongsWordMany;
    else if (maybe) note = one ? copy.could : copy.couldMany;
    else if (first.word) note = one ? copy.belongs : copy.belongsMany;
    return (
      <>
        <strong>{t(heading, { n: String(found.length), q: typed })}</strong>
        {note && <span>{t(note, { n: String(found.length), w: (on ?? []).join(lang === "ja" ? "」「" : "” and “") })}</span>}
      </>
    );
  }

  /** Nothing on the list to show: say why, and let the buyer send exactly what they typed. */
  function nothing(): { title: Pair; body: ReactNode } {
    if (result.alcohol) return { title: copy.alcoholTitle, body: t(copy.alcoholBody) };
    if (result.topic === "trade") return { title: copy.tradeTitle, body: t(copy.tradeBody) };
    if (result.diet) return { title: copy.cantTell, body: t(copy.emptyBody) };
    return { title: copy.emptyTitle, body: t(copy.emptyBody) };
  }

  function everything() {
    type("");
    write({ q: "", show: "" });
    box.current?.focus();
  }

  // Seventeen lines, or the five supplies, leave one place free at two, three and six across.
  const roomForOne = (found.length + 1) % 6 === 0;
  const other = (strip: boolean) => (
    <OtherAsk
      strip={strip}
      title={t(result.alcohol ? copy.alcoholTitle : copy.elseTitle)}
      label={t("product" in result.other ? copy.elseAsk : copy.ask)}
      onClick={() => ask(result.other)}
    />
  );
  return (
    <>
      <Masthead
        low
        folded={searching}
        title={t(copy.title)}
        lead={t(copy.lead)}
        action={
          <button type="button" className="spe-link" onClick={() => ask({ topic: "general" })}>
            {t(copy.askFirst)}
          </button>
        }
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
              ref={box}
              type="search"
              value={query}
              placeholder={plain(copy.placeholder)}
              onChange={(e) => type(e.target.value)}
              onBlur={settle}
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
            {status()}
          </p>
        </div>
        {found.length > 0 ? (
          <>
            <Shelf found={found} extra={roomForOne ? other(false) : undefined} />
            {!roomForOne && other(true)}
          </>
        ) : (
          <div className="spe-empty">
            {result.topic === "place" ? (
              <>
                <h2>{t(copy.placeTitle)}</h2>
                <dl>
                  <div>
                    <dt>{t(contact.wholesale)}</dt>
                    <dd>
                      {CONTACT.address} <a href={CONTACT.phoneHref}>{CONTACT.phone}</a>
                    </dd>
                  </div>
                  <div>
                    <dt>{t(store.title)}</dt>
                    <dd>
                      {CONTACT.mart} <a href={CONTACT.martPhoneHref}>{CONTACT.martPhone}</a>
                      <span>{t(store.hours)}</span>
                    </dd>
                  </div>
                </dl>
              </>
            ) : (
              <>
                <h2>{t(nothing().title)}</h2>
                <p>{nothing().body}</p>
              </>
            )}
            <div className="spe-actions">
              <button type="button" className="spe-button" onClick={() => ask(result.other)}>
                {t(copy.emptyAsk)}
              </button>
              {result.topic === "place" && (
                <SiteLink to="contact" className="spe-link">
                  {t(copy.placeLink)}
                </SiteLink>
              )}
              <button type="button" className="spe-link" onClick={everything}>
                {t(copy.emptyBack)}
              </button>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
