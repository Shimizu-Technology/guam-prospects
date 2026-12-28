import { useRef, useState, type UIEvent } from "react";
import { Bottle } from "./art/Shelf";
import { askProduct, useAsk } from "./ask";
import { product, SHELVES } from "./data";

const setId = (short: string) => `tbs-set-${short.toLowerCase().replace(" ", "-")}`;

function jump(short: string) {
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.getElementById(setId(short))?.scrollIntoView({ inline: "start", block: "nearest", behavior: still ? "auto" : "smooth" });
}

export function SyrupShelf() {
  const ask = useAsk();
  // The group they are at: the first, until they jump or slide to another.
  const [at, setAt] = useState(SHELVES[0]![0]!.short);
  const idle = useRef(0);
  // The shelves they've slid to the end of.
  const [ended, setEnded] = useState<Record<number, boolean>>({});
  function slid(e: UIEvent<HTMLElement>, i: number) {
    const row = e.currentTarget;
    const end = row.scrollLeft + row.clientWidth > row.scrollWidth - 24;
    if (end !== (ended[i] ?? false)) setEnded({ ...ended, [i]: end });
    window.clearTimeout(idle.current);
    idle.current = window.setTimeout(() => {
      const middle = window.innerWidth / 2;
      const set = [...row.querySelectorAll("section")].find((s) => s.getBoundingClientRect().right > middle);
      if (set?.dataset.set) setAt(set.dataset.set);
    }, 120);
  }
  return (
    <div className="tbs-shelves">
      <div className="tbs-jumps" role="group" aria-label="Jump to a kind of syrup">
        {SHELVES.flat().map((set) => (
          <button
            key={set.short}
            type="button"
            aria-current={at === set.short || undefined}
            onClick={() => {
              setAt(set.short);
              jump(set.short);
            }}
          >
            {set.short} <span>{set.items.length}</span>
          </button>
        ))}
      </div>
      {SHELVES.map((shelf, i) => (
        <div className="tbs-shelf-one" key={shelf.length}>
          <div className="tbs-shelf-row" data-sets={shelf.length} data-more={!ended[i] || undefined} onScroll={(e) => slid(e, i)}>
            {shelf.map((set) => (
              <section key={set.label} id={setId(set.short)} data-set={set.short} aria-label={set.label}>
                <ul>
                  {set.items.map(([id, short, liquid]) => (
                    <li key={id}>
                      <button type="button" aria-label={`Ask about ${product(id).name}`} onClick={() => ask(askProduct(product(id)))}>
                        <Bottle name={short} liquid={liquid} cap={set.cap} shape={set.shape} />
                      </button>
                    </li>
                  ))}
                </ul>
                <h3>{set.label}</h3>
              </section>
            ))}
          </div>
          <p className="tbs-shelf-slide" data-done={ended[i] || undefined} aria-hidden="true">
            Slide for more →
          </p>
        </div>
      ))}
    </div>
  );
}
