import type { ReactNode } from "react";
import { SitePhoto } from "../../kit/SitePhoto";
import { getPrivateImage } from "../../lib/privateAssets";
import { CupSide, LidTop } from "./Caliper";
import { cupShape, RIMS } from "./fit";
import { inchesOf, pictureOf } from "./glasses";
import { item } from "./lib";
import { BAGS } from "./Nest";

/** One listed size, drawn at its own measurements. Everything in one drawing shares a scale. */
interface Piece {
  w: number;
  h: number;
  label: string;
  /** Draws inside a box of this many pixels, from its top left. `k` is pixels to one unit. */
  draw: (w: number, h: number, k: number) => ReactNode;
}

const body = (d: string) => <path className="art-body" d={d} />;
const line = (d: string) => <path className="art-line" d={d} />;

const hinged = (w: number, h: number, label: string): Piece => ({
  w,
  h,
  label,
  draw: (x, y) => (
    <>
      <rect className="art-body" width={x} height={y} rx="5" />
      <rect className="art-line" x="5" y="5" width={x - 10} height={y - 10} rx="3" />
      {line(`M${x / 2 - 6} ${y - 5}v-4h12v4`)}
    </>
  ),
});
const plate = (d: number): Piece => ({
  w: d,
  h: d,
  label: `${d}″`,
  draw: (x) => (
    <>
      <circle className="art-body" cx={x / 2} cy={x / 2} r={x / 2} />
      <circle className="art-line" cx={x / 2} cy={x / 2} r={x * 0.36} />
      <circle className="art-line" cx={x / 2} cy={x / 2} r={x * 0.33} />
    </>
  ),
});
const napkin = (w: number, h: number, label: string): Piece => ({
  w,
  h,
  label,
  draw: (x, y) => (
    <>
      <rect className="art-body" width={x} height={y} />
      {line(`M${x / 2} 0V${y}M0 ${y / 2}H${x}`)}
    </>
  ),
});
const roll = (length: number): Piece => ({
  w: 3,
  h: length,
  label: `${length}″`,
  draw: (x, y) => (
    <>
      {body(`M0 4V${y - 3}Q${x / 2} ${y + 3} ${x} ${y - 3}V4`)}
      <ellipse className="art-body" cx={x / 2} cy="4" rx={x / 2} ry="4" />
      <ellipse className="art-dark" cx={x / 2} cy="4" rx={x / 5} ry="1.6" />
    </>
  ),
});
const stick = (length: number, thick: number): Piece => ({ w: thick, h: length, label: `${length}″`, draw: (x, y) => <rect className="art-body" width={x} height={y} rx={Math.min(1.5, x / 2)} /> });
/** A blade standing on its heel. */
const blade = (length: number, label: string, wide = 0.17): Piece => ({
  w: length * wide,
  h: length,
  label,
  draw: (x, y) => (
    <>
      {body(`M${x} ${y}V0Q${x * 0.1} ${y * 0.24} 0 ${y * 0.62}V${y}Z`)}
      {line(`M${x * 0.78} ${y}V${y * 0.14}`)}
    </>
  ),
});
const tableKnife = (length: number, label: string): Piece => ({
  w: 0.85,
  h: length,
  label,
  draw: (x, y) => body(`M${x * 0.2} ${y * 0.54}Q${-x * 0.05} ${y * 0.2} ${x * 0.5} 0Q${x * 0.95} ${y * 0.06} ${x * 0.86} ${y * 0.54}L${x} ${y - 3}Q${x / 2} ${y + 1} 0 ${y - 3}Z`),
});
const tong = (length: number, label: string): Piece => ({
  w: 2.2,
  h: length,
  label,
  draw: (x, y) => (
    <>
      {body(`M${x * 0.5} 0Q${x * 0.08} ${y * 0.12} ${x * 0.1} ${y * 0.62}L0 ${y * 0.8}L${x * 0.12} ${y}L${x * 0.34} ${y * 0.82}L${x * 0.28} ${y * 0.62}Q${x * 0.26} ${y * 0.2} ${x * 0.5} ${y * 0.07}Q${x * 0.74} ${y * 0.2} ${x * 0.72} ${y * 0.62}L${x * 0.66} ${y * 0.82}L${x * 0.88} ${y}L${x} ${y * 0.8}L${x * 0.9} ${y * 0.62}Q${x * 0.92} ${y * 0.12} ${x * 0.5} 0Z`)}
    </>
  ),
});
const turner = (length: number, label: string, head: number): Piece => ({
  w: head,
  h: length,
  label,
  draw: (x, y) => (
    <>
      {body(`M${x * 0.38} 2Q${x / 2} -1 ${x * 0.62} 2L${x * 0.58} ${y * 0.66}H${x * 0.94}L${x} ${y}H0L${x * 0.06} ${y * 0.66}H${x * 0.42}Z`)}
      {line(`M${x * 0.4} ${y * 0.44}H${x * 0.6}`)}
    </>
  ),
});
const mitt = (length: number): Piece => ({
  w: 7,
  h: length,
  label: `${length}″`,
  draw: (x, y, k) => {
    const hand = 11 * k;
    return (
      <>
        {body(`M${x * 0.28} ${y}V${hand * 0.82}L${x * 0.03} ${hand * 0.56}Q${-x * 0.04} ${hand * 0.36} ${x * 0.16} ${hand * 0.38}L${x * 0.32} ${hand * 0.5}V${hand * 0.26}Q${x * 0.34} 0 ${x * 0.66} 0Q${x} 0 ${x} ${hand * 0.28}V${y}Z`)}
        {line(`M${x * 0.28} ${y - 5}H${x}`)}
      </>
    );
  },
});
const apron: Piece = {
  w: 28,
  h: 46,
  label: "28 × 46″",
  draw: (x, y) => (
    <>
      {line(`M${x * 0.32} 0Q${x / 2} -9 ${x * 0.68} 0`)}
      {body(`M${x * 0.3} 0H${x * 0.7}Q${x * 0.72} ${y * 0.24} ${x} ${y * 0.3}V${y}H0V${y * 0.3}Q${x * 0.28} ${y * 0.24} ${x * 0.3} 0Z`)}
    </>
  ),
};
/** A steam table pan as its share of a full one. */
const pan = (cols: number, rows: number, label: string): Piece => ({
  w: 104,
  h: 64,
  label,
  draw: (x, y) => (
    <>
      <rect className="art-ghost" width={x} height={y} rx="3" />
      <rect className="art-body" y={y - y / rows} width={x / cols} height={y / rows} rx="3" />
    </>
  ),
});
const trash = (w: number, h: number, label: string): Piece => ({
  w,
  h,
  label,
  draw: (x, y) => (
    <>
      <rect className="art-body" width={x} height={y} rx="1.5" />
      {line(`M0 ${y - 5}H${x}`)}
    </>
  ),
});
const shopping = (w: number, h: number, label: string): Piece => ({
  w,
  h,
  label,
  draw: (x, y) => body(`M0 ${y}V0H${x * 0.26}Q${x * 0.28} ${y * 0.24} ${x / 2} ${y * 0.24}Q${x * 0.72} ${y * 0.24} ${x * 0.74} 0H${x}V${y}Z`),
});
const cup = (rimAt: number, cupAt: number): Piece => {
  const rim = RIMS.find((r) => r.mm === rimAt)!;
  const one = rim.cups[cupAt]!;
  const { base, height } = cupShape(rim.kind, rim.mm, one.oz);
  return {
    w: rim.mm,
    h: height,
    label: one.size,
    draw: (_x, _y, k) => (
      <g className="family" data-kind={rim.kind} transform={`scale(${k})`}>
        <CupSide kind={rim.kind} mm={rim.mm} height={height} base={base} />
      </g>
    ),
  };
};
/** A plain tumbler or a pitcher, sized by its ounces. */
const plastic = (oz: number, pitcher = false): Piece => {
  const at = Math.cbrt(oz / (pitcher ? 60 : 16));
  const [top, foot, high] = pitcher ? [128, 104, 212] : [84, 62, 138];
  return {
    w: (top + (pitcher ? 44 : 0)) * at,
    h: high * at,
    label: `${oz} oz`,
    draw: (_x, y, k) => {
      const [t, f] = [top * at * k, foot * at * k];
      const inset = (t - f) / 2;
      return (
        <>
          {pitcher && line(`M${t - 1} ${y * 0.16}H${t + 32 * k}Q${t + 40 * k} ${y * 0.2} ${t + 38 * k} ${y * 0.4}L${t + 26 * k} ${y * 0.7}H${t - inset * 0.7}`)}
          {body(`M0 0H${t}L${t - inset} ${y}H${inset}Z`)}
          {line(`M${inset * 0.12} ${y * 0.12}H${t - inset * 0.12}`)}
        </>
      );
    },
  };
};
const brick: Piece = {
  w: 11,
  h: 6.2,
  label: "4 × 4 × 8″",
  draw: (_x, y, k) => (
    <>
      {body(`M0 ${2.2 * k}H${8 * k}V${y}H0Z`)}
      {body(`M0 ${2.2 * k}L${3 * k} 0H${11 * k}L${8 * k} ${2.2 * k}Z`)}
      {body(`M${8 * k} ${2.2 * k}L${11 * k} 0V${4 * k}L${8 * k} ${y}Z`)}
    </>
  ),
};

