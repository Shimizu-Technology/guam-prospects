import { BLUSH, DEEP, ICE, INK, MID, RED, WHITE, flecks, many, swell } from "./ink";
import { At, DEEPS, FINE, Fill, HALF, Line, PALE, Rim, Shape } from "./Marks";

function Hook({ x, y, h = 34 }: { x: number; y: number; h?: number }) {
  const d = `M${x} ${y - h}V${y - 6}C${x} ${y + 10} ${x - 15} ${y + 10} ${x - 15} ${y - 2}`;
  return (
    <>
      <Line d={d} s={ICE} w={7} />
      <Line d={d} s={INK} w={3} />
    </>
  );
}

/** A hung rib: eight bones curving out of the meat, fat cap on the outside. 160 x 250. */
export function BeefRib() {
  const meat = "M74 34C102 26 134 44 143 84C153 130 150 188 128 222C112 246 82 246 74 226C66 204 80 190 78 160C76 128 62 108 60 78C59 56 62 38 74 34Z";
  const cap = "M92 31C122 36 140 58 146 98C152 146 146 196 126 224C119 234 110 239 101 240C124 214 134 180 132 138C130 92 116 56 92 31Z";
  const bone = (i: number) => {
    const y = 58 + i * 23;
    return `M${100 + Math.sin(i / 2.4) * 8} ${y + 4}C70 ${y - 8} 40 ${y - 4} ${18 + Math.abs(i - 3) * 2.4} ${y + 18}`;
  };
  const bones = [0, 1, 2, 3, 4, 5, 6, 7].map(bone);
  return (
    <>
      <Rim d={meat} />
      {bones.map((d) => (
        <Line key={d} d={d} s={ICE} w={18} />
      ))}
      <Hook x={98} y={42} />
      <Shape d={meat} f={RED} />
      <Fill d={meat} f={DEEPS} o={0.55} />
      <Shape d={cap} f={BLUSH} w={1.6} />
      <Fill d={many(13, (t) => swell(104 + t * 24 - t * t * 22, 48 + t * 176, 124 + t * 12 - t * t * 16, 50 + t * 172, 142 - (t - 0.5) ** 2 * 40, 66 + t * 156, 1.1))} f={DEEP} o={0.65} />
      {bones.map((d, i) => (
        <g key={d}>
          <Line d={d} w={13} />
          <Line d={d} s={WHITE} w={8.6} />
          <Line d={d} s={MID} w={2} t="translate(0 2.6)" o={0.8} />
          <circle cx={18 + Math.abs(i - 3) * 2.4} cy={58 + i * 23 + 18} r={5.4} fill={BLUSH} stroke={INK} strokeWidth={2} />
        </g>
      ))}
      <Fill d={many(8, (t) => swell(82, 72 + t * 161, 92, 70 + t * 161, 106 + Math.sin(t * 3) * 8, 74 + t * 161, 2.2))} f={DEEP} />
    </>
  );
}

