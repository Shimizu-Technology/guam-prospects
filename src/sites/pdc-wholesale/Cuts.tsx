import cuts from "./cuts.json";

/*
 * The four pork cuts, as lettering cut the way the pork is: cubes for menudo, strips for pancit,
 * thick slices for steak, thin slanted ones for bulgogi. The outlines come from tools/paint.mjs.
 */

export type CutName = keyof typeof cuts;

interface Slices {
  /** Outlines of the pieces, in groups that slide apart together. */
  groups: { d: string; move: string }[];
}

const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}z`;
const PAD = 8;

function slices(cut: CutName, width: number, height: number): Slices {
  const across = (step: number) => Array.from({ length: Math.ceil((width + 60) / step) }, (_, i) => i);
  if (cut === "Menudo") {
    const cell = (height + 1) / 4;
    const cells = across(cell).flatMap((c) => [0, 1, 2, 3].map((r) => ({ c, r })));
    const pick = (odd: number) => cells.filter(({ c, r }) => (c + r) % 2 === odd).map(({ c, r }) => box(c * cell, r * cell, cell - 1.7, cell - 1.7)).join("");
    return { groups: [{ d: pick(0), move: "translate(0 -0.8)" }, { d: pick(1), move: "translate(0.7 1.3)" }] };
  }
  if (cut === "Pancit") {
    const step = 5.4;
    const pick = (n: number) => across(step).filter((i) => i % 3 === n).map((i) => box(i * step, -PAD, step - 1.2, height + PAD * 2)).join("");
    return { groups: [{ d: pick(0), move: "translate(0 -2.6)" }, { d: pick(1), move: "translate(0 1.2)" }, { d: pick(2), move: "translate(0 3.4)" }] };
  }
  const slant = (from: number, wide: number, lean: number) => `M${from + lean} ${-PAD}h${wide}L${from + wide - lean} ${height + PAD}h${-wide}z`;
  if (cut === "Steak") {
    const step = width / 5;
    return { groups: [0, 1, 2, 3, 4, 5].map((i) => ({ d: slant(i * step - step * 0.24, step - 2.6, 7), move: `translate(${i * 0.9} ${i % 2 ? 2.4 : -1.4})` })) };
  }
  const step = 8.2;
  const pick = (n: number) => across(step).filter((i) => i % 2 === n).map((i) => slant((i - 2) * step, step - 1.3, 15)).join("");
  return { groups: [{ d: pick(0), move: "translate(1.6 -2)" }, { d: pick(1), move: "translate(-1.2 1.6)" }] };
}

export function CutWord({ cut }: { cut: CutName }) {
  const { d, width, height } = cuts[cut];
  const { groups } = slices(cut, width, height);
  return (
    <svg viewBox={`-2 -5 ${width + 10} ${height + 10}`} style={{ aspectRatio: (width + 10) / (height + 10) }} aria-hidden="true">
      {groups.map((group, i) => (
        <g key={group.move} transform={group.move}>
          <clipPath id={`pdc-${cut}-${i}`}>
            <path d={group.d} />
          </clipPath>
          <path d={d} clipPath={`url(#pdc-${cut}-${i})`} />
        </g>
      ))}
    </svg>
  );
}
