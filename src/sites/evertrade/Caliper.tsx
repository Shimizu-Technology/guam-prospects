import { cupShape, RIMS, type Cup, type CupKind, type LidKind, type Rim } from "./fit";
import type { CaliperParts } from "./useCaliper";

/** A lid from above, drawn at a radius of 50 around 0,0. Fill and line colors come from CSS. */
export function LidTop({ kind }: { kind: LidKind }) {
  const flat = kind === "flat" || kind === "nohole";
  const dome = kind === "dome" || kind === "domeclosed";
  return (
    <g className="lid">
      <circle className="lid-body" r="50" />
      <circle className="lid-knurl" r="47.6" />
      <circle className="lid-line" r="45.2" />
      <circle className="lid-deep" r="43.4" />
      {flat && (
        <>
          <circle className="lid-line" r="34" />
          <circle className="lid-deep" r="32.6" />
          {[0, 90, 180, 270].map((a) => (
            <g key={a} transform={`rotate(${a + 45})`}>
              <rect className="lid-press" x="-5.5" y="-41.6" width="11" height="6" rx="3" />
            </g>
          ))}
          {kind === "flat" && (
            <>
              <circle className="lid-line" r="7.2" />
              <path className="lid-slot" d="M-5 0H5M0 -5V5" />
            </>
          )}
        </>
      )}
      {kind === "sipper" && (
        <>
          <path className="lid-line" d="M-25 -29 Q0 -44 25 -29 L17.5 -9 Q0 -16.5 -17.5 -9Z" />
          <path className="lid-hole" d="M-15.5 -29.5 Q0 -37 15.5 -29.5 L11.5 -19.5 Q0 -24.5 -11.5 -19.5Z" />
          <circle className="lid-line" r="34" pathLength="100" strokeDasharray="59 41" transform="rotate(-16)" />
          <path className="lid-line" d="M-9 8 Q0 3.5 9 8 L6.6 17 Q0 14 -6.6 17Z" />
          <circle className="lid-press" cy="-3" r="2" />
        </>
      )}
      {dome && (
        <>
          <circle className="lid-line" r="38" />
          <circle className="lid-line" r="27" />
          <circle className="lid-deep" r="25.6" />
          {kind === "dome" ? <circle className="lid-hole" r="9.5" /> : <circle className="lid-press" r="2.2" />}
          <path className="lid-shine" d="M-33 -12 A35 35 0 0 1 -12 -33" />
          <path className="lid-shine" d="M-20 -8.5 A21.6 21.6 0 0 1 -8.5 -20" />
        </>
      )}
      {kind === "hot" && (
        <>
          <circle className="lid-line" r="37.5" />
          <circle className="lid-line" r="29" />
          <circle className="lid-deep" r="27.6" />
          <ellipse className="lid-hole" cy="-33.2" rx="6" ry="2" />
          <circle className="lid-hole" cx="0" cy="10" r="1.1" />
          <path className="lid-shine" d="M-27.6 -19 A33.4 33.4 0 0 0 -31.8 -10" />
        </>
      )}
    </g>
  );
}

/** One cup from the side. The rim runs from 0,0 to mm,0 and the cup hangs down from it. */
export function CupSide({ kind, mm, height, base }: { kind: CupKind; mm: number; height: number; base: number }) {
  const h = height;
  const inset = 2.6;
  const run = (mm - base) / 2;
  const x = (y: number) => inset + ((y - 3) / (h - 3)) * (run - inset);
  const mirror = (pts: [number, number][]) =>
    [...pts, ...pts.map(([px, py]) => [mm - px, py] as [number, number]).reverse()].map(([px, py]) => `${px.toFixed(2)} ${py.toFixed(2)}`).join("L");
  if (kind === "clear") {
    const s = 15;
    const lip = x(s);
    const body: [number, number][] = [
      [inset, 3],
      [lip - 0.4, s],
      [lip + 0.9, s + 1.6],
      [run, h - 6],
      [run + 1.4, h - 4.6],
      [run + 1.4, h],
    ];
    return (
      <>
        <path className="cup-body" d={`M${mirror(body)}Z`} />
        <path className="cup-line" d={`M${lip - 0.4} ${s}H${mm - lip + 0.4}M${lip + 0.9} ${s + 1.6}H${mm - lip - 0.9}M${run} ${h - 6}H${mm - run}`} />
        <rect className="cup-rim" x="0" y="0.3" width={mm} height="3" rx="1.5" />
      </>
    );
  }
  const foot = kind === "paper" ? 5 : 2.4;
  return (
    <>
      <path className="cup-body" d={`M${mirror([[inset, 3], [run, h]])}Z`} />
      <path className="cup-line" d={`M${x(h - foot)} ${h - foot}H${mm - x(h - foot)}`} />
      {kind === "paper" && <path className="cup-seam" d={`M${mm * 0.7} 3.6L${mm * 0.7 - run * 0.45} ${h - foot}`} />}
      <rect className="cup-rim" x="0" y="0.3" width={mm} height="3.4" rx="1.7" />
    </>
  );
}