/** A hung loin with the T-bone showing at the cut end. 130 x 250. */
export function BeefLoin() {
  const side = "M54 30C76 24 92 40 98 70C106 106 118 140 120 186L16 190C14 140 26 104 32 72C36 48 42 34 54 30Z";
  const face = "M14 190C12 162 38 150 68 151C100 152 122 166 121 190C120 224 98 246 66 246C36 246 15 222 14 190Z";
  return (
    <>
      <Rim d={side} />
      <Rim d={face} />
      <Hook x={70} y={40} />
      <Shape d={side} f={BLUSH} />
      <Fill d="M52 34C40 48 36 70 34 92C28 118 18 146 18 180C34 160 40 128 44 98C46 74 48 52 60 34Z" f={RED} />
      <Fill d={many(16, (t) => swell(78 + t * 14, 40 + t * 104, 98 + t * 14, 52 + t * 104, 94 + t * 26, 74 + t * 104, 1.3))} f={DEEP} o={0.7} />
      <Fill d={many(9, (t) => swell(62 + t * 4, 46 + t * 90, 70 + t * 5, 58 + t * 92, 68 + t * 6, 78 + t * 92, 0.9))} f={DEEP} o={0.45} />
      <Shape d={face} f={BLUSH} w={2.8} />
      <Shape d="M26 188C26 170 42 162 58 164C62 176 60 196 56 214C40 218 26 206 26 188Z" f={RED} w={1.4} />
      <Shape d="M74 164C94 162 110 172 110 190C110 214 94 232 74 234C66 212 68 186 74 164Z" f={RED} w={1.4} />
      <Shape d="M42 158C56 152 80 152 96 158C88 166 76 164 73 172C68 192 68 216 70 234C66 238 62 236 61 230C58 208 62 186 60 172C56 164 48 166 42 158Z" w={1.8} />
      <Fill d={flecks(5, 16, 90, 198, 14, 26, 11, 1.1, 1.2)} f={WHITE} />
      <Fill d={flecks(9, 8, 42, 190, 11, 15, 9, 1, 1.4)} f={WHITE} />
      <Line d="M66 178V222" s={MID} w={1.6} />
    </>
  );
}

/** A boneless ribeye, tied, cut face to the front. 170 x 160. */
export function BeefRibeye() {
  const roll = "M60 22C96 2 150 12 160 44C168 72 152 104 124 124L30 118Z";
  const face = "M20 78C18 44 46 24 78 28C116 32 138 58 134 94C130 128 102 150 68 146C38 142 22 116 20 78Z";
  return (
    <>
      <Rim d={roll} />
      <Rim d={face} />
      <Shape d={roll} f={BLUSH} />
      <Fill d={many(12, (t) => swell(98 + t * 40, 22 + t * 4, 140 + t * 20, 44 + t * 18, 136 + t * 22, 92 - t * 12, 1.4))} f={DEEP} o={0.75} />
      <Line d="M92 14C128 28 142 62 134 108M120 11C150 28 158 56 150 90" s={WHITE} w={4.2} />
      <Line d="M92 14C128 28 142 62 134 108M120 11C150 28 158 56 150 90" w={1.4} />
      <Shape d={face} f={BLUSH} w={3} />
      <Shape d="M34 82C32 56 50 42 74 44C100 46 118 66 114 92C110 108 98 102 88 110C74 122 38 118 34 82Z" f={RED} w={1.5} />
      <Shape d="M96 112C106 108 116 106 122 100C120 118 104 134 82 136C66 136 52 132 46 122C62 128 84 126 96 112Z" f={RED} w={1.5} />
      <Fill d="M100 58C116 70 118 88 112 98C104 104 96 100 88 108C74 120 50 116 40 100C62 110 82 104 92 92C100 82 102 70 100 58Z" f={DEEPS} />
      <Fill d={flecks(31, 26, 72, 80, 32, 28, 15, 1.7, 0.6)} f={WHITE} />
      <Fill d={flecks(12, 7, 84, 127, 24, 4, 9, 1.1, -0.3)} f={WHITE} />
      <Shape d="M88 100C96 96 102 100 100 106C96 112 86 110 88 100Z" f={WHITE} w={1.2} />
    </>
  );
}

