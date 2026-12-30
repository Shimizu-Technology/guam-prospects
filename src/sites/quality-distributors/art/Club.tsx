import { BLUE, DEEP, ICE, INK, RED, WHITE, many, swell } from "./ink";
import { Fill, HALF, Line, Shape } from "./Marks";

const SHIRT = "M52 14L20 26L2 72L28 84L36 68V160H124V68L132 84L158 72L140 26L108 14C102 28 58 28 52 14Z";

/** A plain shirt in one of the club's colors. No crest: that's theirs. */
export function Shirt({ color }: { color: "white" | "red" | "navy" }) {
  const c = { white: WHITE, red: RED, navy: INK }[color];
  const trim = color === "white" ? RED : WHITE;
  return (
    <svg viewBox="0 0 160 172" className="qd-shirt" aria-hidden="true" focusable="false">
      <path d={SHIRT} fill={WHITE} stroke={WHITE} strokeWidth={9} strokeLinejoin="round" />
      <Shape d={SHIRT} f={c} w={3.4} s={color === "navy" ? "#041227" : INK} />
      <Fill d="M108 14L140 26L158 72L132 84L124 68V160H96C108 120 112 60 100 20Z" f={color === "red" ? "url(#qd-h-deep)" : HALF} o={color === "navy" ? 0.4 : 1} />
      <Line d="M52 14C58 32 102 32 108 14" s={trim} w={6} />
      <Line d="M7 66L32 78M153 66L128 78" s={trim} w={7} />
      <Fill d={many(5, (t) => swell(44 + t * 14, 90 + t * 10, 48 + t * 14, 120, 44 + t * 12, 152, 1.4))} f={color === "white" ? BLUE : color === "red" ? DEEP : ICE} o={0.6} />
      <Shape d={SHIRT} f="none" w={3.4} s={color === "navy" ? "#041227" : INK} />
    </svg>
  );
}

/** Half a pitch from above, running off the page. */
export function Pitch() {
  return (
    <svg className="qd-pitch" viewBox="0 0 1400 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <g fill="none" stroke={WHITE} strokeWidth={5} opacity={0.34}>
        <path d="M-20 34H1420M-20 566H1420" />
        <path className="qd-halfway" d="M1000 34V566" />
        <circle cx={1000} cy={300} r={128} />
      </g>
      <circle cx={1000} cy={300} r={7} fill={WHITE} opacity={0.4} />
    </svg>
  );
}
