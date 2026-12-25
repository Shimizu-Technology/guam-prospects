import { Bottle } from "./art/Shelf";
import { askProduct, useAsk } from "./ask";
import { product, SHELVES } from "./data";

export function SyrupShelf() {
  const ask = useAsk();
  return (
    <div className="tbs-shelves">
      {SHELVES.map((shelf) => (
        <div className="tbs-shelf-row" key={shelf.length}>
          {shelf.map((set) => (
            <section key={set.label} aria-label={set.label} style={{ flexGrow: set.items.length }}>
              <ul>
                {set.items.map(([id, short, liquid]) => (
                  <li key={id}>
                    <button type="button" onClick={() => ask(askProduct(product(id)))}>
                      <Bottle name={short} liquid={liquid} cap={set.cap} sauce={id.endsWith("sauce")} />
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
