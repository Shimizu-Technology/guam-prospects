import type { ReactNode } from "react";
import { BLUE, BLUSH, DEEP, ICE, INK, MID, RED, WHITE, many, swell, turn } from "./ink";
import { At, BLUES, DEEPS, FINE, Fill, HALF, HEAVY, Line, PALE, Shape } from "./Marks";

/** A sheaf of spaghetti, a sack of penne and what spilled. 290 x 260. */
export function Pasta() {
  const tube = (x: number, y: number, r: number, k = 1) => (
    <At key={`${x}${y}`} x={x} y={y} r={r} s={k}>
      <Shape d="M-20 -8L16 -8L24 8L-12 8Z" w={2.2} />
      <Shape d="M-20 -8C-24 -4 -16 8 -12 8C-8 4 -14 -8 -20 -8Z" f={INK} w={1.6} />
      <Line d="M-12 -3L18 -3M-10 2L21 2" s={MID} w={1.6} />
    </At>
  );
  return (
    <>
      <Shape d="M118 84C108 110 98 170 104 232C106 252 278 252 282 232C288 170 278 110 266 84Z" w={3.2} />
      <Fill d="M232 86H266C278 110 288 170 282 232C280 242 250 247 222 247C240 200 244 140 232 86Z" f={HALF} />
      <Fill d={many(8, (t) => swell(112 + t * 20, 110 + t * 18, 108 + t * 18, 160 + t * 6, 112 + t * 16, 226 - t * 10, 1.5)) + many(6, (t) => swell(150 + t * 60, 92, 146 + t * 66, 108, 152 + t * 60, 126 + t * 6, 1.8))} />
      <Shape d="M106 84C104 68 118 62 130 68C142 58 160 58 172 66C186 56 206 58 218 66C232 58 252 60 262 68C278 66 282 78 276 88C262 98 124 98 106 84Z" f={ICE} w={3} />
      {tube(140, 62, -20)}
      {tube(176, 50, 14)}
      {tube(212, 58, -34)}
      {tube(244, 62, 22)}
      {tube(192, 34, -8)}
      {tube(160, 40, 40)}
      <Line d="M106 84C126 98 260 98 276 88" w={2.6} />
      <Shape d="M138 138H246V208H138Z" f={RED} w={2.4} />
      <Fill d="M214 138H246V208H200Z" f={DEEPS} />
      <At x={192} y={173} s={1.5}>
        <Shape d="M-20 -8L16 -8L24 8L-12 8Z" w={1.7} />
        <Shape d="M-20 -8C-24 -4 -16 8 -12 8C-8 4 -14 -8 -20 -8Z" f={INK} w={1.2} />
        <Line d="M-12 -3L18 -3M-10 2L21 2" s={RED} w={1.2} />
      </At>
      <g>
        <Shape d="M10 28C22 18 72 18 84 28L66 132L88 244C76 254 18 254 6 244L28 132Z" f={BLUSH} w={3} />
        <Line d={many(12, (t) => `M${13 + t * 68} ${26 - Math.sin(t * 3.1) * 4}L${31 + t * 32} 132L${10 + t * 74} ${246 + Math.sin(t * 3.1) * 4}`)} s={INK} w={1.2} />
        <Fill d="M62 22C72 23 80 25 84 28L66 132L88 244C82 249 70 250 58 251L52 132Z" f={DEEPS} />
        <Shape d="M24 118H70C74 118 74 144 70 144H24C20 144 20 118 24 118Z" f={RED} w={2.6} />
        <Fill d="M54 118H70C74 118 74 144 70 144H50Z" f={HALF} />
      </g>
      {tube(90, 238, 4)}
      {tube(132, 241, -10)}
    </>
  );
}

