import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { askProduct, useAsk } from "./ask";
import { product, SHELF, type SyrupSet } from "./data";
import { BottlePhoto, hasBottles } from "./pics";

const slugOf = (short: string) => short.toLowerCase().replace(" ", "-");
/** As many as a phone shows at once, and the one at the edge. */
const IN_VIEW = 5;
/** On a weak signal the shelf changes anyway. The names are there to read, and each bottle stands up as it arrives. */
const LONGEST = 250;

/** The first bottles of a group, decoded, so a shelf that has them changes with them on it. */
function ready(row: HTMLElement): Promise<unknown> {
  const first = [...row.querySelectorAll("img")].slice(0, IN_VIEW);
  const all = first.map((img) => {
    img.loading = "eager";
    return img.decode().catch(() => undefined);
  });
  return Promise.race([Promise.all(all), new Promise((done) => window.setTimeout(done, LONGEST))]);
}

function Row({ set, on, live, moved }: { set: SyrupSet; on: boolean; live: boolean; moved: boolean }) {
  const ask = useAsk();
  const real = hasBottles(set.items.map(([id]) => id));
  return (
    <div
      className="tbs-rack"
      id={`tbs-rack-${slugOf(set.short)}`}
      role="tabpanel"
      aria-labelledby={`tbs-kind-${slugOf(set.short)}`}
      data-on={on || undefined}
      data-moved={moved || undefined}
      data-type={real ? undefined : ""}
      inert={!live}
    >
      <ul>
        {set.items.map(([id, short], i) => (
          <li key={id} style={{ "--i": Math.min(i, 9) } as CSSProperties}>
            <button type="button" aria-label={`Ask about ${product(id).name}`} onClick={() => ask(askProduct(product(id)))}>
              {real && (
                <span className="tbs-bottle" data-jug={id.endsWith("sauce") || undefined}>
                  <BottlePhoto id={id} />
                </span>
              )}
              <span className="tbs-flavor">{short}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** One shelf. The kinds of syrup change on it, in place. */
export function SyrupShelf() {
  const ask = useAsk();
  // The tab, its bottles and what they ask about change together. Between the tap and that, the old bottles do nothing.
  const [picked, setPicked] = useState(0);
  const [stocked, setStocked] = useState(0);
  const [moved, setMoved] = useState(false);
  const shelf = useRef<HTMLDivElement>(null);
  const turn = useRef(0);
  useEffect(() => () => void (turn.current = -1), []);

  function pick(at: number) {
    const mine = ++turn.current;
    setPicked(at);
    if (at === stocked) return;
    const row = shelf.current?.querySelectorAll<HTMLElement>(".tbs-rack")[at];
    if (!row) return;
    row.scrollLeft = 0;
    void ready(row).then(() => {
      if (turn.current !== mine) return;
      setMoved(true);
      setStocked(at);
    });
  }
  function step(e: KeyboardEvent<HTMLDivElement>) {
    const to = { ArrowRight: picked + 1, ArrowLeft: picked - 1, Home: 0, End: SHELF.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const at = (to + SHELF.length) % SHELF.length;
    pick(at);
    e.currentTarget.querySelectorAll<HTMLElement>("button")[at]?.focus();
  }

  const set = SHELF[stocked] ?? SHELF[0]!;
  return (
    <div className="tbs-shelves">
      <div className="tbs-kinds" role="tablist" aria-label="Kind of syrup" onKeyDown={step}>
        {SHELF.map((one, i) => (
          <button key={one.short} id={`tbs-kind-${slugOf(one.short)}`} type="button" role="tab" aria-selected={i === stocked} data-picked={i === picked || undefined} aria-controls={`tbs-rack-${slugOf(one.short)}`} tabIndex={i === picked ? 0 : -1} onClick={() => pick(i)}>
            {one.short}
          </button>
        ))}
      </div>
      <div className="tbs-racks" ref={shelf}>
        {SHELF.map((one, i) => (
          <Row key={one.short} set={one} on={i === stocked} live={i === stocked && i === picked} moved={moved} />
        ))}
      </div>
      <div className="tbs-shelf-foot">
        <p>
          {set.label} <span>{set.items.length}</span>
        </p>
        <button
          type="button"
          className="tbs-go"
          onClick={() =>
            ask({
              title: "Ask for another flavor",
              about: [["About", "A flavor that isn’t listed"], ["Kind", "Syrup, frappe powder or tea"]],
              fields: [{ label: "Flavor", required: true }],
              question: "Can you source this flavor for us?",
            })
          }
        >
          Ask for another flavor
        </button>
      </div>
    </div>
  );
}
