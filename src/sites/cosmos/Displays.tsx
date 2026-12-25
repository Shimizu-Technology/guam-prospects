import { Ball, SignText } from "./Packs";

/* Store displays, drawn from Cosmos's own photos of them at Pay-Less Mangilao and Don Don Donki in 2025. */

function Hibiscus({ x, y, s = 1, c = "#e2344a", dark = "#a81a33", a = 0 }: { x: number; y: number; s?: number; c?: string; dark?: string; a?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
      {[0, 72, 144, 216, 288].map((turn) => (
        <g key={turn} transform={`rotate(${turn})`}>
          <path d="M0 2C-16-8-25-26-16-38-9-45-3-39 0-42 4-39 10-45 17-37 25-25 15-8 0 2Z" fill={c} />
          <path d="M0 2C15-8 25-25 17-37 14-41 11-42 8-42 12-28 8-12 0 2Z" fill={dark} fillOpacity=".38" />
          <path d="M0 0L-7-19 0-15 7-19Z" fill={dark} />
        </g>
      ))}
      <path d="M0 0Q14-10 24-26" stroke="#ffd76a" strokeWidth="5" strokeLinecap="round" fill="none" />
      <circle cx="24" cy="-27" r="5" fill="#ffb01f" />
      <circle cx="17" cy="-21" r="3.4" fill="#ffb01f" />
    </g>
  );
}

const LEAF = "M0 0C-10-14-34-18-44-40L-26-38C-40-48-48-62-46-80L-26-66C-36-82-38-98-30-114L-16-92C-18-114-10-134 0-150";