/** A carton of cereal and a full bowl. 230 x 260. */
export function Cereal() {
  const ring = (x: number, y: number, r = 9) => (
    <g key={`${x}${y}`}>
      <circle cx={x} cy={y} r={r} fill={BLUSH} stroke={INK} strokeWidth={2} />
      <circle cx={x} cy={y} r={r * 0.36} fill={INK} />
      <path d={`M${x - r * 0.68} ${y}A${r * 0.68} ${r * 0.68} 0 0 1 ${x} ${y - r * 0.68}`} fill="none" stroke={WHITE} strokeWidth={2.2} strokeLinecap="round" />
    </g>
  );
  return (
    <>
      <Shape d="M10 22H142V244H10Z" f={RED} w={3.2} />
      <Shape d="M142 22L176 8V226L142 244Z" f={DEEP} w={3} />
      <Fill d="M142 22L176 8V226L142 244Z" f={HEAVY} />
      <Shape d="M10 22L46 8H176L142 22Z" w={2.6} />
      <Shape d="M24 38H128V84H24Z" f={WHITE} w={2} />
      <Fill d="M34 48H118V58H34ZM34 65H92V73H34Z" f={BLUE} />
      <Shape d="M28 160C28 128 48 104 76 104C104 104 124 128 124 160Z" f={WHITE} w={2.2} />
      {[ring(58, 132), ring(80, 122), ring(98, 138), ring(76, 146), ring(46, 150), ring(108, 154, 8)]}
      <Shape d="M22 158H130C130 196 108 212 76 212C44 212 22 196 22 158Z" f={BLUE} w={2.4} />
      <Line d="M34 170C38 188 48 196 60 200" s={WHITE} w={3.4} />
      <Line d="M24 228H100" s={WHITE} w={4} />
      <Shape d="M96 208C96 194 124 186 160 186C196 186 224 194 224 208C224 238 200 258 184 260H136C120 258 96 238 96 208Z" w={3} />
      <Fill d="M190 210C206 210 218 208 224 206C224 238 200 258 184 260H160C180 248 190 230 190 210Z" f={HALF} />
      <Shape d="M96 208C96 194 124 186 160 186C196 186 224 194 224 208C224 220 196 226 160 226C124 226 96 220 96 208Z" f={ICE} w={2.6} />
      {[ring(122, 206), ring(146, 200), ring(170, 204), ring(194, 206), ring(134, 214), ring(158, 214), ring(182, 214), ring(154, 190), ring(180, 192)]}
      <Shape d="M112 236H168V244C150 248 128 248 116 244Z" f={RED} w={0} s="none" />
    </>
  );
}

type Label = "pineapple" | "beans" | "chili" | "plain";

const LABELS: Record<Label, { band: string; art: ReactNode }> = {
  pineapple: {
    band: BLUE,
    art: (
      <>
        <Shape d="M0 -8L-15 -16L-5 -16L-10 -27L-1 -18L1 -30L4 -18L12 -26L6 -16L16 -15Z" f={BLUE} w={1.6} />
        <Shape d="M0 -10C11 -10 15 -1 15 8C15 19 9 25 0 25C-9 25 -15 19 -15 8C-15 -1 -11 -10 0 -10Z" f={BLUSH} w={2} />
        <Line d="M-12 -2L8 23M-4 -9L14 14M-15 9L-3 24M12 -2L-8 23M4 -9L-14 14M15 9L3 24" s={RED} w={1.5} />
      </>
    ),
  },
  beans: {
    band: RED,
    art: (
      <>
        {[[-8, -12, -20], [9, -4, 60], [-9, 9, 30], [8, 17, -10]].map(([x, y, r]) => (
          <At key={`${x}${y}`} x={x} y={y} r={r}>
            <Shape d="M-10 -2C-10 -9 -1 -9 1 -5C5 -10 13 -5 10 2C7 9 -9 9 -10 -2Z" f={RED} w={1.8} />
            <Line d="M-6 -2C-5 -4 -3 -5 -2 -4" s={WHITE} w={1.8} />
          </At>
        ))}
      </>
    ),
  },
  chili: {
    band: RED,
    art: (
      <>
        <Shape d="M9 -17C16 -8 15 8 3 18C-3 23 -12 25 -18 23C-9 18 -6 11 -5 2C-4 -7 0 -18 9 -17Z" f={RED} w={2} />
        <Fill d="M9 -17C16 -8 15 8 3 18C-3 23 -12 25 -18 23C2 18 9 0 9 -17Z" f={DEEPS} />
        <Shape d="M1 -14C4 -21 13 -21 14 -13C10 -16 6 -11 1 -14Z" f={BLUE} w={1.6} />
        <Line d="M8 -19C8 -24 11 -27 15 -28" w={2.4} />
      </>
    ),
  },
  plain: { band: BLUE, art: <Line d="M-15 -13H15M-15 0H15M-15 13H6" s={BLUE} w={3.4} /> },
};

