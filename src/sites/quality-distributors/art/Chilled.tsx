import { BLUE, BLUSH, DEEP, ICE, INK, MID, RED, WHITE, many, swell, turn } from "./ink";
import { At, BLUES, DEEPS, FINE, Fill, HALF, Line, PALE, Shape } from "./Marks";

/** A churn, a gallon jug and two bottles. 260 x 280. */
export function Milk() {
  const churn = "M34 78C34 66 48 60 50 48L52 30H112L114 48C116 60 130 66 130 78V262C130 274 34 274 34 262Z";
  return (
    <>
      <Shape d={churn} f={ICE} w={3.2} />
      <Fill d="M104 32H112L114 48C116 60 130 66 130 78V262C130 270 112 272 96 272C106 210 108 120 98 66C104 58 106 46 104 32Z" f={HALF} />
      <Fill d={turn(82, 46, 78, 262, 6, -1.4, -0.75, 7, 1.4)} f={BLUE} />
      <Line d="M58 82V256M64 84V240" s={WHITE} w={5} />
      <Shape d="M42 14C42 4 122 4 122 14V28C122 38 42 38 42 28Z" f={WHITE} w={3} />
      <Fill d="M98 8C112 9 122 11 122 14V28C122 32 112 34 98 35Z" f={HALF} />
      <Line d="M42 15C42 24 122 24 122 15" w={1.6} />
      <Shape d="M70 6C70 -8 94 -8 94 6" f="none" w={4} />
      <Shape d="M34 92H22C14 92 14 128 22 128H34M130 92H142C150 92 150 128 142 128H130" f="none" w={7} />
      <Line d="M34 92H22C14 92 14 128 22 128H34M130 92H142C150 92 150 128 142 128H130" s={WHITE} w={2.4} />
      <Line d="M34 80C34 90 130 90 130 80M34 90C34 100 130 100 130 90M34 226C34 236 130 236 130 226M34 238C34 248 130 248 130 238" w={2} />
      <Shape d="M160 158C160 146 176 144 178 132V124H204V132C206 142 246 142 246 164V262C246 272 160 272 160 262Z" w={3} />
      <Fill d="M222 146C236 148 246 152 246 164V262C246 268 236 270 222 271Z" f={FINE} />
      <Shape d="M176 108H206V126H176Z" f={RED} w={2.6} />
      <Line d="M182 110V124M188 110V124M194 110V124M200 110V124" s={DEEP} w={1.6} />
      <Shape d="M210 160C226 154 236 160 236 174V206C236 220 222 222 218 212L214 176C214 168 212 164 210 160Z" f={ICE} w={2.4} />
      <Shape d="M160 218H214C222 218 246 214 246 214V254H160Z" f={BLUE} w={2} />
      <Line d="M170 232H224M170 241H206" s={WHITE} w={3} />
      <Line d="M170 168V208" s={ICE} w={6} />
    </>
  );
}

/** Butter: two wrapped blocks and an open one with pats cut off it. 240 x 160. */
export function Butter() {
  const block = (x: number, y: number) => (
    <At key={`${x}-${y}`} x={x} y={y}>
      <Shape d="M0 16L18 0H128L110 16Z" w={2.4} />
      <Shape d="M0 16H110V56H0Z" f={BLUE} w={2.6} />
      <Shape d="M110 16L128 0V40L110 56Z" f={ICE} w={2.4} />
      <Fill d="M110 16L128 0V40L110 56Z" f={HALF} />
      <Shape d="M14 24H96V48H14Z" f={WHITE} w={0} s="none" />
      <Line d="M22 32H70M22 40H56" s={BLUE} w={3} />
      <circle cx={82} cy={36} r={7} fill={RED} />
      <Line d="M6 12L20 3M36 12L46 3" s={MID} />
    </At>
  );
  return (
    <>
      <Shape d="M0 104L30 84H238L216 104L226 148H12Z" f={WHITE} w={2.4} />
      <Fill d="M180 104H216L226 148H160Z" f={FINE} />
      <Line d="M0 104H216M40 104L34 148M150 104L158 148" w={1.2} />
      <Shape d="M62 74L84 56H214L194 74Z" f={WHITE} w={2.4} />
      <Shape d="M62 74H194V126H62Z" f={ICE} w={2.8} />
      <Shape d="M194 74L214 56V108L194 126Z" f={ICE} w={2.6} />
      <Fill d="M194 74L214 56V108L194 126Z" f={HALF} />
      <Fill d={many(9, (t) => swell(66, 80 + t * 40, 90 + t * 20, 82 + t * 40, 112 - t * 16, 80 + t * 41, 1.1))} f={MID} />
      <Line d="M88 74V126M104 74V126M120 74V126M136 74V126M152 74V126M168 74V126" s={MID} w={1.4} />
      <Shape d="M14 118L36 104H58L40 118Z" f={WHITE} w={2.2} />
      <Shape d="M14 118H40V130H14Z" f={ICE} w={2.2} />
      <Shape d="M40 118L58 104V116L40 130Z" f={MID} w={2.2} />
      <Shape d="M16 106L38 92H60L42 106Z" f={WHITE} w={2.2} />
      <Shape d="M16 106H42V118H16Z" f={ICE} w={2.2} />
      <Shape d="M42 106L60 92V104L42 118Z" f={MID} w={2.2} />
      {block(76, 6)}
    </>
  );
}

