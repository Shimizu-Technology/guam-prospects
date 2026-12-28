import { useEffect, useRef, useState, type ReactNode } from "react";
import { Art } from "./Art";
import { rowOf, STACKED, together } from "./sizes";

/**
 * What the visitor has written on the tag: nothing, half a word, something we've featured (looking,
 * until its picture is here), several of them, some that only come close, or something to ask about.
 */
export type TagState = "empty" | "writing" | "looking" | "found" | "many" | "closest" | "asking";

/** One product, or a few of them, standing in the gap once it has arrived. */
function Goods({ id, on, onArrive }: { id: string; on: boolean; onArrive: (id: string) => void }) {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const images = [...(box.current?.querySelectorAll("img") ?? [])];
    if (images.length === 0) return;
    let gone = false;
    // A picture that can't load still gets its answer, and so does one that takes too long.
    const arrive = () => !gone && onArrive(id);
    Promise.all(images.map((img) => img.decode())).then(arrive, arrive);
    const late = window.setTimeout(arrive, 8000);
    return () => {
      gone = true;
      window.clearTimeout(late);
    };
  }, [id, onArrive]);
  // Things that were never drawn together stand next to each other, at one scale.
  const each = id.split("+");
  // At the narrowest there's room for one bowl cleaner, not a row of the same bottle.
  const bottles = id === "clorox-toilet-bowl-bleach";
  const alone = bottles && window.matchMedia("(max-width: 359px)").matches;
  const { columns, style } = bottles && !alone ? rowOf(id) : together(each);
  const apart = each.length > 1 || bottles;
  return (
    <span ref={box} className="pg-gap-goods" data-on={on} data-apart={apart} style={apart ? style : undefined}>
      {!apart ? (
        <Art name={`fill-${id}`} sizes="380px" priority />
      ) : (
        columns.map((column, i) => (
          <span key={i} className="pg-stack">
            {column.map((one) => (
              <span key={one} className="pg-solo" style={STACKED[one]}>
                <Art name={`solo-${one}`} sizes="240px" priority />
              </span>
            ))}
          </span>
        ))
      )}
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
  /** The best guess for what's typed so far. Only its picture is fetched, ahead of the answer. */
  likely: string | null;
  onArrive: (id: string) => void;
  reaching: boolean;
  children: ReactNode;
}) {
  const [fetched, setFetched] = useState<string[]>([]);
  // The last few stay, so going back a word is instant. What's on the shelf always does.
  if (likely && !fetched.includes(likely)) setFetched([...fetched.filter((id, i) => id === picture || i > fetched.length - 6), likely]);
  const shown = state === "found" || state === "many" || state === "closest" ? picture : null;
  return (
    <div className="pg-shelf" data-state={state} data-reaching={reaching}>
      <Art
        name="shelf-wide"
        mobileName="shelf-phone"
        priority
        className="pg-shelf-picture"
        alt="A drawing of a packed store shelf: ribbed cans, soy sauce bottles, noodle packs, cartons, and rice sacks in plain wrappers. In the middle of one row there is a gap, with one can rolled over at the back."
      />
      <div className="pg-shelf-dim" aria-hidden="true" />
      <div className="pg-gap" aria-hidden="true">
        {/* The same corner without the rolled can, so it doesn't show behind what comes to stand there. */}
        <span className="pg-gap-clear">
          <Art name="shelf-clear" sizes="380px" />
        </span>
        {fetched.map((id) => (
          <Goods key={id} id={id} on={shown === id} onArrive={onArrive} />
        ))}
      </div>
      {children}
    </div>
  );
}