export function Tin({ x, y, s = 1, label }: { x: number; y: number; s?: number; label: Label }) {
  const { band, art } = LABELS[label];
  return (
    <At x={x} y={y} s={s}>
      <Shape d="M-46 -60V54C-46 64 46 64 46 54V-60Z" f={ICE} w={3} />
      <Shape d="M-46 -42C-46 -33 46 -33 46 -42V38C46 48 -46 48 -46 38Z" f={band} w={2.2} />
      <Shape d="M-26 -34C-10 -31 10 -31 26 -34V32C10 35 -10 35 -26 32Z" f={WHITE} w={1.6} />
      {art}
      <Fill d="M30 -40C40 -40 46 -41 46 -42V38C46 42 38 44 30 45Z" f={band === RED ? DEEPS : HALF} />
      <Line d="M-40 -32V36" s={band === RED ? BLUSH : MID} w={3} />
      <Line d="M-46 -52C-46 -43 46 -43 46 -52M-46 48C-46 57 46 57 46 48" w={1.4} />
      <Fill d="M24 -50C38 -51 46 -54 46 -58V-46C46 -43 36 -41 24 -40ZM24 50C38 49 46 47 46 44V54C46 58 38 60 24 61Z" f={HALF} />
      <Shape d="M-46 -60C-46 -70 46 -70 46 -60C46 -50 -46 -50 -46 -60Z" w={2.8} />
      <Line d="M-37 -60C-37 -66 37 -66 37 -60C37 -54 -37 -54 -37 -60Z" w={1.4} />
      <Fill d="M8 -65C26 -64 37 -62 37 -60C37 -57 24 -55 6 -55Z" f={PALE} />
    </At>
  );
}

/** Pineapple, kidney beans and chili, in the big tins. 200 x 260. */
export function CannedGoods() {
  return (
    <>
      <Tin x={100} y={70} label="chili" />
      <Tin x={50} y={192} label="pineapple" />
      <Tin x={150} y={192} label="beans" />
    </>
  );
}

/** A squared-off luncheon meat tin with its pull ring. Feet at y 0, 92 wide. */
export function MeatTin({ c = BLUE }: { c?: string }) {
  return (
    <>
      <Shape d="M-46 -66V-8C-46 0 -40 2 -32 2H32C40 2 46 0 46 -8V-66Z" f={ICE} w={3} />
      <Shape d="M-46 -56H46V-12H-46Z" f={c} w={2.2} />
      <Shape d="M-34 -48H14V-20H-34Z" f={WHITE} w={1.6} />
      <Shape d="M-28 -42H-2C4 -42 8 -38 8 -34C8 -29 4 -26 -2 -26H-28Z" f={BLUSH} w={1.8} />
      <Line d="M-20 -42V-26M-11 -42V-26" s={RED} w={2} />
      <Fill d="M24 -66H46V-8C46 0 40 2 32 2H20Z" f={c === RED ? DEEPS : HALF} />
      <Shape d="M-46 -66C-46 -78 -36 -82 -26 -82H26C36 -82 46 -78 46 -66C46 -60 38 -58 30 -58H-30C-38 -58 -46 -60 -46 -66Z" f={WHITE} w={2.8} />
      <Line d="M-37 -68C-37 -74 -30 -76 -24 -76H24C30 -76 37 -74 37 -68C37 -65 31 -64 26 -64H-26C-31 -64 -37 -65 -37 -68Z" w={1.4} />
      <Line d="M4 -70C4 -74 24 -74 24 -70C24 -66 4 -66 4 -70ZM4 -70H-8" w={2.2} />
    </>
  );
}

