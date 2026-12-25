/* Four ways to cut the same boneless pork butt. Drawn as shapes, not to scale. */

const LEAN = "#d9786c";
const DEEP = "#b4574f";
const PALE = "#eb9d8f";
const FAT = "#f7e7d6";

function Cube({ x, y, s, fat }: { x: number; y: number; s: number; fat?: boolean }) {
  const h = s * 0.55;
  return (
    <g>
      <path d={`M${x} ${y}l${s} ${-h}l${s} ${h}l${-s} ${h}z`} fill={PALE} />
      <path d={`M${x} ${y}l${s} ${h}v${s}l${-s} ${-h}z`} fill={LEAN} />
      <path d={`M${x + s} ${y + h}l${s} ${-h}v${s}l${-s} ${h}z`} fill={DEEP} />
      {fat && <path d={`M${x} ${y}l${s} ${h}v${s * 0.28}l${-s} ${-h}z`} fill={FAT} />}
    </g>
  );
}

function Menudo() {
  const cubes: [number, number, boolean?][] = [
    [54, 22],
    [84, 17, true],
    [32, 36, true],
    [66, 36],
    [102, 32],
    [14, 52],
    [46, 53, true],
    [80, 52, true],
    [114, 49],
  ];
  return cubes.map(([x, y, fat]) => <Cube key={`${x}`} x={x} y={y} s={12} fat={fat} />);
}

function Pancit() {
  const strips = [
    [16, 26, 100, 14, 0],
    [30, 34, 122, 26, 1],
    [12, 42, 96, 34, 2],
    [36, 48, 130, 40, 0],
    [14, 56, 104, 47, 1],
    [30, 64, 126, 54, 2],
    [18, 72, 98, 62, 0],
    [48, 76, 134, 66, 1],
  ] as const;
  const tones = [LEAN, PALE, DEEP];
  return strips.map(([x1, y1, x2, y2, tone]) => (
    <g key={y1} fill="none" strokeLinecap="round">
      <path d={`M${x1} ${y1}Q${(x1 + x2) / 2} ${y2 - 5} ${x2} ${y2}`} stroke={tones[tone]} strokeWidth="6.5" />
      <path d={`M${x1 + 4} ${y1 - 1.6}Q${(x1 + x2) / 2} ${y2 - 6.6} ${x1 + (x2 - x1) * 0.6} ${y2 - 0.6}`} stroke={FAT} strokeWidth="1.6" />
    </g>
  ));
}

function Steak() {
  return (
    <>
      <path d="M12 42C14 22 40 10 74 11c34 1 60 13 61 31v12c-2 18-30 29-62 28C38 81 13 71 12 54z" fill={DEEP} />
      <path d="M12 42C14 22 40 10 74 11c34 1 60 13 61 31 0 18-29 29-61 28-34-1-61-12-62-28z" fill={FAT} />
      <path d="M22 43c2-15 26-23 53-22 28 1 49 9 50 21 0 13-24 20-51 19-29-1-51-7-52-18z" fill={LEAN} />
      <path d="M38 38c12-8 22-1 32-6M80 30c10 6 20 1 30 8M50 52c12-6 20 3 34-2M92 49c8-4 14 0 20-4" fill="none" stroke={FAT} strokeWidth="2.6" strokeLinecap="round" />
    </>
  );
}

function Bulgogi() {
  const slice = "M0 16C8 4 20 14 30 6s22 6 32-2 18 4 20 12c2 10-8 10-14 16s-18-2-28 4-20 0-28-2S-6 26 0 16z";
  const spots = [
    [44, 6, LEAN],
    [10, 22, PALE],
    [58, 28, DEEP],
    [26, 44, LEAN],
  ] as const;
  return spots.map(([x, y, tone]) => (
    <g key={x} transform={`translate(${x} ${y})`}>
      <path d={slice} fill={tone} />
      <path d="M8 20c10-8 18 0 28-6s18 2 32-4M22 28c10-5 18 1 30-5" fill="none" stroke={FAT} strokeWidth="2.2" strokeLinecap="round" />
    </g>
  ));
}

const DRAWINGS = { Menudo, Pancit, Steak, Bulgogi };
export type CutName = keyof typeof DRAWINGS;

export function CutDrawing({ cut }: { cut: CutName }) {
  const Drawing = DRAWINGS[cut];
  return (
    <svg viewBox="0 0 148 88" aria-hidden="true">
      <Drawing />
    </svg>
  );
}
