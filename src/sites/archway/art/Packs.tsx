import type { LayerId } from "../data";
import { CREAM, ESPRESSO } from "../data";
import { Can, front, lane, Light, Ribs, slice, type Solid } from "./solid";

const Shadow = ({ cx = 104, rx = 78 }: { cx?: number; rx?: number }) => <ellipse cx={cx} cy={257} rx={rx} ry={7} fill="#1b0b04" opacity={0.28} />;

function Bean({ x, y, s = 1, turn = 0 }: { x: number; y: number; s?: number; turn?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      <ellipse rx={22} ry={15} fill="#5A2C14" />
      <path d="M-22 0A22 15 0 0 0 22 0C14 9 -12 10 -22 0Z" fill="#1b0b04" opacity={0.4} />
      <path d="M-21 -1C-10 -8 6 8 21 -1" fill="none" stroke="#1F0D06" strokeWidth={4.4} strokeLinecap="round" />
      <path d="M-15 -6.5C-9 -11.5 2 -12.6 8 -11" fill="none" stroke="#C08A5C" strokeWidth={3} strokeLinecap="round" />
    </g>
  );
}

/** Coffee: a gusseted kraft bag, folded over and held with a tin tie. */
function BeanBag() {
  return (
    <>
      <Shadow />
      {/* Side gusset */}
      <path d="M142 50L166 42L176 238L152 256Z" fill="#7C551E" />
      <path d="M154 46L162 150L166 246L152 256L142 50Z" fill="#1b0b04" opacity={0.2} />
      {/* Front, slightly full */}
      <path d="M40 50H142C147 110 152 190 152 250Q152 256 146 256H34Q28 256 28 250C28 190 34 110 40 50Z" fill="#BF8F45" />
      <path d="M40 50H52C46 112 42 190 42 256H34Q28 256 28 250C28 190 34 110 40 50Z" fill="#fff" opacity={0.2} />
      <path d="M57 56C52 112 49 176 49 246" fill="none" stroke="#fff" strokeWidth={5} opacity={0.3} strokeLinecap="round" />
      <path d="M124 50H142C147 110 152 190 152 250Q152 256 146 256H132C134 190 130 110 124 50Z" fill="#1b0b04" opacity={0.13} />
      <path d="M44 62C60 72 84 66 96 74C112 68 128 72 140 62L140.5 66C126 80 110 76 96 82C82 76 60 80 43.5 68Z" fill="#1b0b04" opacity={0.17} />
      <path d="M30 240C66 247 116 247 152 240V250Q152 256 146 256H34Q28 256 28 250Z" fill="#1b0b04" opacity={0.2} />
      <path d="M30 239C66 246 116 246 152 239" fill="none" stroke="#fff" strokeWidth={1.8} opacity={0.35} />
      {/* Fold and tin tie */}
      <path d="M38 24H140L166 18V44L142 54H38Z" fill="#A5762F" />
      <path d="M140 24L166 18V44L142 54Z" fill="#1b0b04" opacity={0.25} />
      <path d="M38 24H140V29H38Z" fill="#fff" opacity={0.35} />
      <path d="M34 34H143V44H34Q30 44 30 39Q30 34 34 34Z" fill="#E9C67F" />
      <path d="M143 34L170 27V37L143 44Z" fill="#A5762F" />
      <path d="M34 34H143V37H32Q32.5 34 34 34Z" fill="#fff" opacity={0.6} />
      <path d="M30 39Q30 34 35 34H44V44H35Q30 44 30 39Z" fill="#8C6829" />
      {/* Valve */}
      <circle cx={91} cy={76} r={9} fill="#8C6829" />
      <circle cx={91} cy={75} r={8} fill="#D9AE66" />
      <path d="M85 73A6.5 6.5 0 0 1 91 68.5" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" />
      {[[-3, -1], [3, -1], [0, 3.6]].map(([x = 0, y = 0]) => (
        <circle key={x} cx={91 + x} cy={75 + y} r={1.4} fill={ESPRESSO} />
      ))}
      {/* Label, pasted on */}
      <path d="M53 98H132L136 210H48Z" fill="#1b0b04" opacity={0.25} transform="translate(2 3)" />
      <path d="M53 98H132L136 210H48Z" fill={CREAM} />
      <path d="M118 98H132L136 210H120Z" fill={ESPRESSO} opacity={0.08} />
      <path d="M53 98H132L132.5 108H52.5ZM48.3 200H135.6L136 210H48Z" fill="#A3173A" />
      <Bean x={82} y={142} s={1.15} turn={-32} />
      <Bean x={104} y={168} s={1.15} turn={18} />
      <path d="M64 188H120" stroke={ESPRESSO} strokeWidth={3} opacity={0.35} strokeLinecap="round" />
      {/* A few that got away */}
      <Bean x={36} y={250} s={0.6} turn={-12} />
      <Bean x={62} y={255} s={0.6} turn={24} />
      <Bean x={164} y={252} s={0.62} turn={-28} />
    </>
  );
}