/** A tied sack of rice, slumped a little, with grains on the front. Feet at y 0. */
export function RiceSack() {
  return (
    <>
      <Shape d="M-40 -104C-52 -76 -52 -30 -44 -4C-38 4 38 4 44 -4C52 -30 52 -76 40 -104C24 -96 -24 -96 -40 -104Z" w={3} />
      <Fill d="M18 -99C28 -100 36 -102 40 -104C52 -76 52 -30 44 -4C40 1 22 2 8 2C26 -24 30 -64 18 -99Z" f={FINE} />
      <Shape d="M-40 -104C-46 -116 -34 -122 -24 -116C-14 -124 -4 -124 2 -117C12 -124 24 -122 28 -115C40 -120 48 -112 40 -104C24 -96 -24 -96 -40 -104Z" f={ICE} w={2.6} />
      <Line d="M-36 -103C-22 -96 22 -96 36 -103" s={RED} w={4} />
      <Shape d="M-28 -76H26V-26H-28Z" f={RED} w={2.2} />
      {[[-14, -60, 24], [2, -64, -30], [14, -52, 10], [-12, -42, -16], [4, -40, 50], [14, -36, -40]].map(([x, y, r]) => (
        <At key={`${x}${y}`} x={x} y={y} r={r}>
          <Fill d="M0 -8C5 -4 5 4 0 8C-5 4 -5 -4 0 -8Z" f={WHITE} />
        </At>
      ))}
      <Fill d={many(5, (t) => swell(-42 + t * 6, -88 + t * 14, -46 + t * 6, -56, -40 + t * 6, -18 - t * 6, 1.4))} />
    </>
  );
}

function Can({ x, y, c = RED }: { x: number; y: number; c?: string }) {
  return (
    <At x={x} y={y}>
      <Shape d="M-21 -72L-26 -60V62C-26 74 26 74 26 62V-60L21 -72Z" f={c} w={2.8} />
      <Fill d="M12 -66L21 -72L26 -60V62C26 68 18 71 10 71Z" f={c === WHITE ? HALF : HEAVY} o={c === RED ? 0.55 : 1} />
      <Line d="M-18 -52V56" s={c === WHITE ? ICE : WHITE} w={4.4} />
      <Shape d="M4 -36L-15 6H-2L-8 40L16 -8H2L10 -36Z" f={c === WHITE ? RED : WHITE} w={2} />
      <Line d="M-26 -58C-26 -49 26 -49 26 -58M-26 58C-26 67 26 67 26 58" w={1.5} />
      <Shape d="M-21 -74C-21 -81 21 -81 21 -74C21 -67 -21 -67 -21 -74Z" f={ICE} w={2.4} />
      <Line d="M-6 -76C0 -78 8 -77 9 -74C6 -72 -4 -72 -6 -76Z" w={1.6} />
    </At>
  );
}

/** Slim cans in a tray, with two out in front. 260 x 200. */
export function EnergyDrinks() {
  return (
    <>
      {[0, 1, 2, 3].map((i) => (
        <Can key={i} x={38 + i * 56} y={82} c={[BLUE, WHITE, BLUE, WHITE][i]} />
      ))}
      <Shape d="M2 116H234V170H2Z" w={3} />
      <Fill d="M150 116H234V170H130Z" f={FINE} />
      <Shape d="M234 116L254 102V154L234 170Z" f={ICE} w={2.6} />
      <Fill d="M234 116L254 102V154L234 170Z" f={HALF} />
      <Can x={66} y={132} c={RED} />
      <Can x={126} y={138} c={WHITE} />
      <Can x={186} y={132} c={RED} />
    </>
  );
}

