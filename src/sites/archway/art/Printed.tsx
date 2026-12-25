import { useId } from "react";
import { CREAM, ESPRESSO } from "../data";

/** Break a café's name into the lines that let it print largest. */
function fit(name: string, width: number, max: number): { rows: string[]; size: number } {
  const words = name.trim().split(/\s+/).filter(Boolean);
  let best = { rows: words, size: 0 };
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

function Tumbler({ name }: Named) {
  return (
    <g>
      <path d="M610 34L596 300" stroke={CREAM} strokeWidth={20} strokeLinecap="round" />
      <path d="M606 34L592 300" stroke="#A3173A" strokeWidth={5} strokeLinecap="round" opacity={0.85} />
      <path d="M506 172H726L700 546Q699 562 682 562H550Q533 562 532 546Z" fill="#fff" opacity={0.5} />
      <path d="M514 226H718L697 544Q696 556 682 556H550Q537 556 536 544Z" fill="#D07A24" />
      <path d="M514 226C550 246 580 236 616 246C652 254 690 236 718 226L716 262C680 284 650 262 616 276C580 288 546 262 517 270Z" fill="#8F4A10" />
      <g fill="#fff" stroke="#fff" strokeLinejoin="round" strokeWidth={5}>
        <path d="M556 246L588 236L612 252L580 264Z" opacity={0.6} />
        <path d="M556 252L578 268L578 300L556 284Z" opacity={0.28} />
        <path d="M584 268L612 257L612 288L584 300Z" opacity={0.16} />
        <path d="M640 250L668 244L690 258L662 268Z" opacity={0.6} />
        <path d="M640 256L660 272L660 300L640 284Z" opacity={0.28} />
        <path d="M666 273L690 263L690 290L666 300Z" opacity={0.16} />
      </g>
      <path d="M528 190L550 548" stroke="#fff" strokeWidth={10} opacity={0.5} strokeLinecap="round" />
      <path d="M694 190H726L700 546Q699 562 682 562H664Z" fill={ESPRESSO} opacity={0.14} />
      <path d="M494 150Q494 142 502 142H730Q738 142 738 150V172Q738 180 730 180H502Q494 180 494 172Z" fill="#fff" />
      <path d="M494 164H738V172Q738 180 730 180H502Q494 180 494 172Z" fill="#CBBF9E" />
      <Printed name={name} cx={614} cy={404} width={140} bend={5} max={50} fill={CREAM} />
    </g>
  );
}

function PaperCup({ name }: Named) {
  return (
    <g>
      <path d="M150 116H470L432 548Q430 566 412 566H208Q190 566 188 548Z" fill={CREAM} />
      <path d="M398 116H470L432 548Q430 566 412 566H366Z" fill={ESPRESSO} opacity={0.1} />
      <path d="M166 116H190L222 566H208Q190 566 188 548Z" fill="#fff" opacity={0.85} />
      <path d="M158 206C250 226 372 226 462 206L441 446C368 464 252 464 179 446Z" fill="#8C6829" />
      <path d="M392 217C420 214 444 210 462 206L441 446C420 451 396 455 370 457Z" fill={ESPRESSO} opacity={0.18} />
      <path d="M176 210L200 214L218 454L196 450Z" fill="#fff" opacity={0.2} />
      <path d="M158 206C250 226 372 226 462 206L461 216C372 236 250 236 159 216Z" fill="#D0A860" />
      <path d="M138 84Q138 74 148 74H472Q482 74 482 84V110Q482 122 470 122H150Q138 122 138 110Z" fill={ESPRESSO} />
      <path d="M160 74L170 42Q172 34 182 34H438Q448 34 450 42L460 74Z" fill="#4A2A18" />
      <path d="M160 74L170 42Q172 34 182 34H214L204 74ZM138 84Q138 74 148 74H190V122H150Q138 122 138 110Z" fill="#fff" opacity={0.14} />
      <ellipse cx={384} cy={48} rx={18} ry={5} fill="#160A04" />
      <Printed name={name} cx={310} cy={336} width={216} bend={11} max={74} fill={CREAM} />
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

function Jacket({ name }: Named) {
  return (
    <g>
      <path d="M158 206C250 184 372 184 462 206L441 446C368 428 252 428 179 446Z" fill="#6B4E1C" />
      <path d="M158 206C250 226 372 226 462 206L441 446C368 464 252 464 179 446Z" fill="#8C6829" />
      <path d="M392 217C420 214 444 210 462 206L441 446C420 451 396 455 370 457Z" fill={ESPRESSO} opacity={0.18} />
      <path d="M176 210L200 214L218 454L196 450Z" fill="#fff" opacity={0.2} />
      <Printed name={name} cx={310} cy={336} width={216} bend={11} max={74} fill={CREAM} />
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

/** Paper cup in a java jacket, clear tumbler and napkin, all carrying one name. */
export function PrintedSet({ name }: Named) {
  return (
    <svg viewBox="60 0 920 600" role="img" aria-label={`Drawing of a paper cup, a tumbler and a napkin printed with “${name}”`} className="tbs-printed">
      <ellipse cx={510} cy={566} rx={430} ry={24} fill={ESPRESSO} opacity={0.16} />
      <Tumbler name={name} />
      <PaperCup name={name} />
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
  jackets: { Art: Jacket, box: "120 -64 380 528" },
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
