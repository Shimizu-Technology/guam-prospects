import { memo } from "react";
import { GOODS, HOLDS, holdOf } from "../data";
import { GoodShapes } from ".";
import { BLUE, BLUSH, DEEP, ICE, INK, MID, RED, WHITE, dice, flecks, many, swell } from "./ink";
import { BLUES, FINE, Fill, HALF, HEAVY, Line, PALE, Shape } from "./Marks";

/** The whole drawing, in its own units: 440 from tank top to deckhead. */
export const SHIP = { left: -50, width: 4670, top: -66, height: 588 } as const;
const COLD = "#0e2f58";
const COLDER = "#17406f";

const r1 = (v: number) => Math.round(v * 10) / 10;

/** The empty hold: back wall, side walls, deckhead and floor, drawn in one-point perspective. */
function Room({ x, w, back, side, sideHatch, ceiling, floor, line, planks = 18 }: { x: number; w: number; back: string; side: string; sideHatch: string; ceiling: string; floor: string; line: string; planks?: number }) {
  const l = x + 56;
  const r = x + w - 56;
  const right = `M${x + w} 0L${r} 38V350L${x + w} 440Z`;
  const left = `M${x} 0L${l} 38V350L${x} 440Z`;
  return (
    <>
      <path d={`M${l} 38H${r}V350H${l}Z`} fill={back} />
      <path d={`M${x} 0H${x + w}L${r} 38H${l}Z`} fill={ceiling} />
      <path d={`M${x} 440H${x + w}L${r} 350H${l}Z`} fill={floor} />
      <path d={left + right} fill={side} />
      <path d={left + right} fill={sideHatch} />
      <Line d={many(planks, (t) => `M${r1(x + w * t)} 440L${r1(l + (r - l) * t)} 350`)} s={line} w={1.3} />
      <Line d={many(planks, (t) => `M${r1(x + w * t)} 0L${r1(l + (r - l) * t)} 38`)} s={line} w={2} />
      <Line d={`M${l} 38V350M${r} 38V350M${l} 350H${r}M${l} 38H${r}M${x} 0L${l} 38M${x + w} 0L${r} 38M${x} 440L${l} 350M${x + w} 440L${r} 350`} s={line} w={2} />
      <Fill d={`M${x + 34} 396H${x + w - 34}L${x + w} 409H${x}Z`} f={HALF} o={0.3} />
      <Shape d={`M${x} 409H${x + w}V440H${x}Z`} w={2.6} />
    </>
  );
}

function Shelf({ x, y, w }: { x: number; y: number; w: number }) {
  return (
    <>
      <Line d={`M${x + 14} 36V${y}M${x + w - 14} 36V${y}M${x + w / 2} 36V${y}`} w={6} />
      <Line d={`M${x + 14} 36V${y}M${x + w - 14} 36V${y}M${x + w / 2} 36V${y}`} s={ICE} w={2} />
      <Shape d={`M${x} ${y}H${x + w}V${y + 31}H${x}Z`} f={WHITE} w={2.8} />
      <Fill d={`M${x} ${y + 31}H${x + w}L${x + w - 10} ${y + 43}H${x + 10}Z`} f={HEAVY} />
    </>
  );
}

