import { useId } from "react";
import { CREAM, ESPRESSO } from "../data";

interface Fit {
  rows: string[];
  size: number;
}

/** A word cut into even pieces of at most `most` letters, hyphenated. */
function chop(word: string, most: number): string[] {
  const n = Math.ceil(word.length / most);
  const each = Math.ceil(word.length / n);
  return Array.from({ length: n }, (_, i) => word.slice(i * each, (i + 1) * each) + (i < n - 1 ? "-" : ""));
}

/** Break a café's name into the lines that let it print largest, and break a word before it gets too small to read. */
function fit(name: string, width: number, max: number): Fit {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const whole = lay(words, width, max);
  if (whole.size >= max * 0.45) return whole;
  return [12, 10, 9, 8, 7]
    .map((most) => lay(words.flatMap((word) => chop(word, most)), width, max))
    .reduce((best, next) => (next.size > best.size ? next : best), whole);
}

function lay(words: string[], width: number, max: number): Fit {
  let best: Fit = { rows: words, size: 0 };
  for (const limit of new Set(words.flatMap((_, i) => words.slice(i).map((__, j) => words.slice(i, i + j + 1).join(" ").length)))) {
    const rows: string[] = [];
    for (const word of words) {
      const last = rows.at(-1);
      if (last !== undefined && `${last} ${word}`.length <= limit) rows[rows.length - 1] = `${last} ${word}`;
      else rows.push(word);
    }
    const longest = Math.max(...rows.map((row) => row.length));
    const size = Math.min(max, (width / longest) * 1.62, (max * 2.5) / rows.length);
    if (size > best.size) best = { rows, size };
  }
  return best;
}

/** Lettering that follows a curved surface and always fits it. */
function Printed({ name, cx, cy, width, bend, max, fill }: { name: string; cx: number; cy: number; width: number; bend: number; max: number; fill: string }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const { rows, size } = fit(name, width, max);
  const lead = size * 1.02;
  const start = cy - ((rows.length - 1) * lead) / 2 + size * 0.32;
  return (
    <g className="tbs-letter" fill={fill} fontSize={size} textAnchor="middle">
      {rows.map((row, i) => {
        const y = start + i * lead;
        const arc = `${id}-${i}`;
        const reach = width * 0.75;
        return (
          <g key={arc}>
            <path id={arc} d={`M${cx - reach} ${y - bend}Q${cx} ${y + bend} ${cx + reach} ${y - bend}`} fill="none" />
            <text>
              <textPath href={`#${arc}`} startOffset="50%">
                {row}
              </textPath>
            </text>
          </g>
        );
      })}
    </g>
  );
}

interface Named {
  name: string;
}

/** Insulated tumbler: painted steel, a bare rim and foot, a clear lid with a slide. */
function Tumbler({ name }: Named) {
  return (
    <g>
      <path d="M512 96Q513 84 526 84H702Q715 84 716 96L720 124H508Z" fill="#fff" opacity={0.62} />
      <path d="M512 96Q513 84 526 84H702Q715 84 716 96" fill="none" stroke="#fff" strokeWidth={4} />
      <path d="M578 72H650Q656 72 656 78V88H572V78Q572 72 578 72Z" fill={ESPRESSO} />
      <path d="M580 76H604V84H580Z" fill="#fff" opacity={0.3} />
      <path d="M502 122H726V146H504Z" fill="#CFCBC0" />
      <path d="M502 122H726V129H502Z" fill="#fff" opacity={0.8} />
      <path d="M690 122H726V146H690Z" fill={ESPRESSO} opacity={0.2} />
      <path d="M504 144H724C722 250 712 330 700 420L690 530H538L528 420C516 330 506 250 504 144Z" fill="#A3173A" />
      <path d="M664 144H724C722 250 712 330 700 420L690 530H646C658 400 666 270 664 144Z" fill={ESPRESSO} opacity={0.26} />
      <path d="M522 160H540C542 260 550 340 558 420L566 514H554L544 420C532 340 524 260 522 160Z" fill="#fff" opacity={0.4} />
      <path d="M538 528H690L688 556Q687 564 678 564H550Q541 564 540 556Z" fill="#CFCBC0" />
      <path d="M538 528H690V534H538Z" fill="#fff" opacity={0.7} />
      <path d="M650 528H690L688 556Q687 564 678 564H646Z" fill={ESPRESSO} opacity={0.2} />
      <Printed name={name} cx={612} cy={320} width={148} bend={5} max={54} fill={CREAM} />
    </g>
  );
}

function Cup() {
  return (
    <>
      <path d="M150 116H470L432 548Q430 566 412 566H208Q190 566 188 548Z" fill={CREAM} />
      <path d="M398 116H470L432 548Q430 566 412 566H366Z" fill={ESPRESSO} opacity={0.1} />
      <path d="M166 116H190L222 566H208Q190 566 188 548Z" fill="#fff" opacity={0.85} />
    </>
  );
}

function CupLid() {
  return (
    <>
      <path d="M138 84Q138 74 148 74H472Q482 74 482 84V110Q482 122 470 122H150Q138 122 138 110Z" fill={ESPRESSO} />
      <path d="M160 74L170 42Q172 34 182 34H438Q448 34 450 42L460 74Z" fill="#4A2A18" />
      <path d="M160 74L170 42Q172 34 182 34H214L204 74ZM138 84Q138 74 148 74H190V122H150Q138 122 138 110Z" fill="#fff" opacity={0.14} />
      <ellipse cx={384} cy={48} rx={18} ry={5} fill="#160A04" />
    </>
  );
}