/** Tea: a lidded carton, with one bag hung over the front. */
function TeaBox() {
  return (
    <>
      <Shadow />
      <path d="M22 74L54 48H184L156 74Z" fill="#8CA45B" />
      <path d="M54 48H184L180 52H50Z" fill="#fff" opacity={0.45} />
      <path d="M156 74L184 48V228L156 256Z" fill="#2B3D1D" />
      <path d="M156 74L184 48V84L156 112Z" fill="#fff" opacity={0.08} />
      <path d="M22 74H156V256H22Z" fill="#4C6632" />
      <path d="M22 74H34V256H22Z" fill="#fff" opacity={0.26} />
      <path d="M39 74H43V256H39Z" fill="#fff" opacity={0.16} />
      <path d="M136 74H156V256H136Z" fill="#1b0b04" opacity={0.16} />
      {/* Lid seam and its shadow */}
      <path d="M22 106H156L184 80V84L156 111H22Z" fill="#1b0b04" opacity={0.42} />
      <path d="M22 104.5H156" stroke="#fff" strokeWidth={1.8} opacity={0.5} />
      <path d="M22 74H156" stroke="#fff" strokeWidth={2.4} opacity={0.6} />
      <path d="M22 246H156L184 218V228L156 256H22Z" fill="#1b0b04" opacity={0.2} />
      <path d="M30 82H148V98H30Z" fill="none" stroke="#DDB15F" strokeWidth={2} opacity={0.9} />
      <path d="M50 90H128" stroke="#DDB15F" strokeWidth={4} strokeLinecap="round" opacity={0.75} />
      {/* Label */}
      <path d="M36 124H112V236H36Z" fill="#1b0b04" opacity={0.28} transform="translate(2 3)" />
      <path d="M36 124H112V236H36Z" fill={CREAM} />
      <path d="M41 129H107V231H41Z" fill="none" stroke="#7C8F3A" strokeWidth={2} />
      <path d="M74 214C48 202 48 164 74 142C100 164 100 202 74 214Z" fill="#7C8F3A" />
      <path d="M74 214C48 202 48 164 74 142Z" fill="#A9B55C" />
      <path d="M55 178C56 168 61 159 67 153" fill="none" stroke="#fff" strokeWidth={3.4} strokeLinecap="round" opacity={0.7} />
      <path d="M74 222V152M74 200L60 188M74 196L88 184M74 184L63 174M74 180L85 170" stroke="#3E4C18" strokeWidth={2.6} fill="none" strokeLinecap="round" />
      {/* Tag on its string */}
      <path d="M128 60C129 82 135 104 133 146" fill="none" stroke="#1b0b04" strokeWidth={3} opacity={0.35} transform="translate(3 2)" />
      <path d="M128 60C129 82 135 104 133 146" fill="none" stroke="#FFFDF5" strokeWidth={2.4} />
      <path d="M133 142L149 153V184H117V153Z" fill="#1b0b04" opacity={0.32} transform="translate(3 3)" />
      <path d="M133 142L149 153V184H117V153Z" fill="#A3173A" />
      <path d="M133 142L117 153V184H124V148.2Z" fill="#fff" opacity={0.22} />
      <circle cx={133} cy={151} r={2.8} fill={CREAM} />
      <path d="M124 164H142M126 172H140" stroke={CREAM} strokeWidth={2.6} strokeLinecap="round" />
    </>
  );
}

