import { SignText } from "./Packs";

/* Store displays, drawn from Cosmos's own photos of them at Pay-Less Mangilao and Don Don Donki in 2025. */

function Hibiscus({ x, y, s = 1, c = "#e2344a", dark = "#a81a33", a = 0 }: { x: number; y: number; s?: number; c?: string; dark?: string; a?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
      {[0, 72, 144, 216, 288].map((turn) => (
        <g key={turn} transform={`rotate(${turn})`}>
          <path d="M0 2C-16-8-25-26-16-38-9-45-3-39 0-42 4-39 10-45 17-37 25-25 15-8 0 2Z" fill={c} />
          <path d="M0 2C15-8 25-25 17-37 14-41 11-42 8-42 12-28 8-12 0 2Z" fill={dark} fillOpacity=".38" />
          <path d="M-14-13C-20-25-18-34-10-38" stroke="#fff" strokeOpacity=".7" strokeWidth="2.600" strokeLinecap="round" fill="none" />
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

/** Poles side by side, each one round. `cut` shows their sawn ends along the top. */
function Bamboo({ x, y, w, h, n, cut = false }: { x: number; y: number; w: number; h: number; n: number; cut?: boolean }) {
  const each = w / n;
  const tones = ["#c78545", "#b67636", "#d3965a"];
  return (
    <>
      <rect x={x} y={y} width={w} height={h} fill="#3a1d0a" />
      {Array.from({ length: n }, (_, i) => {
        const left = x + i * each + 0.8;
        const wide = each - 1.6;
        const mid = left + wide / 2;
        return (
          <g key={i}>
            <rect x={left} y={y} width={wide} height={h} fill={tones[(i * 2) % 3]} />
            {[0.24, 0.74].map((f) => {
              const at = y + h * ((f + (i % 3) * 0.17) % 1);
              return (
                <g key={f} fill="none" strokeLinecap="round">
                  <path d={`M${left} ${at}Q${mid} ${at + 6} ${left + wide} ${at}`} stroke="#5f3210" strokeWidth="4" />
                  <path d={`M${left + 1} ${at + 5}Q${mid} ${at + 11} ${left + wide - 1} ${at + 5}`} stroke="#ffe3b4" strokeOpacity=".75" strokeWidth="2.500" />
                  <path d={`M${left} ${at - 5}Q${mid} ${at + 1} ${left + wide} ${at - 5}`} stroke="#7d4a1d" strokeOpacity=".55" strokeWidth="2" />
                </g>
              );
            })}
            <rect x={left} y={y} width={wide} height={h} fill="url(#cz-round)" />
            {cut && (
              <>
                <ellipse cx={mid} cy={y} rx={wide / 2} ry="6" fill="#e9bf86" />
                <ellipse cx={mid} cy={y} rx={wide / 3.2} ry="3.600" fill="#5f3210" />
              </>
            )}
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
      <path d={`M${x} ${y}h${w}v16h${-w}Z`} fill="url(#cz-under)" />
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
        <path d={`M${x} ${floor}h180v${i ? 20 : 26}h-180Z`} fill="url(#cz-under)" />
      </g>
    );
  });
}

/** The flared shape on the front of the base: sky, sea, a palm and a proa. */
const FLARE = "M250 638Q242 634 244 646C248 676 280 690 280 722C280 758 262 790 256 822H444C438 790 420 758 420 722C420 690 452 676 456 646Q458 634 450 638Z";
function PalmSeal() {
  return (
    <>
      <path d={FLARE} fill="#1b2766" stroke="#1b2766" strokeWidth="22" strokeLinejoin="round" />
      <path d={FLARE} fill="#d8203a" stroke="#d8203a" strokeWidth="9" strokeLinejoin="round" />
      <clipPath id="cz-flare">
        <path d={FLARE} />
      </clipPath>
      <g clipPath="url(#cz-flare)">
        <path d="M240 630H460V784H240Z" fill="#9fdcf5" />
        <path d="M240 630H330C318 690 330 740 300 784H240Z" fill="#fff" fillOpacity=".3" />
        <path d="M240 768H460V830H240Z" fill="#1c6fb5" />
        <path d="M240 768H460V773H240Z" fill="#fff" fillOpacity=".55" />
        <path d="M300 764V716C318 730 326 748 328 764Z" fill="#fff" />
        <path d="M286 768H334Q326 780 310 780T286 768Z" fill="#7a3a1a" />
        <path d="M344 690C354 724 356 770 388 830H404C368 772 362 726 354 688Z" fill="#8a4a22" />
        <path d="M349 688C359 724 362 770 396 830H404C368 772 362 726 354 688Z" fill="#5c2c12" />
        {[-104, -62, -24, 22, 60, 100].map((a, i) => (
          <g key={a} transform={`translate(349 690) rotate(${a})`}>
            <path d="M0 0C-13-14-14-34 0-54C14-34 13-14 0 0Z" fill={i % 2 ? "#2aa35c" : "#1f8a4c"} />
            <path d="M0 0C-13-14-14-34 0-54Z" fill="#fff" fillOpacity=".22" />
          </g>
        ))}
        <circle cx="345" cy="693" r="5" fill="#5c2c12" />
        <circle cx="355" cy="694" r="5" fill="#5c2c12" />
      </g>
    </>
  );
}

export function Endcap({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 700 900" role="img" aria-label="Drawing of a store display under a sign reading Biba Mes CHamoru: stacked SkyFlakes tubs between trays of Best Foods jars, on a bamboo base with a palm and a proa in the shape of a Guam seal, ringed with hibiscus">
      <ellipse cx="350" cy="898" rx="372" ry="13" fill="url(#cz-pool)" />
      <Leaf x={250} y={150} a={-58} s={1.05} />
      <Leaf x={450} y={150} a={58} s={1.05} />
      <Leaf x={290} y={122} a={-26} s={0.82} c="#2aa35c" />
      <Leaf x={410} y={122} a={26} s={0.82} c="#2aa35c" />
      <Leaf x={350} y={126} a={0} s={0.8} />
      <Bamboo x={214} y={64} w={272} h={150} n={9} cut />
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
      <Bamboo x={20} y={628} w={660} h={272} n={20} />
      <path d="M20 628H680V656H20Z" fill="url(#cz-under)" />
      <PalmSeal />
      <Leaf x={226} y={826} a={-96} s={0.5} />
      <Leaf x={474} y={826} a={96} s={0.5} />
      <Leaf x={262} y={850} a={-140} s={0.44} c="#2aa35c" />
      <Leaf x={438} y={850} a={140} s={0.44} c="#2aa35c" />
      <Leaf x={350} y={852} a={180} s={0.36} />
      <Hibiscus x={242} y={758} s={0.92} a={-30} />
      <Hibiscus x={458} y={758} s={0.92} a={24} />
      <Hibiscus x={214} y={802} s={0.84} c="#f7629b" dark="#c02c69" a={-12} />
      <Hibiscus x={486} y={802} s={0.84} c="#f7629b" dark="#c02c69" a={30} />
      <Hibiscus x={258} y={830} s={0.94} a={10} />
      <Hibiscus x={442} y={830} s={0.94} a={-20} />
      <Hibiscus x={316} y={846} s={0.9} c="#f7629b" dark="#c02c69" a={-6} />
      <Hibiscus x={382} y={846} s={0.92} c="#ffc21f" dark="#e0800f" a={18} />
    </svg>
  );
}

const RED = "#df2b33";
const BLUE = "#a3c8d8";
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

function Balloon({ x, y, r, c }: { x: number; y: number; r: number; c: string }) {
  return (
    <>
      <circle cx={x + r * 0.06} cy={y + r * 0.12} r={r} fill="#141c52" fillOpacity=".16" />
      <circle cx={x} cy={y} r={r} fill={c} />
      <circle cx={x} cy={y} r={r} fill="url(#cz-balloon)" />
      <path d={`M${x + r * 0.1} ${y + r * 0.86}Q${x + r * 0.62} ${y + r * 0.72} ${x + r * 0.84} ${y + r * 0.22}`} stroke="#fff" strokeOpacity=".22" strokeWidth={r * 0.07} strokeLinecap="round" fill="none" />
    </>
  );
}

/** A foil star, folded down the middle of every point. */
function Star({ x, y, r, lit, dim }: { x: number; y: number; r: number; lit: string; dim: string }) {
  const at = (turn: number, far: number) => `${(x + Math.sin(turn) * far).toFixed(1)} ${(y - Math.cos(turn) * far).toFixed(1)}`;
  return Array.from({ length: 10 }, (_, i) => {
    const turn = (i * Math.PI) / 5 + 0.2;
    const far = i % 2 ? r * 0.82 : r;
    return (
      <g key={i}>
        <path d={`M${x} ${y}L${at(turn - 0.31, r * 0.34)}L${at(turn, far)}Z`} fill={lit} />
        <path d={`M${x} ${y}L${at(turn + 0.31, r * 0.34)}L${at(turn, far)}Z`} fill={dim} />
      </g>
    );
  });
}

/** Three steps of cartons, three jugs on each, and the sign that said which one it was. */
function Bank({ x, sign, card, jug, small = 0 }: { x: number; sign: string; card: string; jug: string; small?: number }) {
  return (
    <>
      {[392, 524, 656].map((floor) => (
        <g key={floor}>
          {[0, 1, 2].map((k) => (
            <Case key={k} x={x + k * 112} y={floor} w={112} h={floor === 656 ? 68 : 132} />
          ))}
          {[0, 1, 2].map((k) => (
            <g key={k}>
              <ellipse cx={x + k * 112 + 60} cy={floor + 1} rx="54" ry="7" fill="url(#cz-pool)" />
              <use href={jug} x={x + k * 112 + 10 + small / 2} y={floor - 125 + small * 1.37} width={92 - small} height={126 - small * 1.37} />
            </g>
          ))}
        </g>
      ))}
      <g transform={`rotate(-1.500 ${x + 168} 690)`}>
        <rect x={x + 45} y={667} width="248" height="54" fill="#0b102f" fillOpacity=".2" />
        <rect x={x + 43} y={663} width="248" height="54" fill="#0b102f" fillOpacity=".2" />
        <rect x={x + 41} y={660} width="248" height="54" fill={card} />
        <SignText t={sign} x={x + 165} y={687} w={206} cap={28} fill="#1b2766" edge={card} />
      </g>
    </>
  );
}

/** The top loader that was the prize, with the sign that said so on its front. */
function Washer() {
  return (
    <>
      {/* a bottle of each, on the cartons behind */}
      <use href="#cz-jug" x="400" y="262" width="92" height="126" />
      <use href="#cz-jug-lavender" x="508" y="262" width="92" height="126" />
      {/* its own shadow, on the cartons either side and the floor */}
      <path d="M372 470H628V724H372Z" fill="#0b102f" fillOpacity=".12" />
      <path d="M382 460H618V724H382Z" fill="#0b102f" fillOpacity=".16" />
      {/* control panel, sloping back */}
      <path d="M396 446L406 388Q408 378 420 378H580Q592 378 594 388L604 446Z" fill="#c3ccdb" />
      <path d="M402 440L411 391Q413 384 421 384H579Q587 384 589 391L598 440Z" fill="#fff" />
      <path d="M411 391Q413 384 421 384H579Q587 384 589 391L590 396H410Z" fill="#dde4ee" />
      {[434, 463, 492].map((cx) => (
        <g key={cx}>
          <circle cx={cx + 1.5} cy="418" r="11" fill="#8d99b0" />
          <circle cx={cx} cy="416" r="10" fill="#e9eef5" />
          <path d={`M${cx} 416V408`} stroke="#24337a" strokeWidth="3" strokeLinecap="round" />
        </g>
      ))}
      <circle cx="557" cy="418" r="18" fill="#8d99b0" />
      <circle cx="555" cy="416" r="16" fill="#e9eef5" />
      <path d="M555 416L564 406" stroke="#24337a" strokeWidth="4" strokeLinecap="round" />
      {/* the lid, seen from just above */}
      <path d="M398 440H602L608 464H392Z" fill="#eef2f7" />
      <path d="M418 444H582L586 459H414Z" fill="#fff" stroke="#9aa6bc" strokeWidth="2" strokeLinejoin="round" />
      <path d="M484 455H516" stroke="#8d99b0" strokeWidth="4" strokeLinecap="round" />
      {/* cabinet */}
      <path d="M392 464H608V724H392Z" fill="#f3f6fb" />
      <path d="M588 464H608V724H588Z" fill="#c3ccdb" />
      <path d="M392 464H608V469H392Z" fill="#9aa6bc" />
      <path d="M392 712H608V724H392Z" fill="#9aa6bc" />
      <rect x="417" y="500" width="152" height="182" fill="#8d99b0" />
      <rect x="413" y="496" width="152" height="182" fill="#d8203a" />
      <SignText t="Win a" x={489} y={527} w={110} cap={27} fill="#ffffff" edge="#d8203a" />
      <SignText t="washing" x={489} y={584} w={130} cap={34} fill="#fadb05" edge="#d8203a" />
      <SignText t="machine" x={489} y={641} w={130} cap={34} fill="#fadb05" edge="#d8203a" />
    </>
  );
}

export function DetergentDisplay({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 1000 760" role="img" aria-label="Drawing of a store display: OMO detergent stacked on cartons, Ultrafast on the left and Lavender on the right, either side of a top-loading washing machine with a sign on its front reading Win a washing machine, with red, white and blue balloons along the board behind">
      <ellipse cx="500" cy="748" rx="498" ry="14" fill="url(#cz-pool)" />
      <path d="M44 140H956V724H44Z" fill="#55684f" />
      <path d="M44 140H956V724H44Z" fill="url(#cz-face)" />
      <path d="M44 140H956V147H44Z" fill="#7f9277" />
      {BALLOONS.map(([x, y, r, c]) => (
        <Balloon key={`${x}-${y}`} x={x} y={y} r={r} c={c} />
      ))}
      <Star x={128} y={196} r={74} lit="#f04a50" dim="#a51520" />
      <Star x={880} y={206} r={74} lit="#e9eef4" dim="#93a3b5" />
      <Bank x={48} sign="Ultrafast" card="#bfe0f5" jug="#cz-jug" />
      <Bank x={616} sign="Lavender" card="#f6c3cf" jug="#cz-jug-lavender" small={10} />
      <Washer />
      <path d="M44 718H956V732H44Z" fill="url(#cz-under)" />
      <path d="M30 722H970V750H30Z" fill="#1b1c22" />
      <path d="M30 722H970V725H30Z" fill="#fff" fillOpacity=".18" />
      <path d="M90 734H210V750H90ZM440 734H560V750H440ZM790 734H910V750H790Z" fill="#000" />
    </svg>
  );
}