/** A jar of striped sweets, two candy bars and wrapped candy. 240 x 250. */
export function Candy() {
  const ball = (x: number, y: number, r: number, c: string) => (
    <At key={`${x}${y}`} x={x} y={y} r={r}>
      <circle r={16} fill={c} stroke={INK} strokeWidth={2.2} />
      <Fill d="M-15 -5C-6 -10 6 -10 15 -5L16 2C6 -3 -6 -3 -16 2Z" f={c === WHITE ? RED : WHITE} />
      <Fill d="M-14 8C-6 4 6 4 14 8L10 12C4 9 -4 9 -10 12Z" f={c === WHITE ? RED : WHITE} />
      <path d="M-9 -9A12 12 0 0 1 -2 -13" fill="none" stroke={WHITE} strokeWidth={3} strokeLinecap="round" />
    </At>
  );
  const wrapped = (x: number, y: number, r: number, c: string) => (
    <At key={`${x}${y}w`} x={x} y={y} r={r}>
      <Shape d="M-20 0L-40 -13L-36 0L-40 13ZM20 0L40 -13L36 0L40 13Z" f={c} w={2.2} />
      <Line d="M-22 0L-34 -5M-22 0L-34 5M22 0L34 -5M22 0L34 5" w={1.3} />
      <Shape d="M-22 0C-22 -20 22 -20 22 0C22 20 -22 20 -22 0Z" f={c} w={2.6} />
      <Line d="M-10 -13C-4 -4 -4 4 -10 13M2 -15C8 -5 8 5 2 15" s={c === WHITE ? RED : WHITE} w={4.5} />
    </At>
  );
  /** A plain wrapped bar, on end. */
  const bar = (x: number, y: number, r: number, c: string) => (
    <At key={`${x}b`} x={x} y={y} r={r}>
      <Shape d="M-21 -88L-15 -94L-9 -88L-3 -94L3 -88L9 -94L15 -88L21 -94V-74H-21ZM-21 88L-15 94L-9 88L-3 94L3 88L9 94L15 88L21 94V74H-21Z" f={c} w={2.4} />
      <Shape d="M-22 -76C-10 -80 10 -80 22 -76C25 -26 25 26 22 76C10 80 -10 80 -22 76C-25 26 -25 -26 -22 -76Z" f={c} w={2.8} />
      <Fill d="M8 -78C14 -78 18 -77 22 -76C25 -26 25 26 22 76C18 77 14 78 8 78C16 30 16 -30 8 -78Z" f={HALF} o={0.45} />
      <Shape d="M-14 -40H14V40H-14Z" w={2} />
      <Line d="M-6 -28V28M4 -28V12" s={c} w={4} />
      <Line d="M-17 -66V-46" s={WHITE} w={4} />
    </At>
  );
  return (
    <>
      {bar(203, 150, 8, BLUE)}
      {bar(176, 142, -4, RED)}
      <Shape d="M26 52H134C140 62 152 66 152 82V226C152 240 8 240 8 226V82C8 66 20 62 26 52Z" f={ICE} w={3.2} />
      {[ball(32, 214, 10, RED), ball(64, 218, -30, WHITE), ball(98, 216, 40, RED), ball(128, 212, 0, WHITE), ball(46, 188, 70, WHITE), ball(80, 188, 20, RED), ball(114, 188, -40, WHITE), ball(30, 164, -20, RED), ball(62, 160, 50, WHITE), ball(96, 160, 0, RED), ball(128, 162, 30, RED), ball(44, 134, 0, WHITE), ball(78, 132, -50, RED), ball(112, 134, 60, WHITE)]}
      <Line d="M20 92V212" s={WHITE} w={7} />
      <Fill d="M134 60C142 66 152 70 152 82V226C152 232 142 234 130 235C142 190 142 110 134 60Z" f={BLUES} />
      <Shape d="M26 52H134C140 62 152 66 152 82V226C152 240 8 240 8 226V82C8 66 20 62 26 52Z" f="none" w={3.2} />
      <Shape d="M20 28C20 18 140 18 140 28V50C140 60 20 60 20 50Z" f={RED} w={3} />
      <Fill d={turn(80, 58, 32, 52, 5, -1.3, 1.45, 22, 1.4)} f={DEEP} />
      <Line d="M20 29C20 38 140 38 140 29" s={BLUSH} w={2} />
      {wrapped(196, 218, -8, WHITE)}
      {wrapped(156, 230, 5, RED)}
    </>
  );
}