/** Every cup listed at one rim, hung from the same line. */
export function CupStack({ rim, chosen, onChoose }: { rim: Rim; chosen: number | null; onChoose: (index: number) => void }) {
  const shapes = rim.cups.map((cup: Cup, index) => ({ cup, index, ...cupShape(rim.kind, rim.mm, cup.oz) }));
  const tallest = Math.max(...shapes.map((s) => s.height));
  const drawn = [...shapes].sort((a, b) => b.height - a.height);
  return (
    <svg
      className="stack"
      viewBox={`-7 0 ${rim.mm + 14} ${tallest + 3}`}
      style={{ width: `calc(var(--mm) * ${rim.mm + 14})`, height: `calc(var(--mm) * ${tallest + 3})` }}
      data-kind={rim.kind}
      data-tall={tallest > 130 ? "" : undefined}
      role="img"
      aria-label={`${rim.cups.map((c) => c.size).join(", ")} drawn from the side at the same ${rim.mm} millimeter rim`}
    >
      {drawn.map(({ cup, index, base, height }) => (
        <g key={cup.size} className="cup" data-dim={chosen !== null && chosen !== index ? "" : undefined} data-on={chosen === index ? "" : undefined} onClick={() => onChoose(index)}>
          <CupSide kind={rim.kind} mm={rim.mm} height={height} base={base} />
        </g>
      ))}
      {shapes.map(({ cup, index, base, height }) => (
        <g key={cup.size} className="cup-mark" data-on={chosen === index ? "" : undefined} data-dim={chosen !== null && chosen !== index ? "" : undefined} onClick={() => onChoose(index)}>
          <path d={`M${(rim.mm + base) / 2 + 1} ${height}H${rim.mm - 8.2}`} />
          <text x={rim.mm - 7} y={height + 1.9}>
            {cup.size}
          </text>
          {/* A clear cup's size stands in its base, on a patch of its own, so no other cup's line runs through it. */}
          <g className="cup-in" transform={`translate(${rim.mm / 2} ${height - (rim.kind === "paper" ? 6.6 : rim.kind === "clear" ? 5.4 : 4)})`}>
            {rim.kind === "clear" && <rect style={{ ["--long" as string]: cup.size.length }} />}
            <text textAnchor="middle" dy={rim.kind === "clear" ? "0.35em" : undefined}>
              {cup.size}
            </text>
          </g>
        </g>
      ))}
    </svg>
  );
}

/** The same cups small, without marks, for the chart. */
export function CupFamily({ rim }: { rim: Rim }) {
  const shapes = rim.cups.map((cup) => cupShape(rim.kind, rim.mm, cup.oz)).sort((a, b) => b.height - a.height);
  const tall = shapes[0]?.height ?? 0;
  return (
    <svg className="family" data-kind={rim.kind} viewBox={`-1 -0.5 ${rim.mm + 2} ${tall + 1.5}`} style={{ width: `calc(var(--dial) * ${(rim.mm + 2) / 109})` }} aria-hidden="true">
      {shapes.map((s) => (
        <g key={s.height}>
          <CupSide kind={rim.kind} mm={rim.mm} height={s.height} base={s.base} />
        </g>
      ))}
    </svg>
  );
}