function Frozen() {
  const { x, w } = holdOf("frozen");
  const roll = dice(41);
  const icicles = many(58, (t) => {
    const cx = x + 24 + t * (w - 48) + (roll() - 0.5) * 16;
    const h = 5 + roll() ** 2 * 44;
    const wide = 2.5 + h / 9;
    return `M${r1(cx - wide)} 29L${r1(cx)} ${r1(33 + h)}L${r1(cx + wide)} 29Z`;
  });
  const side = "M0 0C14 -4 22 6 22 24C30 50 36 70 34 100C36 130 26 160 14 164C0 160 -10 130 -8 100C-12 72 -8 48 0 24C-6 14 -6 4 0 0Z";
  return (
    <>
      <Room x={x} w={w} back={COLD} side={INK} sideHatch={PALE} ceiling={INK} floor={ICE} line={MID} planks={24} />
      {[96, 172, 262, 322, 470, 634, 690, 852, 1012, 1108].map((dx, i) => (
        <g key={dx} transform={`translate(${x + dx} ${54 + (i % 3) * 8}) scale(1.05 ${1.1 + (i % 2) * 0.1})`}>
          <path d={side} fill={COLDER} />
          <path d={many(6, (t) => swell(2, 44 + t * 86, 14, 40 + t * 88, 28, 48 + t * 82, 1.4))} fill={COLD} />
        </g>
      ))}
      <Fill d={flecks(5, 90, x + w / 2, 230, w / 2 - 80, 120, 7, 1)} f={MID} o={0.55} />
      <Shape d={`M${x + 16} 9H${x + w - 16}V17H${x + 16}ZM${x + 22} 22H${x + w - 22}V30H${x + 22}Z`} f={ICE} w={2} />
      <Fill d={many(62, (t) => `M${r1(x + 18 + t * (w - 64))} 8q7 -7 14 0q7 -5 12 0v5h-26Z`)} f={WHITE} />
      <Fill d={icicles} f={WHITE} />
      <Shape d={`M${x + 24} 37H${x + 678}V44H${x + 24}Z`} f={WHITE} w={2.4} />
      <Shelf x={x + 700} y={150} w={510} />
      <Fill d={many(9, (t) => `M${r1(x + 706 + t * 440)} 151q8 -9 18 -2q9 -8 18 2Z`)} f={WHITE} />
      <Shape d={`M${x + 2} 408C${x + 4} 372 ${x + 18} 356 ${x + 34} 366C${x + 48} 366 ${x + 54} 388 ${x + 70} 392C${x + 80} 396 ${x + 88} 402 ${x + 92} 408Z`} f={WHITE} w={2} />
      <Shape d={`M${x + w - 2} 408C${x + w - 4} 366 ${x + w - 18} 352 ${x + w - 32} 362C${x + w - 46} 364 ${x + w - 50} 388 ${x + w - 62} 394C${x + w - 70} 398 ${x + w - 74} 402 ${x + w - 78} 408Z`} f={WHITE} w={2} />
      <Fill d={flecks(9, 60, x + w / 2, 378, w / 2 - 60, 24, 9, 1.1, 0)} f={MID} />
    </>
  );
}

function Fan({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={30} fill={INK} />
      <circle r={30} fill="none" stroke={WHITE} strokeWidth={2} />
      {[0, 72, 144, 216, 288].map((a) => (
        <path key={a} d="M0 0C4 -12 16 -24 24 -16C26 -8 12 -2 0 0Z" fill={MID} transform={`rotate(${a})`} />
      ))}
      <circle r={5.5} fill={WHITE} />
      <path d="M-30 0H30M0 -30V30M-21 -21L21 21M21 -21L-21 21" stroke={WHITE} strokeWidth={1} />
    </g>
  );
}

function Chilled() {
  const { x, w } = holdOf("chilled");
  const l = x + 56;
  const r = x + w - 56;
  return (
    <>
      <Room x={x} w={w} back={WHITE} side={ICE} sideHatch={BLUES} ceiling={ICE} floor="#b9d3e8" line={INK} planks={16} />
      <Line d={many(11, (t) => `M${l} ${r1(38 + 312 * t)}H${r}`) + many(29, (t) => `M${r1(l + (r - l) * t)} 38V350`)} s={ICE} w={2} />
      <Line d={many(5, (t) => `M${r1(x + 48 - 24 * t)} ${r1(355 + 44 * t)}H${r1(x + w - 48 + 24 * t)}`)} s={INK} w={1} o={0.5} />
      <Fill d={`M${l} 300H${r}V350H${l}Z`} f={PALE} />
      <Shape d={`M${x + 62} 22H${x + 262}V104H${x + 62}Z`} f={ICE} w={3} />
      <Fill d={`M${x + 62} 92H${x + 262}V104H${x + 62}Z`} f={HEAVY} />
      <Fan x={x + 112} y={62} />
      <Fan x={x + 212} y={62} />
      <Shelf x={x + 300} y={150} w={640} />
      {[556, 616, 676].map((dx) => (
        <g key={dx} transform={`translate(${x + dx} 0)`}>
          <Shape d="M0 88C0 78 12 76 13 66V58H35V66C36 76 48 78 48 88V149H0Z" f={ICE} w={2.2} />
          <Shape d="M8 52H40V60H8Z" f={WHITE} w={2.2} />
          <Fill d="M34 62C36 76 48 78 48 88V149H32Z" f={FINE} />
          <Line d="M0 92H48M0 134H48" w={1.4} />
        </g>
      ))}
      {[744, 838].map((dx, i) => (
        <g key={dx} transform={`translate(${x + dx} 0)`}>
          <Shape d="M0 66H84V149H0Z" f={i ? WHITE : ICE} w={2.4} />
          <Line d="M0 87H84M0 108H84M0 129H84M12 66V149M72 66V149" w={1.6} />
          <Fill d="M56 66H84V149H48Z" f={FINE} />
        </g>
      ))}
    </>
  );
}

