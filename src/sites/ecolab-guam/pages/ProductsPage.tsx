import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { useAsk } from "../ask";
import { PadArt } from "../components/PadArt";
import { AVAILABILITY, BASE, BRANCH, PADS, PRODUCTS, SHARED_CODE, type Product } from "../data";
import { find, notListed, type Found } from "../find";
import { exposed, type Need } from "../needs";
import { askAboutProduct, askAboutSharedCode, askAboutStrips, askAnything } from "../questions";

function Row({ p, typed, found }: { p: Product; typed?: string; found?: Found }) {
  const ask = useAsk();
  const here = useLocation().hash === `#${p.id}`;
  const shared = SHARED_CODE.items.find((i) => i.id === p.id);
  return (
    <li className="eg-row" id={p.id} data-here={here ? "" : undefined}>
      <div className="eg-row-name">
        <h3>{p.name}</h3>
        {(p.what || p.reg) && (
          <p>
            {p.what}{" "}
            {p.models?.map((m, i) => (
              <Fragment key={m}>
                {i > 0 && (i + 1 === p.models!.length ? " and " : ", ")}
                <span className="eg-reg">{m}</span>
              </Fragment>
            ))}
            {p.models && "."}
            {p.reg && <span className="eg-reg eg-quiet">{p.reg}</span>}
          </p>
        )}
      </div>
      {p.packs && (
        <div className="eg-packs">
          <dl>
            {p.packs.map((k) => (
              <div key={k.size}>
                <dt>{k.size}</dt>
                <dd>{k.code ?? SHARED_CODE.code}</dd>
              </div>
            ))}
          </dl>
          {(p.note ?? shared) && <p>{p.note ?? shared!.flag}</p>}
        </div>
      )}
      <button
        type="button"
        className="eg-ask"
        aria-label={`Ask about ${p.inAsk ?? p.name}`}
        onClick={() => ask(askAboutProduct(p, typed, found))}
      >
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
const CONTACT = { to: `${BASE}/contact`, says: "Address and phone" };

/** The sanitizers' own labels, on mixing. */
const CHLORINE_LABEL = "Ultra San™’s label says to mix it only with water. Mixed with ammonia, acids, detergents or other chemicals, it releases chlorine gas."; // f15's label
const QUAT_LABEL = "Oasis™ 146’s label says: Do not mix with anything but water."; // f16's label

/** What to say first for each need: the line, a second line, and where to go. */
const SAYS: Record<Need, { title: string; text?: ReactNode; urgent?: true; link?: { to: string; says: string } }> = {
  mix: { title: "Don’t mix them.", text: `${CHLORINE_LABEL} ${QUAT_LABEL}`, urgent: true },
  "mix-other": { title: "Check both labels before you mix anything.", text: "Call if you don’t have them.", urgent: true },
  silver: { title: "Ultra San™ is not for silver or silver plate.", text: "Ask Harmon which product is." },
  heat: { title: "High-temp dish machines sanitize with heat.", text: "The hot final rinse does it. Ask Harmon what yours needs, with the model if you know it." },
  automatic: { title: "Ultra San™ is for automatic dispensing systems.", text: "It isn’t for tables, counters, spray bottles or buckets." },
  repair: { title: "Something broken? Call first.", urgent: true },
  sheets: { title: "Need a safety data sheet?", text: "They aren’t on this site. Ask Harmon for the one you need." },
  jobs: { title: "Looking for work?", text: "Openings aren’t listed here. Ask the Harmon office." },
  hours: { title: "Call for today’s hours.", text: `The Harmon office’s hours aren’t published. Ecolab’s U.S. line, ${BRANCH.usLine}, is open 24 hours every day.`, urgent: true, link: CONTACT },
  address: { title: `${BRANCH.street}, ${BRANCH.area}`, text: `Mail: ${BRANCH.mail}`, link: CONTACT },
  contact: { title: `${BRANCH.name}: ${BRANCH.phone}`, text: `Ecolab’s U.S. customer service is ${BRANCH.usLine}, open 24 hours every day.`, urgent: true, link: CONTACT },
  reading: { title: "What did your strip read?", text: "The strip check says what to do for each number.", link: STRIP },
  ranges: { title: "The range, contact time and rinse are on one page.", text: "For Ultra San™ and Oasis™ 146. For anything else, follow its label.", link: RANGES },
  amount: { title: "The label says how much to use.", text: "This site doesn’t give amounts. Test what you mix against the range.", link: RANGES },
  delivery: { title: "Delivery or pickup?", text: "Ask the Harmon office what they can do." },
  parts: { title: "Need a part?", text: "Ask the Harmon office, with the model if you know it." },
};

/** What has to be read before the results: what's safe, what fits, and who to call. */
function HeadsUp({ found, onAsk }: { found: Found; onAsk: () => void }) {
  return found.needs.map((need) => {
    const { title, text, urgent, link } = SAYS[need];
    return (
      <div key={need} className="eg-heads-up" data-need={need}>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
        {need === "mix" && exposed(found.asked) && <p>Already mixed, or breathing it in? Get everyone to fresh air and call 911.</p>}
        <div className="eg-actions">
          {urgent && <Call />}
          {link && (
            <Link className={urgent || need === "address" ? "eg-link" : "eg-button"} to={link.says === STRIP.says && /quat|oasis|sink/i.test(found.asked) ? `${link.to}?test=quat` : link.to}>
              {link.says}
            </Link>
          )}
          {/* With no product to ask beside, the question goes on its own. */}
          {found.rows.length === 0 && !found.strips && need === found.needs[0] && (
            <button type="button" className={urgent || link ? "eg-link" : "eg-button"} onClick={onAsk}>
              Ask {BRANCH.name}
            </button>
          )}
        </div>
      </div>
    );
  });
}

/** The heading claims nothing about what an item is or isn't. */
function heading({ rows, strips, exact }: Found, typed: string) {
  const n = rows.length + (strips ? 1 : 0);
  if (n === 0) return "We couldn’t match that wording. Ask us.";
  return exact ? `${n} ${n === 1 ? "match" : "matches"} for “${typed}”` : `Closest ${n === 1 ? "match" : "matches"} for “${typed}”`;
}

export function ProductsPage() {
  const ask = useAsk();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(() => params.get("q") ?? "");
  const results = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const typed = query.trim();
  /** Null shows everything. */
  const found = useMemo(() => find(query), [query]);
  const rows = found?.rows ?? [];

  /** The address follows the typing after a pause, not letter by letter. */
  const later = useRef(0);
  const unsaved = useRef<string | null>(null);
  function save() {
    window.clearTimeout(later.current);
    if (unsaved.current === null) return;
    setParams(unsaved.current ? { q: unsaved.current } : {}, { replace: true });
    unsaved.current = null;
  }
  useEffect(() => () => window.clearTimeout(later.current), []);

  function search(next: string) {
    setQuery(next);
    unsaved.current = next.trim();
    window.clearTimeout(later.current);
    later.current = window.setTimeout(save, 250);
    // Typing from far down the list would otherwise leave the results above the screen.
    if (results.current && results.current.getBoundingClientRect().top < 0) results.current.scrollIntoView();
  }

  return (
    <div className="eg-products" onClickCapture={save}>
      <div className="eg-products-head">
        <h1>Products</h1>
        <p>{AVAILABILITY} The number beside a pack size is its order code.</p>
      </div>
      <div className="eg-finder">
        <div className="eg-search">
          <label htmlFor="product-search">Search by name, job or code</label>
          <input
            ref={field}
            id="product-search"
            type="search"
            value={query}
            onChange={(e) => search(e.target.value)}
            onKeyDown={(e) => {
              // A whole order code names one pack, so Enter goes straight to asking about it.
              if (e.key !== "Enter" || found?.codes.length !== 1 || rows.length === 0) return;
              save();
              ask(found.shared ? askAboutSharedCode(typed) : askAboutProduct(rows[0]!, typed, found));
            }}
            autoComplete="off"
            enterKeyHint="search"
            placeholder="Try bleach, lime or 6117781"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                search("");
                field.current?.focus();
              }}
            >
              Clear
            </button>
          )}
        </div>
        {!found && (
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
        {found && [...found.needs.map((n) => SAYS[n].title), (found.needs.length === 0 || rows.length > 0 || found.strips) && heading(found, typed)].filter(Boolean).join(" ")}
      </p>

      <div ref={results} className="eg-results">
        {found && <HeadsUp found={found} onAsk={() => ask(askAnything(typed))} />}
        {found && (found.needs.length === 0 || rows.length > 0 || found.strips) && (
          <div className="eg-results-head">
            <h2>{heading(found, typed)}</h2>
            {found.unknown.length > 0 && <p>We couldn’t match {found.unknown.join(" or ")}.</p>}
            {found.size && rows.length > 0 && rows.every((p) => notListed(p, found)) && <p>{found.size.says} isn’t a size on this page. Ask Harmon if they can get it.</p>}
            {found.shared && (
              <>
                <p>Ecolab’s bar sheet prints {SHARED_CODE.code} for both of these. Which one do you mean?</p>
                <button type="button" className="eg-button" onClick={() => ask(askAboutSharedCode(typed))}>
                  Ask about {SHARED_CODE.code}
                </button>
              </>
            )}
            {/* A near match isn't a match, so their own question comes before it. */}
            {!found.exact && !found.shared && (rows.length > 0 || found.strips) && (
              <button type="button" className="eg-link" onClick={() => ask(askAnything(typed))}>
                Ask in your own words
              </button>
            )}
            {rows.length === 0 && !found.strips && (
              <div className="eg-actions">
                <button type="button" className="eg-button" onClick={() => ask(askAnything(typed))}>
                  Ask {BRANCH.name}
                </button>
                <a className="eg-link" href={BRANCH.phoneHref}>
                  Call {BRANCH.phone}
                </a>
              </div>
            )}
          </div>
        )}
        {found?.strips && (
          <div className="eg-strips">
            <h3>Test strips</h3>
            <p>Ask Harmon which strips fit the sanitizer you use.</p>
            <div className="eg-actions">
              <button type="button" className="eg-button" onClick={() => ask(askAboutStrips(typed))}>
                Ask about test strips
              </button>
              <Link className="eg-link" to={RANGES.to}>
                {RANGES.says}
              </Link>
            </div>
          </div>
        )}

        {!found &&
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
                  {PRODUCTS.filter((p) => p.pad === pad.id).map((p) => (
                    <Row key={p.id} p={p} />
                  ))}
                </ul>
              </div>
            </section>
          ))}

        {found && rows.length > 0 && (
          <ul className="eg-found">
            {rows.map((p) => (
              <Row key={p.id} p={p} typed={typed} found={found} />
            ))}
          </ul>
        )}

        {found && (
          <div className="eg-more">
            {(found.exact || found.shared) && (
              <button type="button" className="eg-link" onClick={() => ask(askAnything(typed))}>
                Ask in your own words
              </button>
            )}
            <button type="button" className="eg-link" onClick={() => search("")}>
              Show everything
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