/** Top round: the big haunch, hung by the shank. 170 x 270. */
export function BeefTopRound() {
  const leg = "M76 22C90 16 100 26 100 42C102 70 124 88 142 120C162 158 158 214 126 242C98 264 52 262 28 234C4 204 10 150 34 116C54 90 66 66 64 42C64 32 68 26 76 22Z";
  const face = "M20 196C22 160 54 140 92 142C130 144 152 168 148 202C144 236 114 256 80 254C44 252 18 230 20 196Z";
  return (
    <>
      <Rim d={leg} />
      <Hook x={84} y={36} />
      <Shape d={leg} f={RED} w={2.8} />
      <Fill d="M88 26C96 30 96 42 98 54C104 76 124 94 138 122C148 142 152 168 148 192C140 160 124 134 106 112C92 92 86 58 88 26Z" f={BLUSH} />
      <Fill d={many(16, (t) => swell(66 - t * 34, 66 + t * 84, 74 - t * 24, 84 + t * 66, 90 + t * 22, 82 + t * 64, 1.7))} f={DEEP} />
      <Fill d={many(9, (t) => swell(104 + t * 34, 74 + t * 72, 118 + t * 28, 88 + t * 74, 126 + t * 24, 118 + t * 72, 1.3))} f={DEEP} o={0.7} />
      <Shape d={face} f={BLUSH} w={2.8} />
      <Shape d="M32 196C34 168 60 152 92 154C122 156 140 176 136 202C132 228 108 244 80 242C52 240 30 224 32 196Z" f={RED} w={1.5} />
      <Fill d="M126 168C142 186 136 224 108 238C84 248 52 240 40 222C70 234 100 226 114 208C124 194 128 182 126 168Z" f={DEEPS} />
      <Line d="M34 200C54 190 62 206 76 208M136 196C118 188 112 200 100 202M92 154C86 168 90 176 88 184M84 242C80 230 86 222 84 216" s={BLUSH} w={3.4} />
      <Shape d="M70 200C70 188 80 182 90 184C102 186 106 194 102 204C98 214 72 214 70 200Z" w={2} />
      <Shape d="M79 199C80 193 88 192 93 196C96 202 80 206 79 199Z" f={BLUSH} w={1.3} />
      <Fill d={flecks(77, 14, 62, 178, 20, 12, 10, 1, 0.3)} f={BLUSH} />
    </>
  );
}

/** Sliced bacon fanned off the slab. 230 x 120. */
export function Bacon() {
  const strip = "M0 8C12 -4 22 10 34 4C46 -2 56 10 68 4C82 -2 92 8 106 2C118 -2 130 4 132 14C134 28 130 40 120 44C108 48 98 38 86 44C74 50 62 38 50 44C38 50 26 38 14 46C2 48 -4 40 -4 28C-4 20 -4 12 0 8Z";
  return (
    <>
      <Shape d="M88 26L206 14L222 58L206 104L120 108Z" f={BLUSH} />
      <Fill d="M206 14L222 58L206 104L196 60Z" f={DEEPS} />
      <Line d="M96 40L200 30M100 54L212 46M106 70L214 64M112 86L210 82" s={RED} w={6} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <At key={i} x={72 - i * 9} y={14 + i * 8.6} r={-7 + i * 1.6}>
          <Shape d={strip} f={BLUSH} w={2.2} />
          <path d="M0 14C12 4 22 18 34 12C46 6 56 18 68 12C82 6 92 16 106 10C116 6 126 8 130 14" fill="none" stroke={RED} strokeWidth={8} strokeLinecap="round" />
          <path d="M-1 32C12 24 24 36 36 30C48 24 60 36 72 30C84 24 96 32 108 28C116 26 124 28 128 30" fill="none" stroke={RED} strokeWidth={5.5} strokeLinecap="round" />
          <Fill d={many(9, (t) => swell(8 + t * 108, 36, 14 + t * 108, 40, 10 + t * 108, 45, 0.9))} f={DEEP} />
        </At>
      ))}
    </>
  );
}