/** A ruler's marks in millimeters, and in eighths of an inch along the bottom where there's room for both. */
const TICKS = Array.from({ length: 701 }, (_, i) => `M${i} 0V${i % 10 === 0 ? 5.4 : i % 5 === 0 ? 3.8 : 2.4}`).join("");
const INCHES = Array.from({ length: 221 }, (_, i) => `M${(i * 25.4) / 8} 14V${i % 8 === 0 ? 10.2 : i % 4 === 0 ? 11.4 : 12.4}`).join("");
/** The phone's ruler is half again as tall, with every other ten marked, so a thumb can hold it. */
const TICKS_TALL = Array.from({ length: 401 }, (_, i) => `M${i} 0V${i % 10 === 0 ? 7.4 : i % 5 === 0 ? 5 : 3.2}`).join("");
const TENS = Array.from({ length: 70 }, (_, i) => (i + 1) * 10);
/** How far the slide reaches left of the jaw's edge and right of it, in millimeters. */
export const SLIDE = { tall: [43, 14], flat: [32, 11] } as const;

/** The ruler and the slide on it. The slide is a layer of its own, moved by `useCaliper`. */
export function Beam({ parts, hold }: { parts: CaliperParts; hold: object }) {
  return (
    <div ref={parts.beam} className="beam-in" aria-hidden="true" {...hold}>
      <svg className="beam-scale" data-tall="" viewBox="-7 0 707 21">
        <path className="beam-tick" d={TICKS_TALL} />
        {TENS.filter((n) => n % 20 === 0).map((n) => (
          <text key={n} data-n={n} x={n} y="15.6" textAnchor="middle" className="beam-number">
            {n}
          </text>
        ))}
        {RIMS.map((r) => (
          <path key={r.mm} className="beam-stop" d={`M${r.mm} 0V9`} />
        ))}
      </svg>
      <svg className="beam-scale" viewBox="-7 0 707 14">
        <path className="beam-tick" d={TICKS} />
        <path className="beam-tick" d={INCHES} />
        {TENS.map((n) => (
          <text key={n} data-n={n} x={n} y="9.3" textAnchor="middle" className="beam-number">
            {n}
          </text>
        ))}
        {RIMS.map((r) => (
          <path key={r.mm} className="beam-stop" d={`M${r.mm} 0V6.4`} />
        ))}
      </svg>
      <div ref={parts.slide} className="slide">
        <span className="slide-body">
          <b ref={parts.read} />
          <i />
        </span>
      </div>
    </div>
  );
}

/** The lid between the jaws. `unsure` is a lid the list doesn't confirm for this cup: it's drawn as an outline, not a solid fit. */
export function LidInJaws({ rim, kind, unsure, parts, hold }: { rim: Rim; kind: LidKind; unsure: boolean; parts: CaliperParts; hold: object }) {
  const noRim = rim.lids.every((lid) => lid.noRim);
  return (
    <div
      ref={parts.plan}
      className="plan"
      role="img"
      aria-label={noRim ? `Outline of the lid listed for the ${rim.cups[0]?.size} cup, rim not listed, in a caliper set to the cup's ${rim.mm} millimeter rim` : `${unsure ? "Outline of a lid to ask about" : "A lid"} at ${rim.mm} millimeters, between the jaws of a caliper`}
      {...hold}
    >
      <div ref={parts.lid} className="held" data-unsure={unsure ? "" : undefined}>
        <svg viewBox="-50 -50 100 100" aria-hidden="true">
          <LidTop kind={kind} />
        </svg>
      </div>
      <svg className="jaw-fixed" viewBox="-7 -76 7 76" aria-hidden="true">
        <path className="jaw" d="M0 0V-76H-1.6Q-7 -66 -7 -50V0Z" />
        <path className="jaw-edge" d="M-0.35 0V-76M-4.4 0V-53" />
      </svg>
      <div ref={parts.jaw} className="jaw-moves">
        <svg viewBox="0 -76 7 76" aria-hidden="true">
          <path className="jaw" d="M0 0V-76H1.6Q7 -66 7 -50V0Z" />
          <path className="jaw-edge" d="M0.35 0V-76" />
          <path className="jaw-grip" d="M2.4 -44H5.6M2.4 -39.5H5.6M2.4 -35H5.6M2.4 -30.5H5.6M2.4 -26H5.6" />
        </svg>
      </div>
    </div>
  );
}