/** Disposable cup: bare paper, printed straight onto the side. */
function PaperCup({ name }: Named) {
  return (
    <g>
      <Cup />
      <path d="M187 540C250 556 372 556 433 540L432 548Q430 566 412 566H208Q190 566 188 548Z" fill="#A3173A" />
      <CupLid />
      <Printed name={name} cx={310} cy={322} width={222} bend={11} max={78} fill="#A3173A" />
    </g>
  );
}

const RIDGES = Array.from({ length: 21 }, (_, i) => i / 20);

/** The corrugated sleeve that goes around a paper cup. */
function Sleeve({ name }: Named) {
  return (
    <g>
      <path d="M158 206C250 226 372 226 462 206L441 446C368 464 252 464 179 446Z" fill="#A97C3A" />
      <g stroke={ESPRESSO} strokeWidth={3} opacity={0.13}>
        {RIDGES.map((t) => {
          const dip = 60 * t * (1 - t);
          return <path key={t} d={`M${158 + 304 * t} ${206 + dip}L${179 + 262 * t} ${446 + dip}`} />;
        })}
      </g>
      <path d="M392 217C420 214 444 210 462 206L441 446C420 451 396 455 370 457Z" fill={ESPRESSO} opacity={0.18} />
      <path d="M158 206C250 226 372 226 462 206L461 216C372 236 250 236 159 216Z" fill="#D0A860" />
      <Printed name={name} cx={310} cy={336} width={216} bend={11} max={74} fill={ESPRESSO} />
    </g>
  );
}

/** Java jacket on its own: an open ring, with the cup it fits only sketched in. */
function Jacket({ name }: Named) {
  return (
    <g>
      <path d="M150 116H470L432 548Q430 566 412 566H208Q190 566 188 548Z" fill="#fff" opacity={0.28} />
      <path d="M150 116H470L432 548Q430 566 412 566H208Q190 566 188 548Z" fill="none" stroke={ESPRESSO} strokeWidth={4} strokeDasharray="3 11" strokeLinecap="round" opacity={0.6} />
      <path d="M158 206C250 186 372 186 462 206C372 226 250 226 158 206Z" fill="#6B4E1C" />
      <Sleeve name={name} />
    </g>
  );
}

function Napkin({ name }: Named) {
  return (
    <g>
      <path d="M7 -9L217 -3L212 150H0Z" fill="#E4DCC6" />
      <path d="M0 0H210V150H0Z" fill="#fff" />
      <path d="M0 0H210V150H0Z" fill="none" stroke={ESPRESSO} strokeWidth={1.5} opacity={0.18} />
      <path d="M0 0H105V150H0Z" fill={ESPRESSO} opacity={0.04} />
      <path d="M10 10H200V140H10Z" fill="none" stroke={ESPRESSO} strokeWidth={2} strokeDasharray="2 5" opacity={0.35} />
      <Printed name={name} cx={105} cy={75} width={140} bend={0} max={40} fill="#A3173A" />
    </g>
  );
}

function Bag({ name }: Named) {
  return (
    <g>
      <path d="M20 60H230L262 40V372L230 396H20Z" fill="#A9844A" />
      <path d="M230 60L262 40V372L230 396Z" fill={ESPRESSO} opacity={0.22} />
      <path d="M20 60H230V396H20Z" fill="#CDA768" />
      <path d="M20 60H42V396H20Z" fill="#fff" opacity={0.22} />
      <path d="M20 60L31 48L42 60L53 48L64 60L75 48L86 60L97 48L108 60L119 48L130 60L141 48L152 60L163 48L174 60L185 48L196 60L207 48L218 60L230 48V66H20Z" fill="#CDA768" />
      <path d="M84 84C84 -4 166 -4 166 84" fill="none" stroke="#8C6829" strokeWidth={9} strokeLinecap="round" />
      <path d="M72 80H178V96H72Z" fill="#B78F4F" />
      <Printed name={name} cx={125} cy={232} width={168} bend={0} max={58} fill={ESPRESSO} />
    </g>
  );
}

/** Paper cup in a java jacket, steel tumbler and napkin, all carrying one name. */
export function PrintedSet({ name }: Named) {
  return (
    <svg viewBox="60 0 920 600" role="img" aria-label={`Drawing of a paper cup in a java jacket, a tumbler and a napkin printed with “${name}”`} className="tbs-printed">
      <ellipse cx={510} cy={566} rx={430} ry={24} fill={ESPRESSO} opacity={0.16} />
      <Tumbler name={name} />
      <Cup />
      <CupLid />
      <Sleeve name={name} />
      <g transform="translate(752 424) rotate(-7)">
        <Napkin name={name} />
      </g>
    </svg>
  );
}

const ITEMS = {
  cups: { Art: PaperCup, box: "128 62 364 506" },
  tumblers: { Art: Tumbler, box: "434 62 364 502" },
  napkins: { Art: Napkin, box: "-28 -212 266 369" },
  jackets: { Art: Jacket, box: "128 62 364 506" },
  packaging: { Art: Bag, box: "-14 -9 292 405" },
} as const;

export type PrintedItem = keyof typeof ITEMS;

export function PrintedOne({ item, name }: Named & { item: PrintedItem }) {
  const { Art, box } = ITEMS[item];
  return (
    <svg viewBox={box} preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      <Art name={name} />
    </svg>
  );
}
