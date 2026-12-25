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
  return (
    <div className="tbs-shelves">
      <div className="tbs-jumps" role="group" aria-label="Jump to a kind of syrup">
        {SHELVES.flat().map((set) => (
          <button key={set.short} type="button" onClick={() => jump(set.short)}>
            {set.short} <span>{set.items.length}</span>
          </button>
        ))}
      </div>
      {SHELVES.map((shelf) => (
        <div className="tbs-shelf-row" data-sets={shelf.length} key={shelf.length}>
          {shelf.map((set) => (
            <section key={set.label} id={setId(set.short)} aria-label={set.label}>
              <ul>
                {set.items.map(([id, short, liquid]) => (
                  <li key={id}>
                    <button type="button" onClick={() => ask(askProduct(product(id)))}>
                      <Bottle name={short} liquid={liquid} cap={set.cap} shape={set.shape} />
                      <span className="sr-only">Ask about {product(id).name}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <h3>{set.label}</h3>
            </section>
          ))}
        </div>
      ))}
    </div>
  );
}
