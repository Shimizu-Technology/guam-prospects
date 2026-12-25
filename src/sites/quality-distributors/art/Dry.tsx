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
      {tube(90, 248, 6)}
      {tube(132, 252, -14)}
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

export function Tin({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <At x={x} y={y} s={s}>
      <Shape d="M-46 -60V54C-46 64 46 64 46 54V-60Z" f={ICE} w={3} />
      <Shape d="M-46 -42C-46 -33 46 -33 46 -42V38C46 48 -46 48 -46 38Z" f={RED} w={2.2} />
      <Shape d="M-26 -30C-10 -27 10 -27 26 -30V32C10 35 -10 35 -26 32Z" f={WHITE} w={1.6} />
      <Shape d="M0 -9C-7 -15 -19 -12 -19 2C-19 15 -9 25 0 21C9 25 19 15 19 2C19 -12 7 -15 0 -9Z" f={RED} w={2} />
      <Fill d="M10 -12C18 -10 19 -2 19 2C19 15 9 25 0 21C10 14 14 0 10 -12Z" f={DEEPS} />
      <Line d="M0 -9C0 -15 1 -18 4 -21M-13 2C-13 -3 -11 -6 -8 -7" w={2.2} />
      <Line d="M-13 2C-13 -3 -11 -6 -8 -7" s={WHITE} w={2.2} />
      <Shape d="M3 -15C6 -23 14 -23 17 -21C15 -15 9 -13 3 -15Z" f={BLUE} w={1.2} />
      <Fill d="M30 -40C40 -40 46 -41 46 -42V38C46 42 38 44 30 45Z" f={DEEPS} />
      <Line d="M-40 -32V36" s={BLUSH} w={3} />
      <Line d="M-46 -52C-46 -43 46 -43 46 -52M-46 48C-46 57 46 57 46 48" w={1.4} />
      <Fill d="M24 -50C38 -51 46 -54 46 -58V-46C46 -43 36 -41 24 -40ZM24 50C38 49 46 47 46 44V54C46 58 38 60 24 61Z" f={HALF} />
      <Shape d="M-46 -60C-46 -70 46 -70 46 -60C46 -50 -46 -50 -46 -60Z" w={2.8} />
      <Line d="M-37 -60C-37 -66 37 -66 37 -60C37 -54 -37 -54 -37 -60Z" w={1.4} />
      <Fill d="M8 -65C26 -64 37 -62 37 -60C37 -57 24 -55 6 -55Z" f={PALE} />
    </At>
  );
}

/** Big tins with an apple on the label. 200 x 260. */
export function Applesauce() {
  return (
    <>
      <Tin x={100} y={70} />
      <Tin x={50} y={192} />
      <Tin x={150} y={192} />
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

/** A jar of striped sweets, a swirl lollipop and wrapped candy. 240 x 250. */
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
  return (
    <>
      <Line d="M196 118L212 240" w={8} />
      <Line d="M196 118L212 240" s={WHITE} w={4} />
      <circle cx={190} cy={76} r={44} fill={WHITE} stroke={INK} strokeWidth={3} />
      <Fill d={many(6, (_, i) => spiral(i))} f={RED} />
      <Line d="M160 62C164 50 174 42 186 40" s={WHITE} w={4} />
      <Shape d="M26 52H134C140 62 152 66 152 82V226C152 240 8 240 8 226V82C8 66 20 62 26 52Z" f={ICE} w={3.2} />
      {[ball(32, 214, 10, RED), ball(64, 218, -30, WHITE), ball(98, 216, 40, RED), ball(128, 212, 0, WHITE), ball(46, 188, 70, WHITE), ball(80, 188, 20, RED), ball(114, 188, -40, WHITE), ball(30, 164, -20, RED), ball(62, 160, 50, WHITE), ball(96, 160, 0, RED), ball(128, 162, 30, RED), ball(44, 134, 0, WHITE), ball(78, 132, -50, RED), ball(112, 134, 60, WHITE)]}
      <Line d="M20 92V212" s={WHITE} w={7} />
      <Fill d="M134 60C142 66 152 70 152 82V226C152 232 142 234 130 235C142 190 142 110 134 60Z" f={BLUES} />
      <Shape d="M26 52H134C140 62 152 66 152 82V226C152 240 8 240 8 226V82C8 66 20 62 26 52Z" f="none" w={3.2} />
      <Shape d="M20 28C20 18 140 18 140 28V50C140 60 20 60 20 50Z" f={RED} w={3} />
      <Fill d={turn(80, 58, 32, 52, 5, -1.3, 1.45, 22, 1.4)} f={DEEP} />
      <Line d="M20 29C20 38 140 38 140 29" s={BLUSH} w={2} />
      {wrapped(196, 226, -8, WHITE)}
      {wrapped(156, 240, 12, RED)}
    </>
  );
}

function spiral(i: number): string {
  const a = (i * Math.PI) / 3;
  const at = (r: number, d: number) => `${(190 + Math.cos(a + d) * r).toFixed(1)} ${(76 + Math.sin(a + d) * r).toFixed(1)}`;
  return `M190 76C${at(16, -0.3)} ${at(32, 0.1)} ${at(42.5, 0.45)}A42.5 42.5 0 0 1 ${at(42.5, 0.95)}C${at(30, 0.7)} ${at(16, 0.45)} 190 76Z`;
}
