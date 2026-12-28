import { useId, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
import { cupShape, RIMS, type Cup, type CupKind, type LidKind, type Rim } from "./fit";
import { useSlide } from "./useSlide";

/** A lid from above, drawn at a radius of 50 around 0,0. Fill and line colors come from CSS. */
export function LidTop({ kind, label, code }: { kind: LidKind; label?: string; code?: string }) {
  const id = useId();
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
          {/* Clear of the size written around the crown. */}
          <path className="lid-shine" transform={label ? "rotate(-48)" : undefined} d="M-20 -8.5 A21.6 21.6 0 0 1 -8.5 -20" />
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
      {label && (
        <>
          <path id={`${id}t`} d="M-20.5 0 A20.5 20.5 0 0 1 20.5 0" fill="none" />
          <path id={`${id}b`} d="M-24.6 0 A24.6 24.6 0 0 0 24.6 0" fill="none" />
          {kind !== "sipper" && label !== " " && (
            <text className="lid-text">
              <textPath href={`#${id}t`} startOffset="50%" textAnchor="middle">
                {label}
              </textPath>
            </text>
          )}
          {code && (
            <text className="lid-text lid-code">
              <textPath href={`#${id}b`} startOffset="50%" textAnchor="middle">
                {code}
              </textPath>
            </text>
          )}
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

const TICKS = Array.from({ length: 701 }, (_, i) => `M${i} 0V${i % 10 === 0 ? 5.4 : i % 5 === 0 ? 3.8 : 2.4}`).join("");
const INCHES = Array.from({ length: 221 }, (_, i) => `M${(i * 25.4) / 8} 14V${i % 8 === 0 ? 10.2 : i % 4 === 0 ? 11.4 : 12.4}`).join("");
/** The phone's ruler is half again as tall, with every other ten marked, so a thumb can hold it. */
const TICKS_TALL = Array.from({ length: 401 }, (_, i) => `M${i} 0V${i % 10 === 0 ? 7.4 : i % 5 === 0 ? 5 : 3.2}`).join("");
const TENS = Array.from({ length: 70 }, (_, i) => (i + 1) * 10);

export function Beam({ mm, live, onMove, onDrop, onCancel }: { mm: number; live: number | null; onMove: (mm: number) => void; onDrop: () => void; onCancel: () => void }) {
  const at = live ?? mm;
  const box = useRef<HTMLDivElement>(null);
  /** Where the screen cuts the ruler off, in millimeters. */
  const [cut, setCut] = useState(0);
  useLayoutEffect(() => {
    const el = box.current!;
    const measure = () => {
      const scale = [...el.children].map((svg) => svg.getBoundingClientRect()).find((r) => r.width > 0);
      if (scale) setCut(((document.documentElement.clientWidth - scale.left) / scale.width) * 707 - 7);
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  /** A number shows only whole: clear of the slide (from its left end to its right) and of the screen's edge. */
  const whole = (n: number, digit: number, left: number) => {
    const half = (String(n).length * digit) / 2 + 1.6;
    return n + half < cut && (n + half < at - left || n - half > at + (digit > 3 ? 13 : 10));
  };
  /** The red marks for the other rims, but none under the slide, where only their tops would show. */
  const stops = (left: number, right: number) => RIMS.filter((r) => r.mm < at - left - 1 || r.mm > at + right + 1);
  function read(e: PointerEvent) {
    const scale = [...box.current!.children].map((svg) => svg.getBoundingClientRect()).find((r) => r.width > 0)!;
    return ((e.clientX - scale.left) / scale.width) * 707 - 7;
  }
  const onSlide = useRef(false);
  // The slide keeps its place under the pointer. A tap on the ruler itself goes to the nearest rim.
  const { take, handlers } = useSlide({
    read,
    onMove,
    onDrop,
    onCancel,
    onTap: (to) => {
      if (onSlide.current || to > 118) return;
      onMove(to);
      onDrop();
    },
  });
  const hold = {
    ...handlers,
    onPointerDown: (e: PointerEvent) => {
      onSlide.current = (e.target as Element).closest(".slide") !== null;
      const to = read(e);
      if (onSlide.current || to <= 118) take(e, at);
    },
  };
  const reading = `${Math.round(at)} mm`;
  return (
    <div ref={box} className="beam-box">
      <svg className="beam-scale" data-tall="" viewBox="-7 0 707 21" aria-hidden="true" {...hold}>
        <path className="beam-tick" d={TICKS_TALL} />
        {TENS.filter((n) => n % 20 === 0 && whole(n, 4.1, 42)).map((n) => (
          <text key={n} x={n} y="15.6" textAnchor="middle" className="beam-number">
            {n}
          </text>
        ))}
        {stops(42, 13).map((r) => (
          <path key={r.mm} className="beam-stop" d={`M${r.mm} 0V9`} />
        ))}
        <g className="slide" style={{ transform: `translateX(${at}px)` }}>
          <rect className="slide-body" x="-42" y="2" width="55" height="17" rx="2.2" />
          <rect className="slide-pad" x="0" y="3.8" width="11.2" height="13.4" rx="1.4" />
          <path className="slide-grip" d="M3.2 6.6V14.4M5.6 6.6V14.4M8 6.6V14.4" />
          <text className="slide-read" x="-2.4" y="13.7" textAnchor="end">
            {reading}
          </text>
        </g>
      </svg>
      <svg className="beam-scale" viewBox="-7 0 707 14" aria-hidden="true" {...hold}>
        <path className="beam-tick" d={TICKS} />
        <path className="beam-tick" d={INCHES} />
        {TENS.filter((n) => whole(n, 2.3, 31)).map((n) => (
          <text key={n} x={n} y="9.3" textAnchor="middle" className="beam-number">
            {n}
          </text>
        ))}
        {stops(31, 10).map((r) => (
          <path key={r.mm} className="beam-stop" d={`M${r.mm} 0l-1.3 -0.2h2.6zM${r.mm} 0V6.4`} />
        ))}
        <g className="slide" style={{ transform: `translateX(${at}px)` }}>
          <rect className="slide-body" x="-31" y="1.4" width="41" height="11.2" rx="1.6" />
          <rect className="slide-pad" x="0" y="2.7" width="8.6" height="8.6" rx="1" />
          <path className="slide-grip" d="M2.4 4.6V9.4M4.3 4.6V9.4M6.2 4.6V9.4" />
          <text className="slide-read" x="-2" y="9.4" textAnchor="end">
            {reading}
          </text>
        </g>
      </svg>
    </div>
  );
}

const LARGEST = Math.max(...RIMS.map((r) => r.mm));
/**
 * The lid held between the jaws, with the other published rims as hairlines from the same corner.
 * `unsure` is a lid the list doesn't confirm for this cup: it's drawn as an outline, not a solid fit.
 */
export function LidInJaws({ rim, kind, code, stamp, unsure, live, onMove, onDrop, onCancel }: { rim: Rim; kind: LidKind; code: string; stamp: boolean; unsure: boolean; live: number | null; onMove: (mm: number) => void; onDrop: () => void; onCancel: () => void }) {
  const plan = useRef<SVGSVGElement>(null);
  function read(e: PointerEvent) {
    const box = plan.current!.getBoundingClientRect();
    return ((e.clientX - box.left) / box.width) * 121 - 7;
  }
  const { take, handlers } = useSlide({ read, onMove, onDrop, onCancel });
  const cut = useId();
  return (
    <svg ref={plan} className="plan" viewBox="-7 -108 121 108" role="img" aria-label={stamp ? `${unsure ? "Outline of a lid to ask about" : "A lid"} at ${rim.mm} millimeters, between the jaws of a caliper` : `Outline of the lid listed for the ${rim.cups[0]?.size} cup, rim not listed, in a caliper set to the cup's ${rim.mm} millimeter rim`}>
      {/* The larger rims stop at the tip of the moving jaw, so no line crosses the steel. */}
      <clipPath id={cut}>
        <path d={`M0 -108H121V-78H${rim.mm / 2}V0H0Z`} />
      </clipPath>
      <g clipPath={`url(#${cut})`}>
        {RIMS.filter((r) => r.mm > rim.mm).map((r) => (
          <circle key={r.mm} className="ring" cx={r.mm / 2} cy={-r.mm / 2} r={r.mm / 2} />
        ))}
      </g>
      {/* The outer line is the largest rim there is. */}
      {rim.mm < LARGEST && (
        <text className="ring-size" x={LARGEST * 0.87} y={-LARGEST * 0.9}>
          {LARGEST}
        </text>
      )}
      <g className="held" data-unsure={unsure ? "" : undefined} style={{ transform: `scale(${rim.mm / 100})` }}>
        <g transform="translate(50 -50)">
          <LidTop kind={kind} label={stamp ? `${rim.mm} mm` : "rim not listed"} code={code} />
        </g>
      </g>
      <path className="jaw" d="M0 0V-76H-1.6Q-7 -66 -7 -50V0Z" />
      <path className="jaw-edge" d="M-0.7 0V-76M-4.4 0V-53" />
      <g className="slide jaw-hold" style={{ transform: `translateX(${live ?? rim.mm}px)` }} onPointerDown={(e) => take(e, live ?? rim.mm)} {...handlers}>
        <rect className="jaw-hit" x="-9" y="-80" width="19.5" height="80" />
        <path className="jaw" d="M0 0V-76H1.6Q7 -66 7 -50V0Z" />
        <path className="jaw-edge" d="M0.7 0V-76" />
        <path className="jaw-grip" d="M2.6 -40H5.6M2.6 -36H5.6M2.6 -32H5.6M2.6 -28H5.6M2.6 -24H5.6" />
      </g>
    </svg>
  );
}
