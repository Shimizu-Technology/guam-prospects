import { useEffect, useState, type ReactNode } from "react";
import { Art } from "./Art";
import { PUBLISHED_ITEMS, type PublishedItem } from "./data";

/** What the visitor has written on the tag: nothing, something we've featured, or something to ask about. */
export type TagState = "empty" | "found" | "asking";

/**
 * The stocked shelf with one gap. Every line in the drawing runs back to a point inside the gap, so
 * scaling a product from that point is the same as sliding it forward along the shelf.
 */
export function Shelf({ state, item, reaching, children }: { state: TagState; item: PublishedItem | null; reaching: boolean; children: ReactNode }) {
  // The eleven products load when the tag is first touched, so a match appears as it's typed.
  const [ready, setReady] = useState(false);
  if (reaching && !ready) setReady(true);
  return (
    <div className="pg-shelf" data-state={state} data-reaching={reaching}>
      <Art
        name="shelf-wide"
        mobileName="shelf-phone"
        priority
        className="pg-shelf-picture"
        alt="A drawing of a packed store shelf: tins, bottles, bags, boxes and jugs in plain bright wrappers. In the middle of one row there is a gap, with rings left in the dust where something stood."
      />
      <div className="pg-shelf-dim" aria-hidden="true" />
      <div className="pg-gap" aria-hidden="true">
        {ready &&
          PUBLISHED_ITEMS.map((p) => (
            <span key={p.id} className="pg-gap-goods" data-on={state === "found" && item?.id === p.id}>
              <Art name={`fill-${p.id}`} sizes="380px" priority />
            </span>
          ))}
      </div>
      {children}
    </div>
  );
}

/** Settles a value, so a screen reader hears the answer once the typing stops. */
export function useSettled<T>(value: T, ms = 700): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setSettled(value), ms);
    return () => window.clearTimeout(id);
  }, [value, ms]);
  return settled;
}