function Dry() {
  const { x, w } = holdOf("dry");
  const l = x + 56;
  const r = x + w - 56;
  const sack = "M-3 -1C4 5 14 2 24 1C44 -2 62 -1 74 2C84 4 90 4 97 -1C94 8 95 14 95 23C95 32 94 38 97 47C90 42 82 44 72 45C52 47 34 47 22 45C12 43 4 42 -3 47C0 38 -1 32 -1 23C-1 14 0 8 -3 -1Z";
  const rows = [
    { y: 88, n: 10, off: 0 },
    { y: 134, n: 9, off: 48 },
    { y: 180, n: 10, off: 0 },
    { y: 226, n: 9, off: 48 },
    { y: 272, n: 10, off: 0 },
  ];
  return (
    <>
      <Room x={x} w={w} back={BLUSH} side={WHITE} sideHatch={HALF} ceiling={WHITE} floor={WHITE} line={INK} planks={15} />
      <Line d={many(4, (t) => `M${l} ${r1(46 + 30 * t)}H${r}`)} s={INK} w={1} />
      {rows.flatMap(({ y, n, off }) =>
        Array.from({ length: n }, (_, i) => (
          <g key={`${y}-${i}`} transform={`translate(${l + 4 + off + i * 97} ${y})`}>
            <path d={sack} fill={i % 3 === 1 ? ICE : WHITE} stroke={INK} strokeWidth={1.8} strokeLinejoin="round" />
            <path d="M58 1C70 0 80 0 88 3C95 14 95 32 88 42C78 46 60 46 44 45C62 38 68 18 58 1Z" fill={FINE} />
            <path d="M12 6C16 18 16 30 12 41M82 6C78 18 78 30 82 41" fill="none" stroke={BLUE} strokeWidth={1.6} strokeDasharray="4 3" />
            <path d="M34 16H60V31H34Z" fill={(i + y) % 4 === 0 ? RED : BLUE} />
          </g>
        )),
      )}
      <Fill d={`M${l} 316H${r}V350H${l}Z`} f={HEAVY} />
      <Fill d={many(40, (t, i) => swell(x + 30 + ((t * 7) % 1) * (w - 120), 360 + (i % 5) * 9, x + 60 + ((t * 7) % 1) * (w - 120), 358 + (i % 5) * 9, x + 110 + ((t * 7) % 1) * (w - 130), 361 + (i % 5) * 9, 0.9))} />
    </>
  );
}

function Paper() {
  const { x, w } = holdOf("paper");
  return (
    <>
      <Room x={x} w={w} back={BLUE} side={INK} sideHatch={PALE} ceiling={INK} floor={ICE} line={MID} planks={12} />
      <Line d={many(10, (t) => `M${r1(x + 80 + t * (w - 160))} 40V348`)} s="#1c69b3" w={4} />
      <Fill d={`M${x + 56} 300H${x + w - 56}V350H${x + 56}Z`} f={HALF} />
      <Fill d={`M${x + 60} 380H${x + 620}L${x + 636} 400H${x + 36}Z`} f={BLUES} />
    </>
  );
}

function Bulkhead({ x }: { x: number }) {
  return (
    <>
      <Shape d={`M${x} 0H${x + 36}V440H${x}Z`} w={4.5} />
      <Fill d={`M${x + 22} 2H${x + 34}V438H${x + 22}Z`} f={HALF} />
      <Line d={`M${x + 10} 4V436`} w={1.2} />
      <g fill={INK}>
        {Array.from({ length: 17 }, (_, i) => (
          <circle key={i} cx={x + 5.5} cy={18 + i * 25.4} r={1.8} />
        ))}
      </g>
      <Fill d={`M${x - 26} 0H${x}V34ZM${x + 62} 0H${x + 36}V34ZM${x - 26} 440H${x}V412ZM${x + 62} 440H${x + 36}V412Z`} />
    </>
  );
}

function Cowl({ x, flip }: { x: number; flip?: boolean }) {
  return (
    <g transform={`translate(${x} -18) scale(${flip ? -1 : 1} 1)`}>
      <Shape d="M-8 0V-24C-8 -40 4 -46 18 -44V-20C10 -21 8 -18 8 -12V0Z" f={WHITE} w={2.6} />
      <Shape d="M18 -47C26 -47 28 -17 18 -17C10 -17 10 -47 18 -47Z" f={RED} w={2.6} />
      <Line d="M-9 -5H9M-9 -10H9" w={1.2} />
    </g>
  );
}