const PRAWN = "M10 44C2 24 14 4 38 2C62 0 80 16 80 38C80 58 66 72 48 74L42 82L34 74L22 80L28 68L16 68L30 60C44 60 54 52 54 40C54 28 44 24 36 28C28 32 26 40 28 48Z";
function Prawn({ x, y, r = 0, s = 1, flip, bare }: { x: number; y: number; r?: number; s?: number; flip?: boolean; bare?: boolean }) {
  return (
    <At x={x} y={y} r={r} s={s} sx={flip ? -s : s}>
      {!bare && (
        <>
          <Line d="M16 40C2 30 -6 12 -4 -12M18 44C-6 36 -18 20 -20 -4" s={ICE} w={4.4} />
          <Line d="M16 40C2 30 -6 12 -4 -12M18 44C-6 36 -18 20 -20 -4" s={RED} w={2} />
        </>
      )}
      <Shape d={PRAWN} f={RED} />
      <Fill d="M38 5C60 4 77 18 77 38C77 54 66 68 50 71C62 60 66 50 64 36C62 20 52 10 38 5Z" f={DEEPS} />
      <Line d="M34 3C30 14 34 22 42 26M54 6C46 16 46 22 50 29M70 17C58 22 54 28 54 35M79 34C68 34 60 38 54 42M76 53C68 48 60 48 52 50M63 67C60 60 54 56 46 56" s={BLUSH} w={2.6} />
      <Line d="M30 46C26 52 20 54 14 52M34 48C32 54 28 58 22 60" w={2} />
      <circle cx={18} cy={32} r={3.6} fill={INK} />
      <circle cx={17} cy={31} r={1.2} fill={WHITE} />
      <Line d="M22 16C28 9 36 8 42 8" s={WHITE} w={2.4} />
    </At>
  );
}

/** Whole shrimp heaped on ice. 220 x 160. */
export function Shrimp() {
  const heap = "M8 126C14 92 40 60 74 44C110 28 152 40 178 66C200 88 214 108 216 128Z";
  return (
    <>
      <Rim d={heap} />
      <Shape d={heap} f={ICE} w={2} />
      <Line d="M22 110L46 84L62 104L34 122ZM178 78L200 104L176 116L160 96ZM100 104L122 90L140 110L118 124Z" s={MID} w={1.6} />
      <Prawn x={112} y={12} r={14} s={0.86} bare />
      <Prawn x={98} y={26} r={-4} s={0.92} flip />
      <Prawn x={138} y={54} r={8} s={0.9} />
      <Prawn x={96} y={62} r={-14} s={0.94} bare />
      <Prawn x={78} y={60} r={-2} s={0.86} flip bare />
      <Shape d="M0 124H220L212 158H8Z" />
      <Fill d="M0 124H220L217 136H3Z" f={ICE} />
      <Line d="M4 141H216" />
      <Fill d="M150 141H215L212 157H142Z" f={FINE} />
    </>
  );
}

