import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Pack, Stack } from "./Pack";
import { standing } from "./sizes";

/**
 * What the visitor has written on the tag: nothing, half a word, something we've featured (looking,
 * until its picture is here), several of them, some that only come close, or something to ask about.
 */
export type TagState = "empty" | "writing" | "looking" | "found" | "many" | "closest" | "asking";

/** The width of one empty place, in centimeters, and what a phone shows from side to side. */
const PLACE = 9.4;
const PHONE = 45;
/** What sold out, before the page asked. */
const SOLD = "arizona-mucho-mango";
/** From the gap outward: the first two on each side are what a phone has room for. */
const LEFT = [["arizona-fruit-punch"], ["armour-treet", "armour-treet"], ["armour-vienna-original", "armour-vienna-original"], ["clorox-toilet-bowl-bleach"], ["armour-premium-luncheon", "armour-premium-luncheon"]];
const RIGHT = [["arizona-watermelon"], ["armour-beef-stew", "armour-beef-stew"], ["arizona-golden-bear"], ["armour-potted-meat", "armour-potted-meat", "armour-potted-meat"], ["armour-vienna-chicken", "armour-vienna-chicken"]];

const decoded = (box: HTMLElement | null) => Promise.all([...(box?.querySelectorAll<HTMLImageElement>(".pg-stack:not(.pg-far) img, .pg-sold img") ?? [])].map((img) => img.decode()));

/** What they asked for, standing in the gap once it has arrived. */
function Goods({ picture, on, onArrive }: { picture: string; on: boolean; onArrive: (picture: string) => void }) {
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let gone = false;
    // A picture that can't load still gets its answer, and so does one that takes too long: its name stands there instead.
    const arrive = () => !gone && onArrive(picture);
    void Promise.all([...(box.current?.querySelectorAll("img") ?? [])].map((img) => img.decode())).then(arrive, arrive);
    const late = window.setTimeout(arrive, 2500);
    return () => {
      gone = true;
      window.clearTimeout(late);
    };
  }, [picture, onArrive]);
  return (
    <span ref={box} className="pg-goods" data-on={on}>
      {standing(picture).columns.map((ids, i) => (
        <Stack key={i} ids={ids} priority />
      ))}
    </span>
  );
}

/** Once in a visit, so Back never finds it playing again. */
let told = false;

/**
 * A stocked shelf of the real packages with one empty place in it. Everything on it is one scale. When something is asked
 * for, the shelf opens as wide as it needs and it's set down in the gap.
 */
export function Shelf({
  state = "empty",
  picture = null,
  likely = null,
  onArrive,
  alone = false,
  bare = false,
  story = false,
  full = false,
}: {
  state?: TagState;
  /** What answers the words, as the search names it. */
  picture?: string | null;
  /** The best guess for what's typed so far. Only its picture is fetched, ahead of the answer. */
  likely?: string | null;
  onArrive?: (picture: string) => void;
  /** They said "no" to something, so nothing they didn't ask for stands beside the answer. */
  alone?: boolean;
  /** Nothing on it answers them, or they turned something down, so it's cleared. */
  bare?: boolean;
  /** Home: the last one is sold as the page opens. */
  story?: boolean;
  /** Where there's no search to explain a gap, nothing is sold. */
  full?: boolean;
}) {
  const [fetched, setFetched] = useState<string[]>([]);
  // The last few stay, so going back a word is instant. What's on the shelf always does.
  if (likely && !fetched.includes(likely)) setFetched([...fetched.filter((id, i) => id === picture || i > fetched.length - 6), likely]);
  const shown = state === "found" || state === "many" || state === "closest" ? picture : null;
  const { wide, columns } = shown ? standing(shown) : { wide: 0, columns: [] };
  const ids = columns.flat();
  const open = Math.max(0, (wide + 1.6 - PLACE) / 2);

  const box = useRef<HTMLDivElement>(null);
  const [selling, setSelling] = useState<"no" | "waiting" | "sold">(() => (story && !told && state === "empty" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "waiting" : "no"));
  useEffect(() => {
    if (selling !== "waiting") return;
    told = true;
    let timer = 0;
    // It's sold once the whole shelf can be seen, or after three seconds on a slow phone.
    const sell = () => {
      window.clearTimeout(late);
      timer = window.setTimeout(() => setSelling("sold"), 550);
    };
    const late = window.setTimeout(sell, 3000);
    void decoded(box.current).then(sell, () => {});
    return () => {
      window.clearTimeout(late);
      window.clearTimeout(timer);
    };
  }, [selling]);

  /** Beside the answer, others of its brand could be taken for part of it. */
  const kept = (one: string) => shown === null || (!alone && !ids.includes(one) && ids.every((id) => id.split("-")[0] !== one.split("-")[0]));
  const side = (stacks: string[][]): ReactNode =>
    stacks.map((stack, i) => (
      <span key={i} className="pg-beside" data-far={i > 1} data-kept={kept(stack[0] ?? "")}>
        <Stack ids={stack} priority={i < 2} className={i > 1 ? "pg-far" : ""} />
      </span>
    ));
  return (
    <div ref={box} className="pg-shelf" data-state={state} data-answered={shown !== null} data-bare={bare && shown === null} style={{ "--open": open.toFixed(2), "--back": Math.min(1, PHONE / (wide + 4)).toFixed(3) } as CSSProperties} aria-hidden="true">
      <div className="pg-row">
        <div className="pg-side" data-side="left">
          {side(LEFT)}
        </div>
        <div className="pg-gap">
          {(full || selling !== "no") && (
            <span className="pg-sold" data-gone={!full && (selling === "sold" || state !== "empty")}>
              <Pack id={SOLD} priority />
            </span>
          )}
          {fetched.map((each) => (
            <Goods key={each} picture={each} on={shown === each} onArrive={onArrive ?? (() => {})} />
          ))}
        </div>
        <div className="pg-side" data-side="right">
          {side(RIGHT)}
        </div>
      </div>
    </div>
  );
}