/** Frappe powder: a stand-up pouch with a heat seal, a zipper and a rounded foot. */
function PowderBag() {
  const mini: Solid = { cx: 98, y0: 152, a: 27, y1: 204, b: 20 };
  return (
    <>
      <Shadow />
      <path d="M32 36H168C164 80 168 120 174 170C178 206 178 232 172 250Q170 256 162 256H38Q30 256 28 250C22 232 22 206 26 170C32 120 36 80 32 36Z" fill="#F3EBD3" />
      <path d="M32 36H46C49 82 42 124 38 172C34 210 34 236 40 256H38Q30 256 28 250C22 232 22 206 26 170C32 120 36 80 32 36Z" fill="#1b0b04" opacity={0.09} />
      <path d="M52 62C54 100 47 136 44 176C42 204 42 220 44 236" fill="none" stroke="#fff" strokeWidth={9} strokeLinecap="round" />
      <path d="M150 36H168C164 80 168 120 174 170C178 206 178 232 172 250Q170 256 162 256H152C162 230 162 200 156 166C150 126 148 84 150 36Z" fill="#1b0b04" opacity={0.15} />
      <path d="M160 60C159 90 162 120 166 150" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.7} />
      {/* Seal, tear notch, zipper */}
      <path d="M30 12H170V38H30Z" fill="#3A1D10" />
      <path d="M30 12H170V17H30Z" fill="#fff" opacity={0.32} />
      <path d="M30 21H170M30 26H170M30 31H170" stroke="#fff" strokeWidth={1.6} opacity={0.2} />
      <path d="M30 12H48V38H30Z" fill="#fff" opacity={0.16} />
      <path d="M152 12H170V38H152Z" fill="#000" opacity={0.25} />
      <path d="M170 30L163 34L170 38Z" fill="#A9B55C" />
      <path d="M34 48C74 52 126 52 166 48" fill="none" stroke="#1b0b04" strokeWidth={3} opacity={0.24} />
      <path d="M34 51C74 55 126 55 166 51" fill="none" stroke="#fff" strokeWidth={2} />
      {/* Foot */}
      <path d="M25 214C60 240 140 240 175 214C177 230 175 242 172 250Q170 256 162 256H38Q30 256 28 250C25 242 23 230 25 214Z" fill="#1b0b04" opacity={0.14} />
      <path d="M25 214C60 240 140 240 175 214" fill="none" stroke="#fff" strokeWidth={2} opacity={0.8} />
      {/* Label, with the drink it makes */}
      <path d="M50 70C80 74 118 74 148 70L152 216C120 222 78 222 46 216Z" fill="#6F7B2E" />
      <path d="M50 70C80 74 118 74 148 70L148.2 80C118 84 80 84 49.8 80Z" fill="#DDB15F" />
      <path d="M50 70L64 71.5L60 218L46 216Z" fill="#fff" opacity={0.16} />
      <path d="M134 71.5L148 70L152 216L136 218Z" fill="#1b0b04" opacity={0.18} />
      <path d="M103 108L111 84" stroke="#F7F2E2" strokeWidth={7} strokeLinecap="round" />
      <path d="M103 108L111 84" stroke="#A3173A" strokeWidth={7} strokeDasharray="5 6" />
      <path d="M70 150C66 130 80 126 84 118C88 104 108 104 112 118C118 124 130 132 126 150Z" fill="#C3CC78" />
      <path d="M70 150C68 138 76 134 88 138C104 143 118 134 125 140C127 144 127 146 126 150Z" fill="#9FAB50" />
      <path d="M84 124C88 114 96 111 102 112" stroke="#EDF0C4" strokeWidth={3.6} fill="none" strokeLinecap="round" />
      <path d="M68 150C66 122 78 98 98 98C118 98 130 122 128 150Z" fill="#fff" opacity={0.22} />
      <path d="M68 150C66 122 78 98 98 98C118 98 130 122 128 150" fill="none" stroke="#fff" strokeWidth={2.2} opacity={0.85} />
      <Can {...mini} fill="#CFD78F">
        <path d={front(slice(mini, 176, 204))} fill="#A9B55C" />
      </Can>
      <Can cx={98} y0={147} a={32} y1={154} b={32} fill={CREAM} gloss={0.4} />
    </>
  );
}