/** A lobster from above. 230 x 230. */
export function Lobster() {
  const claw = "M54 74C34 76 10 58 8 32C7 12 22 0 36 4C28 16 32 28 42 36C42 22 50 10 62 12C76 28 74 58 62 72Z";
  const arm = "M94 104C78 102 66 94 60 78L70 68C76 80 86 86 100 88Z";
  const legs = many(4, (_, i) => `M94 ${114 + i * 9}C70 ${106 + i * 11} 56 ${116 + i * 13} 38 ${130 + i * 17}`);
  const body = "M115 58C104 62 94 78 91 100C88 124 94 142 102 150L128 150C136 142 142 124 139 100C136 78 126 62 115 58Z";
  const half = (
    <>
      <Line d={legs} s={ICE} w={9} />
      <Rim d={claw} />
      <Rim d={arm} />
      <Line d={legs} w={5.8} />
      <Line d={legs} s={RED} w={3} />
      <Shape d={arm} f={RED} />
      <Line d="M76 84L84 96M88 88L92 102" w={1.6} />
      <Shape d={claw} f={RED} w={2.6} />
      <Fill d="M62 14C74 28 74 56 62 70C56 74 46 74 38 70C54 66 62 44 62 14Z" f={DEEPS} />
      <Fill d={flecks(3, 9, 32, 48, 12, 10, 5, 1.4)} f={DEEP} />
      <Line d="M14 28C15 18 20 12 27 9M50 22C52 18 56 16 60 16" s={WHITE} w={2.8} />
      <Line d="M42 36C44 44 50 48 56 50M34 24L38 22M35 30L39 28" w={1.6} />
    </>
  );
  const tail = [0, 1, 2, 3, 4, 5].map((i) => {
    const y = 146 + i * 9.5;
    const w = 25 - i * 2;
    return `M${115 - w} ${y}C${115 - w - 5} ${y + 5} ${115 - w - 3} ${y + 12} ${115 - w + 3} ${y + 13}C${115 - 8} ${y + 17} ${115 + 8} ${y + 17} ${115 + w - 3} ${y + 13}C${115 + w + 3} ${y + 12} ${115 + w + 5} ${y + 5} ${115 + w} ${y}Z`;
  });
  const fan = "M106 206C92 204 80 212 76 226C90 230 102 226 108 214M124 206C138 204 150 212 154 226C140 230 128 226 122 214M104 208C96 214 94 226 98 236C108 236 114 224 115 212M126 208C134 214 136 226 132 236C122 236 116 224 115 212";
  return (
    <>
      <Line d="M110 66C96 44 98 18 84 -10M120 66C134 44 132 18 146 -10" s={ICE} w={5} />
      <Line d="M110 66C96 44 98 18 84 -10M120 66C134 44 132 18 146 -10" s={RED} w={2.6} />
      {half}
      <g transform="translate(230 0) scale(-1 1)">{half}</g>
      <Rim d={fan} />
      {tail.map((d) => (
        <Rim key={d} d={d} />
      ))}
      <Rim d={body} />
      <Shape d={fan} f={RED} />
      <Line d="M84 222L104 212M146 222L126 212M103 230L111 214M127 230L119 214" s={BLUSH} w={2} />
      {[...tail].reverse().map((d) => (
        <Shape key={d} d={d} f={RED} w={2.2} />
      ))}
      <Fill d={many(6, (t) => swell(121, 150 + t * 48, 134 - t * 8, 150 + t * 48, 136 - t * 9, 158 + t * 48, 3))} f={DEEP} />
      <Line d={many(6, (t) => `M${100 + t * 6} ${151 + t * 48}C${106 + t * 4} ${154 + t * 48} 112 ${155 + t * 48} 116 ${155 + t * 48}`)} s={BLUSH} w={2} />
      <Shape d={body} f={RED} w={2.8} />
      <Fill d="M118 62C132 72 138 96 137 112C136 132 132 142 126 148H112C126 132 126 92 118 62Z" f={DEEPS} />
      <Line d="M96 116C104 108 126 108 134 116M115 112V148" w={1.6} />
      <Line d="M98 96C100 84 104 76 109 71" s={WHITE} w={3} />
      <Fill d="M108 74L115 50L122 74Z" f={RED} />
      <Line d="M108 74L115 50L122 74" w={2} />
      <circle cx={104} cy={76} r={4} fill={INK} />
      <circle cx={126} cy={76} r={4} fill={INK} />
      <circle cx={103} cy={75} r={1.3} fill={WHITE} />
      <circle cx={125} cy={75} r={1.3} fill={WHITE} />
    </>
  );
}

