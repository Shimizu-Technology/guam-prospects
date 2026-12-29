import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useLocation, useSearchParams } from "react-router";
import { ask as sheet, CONTACT, contact, fill, range as copy, store, type Pair } from "../copy";
import type { Result } from "../find";
import { loadFinder, loadFinderAgain, useFinder } from "../finder";
import { LINES, type Line } from "../goods";
import { addressNow, stateNow, useSite, type Subject } from "../lang";
import { Masthead } from "../parts";
import { OtherAsk, Shelf } from "../Shelf";
import { SiteLink } from "../SiteLink";
import { Crate, Goods } from "../art/Goods";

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
function useQuery(inUrl: string, write: (value: string) => void, lang: string) {
  const [query, setQuery] = useState(inUrl);
  // Each step the router takes has its own key, so a link back to the plain list is seen even if the last search never reached the page.
  const { key } = useLocation();
  const sent = useRef({ last: inUrl, waiting: new Set<string>(), lang });
  useEffect(() => {
    const { last, waiting, lang: before } = sent.current;
    sent.current.lang = lang;
    if (inUrl === last) waiting.clear();
    // Back to the other language: what is in the box stays, even if it was typed after the switch.
    else if (lang !== before) write(last);
    else if (!waiting.has(inUrl)) {
      // Changed from outside, such as the menu's link to the plain list.
      sent.current.last = inUrl;
      setQuery(inUrl);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- write is new on every render
  }, [inUrl, key, lang]);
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

/** The whole list, which needs no search. */
const EVERYTHING = { found: LINES.map((line) => ({ line, subject: { line: line.id } })), other: { product: "" }, exact: true };

/** Milliseconds without a letter before the page says it found nothing. */
const STOPPED = 800;

/** Past this a server turns the address away, and a reload would show an error. A pasted order that long is kept beside the address instead. */
const FITS = 4000;

export function Range() {
  const { t, plain, lang, ask } = useSite();
  const [params, setParams] = useSearchParams();
  const kept = useLocation().state as { q?: string } | null;
  /** Change these parts of the address and leave the rest. An empty value takes that part out. */
  const write = (parts: Record<string, string>) => {
    const now = addressNow();
    let state = stateNow();
    if (parts.q !== undefined) {
      const long = encodeURIComponent(parts.q).length > FITS;
      state = long ? { q: parts.q } : null;
      if (long) parts = { ...parts, q: "" };
    }
    for (const [name, value] of Object.entries(parts)) {
      if (value) now.set(name, value);
      else now.delete(name);
    }
    setParams(now, { replace: true, state });
  };
  const { query, type, settle } = useQuery(params.get("q") ?? kept?.q ?? "", (q) => write({ q }), lang);
  const show = params.get("show");
  const group: Group = show === "food" || show === "goods" ? show : "all";
  const typed = query.trim();
  const searching = typed !== "";
  const box = useRef<HTMLTextAreaElement>(null);
  const count = useRef<HTMLParagraphElement>(null);
  /** What the page says when nothing is listed. */
  const answer = useRef<HTMLDivElement>(null);
  /** The search they asked to see the matches of, after the page said it may have misread it. A new search closes it again. */
  const [shown, setShown] = useState<string>();
  /** Whether they want what stands after a no, "udon, no soba, tofu and miso", once they have said so. It goes with that search only. */
  const [said, setSaid] = useState<{ typed: string; items: string; yes: boolean }>();
  const answered = said?.typed === typed ? said : undefined;
  const finder = useFinder();
  /** What the box held when they last stopped. Until they stop, "nor" is the start of nori, and no message says it wasn't found. */
  const [rested, setRested] = useState(typed);
  const typing = typed !== "" && typed !== rested;
  useEffect(() => {
    const stopped = window.setTimeout(() => setRested(typed), typed ? STOPPED : 0);
    return () => window.clearTimeout(stopped);
  }, [typed]);
  // Words to read bring the search at once. Otherwise the page comes first, and the search is there before anyone reaches the box.
  useEffect(() => {
    if (searching) return void loadFinder();
    const later = window.setTimeout(() => void loadFinder(), 1500);
    return () => window.clearTimeout(later);
  }, [searching]);
  /** Their words are in the box and the search isn't here yet. Asking already works. */
  const waiting = searching && typeof finder !== "object";
  const matched: Pick<Result, "held" | "either" | "alcohol" | "diet" | "no" | "left" | "topic" | "also" | "rest" | "exact" | "other" | "browse" | "off" | "hold" | "unlisted" | "about" | "short"> & { found: { line: Line; subject: Subject }[] } = !typed
    ? EVERYTHING
    : typeof finder === "object"
      ? (typing ? finder.soFar(query) : finder.search(query, answered?.yes))
      : { found: [], other: { topic: "general", text: typed } };
  // In Japanese a line that is only close is never shown, whatever they typed.
  const read = lang === "ja" && (matched.held?.length || (matched.found.length && !matched.exact)) ? { ...matched, found: [], held: [] } : matched;
  const unsure = read.held !== undefined && (shown !== typed || !read.held.length);
  /** Something of it reads plainly. Otherwise only asking is safe. */
  const partly = unsure && read.held!.length > 0;
  const result = read.held && !unsure ? { ...read, found: read.held } : read;
  const everywhere = result.found;
  const found = everywhere.filter(({ line }) => group === "all" || line.group === group);
  /** All of it is on the other side of Food and Supplies. The page says so, and one tap shows it. */
  const elsewhere = everywhere.length > 0 && found.length === 0;

  // On a phone the masthead folds away for a search. Start at the top, so the box stays in view above its results.
  useLayoutEffect(() => {
    if (searching && window.scrollY > 0 && window.matchMedia("(max-width: 899px)").matches) window.scrollTo(0, 0);
  }, [searching]);

  // The box is as tall as what's in it. Not every browser does this by itself.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
    };
    fit();
    // Our letters are narrower than the ones that stand in until they load.
    let frame = 0;
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    };
    document.fonts?.addEventListener("loadingdone", later);
    void document.fonts?.ready.then(later);
    return () => {
      cancelAnimationFrame(frame);
      document.fonts?.removeEventListener("loadingdone", later);
    };
  }, [query, lang]);

  /** A browser brings the letters of a box into view, not the box, and leaves it half under the header. */
  function clearOfHeader() {
    requestAnimationFrame(() => {
      const under = (document.querySelector(".spe-header")?.getBoundingClientRect().bottom ?? 0) + 32 - (box.current?.getBoundingClientRect().top ?? Infinity);
      if (under > 32) window.scrollBy(0, -under);
    });
  }

  /** Enter searches, Shift and Enter starts a new line. Enter that ends a Japanese word is neither. */
  function enter(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    settle();
    flushSync(() => setRested(typed));
    // On a phone this puts the keyboard away. The focus goes to the results, not back to the top of the page.
    if (searching && window.matchMedia("(pointer: coarse)").matches) (answer.current ?? count.current)?.focus({ preventScroll: true });
  }

  /** The search always stays: only its own button, or "Show everything", clears it. */
  const filter = (value: Group) => write({ show: value === "all" ? "" : value });

  /** How many, or that they are only close. The line under it says what to do. */
  function status(): ReactNode {
    if (!found.length) return null;
    if (!searching) return <span>{t(copy.pickOne)}</span>;
    const one = found.length === 1;
    const { diet, rest, off, hold, unlisted } = result;
    const exact = result.exact || typing;
    /** In Japanese nothing turned down is named. It only says that all of it goes along. */
    const naming = lang === "en";
    // What no line lists has its own answer below.
    const beside = result.also?.filter((part) => !unlisted?.includes(part));
    const also = beside?.length && !typing ? beside : undefined;
    return (
      <>
        <strong>{exact ? t(one ? copy.one : copy.many, { n: String(found.length) }) : one ? copy.oneClose : copy.close}</strong>
        {also && (
          <span className="spe-also">
            {t(copy.also)}
            {lang === "ja" ? also.join("、") : ` ${also.join(", ")}.`}
          </span>
        )}
        {off && naming && (
          <span className="spe-also">
            {t(copy.off)}
            {` ${off.join(", ")}.`}
          </span>
        )}
        {hold && <span className="spe-also">{t(copy.hold, { item: hold.join(lang === "ja" ? "」「" : ", ") })}</span>}
        {(rest || (!naming && result.short)) && <span className="spe-also">{t(copy.allOfIt)}</span>}
        <span>{t(diet ? copy.cantTell : copy.pickOne)}</span>
      </>
    );
  }

  /** Nothing on the list to show: say why, and let the buyer send exactly what they typed. */
  function nothing(): { title: Pair; body?: ReactNode; empty?: boolean } {
    if (typing && !waiting) return { title: copy.waiting };
    // The other side may hold only part of what they named, so Japanese just says where the cards are.
    if (elsewhere && lang === "ja" && result.short) return { title: everywhere.length === 1 ? copy.otherOne : copy.otherMany };
    if (elsewhere)
      return {
        title: group === "food" ? copy.noFood : copy.noGoods,
        body: t(everywhere.length === 1 ? copy.otherOne : copy.otherMany, { n: String(everywhere.length), group: plain(group === "food" ? copy.goods : copy.food) }),
      };
    if (waiting) return { title: copy.failedTitle, body: t(copy.failedBody) };
    // Prices and delivery aren't on the page in either language, so this one is always true too.
    if (lang === "ja" && result.topic === "trade" && !unsure && !result.no) return { title: copy.tradeTitle, body: t(copy.tradeBody) };
    // Japanese gives no reason: whatever was typed, these are true.
    if (lang === "ja" && !result.alcohol) return { title: result.about ? copy.cantTell : result.no || result.left ? copy.asWritten : copy.unsure, empty: !(result.about || unsure || result.topic || result.left || result.diet || result.no) };
    if (unsure) return { title: copy.unsure, body: t(copy.unsureBody) };
    if (result.alcohol) return { title: copy.alcoholTitle, body: t(copy.alcoholBody) };
    if (result.topic === "trade") return { title: copy.tradeTitle, body: t(copy.tradeBody) };
    if (result.left) return { title: copy.leftOutTitle, body: t(copy.leftOutBody) };
    if (result.diet || result.no) return { title: copy.cantTell, body: t(copy.dietBody) };
    return { title: copy.emptyTitle, body: t(copy.emptyBody), empty: true };
  }

  /** The button goes once it is pressed, so the reader is taken to what it brought. */
  function reveal() {
    setShown(typed);
    count.current?.focus();
  }

  /** At worst the page loads again. The words are in the address by then, so they come back with it. */
  function again() {
    settle();
    count.current?.focus();
    void loadFinderAgain();
  }

  function everything() {
    type("");
    write({ q: "", show: "" });
    box.current?.focus();
  }

  /** Two things a no may reach, and two buttons. What they tap is a line of the message, under their own words. */
  const either = typing ? undefined : (answered?.items ?? result.either);
  const answerLine = answered && fill(plain(answered.yes ? copy.eitherYes : copy.eitherNo), { items: answered.items });
  const withAnswer = (subject: Subject): Subject => (answerLine && "text" in subject && subject.text ? { ...subject, text: `${subject.text}\n${answerLine}` } : subject);
  const request = withAnswer(result.other);
  /** The drawings in the masthead are goods too, and never stand over a search that turns something down. */
  const turnsDown = searching && (waiting || result.no || result.left || result.diet || result.held || result.off || result.hold);

  const inSaipan = /saipan|サイパン/i.test(typed.normalize("NFKC"));
  // Seventeen lines, or the five supplies, leave one place free at two, three and six across.
  const asksFirst = searching && found.length > 0 && !result.exact;
  const roomForOne = !asksFirst && (found.length + 1) % 6 === 0;
  const other = (strip: boolean) => (
    <OtherAsk
      strip={strip}
      title={result.unlisted && !typing ? <><span className="spe-unlisted">{result.unlisted.join(lang === "ja" ? "、" : ", ")}{lang === "ja" ? "：" : ": "}</span>{t(copy.emptyTitle)}</> : t(result.alcohol ? copy.alcoholTitle : asksFirst && !typing ? copy.notQuite : copy.elseTitle)}
      label={t(searching ? copy.emptyAsk : copy.elseAsk)}
      onClick={() => ask(request)}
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
          <button type="button" className="spe-link" onClick={() => ask(typed ? request : { topic: "general" })}>
            {t(copy.askFirst)}
          </button>
        }
        art={
          <div className="spe-row">
            {turnsDown ? <Crate /> : (["produce", "soy", "noodles", "kitchen"] as const).map((id) => <Goods key={id} id={id} />)}
          </div>
        }
      />
      <section className="spe-range" data-place="range">
        <div className="spe-tools">
          <div className="spe-search">
            <label htmlFor="spe-q">{t(copy.search)}</label>
            <div>
              {/* A whole order can be pasted here, so it takes more than one line. */}
              <textarea
                id="spe-q"
                ref={box}
                rows={1}
                value={query}
                placeholder={plain(copy.placeholder)}
                onChange={(e) => type(e.target.value)}
                onFocus={() => (void loadFinder(), clearOfHeader())}
                onKeyDown={enter}
                onBlur={settle}
                enterKeyHint="search"
                autoComplete="off"
              />
              {query && (
                <button type="button" aria-label={plain(copy.clear)} onClick={() => (type(""), box.current?.focus())}>
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="m2 2 12 12M14 2 2 14" />
                  </svg>
                </button>
              )}
            </div>
          </div>
          <div className="spe-groups" role="group" aria-label={plain(copy.show)}>
            {GROUPS.map(([value, label]) => (
              <button key={value} type="button" aria-pressed={group === value} onClick={() => filter(value)}>
                {t(copy[label])}
              </button>
            ))}
          </div>
          <p ref={count} tabIndex={-1} className="spe-count" role="status">
            {status()}
          </p>
        </div>
        {either && (
          <div className="spe-moved" role="group" aria-labelledby="spe-either">
            <p id="spe-either">{t(copy.either, { items: either })}</p>
            {([true, false] as const).map((yes) => (
              <button key={String(yes)} type="button" aria-pressed={answered?.yes === yes} onClick={() => setSaid({ typed, items: either, yes })}>
                {t(yes ? copy.eitherYes : copy.eitherNo, { items: either })}
              </button>
            ))}
          </div>
        )}
        {inSaipan && <p className="spe-saipan">{t(copy.saipan)}</p>}
        {found.length > 0 ? (
          <>
            {/* Only close: asking comes first. */}
            {asksFirst && other(true)}
            {/* "What do you sell?" is a question for a person too. */}
            {result.browse && (
              <div className="spe-actions spe-browse">
                <button type="button" className="spe-button" onClick={() => ask(request)}>
                  {t(copy.emptyAsk)}
                </button>
                <a className="spe-link" href={CONTACT.phoneHref}>
                  {t(sheet.call, { phone: CONTACT.phone })}
                </a>
              </div>
            )}
            <Shelf found={answerLine ? found.map((one) => ({ ...one, subject: withAnswer(one.subject) })) : found} extra={roomForOne && !result.browse ? other(false) : undefined} />
            {!asksFirst && !roomForOne && !result.browse && other(true)}
          </>
        ) : waiting && finder !== "failed" ? (
          <p className="spe-waiting" role="status">
            {t(copy.waiting)}
          </p>
        ) : (
          <div ref={answer} tabIndex={-1} className="spe-empty">
            {result.topic === "place" && !unsure && !typing ? (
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
                {/* A search for Saipan is answered above. */}
                {!(inSaipan && nothing().empty) && (
                  <>
                    <h2>{t(nothing().title, { n: String(everywhere.length), group: plain(group === "food" ? copy.goods : copy.food) })}</h2>
                    {/* Holds its place, so the button under it doesn't move when the message comes. Japanese has only the heading. */}
                    {(lang === "en" || nothing().body) && <p className={nothing().body ? undefined : "spe-held"} aria-hidden={nothing().body ? undefined : true}>{nothing().body ?? t(copy.emptyBody)}</p>}
                  </>
                )}
              </>
            )}
            <div className="spe-actions">
              <button type="button" className="spe-button" onClick={() => ask(request)}>
                {t(copy.emptyAsk)}
              </button>
              {result.topic === "place" && !unsure && !typing && (
                <SiteLink to="contact" className="spe-link">
                  {t(copy.placeLink)}
                </SiteLink>
              )}
              {(!typing || waiting) && <button type="button" className="spe-link" onClick={waiting ? again : partly ? reveal : elsewhere ? () => filter("all") : everything}>
                {t(waiting ? copy.failedRetry : partly ? copy.unsureShow : elsewhere ? copy.showAll : copy.emptyBack)}
              </button>}
            </div>
          </div>
        )}
      </section>
    </>
  );
}
