import { useCallback, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { SitePhoto } from "../../kit/SitePhoto";
import { Art } from "./Art";
import { Shelf, type TagState } from "./Shelf";
import { WritingLine } from "./Tag";
import { makeGapAsk, makeItemAsk, type AskDraft } from "./ask";
import { BRANCHES, BRAND_GROUPS, CONTACT, EXPORT_ISLANDS, formatList, searchFeaturedItems, telHref, type PublishedItem } from "./data";
import { useWarehouseStatus } from "./hours";
import { SOLO } from "./sizes";
import { useHeard, useSettled } from "./useSettled";
import { WarehouseFallback } from "./WarehouseFallback";

const BASE = "/pacific-grocers";

/** How each brand's featured items stand on its shelf, top one first. */
const STACKS: Record<PublishedItem["brand"], string[][]> = {
  Armour: [
    ["armour-treet", "armour-premium-luncheon"],
    ["armour-vienna-chicken", "armour-vienna-original"],
    ["armour-potted-meat", "armour-beef-stew"],
  ],
  AriZona: [["arizona-fruit-punch"], ["arizona-watermelon"], ["arizona-mucho-mango"], ["arizona-golden-bear"]],
  // the one we've featured, faced across the way a store would stock it
  Clorox: Array.from({ length: 5 }, () => ["clorox-toilet-bowl-bleach"]),
};

/** Kept while the site is open, so Back from another page finds the tag as it was left. */
let lastWritten = "";

export function HomePage({ onAsk }: { onAsk: (draft: AskDraft) => void }) {
  const [written, setWritten] = useState(lastWritten);
  const [focused, setFocused] = useState(false);
  const status = useWarehouseStatus();

  const wanted = written.trim();
  const heard = useHeard(wanted);
  const likely = useMemo(() => (wanted.length > 2 ? (searchFeaturedItems(wanted)[0] ?? null) : null), [wanted]);
  const matches = useMemo(() => (heard ? searchFeaturedItems(heard) : []), [heard]);
  const found = matches[0] ?? null;
  // The question "Is this it?" waits until the thing itself is standing there.
  const [arrived, setArrived] = useState<string[]>([]);
  const onArrive = useCallback((id: string) => setArrived((ids) => (ids.includes(id) ? ids : [...ids, id])), []);
  const state: TagState = !heard ? "empty" : !found ? "asking" : arrived.includes(found.id) ? "found" : "looking";
  const spoken = useSettled(
    state === "found" && found ? `${found.brand} ${found.name}, ${found.unitShown}, is one we’ve featured.` : state === "asking" ? `${heard} isn’t one of the items we’ve featured. You can ask if we carry it.` : "",
  );

  function write(value: string) {
    lastWritten = value;
    setWritten(value);
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    // Enter can beat the pause, so the ask goes by what's written now.
    const now = wanted ? searchFeaturedItems(wanted)[0] : undefined;
    onAsk(now ? makeItemAsk(now) : makeGapAsk(wanted));
  }

  return (
    <>
      <section className="pg-hero" aria-labelledby="pg-title">
        <Shelf state={state} item={found} likely={found ?? likely} onArrive={onArrive} reaching={focused || wanted.length > 0}>
          <form className="pg-tag" data-state={state} onSubmit={submit}>
            <div className="pg-tag-ask">
              <h1 id="pg-title">{state === "found" ? "Is this it?" : state === "asking" ? "Do you carry" : "What ran out?"}</h1>
              <WritingLine
                value={written}
                onChange={write}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                label="What ran out? Type an item."
                placeholder="Type it here"
                question={state === "asking"}
              />
            </div>
            <div className="pg-tag-say">
              {state === "empty" && (
                <p>
                  <b>Free local delivery anywhere on Guam, emergency runs included.</b> Wholesale food and supplies for stores, restaurants and hotels.
                </p>
              )}
              {state === "looking" && <p>Looking along the shelf…</p>}
              {state === "found" && found && (
                <p>
                  <strong>
                    {found.brand} {found.name}
                  </strong>
                  <span className="pg-nowrap"> · {found.unitShown}</span>
                </p>
              )}
              {state === "asking" && <p>We haven’t featured this one here, but we supply far more than we show. Ask us.</p>}
            </div>
            <div className="pg-tag-do">
              <button type="submit" className="pg-btn">
                {state === "found" ? "Ask about this" : state === "asking" ? "Ask if we carry it" : "Ask us"}
              </button>
              <a className="pg-tag-call" href={telHref(CONTACT.primaryPhone)}>
                Call {CONTACT.primaryPhone}
              </a>
              {state === "found" && (
                <span className="pg-tag-more">
                  {matches.length > 1 && <Link to={`${BASE}/lines?q=${encodeURIComponent(wanted)}`}>See all {matches.length}</Link>}
                  <button type="button" onClick={() => onAsk(makeGapAsk(wanted))}>
                    Something else
                  </button>
                </span>
              )}
            </div>
            <span className="pg-sr" role="status">
              {spoken}
            </span>
          </form>
        </Shelf>
      </section>

      <section className="pg-brands" aria-labelledby="pg-brands-title">
        <h2 id="pg-brands-title" className="pg-wrap">
          Three brands from our 2024 and 2025 promotions, out of over 5,000 products.
        </h2>
        {BRAND_GROUPS.map((group) => (
          <Link key={group.brand} to={`${BASE}/lines?brand=${group.brand}`} className="pg-brand" data-brand={group.brand}>
            <span className="pg-brand-deck pg-wrap">
              <span className="pg-brand-name">{group.brand}</span>
              <span className="pg-brand-goods" aria-hidden="true">
                {STACKS[group.brand].map((stack, i) => (
                  <span key={i} className="pg-stack">
                    {stack.map((id) => (
                      <span key={id} className="pg-solo" style={SOLO[id]}>
                        <Art name={`solo-${id}`} sizes="240px" />
                      </span>
                    ))}
                  </span>
                ))}
              </span>
            </span>
            <span className="pg-rail">
              <span className="pg-wrap">
                <span className="pg-rail-tag">{group.items.length === 1 ? "See the one we’ve featured" : `See the ${group.items.length} we’ve featured`}</span>
              </span>
            </span>
          </Link>
        ))}
      </section>

      <section className="pg-yard" id="delivery" aria-labelledby="pg-yard-title">
        <div className="pg-yard-photo">
          <SitePhoto
            slug="pacific-grocers"
            name="warehouse"
            mobileName="warehouse-phone"
            sizes="100vw"
            alt="Our Barrigada warehouse under a blue sky, with shipping containers backed up to it and two white delivery trucks beside the ramp."
            fallback={<WarehouseFallback />}
          />
          <h2 id="pg-yard-title" className="pg-wrap">
            In by container, out by truck.
          </h2>
        </div>
        <ul className="pg-yard-tags pg-wrap">
          <li>
            <h3>Comes in</h3>
            <p>We import from makers and distributors in the United States, Japan, Korea, the Philippines and other countries.</p>
          </li>
          <li>
            <h3>Goes out</h3>
            <p>Order by phone, or through your sales rep. We drive it from one end of Guam to the other.</p>
          </li>
          <li>
            <h3>Pick it up</h3>
            <p>Walk-in and pickup customers are welcome at the Barrigada warehouse.</p>
          </li>
          <li>
            <h3>Ships on</h3>
            <p>We export by air cargo and by sea to {formatList(EXPORT_ISLANDS)}.</p>
          </li>
        </ul>
      </section>

      <section className="pg-who" aria-labelledby="pg-who-title">
        <div className="pg-wrap">
          <h2 id="pg-who-title" className="pg-grow">
            <span>From small hot dog stands,</span> <span>cafes and bakeries,</span> <span>gas stations, caterers,</span> <span>restaurants, hotels,</span> <span>food retailers on base</span> <span>and grocery stores</span>{" "}
            <span>to large chain</span> <span>supermarkets.</span>
          </h2>
          <div className="pg-stockers">
            <h3>And we’ll stock the shelf.</h3>
            <p>Our merchandisers restock and organize the shelves that hold our goods in local supermarkets. Our marketing team sets up food sampling in the store, and our sales reps can help you price your shelf.</p>
            <p>We’ve been at it on Guam for over 30 years.</p>
          </div>
        </div>
      </section>

      <section className="pg-two" aria-labelledby="pg-two-title">
        <h2 id="pg-two-title" className="pg-sr">
          Guam and Saipan
        </h2>
        {BRANCHES.map((branch) => (
          <div key={branch.id} className="pg-island">
            <div className="pg-wrap pg-island-deck">
              <h3>{branch.island}</h3>
              <a href={telHref(branch.primaryPhone)}>{branch.primaryPhone}</a>
            </div>
            <div className="pg-rail">
              <div className="pg-wrap">
                <p className="pg-rail-tag" data-open={status.open}>
                  <strong>{status.open ? "Usually open now" : "Usually closed now"}</strong> <span className="pg-nowrap">{status.detail}</span>
                </p>
              </div>
            </div>
          </div>
        ))}
        <p className="pg-wrap pg-two-more">
          <Link to={`${BASE}/contact`}>Hours, addresses and all phone numbers</Link>
        </p>
      </section>
    </>
  );
}