/** Crab legs, a cluster with the claw. 210 x 170. */
export function CrabLegs() {
  const leg = (x: number, y: number, r: number, s: number) => {
    const parts = ["M0 -10C24 -16 50 -15 70 -9L72 8C50 13 24 14 0 10Z", "M70 -9C84 -13 104 -11 122 -5L122 7C104 12 84 13 72 8Z", "M122 -4C144 -4 162 6 172 22C152 16 134 12 122 7Z"];
    return (
      <At key={r} x={x} y={y} r={r} s={s}>
        {parts.map((d) => (
          <Rim key={d} d={d} />
        ))}
        {parts.map((d, i) => (
          <Shape key={d} d={d} f={i === 2 ? BLUSH : RED} w={2.3} />
        ))}
        <Fill d="M4 1C24 4 50 4 70 0L71 7C50 12 24 13 2 9ZM74 1C90 4 108 3 121 1V6C104 11 88 12 74 7Z" f={BLUSH} />
        <Fill d={many(7, (t) => swell(8 + t * 58, 2, 12 + t * 58, 6, 10 + t * 58, 10, 1))} f={DEEP} />
        <Line d="M8 -6C26 -11 46 -10 62 -6M78 -6C92 -9 106 -7 116 -3" s={WHITE} w={2.2} />
        <Fill d={flecks(Math.abs(r) + 11, 6, 38, -3, 26, 4, 4, 1.2)} f={DEEP} />
      </At>
    );
  };
  const hub = "M10 132C-4 118 -2 98 12 92C8 76 24 64 38 70C50 62 66 72 64 86C74 94 74 108 66 114C70 128 58 140 46 134C38 144 18 144 10 132Z";
  return (
    <g transform="translate(0 18)">
      {leg(40, 84, -58, 0.84)}
      {leg(52, 90, -33, 0.95)}
      {leg(58, 104, -10, 0.96)}
      {leg(50, 122, 12, 0.92)}
      <Rim d={hub} />
      <Shape d={hub} f={RED} w={2.6} />
      <Fill d="M64 86C74 94 74 108 66 114C70 128 58 140 46 134C38 144 18 144 10 132C34 134 56 118 64 86Z" f={DEEPS} />
      <Line d="M14 94C24 92 32 98 34 106M38 72C36 82 40 92 48 96M64 88C56 92 52 98 54 106M64 114C56 112 48 114 44 120" w={1.8} />
      <Shape d="M2 112C2 102 12 98 20 102C30 106 32 118 26 126C20 134 6 128 2 112Z" f={WHITE} w={1.8} />
      <Fill d={many(5, (t) => swell(6 + t * 18, 106 + t * 4, 9 + t * 16, 114 + t * 3, 9 + t * 14, 122 + t * 2, 1.2))} f={RED} />
      <Line d="M20 84C24 78 30 75 36 76" s={WHITE} w={2.6} />
    </g>
  );
}

/** Cod fillets, laid head to tail in a tray. 230 x 120. */
export function Cod() {
  const fillet = "M2 34C10 12 46 0 92 4C130 8 162 20 196 20C200 28 198 36 192 40C158 44 128 56 88 58C44 60 6 54 2 34Z";
  const one = (x: number, y: number, r: number, flip = false) => (
    <At key={y} x={x} y={y} r={r} sx={flip ? -1 : 1}>
      <Rim d={fillet} w={5} />
      <Shape d={fillet} w={2.5} />
      <Fill d="M6 40C30 54 80 54 122 42C152 34 174 32 194 32C194 36 194 38 190 40C158 44 128 56 88 58C44 60 12 54 6 40Z" f={PALE} />
      <Fill d={many(10, (t) => swell(24 + t * 132, 14 + t * 6, 38 + t * 128, 30 + t * 1, 22 + t * 138, 46 - t * 8, 1.6 - t * 0.7))} f={MID} />
      <Line d="M10 32C50 26 120 32 192 29" s={MID} w={1.4} />
      <Line d="M20 18C40 8 70 7 96 9" s={BLUSH} w={3} />
    </At>
  );
  return (
    <>
      <Rim d="M4 84H226L214 118H16Z" />
      {one(18, 6, 2)}
      {one(216, 24, -5, true)}
      {one(8, 44, 1)}
      <Shape d="M2 82H228L216 118H14Z" f={ICE} w={2.6} />
      <Fill d="M150 84H226L215 117H140Z" f={FINE} />
      <Line d="M8 92H222" />
      <Fill d={flecks(8, 14, 90, 104, 68, 6, 10, 1.2, 0)} f={WHITE} />
    </>
  );
}