/** A wheel with a wedge out of it, and the wedge. 250 x 200. */
export function Cheese() {
  return (
    <>
      <Shape d="M8 70C8 34 58 10 118 10C180 10 230 34 230 70V146C230 182 180 206 118 206C58 206 8 182 8 146Z" f={RED} w={3.2} />
      <Fill d="M176 122C210 112 230 94 230 70V146C230 170 210 188 176 199Z" f={DEEPS} />
      <Fill d={turn(118, 109, 74, 146, 50, -1.36, -0.6, 9, 1.8)} f={DEEP} />
      <Line d="M22 96C32 116 54 128 78 134" s={WHITE} w={4} />
      <Shape d="M8 70C8 34 58 10 118 10C180 10 230 34 230 70C230 106 180 130 118 130C58 130 8 106 8 70Z" f={ICE} w={3} />
      <Line d="M20 70C20 40 64 20 118 20C174 20 218 40 218 70C218 98 174 120 118 120C64 120 20 98 20 70Z" s={MID} w={1.6} />
      <Shape d="M118 70L96 129C130 134 176 128 200 112Z" f={BLUSH} w={0} s="none" />
      <Shape d="M118 70L94 129V205C100 206 110 206 118 206Z" f={WHITE} w={2.6} />
      <Shape d="M118 70L204 109V183C180 200 150 206 118 206Z" f={ICE} w={2.6} />
      <Fill d="M118 70L204 109V183C180 200 150 206 118 206Z" f={PALE} />
      <Fill d="M118 72L94 129V205L118 206Z" f={BLUES} o={0.5} />
      {[
        [146, 116, 9, 7],
        [178, 128, 7, 8],
        [138, 156, 7, 9],
        [168, 166, 11, 9],
        [186, 158, 5, 5],
        [142, 188, 6, 4],
        [106, 140, 4, 8],
        [104, 176, 4, 6],
      ].map(([x, y, rx, ry]) => (
        <g key={`${x}${y}`}>
          <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={MID} stroke={INK} strokeWidth={1.8} />
          <path d={`M${x! - rx! * 0.7} ${y! + 1}C${x! - rx! * 0.4} ${y! + ry! * 0.9} ${x! + rx! * 0.5} ${y! + ry! * 0.9} ${x! + rx! * 0.75} ${y!}`} fill="none" stroke={WHITE} strokeWidth={2} />
        </g>
      ))}
    </>
  );
}

function Tomato({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <At x={x} y={y} s={s}>
      <Shape d="M-30 2C-32 -18 -16 -28 0 -24C16 -28 32 -18 30 2C28 22 14 30 0 30C-14 30 -28 22 -30 2Z" f={RED} w={2.6} />
      <Fill d="M18 -22C28 -16 32 -6 30 4C28 22 14 30 0 30C18 20 24 0 18 -22Z" f={DEEPS} />
      <Line d="M-22 2C-22 -8 -16 -14 -8 -16" s={WHITE} w={3.4} />
      <Shape d="M0 -20L-14 -28L-6 -18L-16 -12L-2 -15L4 -4L6 -16L18 -14L8 -20L14 -30L3 -23L1 -34L-2 -23Z" f={BLUE} w={1.6} />
    </At>
  );
}