function Deck() {
  return (
    <>
      <Line d={many(116, (t) => `M${r1(150 + t * 4420)} -18V-44`) + "M10 -44H4576M10 -31H4576"} w={1.3} />
      {HOLDS.map(({ id, x, w }) => (
        <g key={id}>
          <Shape d={`M${x + 130} -48H${x + w - 130}V-18H${x + 130}Z`} w={3} />
          <Line d={many(Math.round((w - 260) / 52), (t) => `M${r1(x + 142 + t * (w - 284))} -46V-20`)} w={2} />
          <Shape d={`M${x + 118} -60H${x + w - 118}L${x + w - 110} -47H${x + 110}Z`} f={RED} w={2.8} />
          <Line d={many(Math.round((w - 260) / 104), (t) => `M${r1(x + 150 + t * (w - 300))} -59V-48`)} s={DEEP} w={2} />
        </g>
      ))}
      {[1398, 2444, 3570, 4296].map((x) => (
        <g key={x}>
          <Cowl x={x - 40} flip />
          <Cowl x={x + 40} />
        </g>
      ))}
      <Fill d="M110 -18H4590V0H110Z" />
      <Line d="M150 -9H4560" s={WHITE} w={1.4} />
    </>
  );
}

function Bow() {
  const stem = "M-66 -46C-14 90 18 270 40 440";
  const marks = [
    [-3, 92, 24],
    [9, 142, 22],
    [19, 192, 20],
    [28, 242, 18],
    [37, 292, 16],
    [45, 342, 14],
    [52, 392, 12],
  ] as const;
  return (
    <>
      <Shape d={`${stem}L114 440V-18H20L4 -46Z`} w={0} s="none" />
      <Fill d="M74 0H114V440H92C90 280 84 120 74 0Z" f={FINE} o={0.8} />
      <Line d="M-46 18H114M-20 118H114M2 218H114M20 318H114M34 412H114" w={1.2} />
      <Shape d={stem} f="none" w={8} />
      <Shape d="M-66 -46H6L22 -18H114V0H-49Z" f={INK} w={2} />
      <Line d="M-20 -9H112" s={WHITE} w={1.4} />
      <Fill d={marks.map(([x, y]) => `M${x - 17} ${y - 10}h13v4h-13Z`).join("")} />
      <g className="qd-draft" fill={INK}>
        {marks.map(([x, y, n]) => (
          <text key={n} x={x} y={y}>
            {n}
          </text>
        ))}
      </g>
      <g transform="translate(70 34)">
        <circle r={13} fill={INK} />
        <path d="M0 -4V48M-18 32C-14 48 -6 54 0 56C6 54 14 48 18 32M-10 8H10" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
        <path d="M-25 38L-18 26L-10 38ZM25 38L18 26L10 38Z" fill={INK} />
        <circle r={5} fill={WHITE} />
      </g>
    </>
  );
}

function Bottom() {
  const plates = many(40, (t) => `M${r1(160 + t * 4200)} 470V522`);
  return (
    <>
      <path d={`M-50 452H4620V523H-50Z`} fill={INK} />
      <Fill d={many(5, (t) => swell(-50, 462 + t * 52, -10, 456 + t * 54, 32 + t * 14, 463 + t * 50, 2.2)) + many(5, (t) => swell(4470 - t * 30, 462 + t * 52, 4540, 456 + t * 54, 4620, 463 + t * 50, 2.2))} f={MID} />
      <Shape d="M40 440C48 486 66 523 108 523H4390C4420 500 4434 470 4448 440Z" f={RED} w={0} s="none" />
      <Fill d="M46 470C56 504 74 523 108 523H4390C4400 516 4406 508 4412 500H138C108 500 78 492 46 470Z" f={DEEP} />
      <Line d={plates} s={DEEP} w={2} />
      <Shape d="M150 440H4314V468H150Z" w={3} />
      <g fill={INK}>
        {Array.from({ length: 59 }, (_, i) => (
          <ellipse key={i} cx={186 + i * 70.6} cy={454} rx={19} ry={7.4} />
        ))}
      </g>
      <Line d={many(60, (t) => `M${r1(150 + t * 4164)} 442V466`)} w={2.4} />
      <Line d="M40 440C48 486 66 526 108 526" w={8} />
      <Line d="M40 440H4448" w={6} />
      <Line d="M58 484H4400" s={WHITE} w={1.6} o={0.5} />
      <g className="qd-draft" fill={WHITE}>
        <text x={62} y={482}>
          10
        </text>
      </g>
    </>
  );
}