function Croissant({ x, y, r = 0, s = 1 }: { x: number; y: number; r?: number; s?: number }) {
  const lobes = [
    "M2 62C-4 48 6 34 22 30L34 52C24 54 16 62 12 70C8 70 4 68 2 62Z",
    "M18 32C26 14 42 6 54 8L60 48C48 46 38 50 30 56Z",
    "M116 62C122 48 112 34 96 30L84 52C94 54 102 62 106 70C110 70 114 68 116 62Z",
    "M100 32C92 14 76 6 64 8L58 48C70 46 80 50 88 56Z",
    "M42 10C50 0 68 0 76 10C82 24 78 42 72 50C62 44 56 44 46 50C40 40 36 24 42 10Z",
  ];
  return (
    <At x={x} y={y} r={r} s={s}>
      {lobes.map((d) => (
        <Rim key={d} d={d} w={8} />
      ))}
      {lobes.map((d) => (
        <Shape key={d} d={d} f={BLUSH} w={2.4} />
      ))}
      <Fill d={many(7, (t) => swell(46 + t * 26, 9 - Math.sin(t * 3.14) * 5, 45 + t * 28, 24, 49 + t * 20, 44, 1.2)) + many(5, (t) => swell(22 + t * 26, 32 - t * 20, 28 + t * 24, 42 - t * 8, 34 + t * 20, 52 - t * 6, 1.1)) + many(5, (t) => swell(96 - t * 26, 32 - t * 20, 90 - t * 24, 42 - t * 8, 84 - t * 20, 52 - t * 6, 1.6))} f={DEEP} />
      <Fill d="M100 32C112 36 120 48 116 62C112 70 108 70 106 70C108 56 106 44 96 38Z" f={DEEPS} />
      <Line d="M50 8C54 5 60 4 66 5M26 27C30 20 36 15 42 13" s={WHITE} w={3} />
    </At>
  );
}

/** Croissants and a fruit danish on a baker's rack. 230 x 120. */
export function Pastries() {
  return (
    <>
      <Croissant x={62} y={0} s={0.98} r={-3} />
      <Croissant x={0} y={36} s={0.98} r={-6} />
      <At x={176} y={76}>
        <Rim d="M-56 0C-56 -20 -30 -32 0 -32C30 -32 52 -20 52 0C52 20 30 28 0 28C-30 28 -56 20 -56 0Z" />
        <Shape d="M-56 0C-56 -20 -30 -32 0 -32C30 -32 52 -20 52 0C52 20 30 28 0 28C-30 28 -56 20 -56 0Z" f={BLUSH} />
        <Line d="M-50 6C-40 -18 -14 -24 8 -22C32 -20 44 -8 42 4C40 14 18 20 -2 18C-24 16 -34 8 -30 -2C-26 -10 -8 -14 6 -12" w={1.8} />
        <Shape d="M-20 0C-20 -10 -8 -13 4 -12C20 -11 28 -4 26 4C22 12 8 13 -4 12C-14 11 -20 8 -20 0Z" f={RED} w={1.8} />
        <Line d="M-12 -4C-6 -8 2 -9 8 -8" s={WHITE} w={2.6} />
        <Line d="M-46 -8L-34 2M-30 -22L-22 -8M-4 -28L-2 -13M24 -26L16 -10M44 -14L28 -4M48 6L30 6" s={WHITE} w={3} />
      </At>
    </>
  );
}

