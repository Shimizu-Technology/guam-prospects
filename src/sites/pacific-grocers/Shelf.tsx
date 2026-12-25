import { useEffect, useRef, useState, type ReactNode } from "react";
import { Art } from "./Art";

/**
 * What the visitor has written on the tag: nothing, half a word, something we've featured (looking,
 * until its picture is here), several of them, the wrong size of one, or something to ask about.
 */
export type TagState = "empty" | "writing" | "looking" | "found" | "many" | "size" | "asking";

/** One product, or one of each from a brand, standing in the gap once it has arrived. */
function Goods({ id, on, onArrive }: { id: string; on: boolean; onArrive: (id: string) => void }) {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const img = box.current?.querySelector("img");
    if (!img) return;
    let gone = false;
    // A picture that can't load still gets its answer, and so does one that takes too long.
    const arrive = () => !gone && onArrive(id);
    img.decode().then(arrive, arrive);
    const late = window.setTimeout(arrive, 8000);
    return () => {
      gone = true;
      window.clearTimeout(late);
    };
  }, [id, onArrive]);
  return (
    <span ref={box} className="pg-gap-goods" data-on={on}>
      <Art name={`fill-${id}`} sizes="380px" priority />
    </span>
  );
}

/**
 * The stocked shelf with one gap. Every line in the drawing runs back to a point inside the gap, so
 * scaling a product from that point is the same as sliding it forward along the shelf.
 */
export function Shelf({
  state,
  picture,
  likely,
  onArrive,
  reaching,
  children,
}: {
  state: TagState;
  /** The drawing that answers what's written. */
  picture: string | null;
  /** The best match for what's typed so far. Only its picture is fetched, ahead of the answer. */
  likely: string | null;
  onArrive: (id: string) => void;
  reaching: boolean;
  children: ReactNode;
}) {
  const [fetched, setFetched] = useState<string[]>([]);
  if (likely && !fetched.includes(likely)) setFetched([...fetched, likely]);
  const shown = state === "found" || state === "many" || state === "size" ? picture : null;
  return (
    <div className="pg-shelf" data-state={state} data-reaching={reaching}>
      <Art
        name="shelf-wide"
        mobileName="shelf-phone"
        priority
        className="pg-shelf-picture"
        alt="A drawing of a packed store shelf: ribbed cans, soy sauce bottles, noodle packs, cartons and rice sacks in plain wrappers. In the middle of one row there is a gap, with rings left in the dust where something stood."
      />
      <div className="pg-shelf-dim" aria-hidden="true" />
      <div className="pg-gap" aria-hidden="true">
        {fetched.map((id) => (
          <Goods key={id} id={id} on={shown === id} onArrive={onArrive} />
        ))}
      </div>
      {children}
    </div>
  );
}