/** Smoothie base: a ribbed cap, a round shoulder and fruit you can see through the bottle. */
function SmoothieBottle() {
  const body: Solid = { cx: 100, y0: 104, a: 62, y1: 246, b: 60, tilt: 0.13 };
  const label = slice(body, 128, 214, 0.6);
  const cap: Solid = { cx: 100, y0: 14, a: 33, y1: 44, b: 34 };
  return (
    <>
      <Shadow />
      {/* Shoulder and neck */}
      <path d="M72 48H128V62C130 78 162 80 162 106V120H38V106C38 80 70 78 72 62Z" fill="#D8475C" />
      <path d="M72 48H80V64C78 82 50 84 48 108V120H38V106C38 80 70 78 72 62Z" fill="#1b0b04" opacity={0.18} />
      <path d="M116 48H128V62C130 78 162 80 162 106V120H138V108C138 86 118 82 116 64Z" fill="#1b0b04" opacity={0.16} />
      <path d="M58 98C62 88 78 84 84 74" fill="none" stroke="#fff" strokeWidth={7} strokeLinecap="round" opacity={0.65} />
      <path d="M146 96C149 98 152 102 152.5 107" fill="none" stroke="#fff" strokeWidth={3.4} strokeLinecap="round" opacity={0.5} />
      <Can {...body} fill="#CF3F55">
        <path d={front(slice(body, 214, 246))} fill="#B22C46" />
        {[[56, 236, 3], [74, 246, 2.4], [92, 240, 3.2], [112, 247, 2.6], [128, 238, 3], [66, 120, 2.6], [124, 122, 2.4]].map(([x = 0, y = 0, s = 0]) => (
          <ellipse key={x} cx={x} cy={y} rx={s * 1.3} ry={s} fill="#F6A0A8" opacity={0.75} />
        ))}
      </Can>
      <Can cx={100} y0={44} a={31} y1={52} b={31} fill="#F0A3AD" />
      <Can {...cap} fill="#3A1D10" top="#5B3420">
        <Ribs of={cap} n={17} opacity={0.5} />
      </Can>
      {/* Label wraps the bottle */}
      <Can {...label} fill={CREAM} gloss={0.7} shade={0.8} />
      <path d={front(slice(label, 128, 134))} fill="#F6BC45" />
      <path d={front(slice(label, 208, 214))} fill="#F6BC45" />
      <Light of={slice(label, 208, 214)} gloss={0.4} />
      {/* Mango and strawberry */}
      <path d="M72 184C66 160 92 142 114 152C134 162 126 198 100 204C86 206 76 198 72 184Z" fill="#EB8424" />
      <path d="M72 184C66 160 92 142 114 152C98 158 84 172 84 200C78 196 74 192 72 184Z" fill="#F6BC45" />
      <path d="M80 172C84 163 92 158 99 156.5" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.8} />
      <path d="M112 152C114 142 126 138 136 142C134 151 123 156 112 152Z" fill="#7C8F3A" />
      <path d="M112 152C120 149 128 145 136 142" fill="none" stroke="#3E4C18" strokeWidth={1.8} />
      <path d="M112 184C118 176 134 177 137 187C139 198 126 210 119 209C112 207 107 193 112 184Z" fill="#C9203B" />
      <path d="M112 184C115 180 120 178 124 178.5C118 186 116 198 119 209C112 207 107 193 112 184Z" fill="#fff" opacity={0.25} />
      <path d="M113 182L121 185L125 180L129 186L136 184L131 177L124 173L117 176Z" fill="#6F7B2E" />
      {[[120, 192], [128, 193], [122, 200], [129, 200]].map(([x = 0, y = 0]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={1.2} ry={1.8} fill="#F9DDA0" />
      ))}
    </>
  );
}