/** A stack of waffles with one stood up in front. 180 x 140. */
export function Waffles() {
  const round = "M66 78C66 42 88 18 116 18C146 18 168 44 168 78C168 112 146 136 116 136C88 136 66 112 66 78Z";
  return (
    <>
      <Rim d="M4 66C4 56 40 50 70 52C100 54 124 58 124 68V126C124 136 90 140 62 140C30 140 4 134 4 124Z" />
      <Rim d={round} />
      {[4, 3, 2, 1, 0].map((i) => (
        <g key={i} transform={`translate(0 ${i * 14.5})`}>
          <Shape d="M4 64C4 54 34 49 64 49C96 49 124 54 124 64V72C124 82 96 88 64 88C34 88 4 82 4 72Z" f={BLUSH} w={2.2} />
          <Fill d={many(16, (t) => swell(8 + t * 72, 72 + Math.sin(t * 2.6) * 7, 8 + t * 72, 77 + Math.sin(t * 2.6) * 7, 8 + t * 72, 82 + Math.sin(t * 2.4) * 5, 1.4))} f={DEEP} />
        </g>
      ))}
      <Shape d={round} f={BLUSH} w={2.8} />
      <Shape d="M74 78C74 48 92 27 116 27C142 27 160 49 160 78C160 106 142 127 116 127C92 127 74 106 74 78Z" f={WHITE} w={1.4} />
      <g clipPath="url(#qd-clip-waffle)">
        {[0, 1, 2, 3, 4, 5].flatMap((r) =>
          [0, 1, 2, 3, 4].map((c) => {
            const x = 73 + c * 18;
            const y = 24 + r * 18;
            return (
              <g key={`${r}${c}`}>
                <path d={`M${x + 3} ${y + 3}h12v12h-12z`} fill={RED} stroke={INK} strokeWidth={1.3} />
                <path d={`M${x + 3} ${y + 3}h12l-4 4h-4v4l-4 4z`} fill={DEEP} />
              </g>
            );
          }),
        )}
      </g>
      <Fill d="M150 34C178 60 172 112 138 132C156 104 160 66 150 34Z" f={HALF} o={0.5} />
    </>
  );
}

/** Drumsticks in a pile: pale skin, red where it's cut away from the bone. 216 x 122. */
export function Chicken() {
  const bone = "M66 27L25 30C22 19 7 21 8 33C-1 37 2 51 13 50C16 60 29 57 28 46L66 47Z";
  const meat = "M52 25C66 21 78 10 98 4C130 -5 164 10 168 40C171 68 142 84 112 78C90 74 72 58 54 50C46 44 45 30 52 25Z";
  const leg = (x: number, y: number, r: number) => (
    <At key={x} x={x} y={y} r={r}>
      <Rim d={bone} />
      <Rim d={meat} />
      <Shape d={bone} w={2.4} />
      <Fill d="M12 46C24 44 40 42 62 42V47L28 46C28 56 16 58 12 46Z" f={PALE} />
      <Shape d={meat} f={BLUSH} w={2.6} />
      <Fill d="M52 25C62 23 70 17 78 12C70 26 70 44 80 62C70 57 62 53 54 50C46 44 45 30 52 25Z" f={RED} />
      <Fill d={many(5, (t) => swell(54 + t * 18, 27 - t * 9, 51 + t * 16, 38, 56 + t * 18, 49 + t * 9, 1.1))} f={DEEP} />
      <Fill d="M166 30C176 66 142 84 112 78C98 75 88 68 78 62C104 68 148 66 166 30Z" f={RED} />
      <Fill d="M166 30C176 66 142 84 112 78C98 75 88 68 78 62C104 68 148 66 166 30Z" f={DEEPS} />
      <Fill d={many(9, (t) => swell(92 + t * 58, 58 + Math.sin(t * 3) * 5 - t * 8, 98 + t * 56, 50 - t * 4, 102 + t * 52, 40 - t * 4, 1))} f={DEEP} o={0.8} />
      <Fill d={flecks(Math.round(x) + 11, 13, 122, 28, 30, 13, 4, 1.2, 0.3)} f={RED} />
      <Line d="M92 15C104 9 118 7 130 9" s={WHITE} w={4} />
      <Shape d={meat} f="none" w={2.6} />
    </At>
  );
  return (
    <>
      {leg(48, 2, 8)}
      {leg(2, 22, -6)}
      {leg(44, 40, 1)}
    </>
  );
}