const ART: Record<string, { say: string; of: Piece[] }> = {
  knives: { say: "Knives by listed length", of: [blade(3, "3″", 0.2), blade(6, "6″", 0.13), blade(8, "8″"), blade(10, "10″"), blade(12, "12″")] },
  takeout: { say: "Hinged bagasse boxes", of: [hinged(6, 6, "6 × 6″"), hinged(9, 6, "9 × 6″"), hinged(8, 8, "8 × 8″"), hinged(9, 9, "9 × 9″")] },
  cups: { say: "Rims to scale, heights worked out from the ounces", of: [cup(80, 0), cup(90, 1), cup(92, 0), cup(98, 1), cup(107, 0)] },
  gloves: { say: "Mitts and the disposable apron", of: [mitt(13), mitt(17), apron] },
  lids: {
    say: "Lid rims in millimeters",
    of: RIMS.filter((r) => !r.lids[0]!.noRim).map((r) => ({
      w: r.mm,
      h: r.mm,
      label: String(r.mm),
      draw: (x) => (
        <g transform={`translate(${x / 2} ${x / 2}) scale(${x / 100})`}>
          <LidTop kind={r.lids[0]!.kind} />
        </g>
      ),
    })),
  },
  plates: { say: "Bagasse plates", of: [plate(6), plate(7), plate(9), plate(10)] },
  cleaning: { say: "Grill brick", of: [brick] },
  flatware: { say: "Dinner knives by listed length", of: [tableKnife(7.875, "7⅞″"), tableKnife(8.25, "8¼″"), tableKnife(8.375, "8⅜″"), tableKnife(8.5, "8½″"), tableKnife(8.75, "8¾″")] },
  tools: { say: "Tongs and the hamburger turner", of: [tong(6, "6″"), tong(9, "9″"), tong(12, "12″"), turner(19.5, "19½″", 3)] },
  pans: { say: "Steam table pans, by share of a full one", of: [pan(1, 1, "Full"), pan(2, 1, "1/2"), pan(3, 1, "1/3"), pan(3, 2, "1/6"), pan(3, 3, "1/9")] },
  bags: { say: "Trash bags, lying flat", of: BAGS.map((b) => trash(b.w, b.h, b.label)) },
  straws: { say: "Picks, stirrers and straws by length", of: [stick(2.75, 0.12), stick(3.75, 0.12), stick(5.25, 0.18), stick(7.75, 0.28), stick(9, 0.44), stick(10.25, 0.36)] },
  wraps: { say: "Film and foil roll widths", of: [roll(12), roll(18), roll(24)] },
  paper: { say: "Napkins by listed size", of: [napkin(8, 6.5, "8 × 6.5″"), napkin(12, 13, "12 × 13″"), napkin(15, 17, "15 × 17″")] },
  tumblers: { say: "Sizes worked out from the ounces", of: [plastic(10), plastic(12), plastic(16), plastic(22), plastic(60, true)] },
  bags2: { say: "T-shirt bags", of: [shopping(8, 16, "S"), shopping(10, 19, "M"), shopping(11, 21, "L"), shopping(12, 22, "XL"), shopping(14, 29, "XXL")] },
};