/** Syrup: clear glass, so the neck shows where the syrup stops. */
function SyrupBottle() {
  const body: Solid = { cx: 100, y0: 132, a: 47, y1: 246, b: 47, tilt: 0.14 };
  const label = slice(body, 156, 228, 4.6);
  const cap: Solid = { cx: 100, y0: 12, a: 17, y1: 42, b: 18 };
  return (
    <>
      <Shadow rx={62} />
      {/* Glass, then syrup inside it */}
      <path d="M81 40H119V78C119 104 151 108 151 138V244A51 7.5 0 0 1 49 244V138C49 108 81 104 81 78Z" fill="#fff" opacity={0.42} />
      <path d="M86 70H114V80C114 108 147 110 147 140V242A47 6.6 0 0 1 53 242V140C53 110 86 108 86 80Z" fill="#D07A24" />
      <path d="M53 200V242A47 6.6 0 0 0 147 242V200C130 214 104 196 84 208C70 214 60 206 53 200Z" fill="#A85714" />
      <path d="M106 86C112 110 137 114 137 140V247C143 246 147 244 147 242V140C147 110 114 108 114 80V72Z" fill="#1b0b04" opacity={0.2} />
      <ellipse cx={100} cy={70} rx={14} ry={3.4} fill="#F0B45E" />
      <path d="M86 70A14 3.4 0 0 0 114 70" fill="none" stroke="#fff" strokeWidth={1.6} opacity={0.8} />
      <path d="M91 78C91 106 62 112 61 140V150" fill="none" stroke="#fff" strokeWidth={5.5} strokeLinecap="round" opacity={0.7} />
      <path d="M99 88C97 104 78 114 73 130" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" opacity={0.5} />
      <path d="M141 134V150" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.6} />
      <path d="M85 46V64" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.9} />
      <path d="M81 42V78C81 104 49 108 49 138V244M119 42V78C119 104 151 108 151 138V244" fill="none" stroke="#fff" strokeWidth={2} opacity={0.75} />
      <path d="M54 246A47 6.6 0 0 0 146 246" fill="none" stroke="#fff" strokeWidth={4} opacity={0.5} />
      <path d={lane({ ...body, y0: 228 }, -0.84, -0.64)} fill="#fff" opacity={0.45} />
      {/* Cap */}
      <Can cx={100} y0={40} a={20} y1={47} b={20} fill="#C99A45" top="#EBC67F" />
      <Can {...cap} fill="#DDB15F" top="#F3D79B">
        <Ribs of={cap} n={11} opacity={0.34} />
      </Can>
      {/* Label */}
      <Can {...label} fill={CREAM} gloss={0.7} shade={0.8} />
      <path d={front(slice(label, 156, 162))} fill={ESPRESSO} />
      <path d={front(slice(label, 222, 228))} fill={ESPRESSO} />
      <path d="M100 170C112 188 119 197 119 208A19 18 0 0 1 81 208C81 197 88 188 100 170Z" fill="#A3173A" />
      <path d="M100 170C112 188 119 197 119 208A19 18 0 0 1 103 225.5C112 214 110 192 100 170Z" fill="#1b0b04" opacity={0.24} />
      <path d="M88 206C88 200 91 194 95 188" stroke="#fff" strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.75} />
    </>
  );
}

const PACKS: Record<LayerId, () => React.ReactNode> = {
  coffee: BeanBag,
  tea: TeaBox,
  frappe: PowderBag,
  smoothie: SmoothieBottle,
  syrup: SyrupBottle,
};

export function Pack({ id, className }: { id: LayerId; className?: string }) {
  const Art = PACKS[id];
  return (
    <svg viewBox="14 2 176 264" aria-hidden="true" focusable="false" className={className}>
      <Art />
    </svg>
  );
}
