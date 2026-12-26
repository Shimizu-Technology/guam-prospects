import type { Posted } from "./names";

/** One product to ask about: its name, then a size, its scents, or when it was last posted. */
export function ItemButton({ item: { name, size, kinds, last }, onAsk }: { item: Posted; onAsk: () => void }) {
  return (
    <button type="button" onClick={onAsk}>
      <span>{name}</span>
      {size && <small>{size}</small>}
      {kinds && <em>{kinds}</em>}
      {last && <small className="cz-when">{last}</small>}
    </button>
  );
}