/** Real glasses, all at one scale. Without their pictures the list starts right away. */
const SHOWN = [314, 307, 309, 295, 304];
function Glasses() {
  if (!SHOWN.every((id) => getPrivateImage("evertrade", pictureOf(id)))) return null;
  return (
    <ul className="group-glasses">
      {SHOWN.map((id) => {
        const { width, height } = getPrivateImage("evertrade", pictureOf(id))!;
        const wide = (inchesOf(id) * width) / height;
        return (
          <li key={id}>
            <span style={{ ["--tall" as string]: inchesOf(id), ["--wide" as string]: wide.toFixed(3) }}>
              <SitePhoto slug="evertrade" name={pictureOf(id)} alt={`Libbey ${item(id).codes![0]![1]}, ${item(id).title}`} sizes={`${Math.round(wide * 14)}px`} />
            </span>
            <b>{item(id).size}</b>
          </li>
        );
      })}
    </ul>
  );
}

const TALL = 92;
/** The drawing at the head of a kind: a few of its listed sizes on one line, all at one scale. */
export function GroupArt({ group }: { group: string }) {
  const art = ART[group];
  if (group === "glass") return <Glasses />;
  if (!art) return null;
  const gap = 12;
  // As tall as the space allows, and never wider than a phone.
  const labelled = (p: Piece, k: number) => Math.max(p.w * k, p.label.length * 6.8);
  const wide = (k: number) => art.of.reduce((sum, p) => sum + labelled(p, k) + gap, gap);
  let k = TALL / Math.max(...art.of.map((p) => p.h));
  for (let tries = 0; wide(k) > 346 && tries < 60; tries += 1) k *= 0.97;
  const top = Math.max(...art.of.map((p) => p.h)) * k + 5;
  const width = wide(k);
  let x = gap;
  return (
    <figure className="group-art">
      <svg viewBox={`0 0 ${width.toFixed(1)} ${(top + 24).toFixed(1)}`} style={{ width }} role="img" aria-label={`${art.say}: ${art.of.map((p) => p.label).join(", ")}`}>
        <rect className="art-rule" y={top} width={width} height="24" />
        {art.of.map((p) => {
          const slot = labelled(p, k);
          const at = x;
          x += slot + gap;
          return (
            <g key={p.label} transform={`translate(${at} 0)`}>
              <g transform={`translate(${(slot - p.w * k) / 2} ${top - p.h * k})`}>{p.draw(p.w * k, p.h * k, k)}</g>
              <text x={slot / 2} y={top + 17} textAnchor="middle">
                {p.label}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption>{art.say}</figcaption>
    </figure>
  );
}