/** Lit on its left half. The ribs run into the lobes and stop inside them. */
function Leaf({ x, y, a, s = 1, c = "#1f8a4c" }: { x: number; y: number; a: number; s?: number; c?: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
      <path d={`${LEAF} 10-134 18-114 16-92L30-114C38-98 36-82 26-66L46-80C48-62 40-48 26-38L44-40C34-18 10-14 0 0Z`} fill={c} />
      <path d={`${LEAF}Z`} fill="#fff" fillOpacity=".2" />
      <path d="M0-4V-132M0-14L-32-33M0-14L32-33M0-42L-34-66M0-42L34-66M0-74L-22-96M0-74L22-96" stroke="#0d4d2a" strokeOpacity=".6" strokeWidth="3" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Bamboo({ x, y, w, h, n }: { x: number; y: number; w: number; h: number; n: number }) {
  const each = w / n;
  const tones = ["#b9702f", "#a35d24", "#c9823c"];
  return (
    <>
      <rect x={x} y={y} width={w} height={h} fill="#4a260e" />
      {Array.from({ length: n }, (_, i) => {
        const left = x + i * each + 1.5;
        const wide = each - 3;
        return (
          <g key={i}>
            <rect x={left} y={y} width={wide} height={h} fill={tones[(i * 2) % 3]} />
            <rect x={left + wide * 0.16} y={y} width={wide * 0.2} height={h} fill="#fff" fillOpacity=".28" />
            <rect x={left + wide * 0.72} y={y} width={wide * 0.28} height={h} fill="#000" fillOpacity=".24" />
            {[0.24, 0.74].map((f) => {
              const at = y + h * ((f + (i % 3) * 0.17) % 1);
              return (
                <g key={f}>
                  <rect x={left} y={at} width={wide} height="4" fill="#4a260e" />
                  <rect x={left} y={at + 4} width={wide} height="3" fill="#fff" fillOpacity=".3" />
                </g>
              );
            })}
          </g>
        );
      })}
    </>
  );
}

function Case({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <>
      <rect x={x} y={y} width={w} height={h} fill="#c89358" />
      <rect x={x} y={y} width={w} height={h} fill="url(#cz-face)" />
      <path d={`M${x} ${y + 1}H${x + w}`} stroke="#ecca97" strokeWidth="2" />
      <path d={`M${x} ${y}V${y + h}M${x} ${y + h}H${x + w}`} stroke="#7d5327" strokeWidth="1.500" />
      <path d={`M${x + w / 2 - 11} ${y}V${y + h * 0.36}h22V${y}`} fill="#e2c390" />
    </>
  );
}

/** Trays of jars, stacked up from the bamboo. */
function Trays({ x, count }: { x: number; count: number }) {
  return Array.from({ length: count }, (_, i) => {
    const floor = 628 - i * 108;
    return (
      <g key={i}>
        <path d={`M${x + 4} ${floor - 98}H${x + 176}V${floor}H${x + 4}Z`} fill="#141c52" />
        {[0, 1, 2].map((k) => (
          <use key={k} href="#cz-p-best-foods" x={x + 3 + k * 58} y={floor - 88} width="58" height="80" />
        ))}
        <path d={`M${x} ${floor - 20}H${x + 180}V${floor}H${x}Z`} fill="#ffd21c" />
        <path d={`M${x} ${floor - 5}H${x + 180}V${floor}H${x}Z`} fill="#c99a00" />
        <path d={`M${x + 14} ${floor - 12}H${x + 166}`} stroke="#2447b8" strokeWidth="5" />
      </g>
    );
  });
}

export function Endcap({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 700 796" role="img" aria-label="Drawing of a store display under a sign reading Biba Mes CHamoru: stacked SkyFlakes tubs between trays of Best Foods jars, on a bamboo base with hibiscus and leaves">
      <Leaf x={250} y={150} a={-58} s={1.05} />
      <Leaf x={450} y={150} a={58} s={1.05} />
      <Leaf x={290} y={122} a={-26} s={0.82} c="#2aa35c" />
      <Leaf x={410} y={122} a={26} s={0.82} c="#2aa35c" />
      <Leaf x={350} y={126} a={0} s={0.8} />
      <Bamboo x={214} y={64} w={272} h={150} n={9} />
      <SignText t="Biba" x={350} y={101} w={150} cap={46} fill="#ffffff" edge="#d8203a" />
      <g transform="rotate(-2 350 168)">
        <SignText t="Mes CHamoru!" x={350} y={166} w={336} cap={46} fill="#ffffff" edge="#d8203a" />
      </g>
      <Hibiscus x={480} y={82} s={0.86} a={14} />
      <path d="M214 214H486V628H214Z" fill="#141c52" />
      {[0, 1, 2, 3, 4].flatMap((r) => [0, 1].map((k) => <use key={`${r}${k}`} href="#cz-tub" x={215 + k * 136} y={216 + r * 67} width="134" height="68" />))}
      {[0, 1].map((k) => (
        <Case key={k} x={214 + k * 136} y={552} w={136} h={76} />
      ))}
      <Trays x={32} count={3} />
      <Trays x={488} count={4} />
      <Bamboo x={20} y={628} w={660} h={168} n={20} />
      <path d="M20 628H680V638H20Z" fill="#000" fillOpacity=".3" />
      <Leaf x={232} y={738} a={-78} s={0.66} />
      <Leaf x={468} y={738} a={78} s={0.66} />
      <Leaf x={270} y={712} a={-44} s={0.52} c="#2aa35c" />
      <Leaf x={430} y={712} a={44} s={0.52} c="#2aa35c" />
      <Hibiscus x={242} y={722} s={0.98} a={-30} />
      <Hibiscus x={458} y={722} s={0.98} a={40} />
      <Hibiscus x={312} y={740} s={1.02} c="#f7629b" dark="#c02c69" a={12} />
      <Hibiscus x={390} y={740} s={1.04} c="#ffb01f" dark="#d9720f" a={-14} />
      <Hibiscus x={350} y={692} s={0.92} a={5} />
    </svg>
  );
}

const RED = "#df2b33";
const BLUE = "#9cbccb";
const WHITE = "#ffffff";
/** Bunches along the top of the board, big balloons first so the small ones sit in front. */
const BALLOONS: [x: number, y: number, r: number, c: string][] = [
  [92, 176, 40, RED],
  [66, 226, 34, RED],
  [152, 122, 44, WHITE],
  [150, 196, 34, RED],
  [214, 84, 48, BLUE],
  [262, 146, 38, BLUE],
  [212, 172, 32, WHITE],
  [330, 118, 44, RED],
  [322, 188, 34, RED],
  [396, 158, 42, WHITE],
  [384, 92, 32, WHITE],
  [462, 124, 40, BLUE],
  [450, 186, 32, BLUE],
  [530, 96, 48, RED],
  [522, 168, 36, RED],
  [602, 140, 42, WHITE],
  [594, 78, 30, WHITE],
  [668, 108, 40, WHITE],
  [660, 180, 32, WHITE],
  [736, 142, 46, BLUE],
  [728, 206, 30, BLUE],
  [808, 110, 42, RED],
  [800, 178, 36, RED],
  [866, 148, 42, WHITE],
  [918, 188, 40, RED],
  [936, 238, 32, BLUE],
  [108, 236, 18, WHITE],
  [186, 142, 18, WHITE],
  [292, 84, 20, BLUE],
  [362, 206, 17, RED],
  [430, 84, 18, BLUE],
  [488, 160, 20, RED],
  [566, 190, 18, WHITE],
  [698, 74, 18, BLUE],
  [770, 208, 18, RED],
  [840, 200, 18, WHITE],
  [884, 222, 20, RED],
];

/** Three steps of cartons, three jugs on each, and the sign that said which one it was. */
function Bank({ x, sign, card }: { x: number; sign: string; card: string }) {
  return (
    <>
      {[392, 524, 656].map((floor) => (
        <g key={floor}>
          {[0, 1, 2].map((k) => (
            <Case key={k} x={x + k * 112} y={floor} w={112} h={floor === 656 ? 68 : 132} />
          ))}
          {[0, 1, 2].map((k) => (
            <use key={k} href="#cz-p-omo" x={x + k * 112 + 10} y={floor - 125} width="92" height="126" />
          ))}
        </g>
      ))}
      <g transform={`rotate(-1.500 ${x + 168} 690)`}>
        <rect x={x + 44} y={664} width="248" height="54" fill="#000" fillOpacity=".25" />
        <rect x={x + 41} y={660} width="248" height="54" fill={card} />
        <SignText t={sign} x={x + 165} y={687} w={206} cap={28} fill="#1b2766" edge={card} />
      </g>
    </>
  );
}

export function DetergentDisplay({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 1000 760" role="img" aria-label="Drawing of a store display: OMO detergent stacked on cartons either side of a washing machine, with red, white and blue balloons along the board behind">
      <path d="M44 140H956V724H44Z" fill="#5d6d55" />
      <path d="M44 140H956V152H44Z" fill="#fff" fillOpacity=".16" />
      {BALLOONS.map(([x, y, r, c]) => (
        <Ball key={`${x}-${y}`} x={x} y={y} r={r} c={c} />
      ))}
      <Bank x={56} sign="Ultrafast" card="#bfe0f5" />
      <Bank x={608} sign="Lavender" card="#ffc9dc" />
      {/* the washing machine in the middle */}
      <path d="M412 452Q412 436 428 434L572 434Q588 436 588 452V482H412Z" fill="#dfe4ec" />
      <path d="M404 480H596V724H404Z" fill="#f6f8fb" />
      <path d="M560 480H596V724H560Z" fill="#c6cedb" />
      <path d="M404 480H596V490H404Z" fill="#c6cedb" />
      <path d="M418 504H548V506H418Z" fill="#aab4c5" />
      {[446, 474].map((cx) => (
        <circle key={cx} cx={cx} cy="458" r="8" fill="#aab4c5" />
      ))}
      <circle cx="548" cy="458" r="13" fill="#8e9ab0" />
      <circle cx="546" cy="456" r="9" fill="#f6f8fb" />
      <use href="#cz-p-omo" x="426" y="236" width="148" height="203" />
      <path d="M30 722H970V750H30Z" fill="#1b1c22" />
      <path d="M90 734H210V750H90ZM440 734H560V750H440ZM790 734H910V750H790Z" fill="#000" />
    </svg>
  );
}
