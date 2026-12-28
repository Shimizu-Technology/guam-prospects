import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { useAsk } from "../ask";
import { FIRST_AID_LINES, FirstAid, SWALLOWED } from "../components/FirstAid";
import { PadArt } from "../components/PadArt";
import { AVAILABILITY, BASE, BRANCH, EMERGENCY, FIRST_AID, NO_SPILL_LINE, NO_SWALLOW_LINE, PADS, PRODUCTS, ROUTES, SHARED_CODE, SPILL_LINE, printedToo, type Product } from "../data";
import type { Found } from "../find";
import type { Need } from "../needs";
import { askAboutProduct, askAboutStrips, askAnything } from "../questions";
import * as safety from "../safety";
import { reading, type Route } from "../safety";

const digits = (code: string) => code.replace(/\D/g, "");

/** The first row with packs says what tapping one does, for phones, where the line at the top is far away. */
const firstWithPacks = (rows: Product[]) => rows.find((p) => p.packs?.length);

/** Loaded once, after the page: what reads a search for products. The first aid and what reads a search for danger are already here. */
type Search = typeof import("../search");

/** If the words can't be read, it may be an accident: the first aid opens, and nothing on the page stops. */
function safely<T>(read: (words: string) => T, instead: T) {
  return (words: string): T => {
    try {
      return read(words);
    } catch {
      return instead;
    }
  };
}
const danger = safely(safety.danger, null);
const couldBe = safely(safety.couldBe, true);
const couldBeAnything = safely(safety.couldBeAnything, true);
let loaded: Search | undefined;