/** Rudder, screw and the tuck of the hull. */
function Stern() {
  return (
    <>
      <Shape d="M4314 -18H4604C4616 60 4600 190 4530 300C4500 350 4470 390 4448 440H4314Z" w={0} s="none" />
      <Fill d="M4604 -18C4616 60 4600 190 4530 300C4500 350 4470 390 4448 440H4380C4400 360 4470 300 4510 210C4540 140 4550 60 4540 -18Z" f={HALF} />
      <Line d="M4314 84H4602M4314 186H4572M4314 288H4534M4314 390H4474" w={1.3} />
      {[4352, 4410, 4468].map((x) => (
        <g key={x}>
          <circle cx={x} cy={40} r={14} fill={INK} />
          <circle cx={x} cy={40} r={14} fill="none" stroke={WHITE} strokeWidth={3} />
          <circle cx={x} cy={40} r={17} fill="none" stroke={INK} strokeWidth={2.6} />
          <path d={`M${x - 7} 36C${x - 4} 32 ${x} 31 ${x + 3} 31`} stroke={WHITE} strokeWidth={2.4} strokeLinecap="round" fill="none" />
        </g>
      ))}
      <Fill d="M4300 -18H4606V0H4300Z" />
      <Shape d="M4604 -18C4616 60 4600 190 4530 300C4500 350 4470 390 4448 440" f="none" w={8} />
      <Shape d="M4536 306L4592 298L4600 506H4546Z" f={RED} w={4} />
      <Fill d="M4572 301L4592 298L4600 506H4576Z" f={HEAVY} />
      <g transform="translate(4500 446)">
        {[20, 140, 260].map((a) => (
          <path key={a} d="M0 0C-20 -14 -26 -46 -8 -60C14 -58 18 -24 0 0Z" fill={BLUSH} stroke={INK} strokeWidth={3} transform={`rotate(${a})`} />
        ))}
        <circle r={10} fill={WHITE} stroke={INK} strokeWidth={3} />
      </g>
    </>
  );
}

function Hulls() {
  return (
    <>
      <Deck />
      <Bottom />
      <Bow />
      <Frozen />
      <Chilled />
      <Dry />
      <Paper />
      <Stern />
      {[114, 1380, 2426, 3552, 4278].map((x) => (
        <Bulkhead key={x} x={x} />
      ))}
    </>
  );
}

const BOX = `${SHIP.left} ${SHIP.top} ${SHIP.width} ${SHIP.height}`;

/** The ship, cut open from stem to stern. The goods are laid over it as buttons. */
export const ShipDrawing = memo(function ShipDrawing() {
  return (
    <svg className="qd-ship-art" viewBox={BOX} aria-hidden="true" focusable="false" preserveAspectRatio="none">
      <Hulls />
    </svg>
  );
});

const HALF_WAY = 2426;
const HALF_WIDE = 2512;

/** The same drawing from further back, with everything in its hold. A phone shows it in two halves, cut at the middle bulkhead. */
export function WholeShip() {
  return (
    <>
      <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }}>
        <defs>
          <g id="qd-ship">
            <Hulls />
            {GOODS.map((good) => (
              <g key={good.id} transform={`translate(${holdOf(good.hold).x + good.x} ${good.y}) scale(${good.s})`}>
                <GoodShapes good={good} />
              </g>
            ))}
          </g>
        </defs>
      </svg>
      <svg className="qd-whole" viewBox={BOX} aria-hidden="true" focusable="false">
        <use href="#qd-ship" />
      </svg>
      <svg className="qd-whole" data-halves="" viewBox={`0 0 ${HALF_WIDE} 1236`} aria-hidden="true" focusable="false">
        <svg width={HALF_WIDE} height={SHIP.height} viewBox={`${SHIP.left} ${SHIP.top} ${HALF_WIDE} ${SHIP.height}`}>
          <use href="#qd-ship" />
        </svg>
        <svg y={648} width={HALF_WIDE} height={SHIP.height} viewBox={`${HALF_WAY} ${SHIP.top} ${HALF_WIDE} ${SHIP.height}`}>
          <path d="M4600 452H4960V530H4600Z" fill={INK} />
          <use href="#qd-ship" />
        </svg>
      </svg>
    </>
  );
}