/** A slatted crate of greens, tomatoes, carrots and aubergine. 300 x 230. */
export function Produce() {
  const leaf = "M0 0C-26 -10 -44 -34 -38 -60C-46 -76 -28 -92 -14 -88C-6 -102 14 -100 20 -88C36 -90 48 -74 40 -60C46 -34 26 -10 0 0Z";
  const leaves = [
    [70, 112, -26, 1],
    [110, 104, 6, 1.12],
    [36, 124, -46, 0.86],
    [148, 116, 30, 0.96],
  ];
  return (
    <>
      {leaves.map(([x, y, r, s], i) => (
        <At key={i} x={x} y={y} r={r} s={s}>
          <Shape d={leaf} f={i % 2 ? ICE : BLUE} w={2.8} />
          <Fill d={leaf} f={i % 2 ? BLUES : FINE} o={0.5} />
          <Line d="M0 0C-2 -30 0 -60 2 -84M-1 -24C-12 -30 -22 -40 -28 -54M-1 -40C10 -46 20 -56 28 -68M-1 -52C-10 -58 -14 -66 -18 -76M0 -18C12 -24 24 -34 32 -48" s={i % 2 ? BLUE : WHITE} w={2} />
        </At>
      ))}
      {[0, 1, 2].map((i) => (
        <At key={i} x={208 + i * 26} y={128 - i * 4} r={14 + i * 16}>
          <Line d="M0 -52C-8 -72 -20 -82 -22 -96M0 -52C0 -74 -2 -88 2 -104M0 -52C8 -70 16 -80 24 -90" s={BLUE} w={4} />
          <Shape d="M-13 -48C-10 -58 10 -58 13 -48L8 20H-6Z" f={RED} w={2.6} />
          <Line d="M-10 -36H-2M2 -22H10M-8 -8H0" s={BLUSH} w={2} />
          <Fill d="M5 -54C10 -54 12 -52 13 -48L8 20H1Z" f={DEEPS} />
        </At>
      ))}
      <Tomato x={112} y={114} s={1.02} />
      <Tomato x={170} y={118} s={0.96} />
      <Tomato x={56} y={124} s={0.9} />
      <Shape d="M218 128C216 108 238 96 256 104C278 108 290 122 288 140H220Z" f={INK} w={2.6} />
      <Line d="M232 118C236 110 246 108 256 110" s={WHITE} w={3.4} />
      <Shape d="M4 134H296V158H4ZM4 166H296V190H4ZM4 198H296V222H4Z" w={2.8} />
      <Fill d="M200 134H296V158H188ZM184 166H296V190H172ZM168 198H296V222H156Z" f={FINE} />
      <Fill d={many(7, (t) => swell(24 + t * 180, 142, 70 + t * 180, 138 + t * 8, 96 + t * 150, 146, 0.9)) + many(6, (t) => swell(30 + t * 150, 178, 70 + t * 150, 174 + t * 6, 110 + t * 150, 178, 0.9)) + many(6, (t) => swell(24 + t * 170, 212, 70 + t * 170, 206 + t * 6, 110 + t * 150, 212, 0.9))} />
      <Shape d="M4 128H26V228H4ZM274 128H296V228H274Z" f={ICE} w={2.8} />
      <Fill d="M274 128H296V228H274Z" f={HALF} />
      {[146, 178, 210].map((y) => (
        <g key={y}>
          <circle cx={15} cy={y} r={2.4} fill={INK} />
          <circle cx={285} cy={y} r={2.4} fill={WHITE} stroke={INK} />
        </g>
      ))}
    </>
  );
}

const EGG = "M-17 6C-17 -8 -9 -24 0 -24C9 -24 17 -8 17 6C17 18 9 24 0 24C-9 24 -17 18 -17 6Z";

/** An open flat of eggs, three rows deep, and one that rolled out. 260 x 150. */
export function Eggs() {
  const row = (y: number, x0: number, step: number, s: number, tint: string) =>
    Array.from({ length: 6 }, (_, i) => (
      <At key={`${y}-${i}`} x={x0 + i * step} y={y} s={s}>
        <Shape d={EGG} f={(i + y) % 5 === 0 ? BLUSH : tint} w={2.4} />
        <Fill d="M8 -18C14 -10 17 0 17 6C17 18 9 24 0 24C-3 24 -6 23 -8 22C8 18 13 2 8 -18Z" f={HALF} o={0.6} />
        <Line d="M-9 4C-9 -5 -6 -12 -2 -16" s={WHITE} w={3} />
      </At>
    ));
  return (
    <>
      <Shape d="M34 40H218L236 92H14Z" f={MID} w={2.6} />
      {row(42, 46, 31, 0.86, WHITE)}
      {row(62, 38, 34.5, 0.94, ICE)}
      {row(86, 30, 38, 1.04, WHITE)}
      <Shape d="M6 98C12 88 22 88 30 98C38 88 60 88 68 98C76 88 98 88 106 98C114 88 136 88 144 98C152 88 174 88 182 98C190 88 212 88 220 98C228 88 238 88 244 98L232 146H18Z" f={BLUE} w={3} />
      <Fill d="M182 98C190 88 212 88 220 98C228 88 238 88 244 98L232 146H164Z" f={HALF} />
      <Line d="M34 104L40 142M70 104L74 142M106 104L108 142M144 104L142 142M182 104L176 142M218 104L210 142" s={MID} w={1.6} />
      <Line d="M16 108L24 140" s={WHITE} w={3} />
    </>
  );
}