function Row({ p, typed, inside = [], closest, hint, wide }: { p: Product; typed?: string; inside?: string[]; closest?: boolean; hint?: boolean; wide?: boolean }) {
  const ask = useAsk();
  const about = typed && loaded ? loaded.askAboutProduct : askAboutProduct;
  const here = useLocation().hash === `#${p.id}`;
  const { packs } = p;
  /** The size they picked, when their words could be more than one. */
  const [size, setSize] = useState<string>();
  const asks = !!p.which && !size;
  /** What they typed goes by a name inside this row. One that was left out of the row isn't said. */
  const includes = inside.filter((name) => p.names?.includes(name) || p.models?.includes(name));
  return (
    <li className="eg-row" id={p.id} data-here={here ? "" : undefined} data-wide={wide ? "" : undefined}>
      <div className="eg-row-name">
        <h3>{p.name}</h3>
        {(p.what || p.reg) && (
          <p>
            {includes.length > 0 && <b className="eg-includes">Includes {new Intl.ListFormat("en").format(includes)}</b>}
            {p.what}{" "}
            {p.models?.map((m, i) => (
              <Fragment key={m}>
                {i > 0 && (i + 1 === p.models!.length ? " and " : ", ")}
                <span className="eg-reg">{m}</span>
              </Fragment>
            ))}
            {p.models && p.models.length > 0 && "."}
            {p.reg && <span className="eg-reg eg-quiet">{p.reg}</span>}
          </p>
        )}
      </div>
      {packs && (packs.length > 0 || p.packsNote) && (
        <div className="eg-packs">
          {asks && (
            <div className="eg-which" role="group" aria-label={`${p.which} ${p.name}`}>
              <p>{p.which}</p>
              <ul>
                {packs.map((k) => (
                  <li key={k.size}>
                    <button type="button" onClick={() => setSize(k.size)}>
                      {k.size}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {hint && !asks && <p className="eg-packs-hint">Tap a pack to include its code.</p>}
          {packs.length > 0 && !asks && <ul>
            {packs.filter((k) => !p.which || k.size === size).map(({ size, code = SHARED_CODE.code, also }) => (
              <li key={size} data-too={printedToo(p.id, { size, code, also }) ? "" : undefined}>
                <button type="button" aria-label={[`Ask about ${p.name}, ${size}, code ${code}`, printedToo(p.id, { size, code, also })].filter(Boolean).join(". ")} data-typed={typed && digits(typed).includes(digits(code)) ? "" : undefined} onClick={() => ask(about(p, typed, { size, code, also }, closest))}>
                  <span>{size.replace(/\d+(?:\.\d+)? × \d+ in\./, (all) => all.replaceAll(" ", "\u00a0"))}</span> <b>{code}</b>
                  {printedToo(p.id, { size, code, also }) && <small>{printedToo(p.id, { size, code, also })}</small>}
                </button>
              </li>
            ))}
          </ul>}
          {p.which && size && (
            <button type="button" className="eg-link" onClick={() => setSize(undefined)}>
              Pick another size
            </button>
          )}
          {p.packsNote && !asks && <p>{p.packsNote}</p>}
        </div>
      )}
      <button type="button" className="eg-ask" aria-label={`Ask about ${p.inAsk ?? p.name}`} onClick={() => ask(about(p, typed, undefined, closest))}>
        Ask
      </button>
    </li>
  );
}

const Call = () => (
  <a className="eg-button" href={BRANCH.phoneHref}>
    Call {BRANCH.phone}
  </a>
);

const STRIP = { to: BASE, says: "Tap your number on the strip check" };
const RANGES = { to: `${BASE}/ranges`, says: "See the ranges" };
const SINK = { to: `${BASE}?test=quat`, says: "Check a third sink reading" };
const CONTACT = { to: `${BASE}/contact`, says: "Address and phone" };

/** From the three sanitizers' own labels. The words in quotes are the label's for 1677-260. */
const LABELS = (
  <>
    Bleach or Ultra San™ with ammonia, acids, detergents or other cleaners can release toxic gases. So can Sink &amp; Surface with
    bleach: its label says <span className="eg-reg">“this will</span> cause the formation of chlorine gas.” All three sanitizer
    labels say to mix only with water.
  </>
); // f15 f16, and the label for 1677-260

const LABELLED = new Set(["ultra-san", "oasis-146", "sink-surface"]);
/** Which of the three sanitizers with a label here were named. */
const labelled = (asked: string) =>
  ([["ultra-san", /\bultrasan\b|\b1677 52\b/], ["oasis-146", /\boasis 146\b|\boasis\b(?! ?137)|\b1677 198\b/], ["sink-surface", /\bsink (?:and )?surface\b|\b610204[678]\b|\b1677 260\b/]] as const).filter(([, name]) => name.test(reading(asked))).map(([id]) => id);

/** Another product, by name or by what it is. */
const ANOTHER = new RegExp(
  `\\b(?:${[...PRODUCTS.filter((p) => !LABELLED.has(p.id)).flatMap((p) => [...(p.inAsk ? [] : [p.name.replace(/\(.*\)/, "")]), ...(p.names ?? [])]), "Oasis 137", "degreaser", "detergent", "soap", "delimer", "polish", "rinse aid", "presoak", "cleaner"].map(reading).join("|")})\\b`,
);

/** Said the same way beside every danger: the two numbers as buttons, then the office. */
const CallForHelp = ({ first }: { first: "911" | "line" }) => {
  const both = [
    <a key="911" className="eg-button" href="tel:911">
      Call 911
    </a>,
    <a key="line" className="eg-button" href={EMERGENCY.href}>
      Call {EMERGENCY.line}
    </a>,
  ];
  return <div className="eg-actions">{first === "911" ? both : both.slice(1)}</div>;
};
const ThenHarmon = () => (
  <p>
    Then the Harmon office: <a href={BRANCH.phoneHref}>{BRANCH.phone}</a>
  </p>
);

const ALL_LABELS = "Ultra San™, Oasis™ 146 and Sink & Surface";

/** Said above the steps when it may be an accident. */
const COULD_BE = "Did someone swallow it, breathe it in or get it on them? Do this first.";
const OTHER_LABELS = "These steps come from other Ecolab labels. Follow the label on your bottle.";

/** What to do for somebody hurt: what the card shows, and what a screen reader hears. Both come from here. */
function firstAid(routes: Route[], asked: string) {
  // Only the labels that have steps for swallowing are quoted for it.
  const named = labelled(asked);
  const all = routes.length === 0;
  const steps = (all ? ROUTES : routes).map((r) => {
    const none = r === "swallowed" && named.length === 1 && named[0] === "sink-surface";
    const { first, then } = none ? NO_SWALLOW_LINE : FIRST_AID[r];
    return { from: all && !none && r === "swallowed" ? SWALLOWED : FIRST_AID[r].from, says: all && !none ? FIRST_AID[r].short : first, then: all && !none && r !== "breathed" ? "" : then };
  });
  return {
    all,
    steps,
    /** Whether a step here is on all three labels. The others say where they're from themselves. */
    onAll: all || routes.some((r) => r === "eyes" || r === "skin"),
    /** Something with a name of its own, and no first aid from its label here. */
    other: named.length === 0 && ANOTHER.test(reading(asked)),
  };
}
const MAY_BE = FIRST_AID_LINES.map(({ from, says }) => `${from}: ${says}`).join(" ");

/**
 * Above the results whatever is typed, because no search can spot every dangerous question: a short bar, with
 * the steps a tap away. When it could be an accident, the steps are open and the results are under them. When
 * somebody is hurt, it's the answer: the steps for how it reached them, then who to call. Nothing is for sale,
 * and a question can still be asked, in small print under the calls.
 */
function Never({ hurt, could = false, asked = "" }: { hurt?: Route[]; could?: boolean; asked?: string }) {
  const ask = useAsk();
  const [open, setOpen] = useState(could);
  if (hurt) {
    const { all, onAll, steps, other } = firstAid(hurt, asked);
    return (
      <section className="eg-never" data-hurt="" aria-label="First aid">
        <dl className="eg-aid" data-all={all ? "" : undefined}>
          {steps.map(({ from, says }) => (
            <div key={from}>
              <dt>{from}</dt>
              <dd>{says}</dd>
            </div>
          ))}
        </dl>
        <CallForHelp first="911" />
        {other && <p className="eg-aid-from">{OTHER_LABELS}</p>}
        {steps.map(({ from, then }) => then && <p key={from}>{then}</p>)}
        <p>
          <span className="eg-reg">{EMERGENCY.line}</span> is the emergency medical information line on the {ALL_LABELS} labels. Have the container or label with you.
        </p>
        {(onAll || !other) && (
          <p>
            {[onAll && "The steps for eyes and skin are from those labels.", !other && "For another product, follow its own label."].filter(Boolean).join(" ")}
          </p>
        )}
        <ThenHarmon />
        <button type="button" className="eg-link" onClick={() => ask(askAnything(asked, false))}>
          Ask Harmon a question
        </button>
      </section>
    );
  }
  return (
    <section className="eg-never" aria-label="Chemical safety" data-open={open ? "" : undefined}>
      <p>
        <b>Never mix chemicals. Mix only with water.</b>
      </p>
      <div className="eg-never-bar">
        <a href="tel:911">Call 911</a>
        <a href={EMERGENCY.href}>{EMERGENCY.line}</a>
        <button type="button" aria-expanded={open} aria-controls="eg-steps" onClick={() => setOpen(!open)}>
          <span>First aid steps</span>
          <span>First aid</span>
        </button>
      </div>
      <div id="eg-steps" className="eg-never-steps">
        {could && <p className="eg-could">{COULD_BE}</p>}
        <FirstAid from={ALL_LABELS} all />
      </div>
    </section>
  );
}

/** What to say first for each need: the line, a second line, and where to go. */
interface Says {
  title: string;
  text?: ReactNode;
  urgent?: true;
  help?: "911" | "line";
  link?: { to: string; says: string };
}
const SAYS: Record<Exclude<Need, "hurt">, Says> = {
  emergency: { title: "Emergency? Call 911.", text: "The sanitizer labels print a second line for emergency medical information.", help: "911" },
  spill: { title: "Spilled? Follow the product’s label and safety data sheet.", help: "line" },
  mix: { title: "Don’t mix them.", text: LABELS, urgent: true },
  silver: { title: "Ultra San™ is not for silver or silver plate.", text: "Ask Harmon which product is." },
  heat: { title: "High-temp dish machines sanitize with heat.", text: "The hot final rinse does it. Ask Harmon what yours needs, with the model if you know it." },
  counter: { title: "We list Ultra San™ for low-temp dish machines.", text: "For tables and counters, ask about Oasis™ 146." },
  sink: { title: "For the third sink, ask about Oasis™ 146.", text: "We list Ultra San™ for low-temp dish machines.", link: SINK },
  repair: { title: "Something broken? Call first.", urgent: true },
  sheets: { title: "Need a safety data sheet?", text: "They aren’t on this site. Ask Harmon for the one you need." },
  jobs: { title: "Looking for work?", text: "Openings aren’t listed here. Ask the Harmon office." },
  hours: { title: "Call Harmon for today’s hours.", text: `Ecolab’s U.S. line, ${BRANCH.usLine}, is open 24 hours every day.`, urgent: true, link: CONTACT },
  address: { title: `${BRANCH.street}, ${BRANCH.area}`, text: `Mail: ${BRANCH.mail}`, link: CONTACT },
  contact: { title: `${BRANCH.name}: ${BRANCH.phone}`, text: `Ecolab’s U.S. customer service is ${BRANCH.usLine}, open 24 hours every day.`, urgent: true, link: CONTACT },
  reading: { title: "What did your strip read?", text: "The strip check says what to do for each number.", link: STRIP },
  ranges: { title: "The range, contact time and rinse are on one page.", text: "For Ultra San™ and Oasis™ 146. For anything else, follow its label.", link: RANGES },
  amount: { title: "The label says how much to use.", text: "This site doesn’t give amounts. Test what you mix against the range.", link: RANGES },
  delivery: { title: "Delivery or pickup?", text: "Ask the Harmon office what they can do." },
  parts: { title: "Need a part?", text: "Ask the Harmon office, with the model if you know it." },
};

/** What the label of the product they named says about a spill, and no advice of our own. */
function spillLine(asked: string) {
  const named = labelled(asked);
  return named.includes("ultra-san") ? SPILL_LINE : named.length === 1 ? NO_SPILL_LINE : undefined;
}

/** These name a product, or say which one fits. */
const NAMES_ONE = new Set<Need>(["silver", "heat", "counter", "sink", "ranges", "reading"]);

type Asked = Pick<Found, "needs" | "asked"> & Partial<Pick<Found, "refused">>;

/** What to say for a need, with no word about an item they said no to. */
function says(need: Exclude<Need, "hurt">, { asked, refused }: Asked): Says | undefined {
  const said: Says = { ...SAYS[need], text: need === "spill" ? spillLine(asked) : SAYS[need].text };
  if (!NAMES_ONE.has(need)) return said;
  const names = (line?: ReactNode) => typeof line === "string" && ((refused?.has("ultra-san") && /Ultra San/.test(line)) || (refused?.has("oasis-146") && /Oasis™ 146/.test(line)));
  if (!names(said.title)) return names(said.text) ? { ...said, text: undefined } : said;
  // The second line stands by itself only where it names the other one.
  return (need === "counter" || need === "sink") && !names(said.text) ? { title: said.text as string } : undefined;
}

/** What has to be read before the results: what's safe, what fits, and who to call. */
function HeadsUp({ found, unsure }: { found: Asked; unsure?: boolean }) {
  return found.needs.map((need) => {
    if (need === "hurt" || (unsure && NAMES_ONE.has(need))) return null;
    const said = says(need, found);
    if (!said) return null;
    const { title, text, urgent, help, link } = said;
    return (
      <div key={need} className="eg-heads-up" data-need={need}>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
        {help && <CallForHelp first={help} />}
        {help && <ThenHarmon />}
        {(urgent || link) && (
          <div className="eg-actions">
            {urgent && <Call />}
            {link && (
              <Link className="eg-link" to={link.says === STRIP.says && /quat|oasis|sink/i.test(found.asked) ? `${link.to}?test=quat` : link.to}>
                {link.says}
              </Link>
            )}
          </div>
        )}
      </div>
    );
  });
}

/** "Oasis™ 146 Multi-Quat Sanitizer and Orange Force (Oasis™ 137)", when that's what they typed. */
const byName = (rows: Product[]) => (rows.length > 3 ? `The ${rows.length} products you named` : new Intl.ListFormat("en", { style: "long" }).format(rows.map((p) => p.name)));

const CLOSEST = "Closest matches";
/** Says how sure the search is, and never that an item is the one they meant. */
function heading({ rows, strips, understood, exact, needs, unread, all, chlorine, none, others, instead }: Found, could: boolean) {
  if (instead) return instead;
  if (all) return "Everything we list";
  if (others && !unread) return "Everything else we list";
  if (chlorine) return "We left out Ultra San™. It’s a chlorine product.";
  const n = rows.length + (strips ? 1 : 0);
  if (unread && needs.length === 0) return "We can’t tell from here. Ask us.";
  if (n === 0 && none.length > 0 && !could) return none.length > 4 ? `We don’t list any of those ${none.length} things. Ask us.` : `We don’t list ${new Intl.ListFormat("en", { type: "disjunction" }).format(none)}. Ask us.`;
  if (n === 0) return needs.length > 0 ? "Your question goes as you typed it." : "We couldn’t match that wording. Ask us.";
  if (understood) return `${n} ${n === 1 ? "item" : "items"}`;
  return exact ? byName(rows) : CLOSEST;
}

/** "Dish detergent, not for machine." */
const FOR_MACHINES = PRODUCTS.filter((p) => p.pad === "dish-machine").map((p) => p.id);
/** The part of a no that the page can't answer, and a product that's both what they want and what they don't. */
function cantTell({ cant, both, softener, skin }: Found): string {
  return [
    skin && "We left out surface and dish products. Ask Harmon what to use on skin.",
    softener && "These laundry programs include fabric softener. Ask us for one without.",
    both.length > 0 && `We list one product for both: ${new Intl.ListFormat("en").format(both.map((p) => p.name))}.`,
    cant.length > 0 && `We can’t tell the “${cant.join("” or “")}” part from here. Ask us.`,
  ].filter(Boolean).join(" ");
}

/** On a row that's kept apart from the answer. */
const doesntSay = ({ asked }: Found) => `Its page doesn’t say if it’s ${/\bsolids?\b/i.test(asked) && !/\bliquids?\b/i.test(asked) ? "solid" : /\bsolids?\b/i.test(asked) ? "solid or liquid" : "liquid"}. Ask us.`;

/** What they said no to, so nothing they named is gone without a word. */
function leftOut(found: Found, typing = false): string {
  const { notHere } = found;
  return [ruledOut(found), !typing && notHere.length > 0 && `We don’t list ${notHere.join(" or ")}.`].filter(Boolean).join(" ");
}
function ruledOut({ refused, chlorine, needs, leftNames, aside }: Found): string {
  if (chlorine) return "SMARTPOWER™’s sanitizer is chlorine too. Ask Harmon what else your machine can use.";
  // "No Scout": that name, and not the whole row it's in.
  const inside = (p: Product) => [...(p.names ?? []), ...(p.models ?? [])].some((name) => leftNames.includes(name));
  const names = [...leftNames, ...PRODUCTS.filter((p) => refused.has(p.id) && !aside.has(p.id) && !inside(p) && !(p.id === "filtration" && needs.includes("repair"))).map((p) => p.name), ...(refused.has("strips") ? ["Test strips"] : [])];
  // "No water at the dish machine" is a fault, not a no to a filter.
  if (names.length === 0) return "";
  if (names.length > 3 && FOR_MACHINES.every((id) => refused.has(id)) && names.length === FOR_MACHINES.length) return "We left out everything for dish machines.";
  return names.length > 3 ? `We left out ${names.length} items that go with what you said no to.` : `We left out ${new Intl.ListFormat("en").format(names)}.`;
}

/** The ones with packs first, a line each. The rest go two to a line where there's room, and an odd one takes the whole line. */
function inGroup(id: Product["pad"]) {
  const rows = PRODUCTS.filter((p) => p.pad === id);
  const plain = rows.filter((p) => !p.packs);
  return [...rows.filter((p) => p.packs), ...plain].map((p) => ({ p, wide: !!p.packs || (plain.length % 2 === 1 && p === plain.at(-1)) }));
}

/** What has to be read before the first aid. */
const BEFORE = new Set<Need | undefined>(["mix", "spill", "emergency"]);

const UNSURE = "We may have read that wrong, so we haven’t guessed.";

export function ProductsPage() {
  const ask = useAsk();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const [query, setQuery] = useState(() => (location.state as { typed?: string } | null)?.typed ?? params.get("q") ?? "");
  /** What was there at the last pause in the typing. */
  const [rested, setRested] = useState(query);
  /** The words that have stood still for a moment, or that Enter was pressed on. Until then nothing says the search failed. */
  const [settled, setSettled] = useState(query);
  const results = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  /** What was typed, letter for letter, spaces and line breaks included. */
  const typed = query.trim() ? query : "";
  const [search, setSearch] = useState(() => loaded);
  /** The search didn't arrive: no signal, say. The next letter tries again. */
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    if (loaded) return;
    import("../search").then(
      (m) => {
        loaded = m;
        setSearch(m);
        setFailed(false);
      },
      () => setFailed(true),
    );
  }, []);
  useEffect(() => {
    // Words that came with the address need it now. Otherwise it can wait until the page has settled.
    const wait = window.setTimeout(load, query ? 0 : 1500);
    return () => window.clearTimeout(wait);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, for what was there at the start
  }, [load]);
  /** Null shows everything. */
  const typing = settled !== query;
  /** Someone hurt, a spill or a mix is read here, without waiting for the search. */
  const first = useMemo(() => (typed ? danger(query.trim().replace(/[^\S\n]+/g, " ")) : null), [query, typed]);
  const hurt = first?.need === "hurt";
  /** They asked to see what an unsure search matched. The next search closes it. */
  const [shown, setShown] = useState(false);
  /** They asked for the whole list. What they said no to stays out of it until Clear. */
  const [everything, setEverything] = useState(false);
  /** What can be tapped is read in the same step as what it's for, so no product is ever a letter ahead of that. */
  const look = useMemo(() => search?.look(query, { typing, shown, hurt, everything }), [search, query, typing, shown, hurt, everything]);
  const { found = null, begins = null, begun = null, held = false, wait = false, either, limited = false, rows = [], strips = false } = look ?? {};
  const urgent = first && !found ? { needs: [first.need], asked: typed } : found;
  const waiting = !!typed && !search;
  const sounds = useMemo(() => !!typed && couldBe(query.trim().replace(/[^\S\n]+/g, " ")), [query, typed]);
  const aid = hurt ? firstAid(first.routes, typed) : undefined;
  const unsure = !!found?.unsure.length;
  /** What reads plainly on its own, and only that. With nothing, there's no button to show it. */
  const maybe = !!found && (found.maybe.length > 0 || found.maybeStrips);
  // Something happened, and there's nothing here to show for it. Asked once they've stopped typing.
  const lost = !!found && !found.all && !maybe && !found.strips && found.rows.length === 0 && found.needs.length === 0 && !begins?.whole;
  const could = (sounds && !begins?.aName) || (lost && rested === typed && couldBeAnything(query));
  const heard = useRef<HTMLHeadingElement>(null);
  // The button they tapped is gone, so a keyboard or a screen reader goes on from the heading.
  useEffect(() => {
    if (shown) heard.current?.focus({ preventScroll: true });
  }, [shown]);
  /** One line tall until there's more, for a whole order pasted in. */
  useLayoutEffect(() => {
    const el = field.current!;
    const fit = () => {
      el.style.height = "";
      if (el.scrollHeight > el.clientHeight + 4) el.style.height = `${el.scrollHeight + 3}px`;
    };
    fit();
    // The page's own letters are wider than the ones shown while they load.
    let here = true;
    if (document.fonts.status !== "loaded") void document.fonts.ready.then(() => here && fit());
    return () => {
      here = false;
    };
  }, [query]);
  /** The address follows the typing after a pause, not letter by letter. */
  const later = useRef(0);
  const still = useRef(0);
  const unsaved = useRef<string | null>(null);
  function save() {
    window.clearTimeout(later.current);
    const words = unsaved.current;
    if (words === null) return;
    unsaved.current = null;
    setRested(words);
    // Nobody's accident goes in the address, where it could be copied or read over a shoulder. Back still has the words.
    const theirs = !!words && (!!danger(words) || couldBe(words) || couldBeAnything(words));
    setParams(words && !theirs ? { q: words } : {}, { replace: true, state: theirs ? { typed: words } : null });
  }
  /** A link anywhere on the page keeps what was typed for Back, however soon it's tapped. */
  const keep = useRef(save);
  useEffect(() => {
    keep.current = save;
  });
  useEffect(() => {
    const now = () => keep.current();
    window.addEventListener("click", now, true);
    return () => {
      window.removeEventListener("click", now, true);
      window.clearTimeout(later.current);
      window.clearTimeout(still.current);
    };
  }, []);

  /** Puts the results right under the search, which stays at the top of the screen. */
  function toResults() {
    const box = field.current!.closest(".eg-search")!;
    const height = Math.max(box.getBoundingClientRect().height, box.parentElement!.getBoundingClientRect().height);
    window.scrollBy({ top: results.current!.getBoundingClientRect().top - height, behavior: "instant" });
  }
  /** Something was typed, and what it found isn't on the screen yet. */
  const fresh = useRef(false);
  /** Enter was pressed before the search arrived. It counts when it does, if nothing else was typed since. */
  const entered = useRef(false);
  useLayoutEffect(() => {
    if (!fresh.current && !entered.current) return;
    // Typed from far down the list: what it found would be behind the search, or above the screen.
    const box = field.current!.closest(".eg-search")!;
    if (entered.current || results.current!.getBoundingClientRect().top < Math.max(box.getBoundingClientRect().bottom, box.parentElement!.getBoundingClientRect().bottom) - 2) toResults();
    if (!search) return;
    fresh.current = false;
    entered.current = false;
  }, [query, search]);

  function type(next: string) {
    load();
    entered.current = false;
    setQuery(next);
    setShown(false);
    setEverything(false);
    unsaved.current = next.trim() ? next : "";
    window.clearTimeout(later.current);
    later.current = window.setTimeout(save, 250);
    window.clearTimeout(still.current);
    if (next.trim()) still.current = window.setTimeout(() => setSettled(next), 800);
    else setSettled(next);
    fresh.current = true;
  }

  /** Their answer goes in the box, where they can see it and change it. */
  function settle(words: string) {
    type(words);
    window.clearTimeout(still.current);
    setSettled(words);
  }

  const showMatched = (
    <button type="button" className="eg-link" onClick={() => setShown(true)}>
      Show what we matched
    </button>
  );

  return (
    <div className="eg-products">
      <div className="eg-products-head">
        <h1>Products</h1>
        <div>
          <p>{AVAILABILITY} <span className="eg-wide">Tap a pack to include its code.</span></p>
        </div>
      </div>
      <div className="eg-finder">
        <div className="eg-search">
          <label htmlFor="product-search">Search by name, job or code</label>
          <textarea
            ref={field}
            id="product-search"
            rows={1}
            value={query}
            onFocus={load}
            onChange={(e) => type(e.target.value)}
            onKeyDown={(e) => {
              // Shift and Enter is a new line. Enter alone searches, and an Enter that picks a word on a Japanese or Korean keyboard is neither.
              if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
              e.preventDefault();
              save();
              window.clearTimeout(still.current);
              setSettled(query);
              entered.current = !search;
              // The results are already there: a phone's keyboard goes away, and they come up under the search.
              if (window.matchMedia("(pointer: coarse)").matches) e.currentTarget.blur();
              toResults();
            }}
            autoComplete="off"
            enterKeyHint="search"
            placeholder="Try bleach, lime or 6117781"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                type("");
                field.current?.focus();
              }}
            >
              Clear
            </button>
          )}
        </div>
        {(!typed || found?.all) && (
          <nav className="eg-jump" aria-label="Product groups">
            {PADS.map((pad) => (
              <Link key={pad.id} to={{ hash: pad.id }} style={{ "--pad": pad.color } as CSSProperties}>
                {pad.name}
              </Link>
            ))}
          </nav>
        )}
      </div>
      <p className="eg-sr" role="status">
        {aid && [...aid.steps.map(({ from, says }) => `${from}: ${says}`), `Call 911. Call ${EMERGENCY.line}.`, aid.other && OTHER_LABELS, ...aid.steps.map(({ then }) => then)].filter(Boolean).join(" ")}
        {could && !hurt && `${COULD_BE} ${MAY_BE} `}
        {waiting && !hurt && [first && first.need !== "hurt" && SAYS[first.need].title, failed && "The search didn’t load. You can still ask."].filter(Boolean).join(" ")}
        {found && !hurt && [...found.needs.map((n) => n !== "hurt" && !(unsure && NAMES_ONE.has(n)) && says(n, found)?.title), wait ? "" : begun || shown ? CLOSEST : held ? UNSURE : heading(found, could), !held && !typing && !begun && cantTell(found), !held && !wait && !begun && found.apart.map((p) => `${p.name}: ${doesntSay(found)}`).join(" ")].filter(Boolean).join(" ")}
      </p>

      <div ref={results} className="eg-results">
        {urgent && BEFORE.has(urgent.needs[0]) && <HeadsUp found={urgent} />}
        <Never key={could ? "open" : "bar"} hurt={hurt ? first!.routes : undefined} could={could} asked={typed} />
        {found && !BEFORE.has(found.needs[0]) && <HeadsUp found={found} unsure={unsure} />}
        {hurt && (
          <div className="eg-results-head">
            <button type="button" className="eg-link" onClick={() => type("")}>
              Show everything
            </button>
          </div>
        )}
        {(waiting || wait) && !hurt && (
          <div className="eg-results-head" data-waiting="">
            <h2>{waiting && failed ? "The search didn’t load. You can still ask." : "Searching…"}</h2>
            <div className="eg-actions">
              <button type="button" className="eg-button" onClick={() => ask(askAnything(typed))}>
                Review my question
              </button>
            </div>
          </div>
        )}
        {found && held && !wait && !begun && (
          <div className="eg-results-head" data-unsure="">
            <h2>{UNSURE}</h2>
            <div className="eg-actions">
              <button type="button" className="eg-button" onClick={() => ask(askAnything(typed))}>
                Review my question
              </button>
              {maybe && showMatched}
            </div>
          </div>
        )}
        {found && !hurt && (!held || begun) && !wait && (
          <div className="eg-results-head">
            <h2 ref={heard} tabIndex={-1}>
              {shown || begun ? CLOSEST : heading(found, could)}
            </h2>
            {found.exact && !found.understood && !shown && !begun && <p>Your question goes as you typed it.</p>}
            {!typing && !begun && cantTell(found) && <p>{cantTell(found)}</p>}
            {leftOut(found, typing) && <p>{leftOut(found, typing)}</p>}
            {!shown && !typing && !begun && found.unknown.length > 0 && <p>We couldn’t match {found.unknown.join(" or ")}.</p>}
            {!shown && !typing && !begun && found.also.length > 0 && <p>Also in your question: {found.also.join(", ")}.</p>}
            {!shown && found.shared && <p>Ecolab’s bar sheet prints {SHARED_CODE.code} for both of these. Tap the pack you mean.</p>}
            {either && (
              <div className="eg-either" role="group" aria-label={`Do you want ${either.items}?`}>
                <p>
                  Do you want {either.items}, or no {either.items}?
                </p>
                <div className="eg-actions">
                  <button type="button" className="eg-button" onClick={() => settle(either.want)}>
                    I want {either.items}
                  </button>
                  <button type="button" className="eg-button" onClick={() => settle(either.not)}>
                    No {either.items}
                  </button>
                </div>
              </div>
            )}
            {/* The whole request, before any one item in it. */}
            <div className="eg-actions">
              <button type="button" className={found.understood || begun || either ? "eg-link" : "eg-button"} onClick={() => ask(askAnything(typed, found.needs.every((n) => n === "delivery") && (rows.length > 0 || strips)))}>
                Review my question
              </button>
              {(found.all || (found.offUse && rows.length === 0)) && (
                <a className="eg-call" href={BRANCH.phoneHref}>
                  Call <span>{BRANCH.phone}</span>
                </a>
              )}
              {found.unread && !shown && !begun && maybe && showMatched}
              {!found.unread && !found.all && !everything && (
                <button type="button" className="eg-link" onClick={() => (limited ? setEverything(true) : type(""))}>
                  {limited ? "Show everything else" : "Show everything"}
                </button>
              )}
            </div>
          </div>
        )}
        {strips && (
          <div className="eg-strips">
            <h3>Test strips</h3>
            <p>Ask Harmon which strips fit the sanitizer you use.</p>
            <div className="eg-actions">
              <button type="button" className="eg-ask" aria-label="Ask about test strips" onClick={() => ask(askAboutStrips(typed))}>
                Ask
              </button>
              <Link className="eg-link" to={RANGES.to}>
                {RANGES.says}
              </Link>
            </div>
          </div>
        )}

        {(!typed || found?.all) && <div className="eg-groups">{
          PADS.map((pad) => (
            <section key={pad.id} id={pad.id} className="eg-group" style={{ "--pad": pad.color } as CSSProperties}>
              <div className="eg-group-pad">
                <span className="eg-stop-pad">
                  <PadArt id={pad.id} />
                </span>
              </div>
              <div className="eg-group-items">
                <h2>{pad.name}</h2>
                <ul>
                  {inGroup(pad.id).map(({ p, wide }, i) => (
                    <Row key={p.id} p={p} typed={typed} wide={wide} hint={i === 0 && !!p.packs} />
                  ))}
                </ul>
              </div>
            </section>
          ))}</div>}

        {found && rows.length > 0 && (
          <ul className="eg-found">
            {rows.map((p) => (
              <Row key={p.which ? `${p.id} ${typed}` : p.id} p={p} typed={typed} inside={found.inside.get(p.id)} closest={shown || !!begun || (!found.understood && !found.exact)} hint={p === firstWithPacks(rows)} />
            ))}
          </ul>
        )}
        {found && found.apart.length > 0 && !begun && !held && !wait && !shown && !hurt && (
          <div className="eg-apart">
            <p>{doesntSay(found)}</p>
            <ul className="eg-found">
              {found.apart.map((p) => (
                <Row key={p.id} p={p} typed={typed} closest />
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
