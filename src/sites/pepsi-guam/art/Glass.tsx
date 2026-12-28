import { useId, useMemo } from "react";
import { cube, lerp, r1, seeded } from "./draw";

export interface Liquid {
  /** The drink where it is deepest. */
  deep: string;
  /** Where light comes through it. */
  glow: string;
  /** Top of the liquid seen from above. */
  top: string;
  foam: string;
  foamShade: string;
  /** Height of the head, 0 for still drinks. */
  head: number;
  /** 1 hides what is behind it, 0.2 is nearly water. */
  body: number;
  /** How many bubbles rise through it. None in water, tea, punch, lemonade or Gatorade. */
  fizz: number;
}

/** Where every glass stands. */
const FLOOR = 650;
/** From the bottom of the drink to the bottom of the glass. */
const THICK = 58;
const WALL = 11;
const CX = 200;

/** Rim height, drink level, the bottom of the glass, and half the width at the rim and the foot. All of them stand on the same shelf. */
const SHAPES = {
  fountain: { RIM_Y: 86, LEVEL: 158, BASE_Y: FLOOR, RIM_X: 180, BASE_X: 134 },
  /** Tall and slim, for iced tea, with a slice of lemon on the rim. */
  tea: { RIM_Y: 112, LEVEL: 184, BASE_Y: FLOOR, RIM_X: 132, BASE_X: 108 },
  /** Straight and plain, for water. */
  water: { RIM_Y: 196, LEVEL: 262, BASE_Y: FLOOR, RIM_X: 138, BASE_X: 122 },
  /** Low and wide, for punch over ice. */
  low: { RIM_Y: 296, LEVEL: 356, BASE_Y: FLOOR, RIM_X: 188, BASE_X: 160 },
  /** A jug with a handle, wider at the foot, for water by the table. */
  jug: { RIM_Y: 116, LEVEL: 226, BASE_Y: FLOOR, RIM_X: 104, BASE_X: 146 },
  /** Wide and cut in facets, for Gatorade, with half a slice of orange. */
  sport: { RIM_Y: 206, LEVEL: 272, BASE_Y: FLOOR, RIM_X: 166, BASE_X: 134 },
  /** Tall and flared, for Baja Blast, with a wedge of lime. */
  flared: { RIM_Y: 104, LEVEL: 176, BASE_Y: FLOOR, RIM_X: 160, BASE_X: 88 },
  /** A jar with a handle, for raspberry tea, with raspberries on a pick. */
  jar: { RIM_Y: 158, LEVEL: 240, BASE_Y: FLOOR, RIM_X: 116, BASE_X: 126 },
  /** On a stem, for the other punch, with two cherries. */
  footed: { RIM_Y: 118, LEVEL: 182, BASE_Y: 486, RIM_X: 166, BASE_X: 84 },
  /** Short, plain and a little wide, for water too. */
  tumbler: { RIM_Y: 262, LEVEL: 322, BASE_Y: FLOOR, RIM_X: 160, BASE_X: 130 },
} as const;
export type GlassShape = keyof typeof SHAPES;

const ICE_FLOAT = [
  [118, 176, 74, 0.62, 0.5, 0.2],
  [206, 186, 80, 0.9, 0.75, -0.35],
  [282, 178, 70, 0.55, -0.6, 0.45],
  [160, 226, 76, 1.2, 0.35, 0.75],
  [252, 238, 74, 0.7, 1.05, -0.2],
] as const;
const ICE_SUNK = [
  [142, 296, 70, 0.4, 0.8, 0.5],
  [226, 312, 74, 1.1, 0.3, -0.5],
  [270, 372, 62, 0.8, 0.6, 0.9],
  [172, 388, 66, 0.5, 1.2, 0.1],
] as const;

export type Cube = readonly [number, number, number, number, number, number];

/** `wet` runs from 0, above the drink, to 1, well under it. */
export function Ice({ at, tint, deep, wet, line = "#fff" }: { at: Cube; tint: string; deep: string; wet: number; line?: string }) {
  const [x, ...rest] = at;
  const faces = cube(CX + (x - CX) * 1.1, ...rest);
  const edge = at[2] * 0.13;
  return (
    <g strokeLinejoin="round">
      {faces.map((face, i) => (
        <path
          key={i}
          d={face.d}
          fill={wet ? tint : "#dfecf8"}
          stroke={wet ? tint : "#eef6fd"}
          strokeWidth={edge}
          opacity={wet ? lerp(0.07, 0.5, face.light ** 1.5) * (1 - wet * 0.4) : lerp(0.45, 0.86, face.light)}
        />
      ))}
      {faces.map((face, i) => (
        <path key={`e${i}`} d={face.d} fill="none" stroke={line} strokeWidth={edge * (wet ? 0.2 : 0.34)} opacity={wet ? (line === "#fff" ? Math.max(0.06, 0.4 - wet * 0.36) : 0.62) : 0.9} />
      ))}
      {faces.map((face, i) => (
        <path key={`c${i}`} d={face.inner} fill={wet ? deep : "#fff"} stroke={wet ? deep : "#fff"} strokeWidth={edge} opacity={wet ? 0.16 * (1 - face.light) + 0.05 : face.light * 0.5} />
      ))}
    </g>
  );
}

/** Half a slice of orange, sat on the rim by its cut. */
function HalfOrange({ x, y }: { x: number; y: number }) {
  const R = 60;
  return (
    <g transform={`translate(${x} ${y}) rotate(24)`} strokeLinecap="round">
      <path d={`M${-R + 5} 3A${R} ${R} 0 0 1 ${R + 5} 3Z`} fill="#a84a04" />
      <path d={`M${-R} 0A${R} ${R} 0 0 1 ${R} 0Z`} fill="#f07d12" />
      <path d={`M${-R + 6} 0A${R - 6} ${R - 6} 0 0 1 ${R - 6} 0Z`} fill="#ffe9c4" />
      {[-72, -36, 0, 36, 72].map((turn) => (
        <path key={turn} d={`M0 -5Q-15 -28 -13.5 ${-R + 14}Q0 ${-R + 6} 13.5 ${-R + 14}Q15 -28 0 -5Z`} fill="#ff9d2e" stroke="#f58a1c" strokeWidth="1" transform={`rotate(${turn})`} />
      ))}
      {[-72, -36, 0, 36, 72].map((turn) => (
        <path key={`l${turn}`} d="M-3 -20L-6 -40M4 -24L6 -42" stroke="#ffd79a" strokeWidth="2" transform={`rotate(${turn})`} />
      ))}
      <path d="M-46 -30A55 55 0 0 1 -14 -53" stroke="#fff" strokeOpacity="0.8" strokeWidth="4" fill="none" />
    </g>
  );
}

/** A wedge of lime, cut and pushed down onto the rim. */
function Lime({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(-30)`} strokeLinejoin="round" strokeLinecap="round">
      <path d="M-56 -20C-40 40 40 40 56 -20C30 -4 -30 -4 -56 -20Z" fill="#2f7d1b" />
      <path d="M-56 -20C-34 24 34 24 56 -20C30 -34 -30 -34 -56 -20Z" fill="#eef7c4" />
      <path d="M-47 -20C-30 15 30 15 47 -20C26 -29 -26 -29 -47 -20Z" fill="#a9d63c" />
      <path d="M0 9V-26M-18 5L-12 -26M18 5L12 -26M-33 -5L-26 -24M33 -5L26 -24" stroke="#eef7c4" strokeWidth="3" fill="none" />
      <path d="M-40 6Q-22 24 4 24" stroke="#fff" strokeOpacity="0.55" strokeWidth="4" fill="none" />
    </g>
  );
}

/** Three raspberries on a pick, laid across the rim. */
function Raspberries({ x, y }: { x: number; y: number }) {
  const beads = [[0, 0], [-13, -9], [13, -9], [-13, 8], [13, 8], [0, -17], [0, 16], [-21, 0], [21, 0]] as const;
  return (
    <g transform={`translate(${x} ${y}) rotate(-13)`} strokeLinecap="round">
      <path d="M-104 0H108" stroke="#8a6233" strokeWidth="6" />
      <path d="M-104 -1.5H108" stroke="#d9b27a" strokeWidth="2.4" />
      <circle cx="112" r="8" fill="#b9854a" stroke="#6f4a22" strokeWidth="2" />
      {[-58, -4, 50].map((at) => (
        <g key={at} transform={`translate(${at} 0)`}>
          <ellipse rx="29" ry="27" fill="#7a0d2c" />
          {beads.map(([bx, by]) => (
            <g key={`${bx} ${by}`}>
              <circle cx={bx} cy={by} r="9.6" fill="#d02653" stroke="#8b1136" strokeWidth="1.6" />
              <circle cx={bx - 3} cy={by - 3.4} r="2.8" fill="#ffc2d2" />
            </g>
          ))}
        </g>
      ))}
    </g>
  );
}

/** Two cherries hung over the rim by their stems. */
function Cherries({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} strokeLinecap="round">
      <path d="M-8 -6C-4 -34 8 -46 26 -52M26 -52C24 -30 26 -14 30 12" stroke="#3f6a22" strokeWidth="6" fill="none" />
      <path d="M26 -52C40 -62 52 -60 62 -48C46 -42 36 -44 26 -52Z" fill="#4c9130" stroke="#2c5c18" strokeWidth="2" />
      {[[-10, 18, 26], [32, 36, 27]].map(([cx, cy, r]) => (
        <g key={cx}>
          <circle cx={cx} cy={cy} r={r} fill="#a30f22" stroke="#5e0612" strokeWidth="2.4" />
          <path d={`M${cx! - 14} ${cy! - 4}A15 15 0 0 1 ${cx! - 2} ${cy! - 16}`} stroke="#ffc9cd" strokeWidth="5.5" fill="none" />
          <path d={`M${cx! - 6} ${cy! + 18}Q${cx! + 8} ${cy! + 19} ${cx! + 16} ${cy! + 9}`} stroke="#e2475a" strokeWidth="4" fill="none" />
        </g>
      ))}
    </g>
  );
}

/** A slice of lemon cut to the middle and pushed onto the rim. */
function Lemon({ id, x, y }: { id: string; x: number; y: number }) {
  const R = 50;
  return (
    <g transform={`translate(${x} ${y}) rotate(-14)`}>
      <defs>
        <radialGradient id={`${id}pulp`}>
          <stop offset="0" stopColor="#fff6b8" />
          <stop offset="0.7" stopColor="#f8d837" />
          <stop offset="1" stopColor="#efc21c" />
        </radialGradient>
      </defs>
      <ellipse cx="5" cy="3" rx={R} ry={R} fill="#c08f08" />
      <circle r={R} fill="#f3c51d" />
      <circle r={R - 4} fill="#fdf5cf" />
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d="M0 -6Q-13 -22 -12.5 -37Q0 -45 12.5 -37Q13 -22 0 -6Z" fill={`url(#${id}pulp)`} transform={`rotate(${i * 40 + 20})`} />
      ))}
      {Array.from({ length: 9 }, (_, i) => (
        <path key={`l${i}`} d="M-3 -17L-6 -33M4 -20L6 -34" stroke="#fffbe0" strokeOpacity="0.75" strokeWidth="1.8" strokeLinecap="round" transform={`rotate(${i * 40 + 20})`} />
      ))}
      <path d={`M-1 0L-2 ${R}`} stroke="#8a6206" strokeOpacity="0.75" strokeWidth="4" strokeLinecap="round" />
      <path d="M-40 -22A46 46 0 0 1 -12 -44" stroke="#fff" strokeOpacity="0.85" strokeWidth="4" strokeLinecap="round" fill="none" />
    </g>
  );
}

/**
 * A glass of something, 400 by 690: the tall fountain one unless `shape` says otherwise. y = 0 is where a nozzle would end.
 * `dark` is for glasses standing against a dark wall, where the edges catch light instead of losing it.
 */
export function Glass({
  liquid,
  shape = "fountain",
  pour = false,
  dark = false,
  seed = 7,
  className,
  from = 0,
  lite = false,
}: {
  liquid: Liquid;
  shape?: GlassShape;
  pour?: boolean;
  dark?: boolean;
  seed?: number;
  className?: string;
  /** Crop the empty air above the rim. */
  from?: number;
  /** Fewer bubbles and beads, for the small ones in a list. */
  lite?: boolean;
}) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const url = (name: string) => `url(#${id}${name})`;

  const { RIM_Y, LEVEL, BASE_Y, RIM_X, BASE_X } = SHAPES[shape];
  const HEEL_Y = BASE_Y - THICK;
  /** Half width of the outside of the glass at a height. */
  const half = (y: number) => lerp(RIM_X, BASE_X, (y - RIM_Y) / (BASE_Y - RIM_Y));
  const slim = (RIM_X + BASE_X) / (SHAPES.fountain.RIM_X + SHAPES.fountain.BASE_X);
  // The same tumbled ice, moved to where this glass is filled to and kept inside it.
  const settle = ([x, y, size, ...turn]: Cube): Cube => [CX + (x - CX) * slim, y + LEVEL - SHAPES.fountain.LEVEL, size * Math.min(1, 0.35 + slim * 0.65), ...turn];
  const inGlass = (cube: Cube) => cube[1] < HEEL_Y - 50;
  const floating = ICE_FLOAT.map(settle);
  const sunk = ICE_SUNK.map(settle).filter(inGlass);

  const { bubbles, beads, foam } = useMemo(() => {
    const { RIM_Y, LEVEL, BASE_Y, RIM_X, BASE_X } = SHAPES[shape];
    const HEEL_Y = BASE_Y - THICK;
    const half = (y: number) => lerp(RIM_X, BASE_X, (y - RIM_Y) / (BASE_Y - RIM_Y));
    const rand = seeded(seed);
    const bubbles = Array.from({ length: lite ? liquid.fizz / 5 : liquid.fizz }, () => {
      const y = lerp(LEVEL + 30, HEEL_Y - 6, rand());
      const x = CX + (rand() * 2 - 1) * (half(y) - WALL - 10);
      return { x: r1(x), y: r1(y), r: r1(1.1 + rand() ** 3 * 4.4) };
    });
    // On a still drink they read as fizz, so its glass stays dry.
    const beads = Array.from({ length: liquid.fizz === 0 ? 0 : lite ? 16 : 78 }, () => {
      const y = lerp(LEVEL + 14, HEEL_Y + 6, rand() ** 0.85);
      // Water gathers toward the sides, where the glass turns away.
      const side = rand() < 0.5 ? -1 : 1;
      const x = CX + side * (half(y) - 8) * (1 - rand() ** 1.7 * 0.95);
      const r = 1.3 + rand() ** 4 * 6.2;
      return { x: r1(x), y: r1(y), r: r1(r), long: r1(r * (1.1 + rand() * 0.35)) };
    });
    const foam = Array.from({ length: liquid.head > 0 ? (lite ? 40 : 120) : 0 }, () => {
      const a = rand() * Math.PI * 2;
      const rim = Math.sqrt(rand());
      const front = Math.sin(a) > 0;
      const x = CX + Math.cos(a) * rim * (half(LEVEL) - WALL - 5);
      const drop = front ? rand() * liquid.head : 0;
      return { x: r1(x), y: r1(LEVEL - liquid.head * 0.2 + Math.sin(a) * rim * 19 + drop), r: r1(1.4 + rand() ** 2 * 5.5), lit: rand() };
    });
    return { bubbles, beads, foam };
  }, [liquid.fizz, liquid.head, seed, lite, shape]);

  const wallL = (y: number) => CX - half(y) + WALL;
  const wallR = (y: number) => CX + half(y) - WALL;
  const levelX = half(LEVEL) - WALL;
  const outer = `M${CX - RIM_X} ${RIM_Y}L${CX - BASE_X} ${BASE_Y - 14}Q${CX - BASE_X + 1} ${BASE_Y} ${CX - BASE_X + 16} ${BASE_Y + 5}Q${CX} ${BASE_Y + 21} ${CX + BASE_X - 16} ${BASE_Y + 5}Q${CX + BASE_X - 1} ${BASE_Y} ${CX + BASE_X} ${BASE_Y - 14}L${CX + RIM_X} ${RIM_Y}`;
  const inside = `M${wallL(RIM_Y)} ${RIM_Y}L${r1(wallL(HEEL_Y - 14))} ${HEEL_Y - 14}Q${r1(wallL(HEEL_Y))} ${HEEL_Y + 2} ${r1(wallL(HEEL_Y) + 18)} ${HEEL_Y + 6}Q${CX} ${HEEL_Y + 20} ${r1(wallR(HEEL_Y) - 18)} ${HEEL_Y + 6}Q${r1(wallR(HEEL_Y))} ${HEEL_Y + 2} ${r1(wallR(HEEL_Y - 14))} ${HEEL_Y - 14}L${wallR(RIM_Y)} ${RIM_Y}Z`;
  const headBottom = LEVEL + liquid.head;
  const clear = liquid.body < 0.5;
  const clearOnLight = clear && !dark;
  // A clear drink on a pale wall is drawn by its edges, so they go darker.
  const edgeInk = dark ? "#dcebfb" : clear ? "#16273f" : "#2b3d59";
  const still = liquid.head === 0;

  return (
    <svg className={className} viewBox={`0 ${from} 400 ${690 - from}`} aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={`${id}in`}>
          <path d={inside} />
        </clipPath>
        <clipPath id={`${id}drink`}>
          <path d={`M0 ${LEVEL}A${levelX} 21 0 0 0 400 ${LEVEL}V690H0Z`} />
        </clipPath>
        <linearGradient id={`${id}body`} x1="0" x2="1">
          <stop offset="0.12" stopColor={liquid.deep} />
          <stop offset="0.17" stopColor={liquid.glow} />
          <stop offset="0.27" stopColor={liquid.deep} />
          <stop offset="0.68" stopColor={liquid.deep} />
          <stop offset="0.8" stopColor={liquid.glow} />
          <stop offset="0.88" stopColor={liquid.deep} />
        </linearGradient>
        <radialGradient id={`${id}core`} cx="0.56" cy="0.3" r="0.55">
          <stop offset="0" stopColor={liquid.glow} stopOpacity="0.75" />
          <stop offset="0.5" stopColor={liquid.glow} stopOpacity="0.3" />
          <stop offset="1" stopColor={liquid.glow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}low`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0.72" stopColor={liquid.glow} stopOpacity="0" />
          <stop offset="1" stopColor={liquid.glow} stopOpacity="0.85" />
        </linearGradient>
        <linearGradient id={`${id}close`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={liquid.deep} />
          <stop offset="0.45" stopColor={liquid.deep} stopOpacity="0.85" />
          <stop offset="1" stopColor={liquid.deep} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}shade`} x1="0" x2="1">
          <stop offset="0" stopColor={edgeInk} stopOpacity="0.62" />
          <stop offset="0.035" stopColor={edgeInk} stopOpacity="0.12" />
          <stop offset="0.08" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="0.13" stopColor="#fff" stopOpacity="0.02" />
          <stop offset="0.86" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.925" stopColor="#fff" stopOpacity="0.42" />
          <stop offset="0.965" stopColor={edgeInk} stopOpacity="0.16" />
          <stop offset="1" stopColor={edgeInk} stopOpacity="0.66" />
        </linearGradient>
        <linearGradient id={`${id}window`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.2" />
          <stop offset="0.16" stopColor="#fff" stopOpacity="0.72" />
          <stop offset="0.62" stopColor="#fff" stopOpacity="0.34" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`${id}heel`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={dark ? "#7f9cc4" : "#8da0b9"} stopOpacity="0.9" />
          <stop offset="0.35" stopColor={dark ? "#e4effb" : "#f3f8fd"} stopOpacity="0.95" />
          <stop offset="0.62" stopColor={dark ? "#5d7cab" : "#a9bace"} stopOpacity="0.9" />
          <stop offset="1" stopColor={dark ? "#c8dcf4" : "#e6eef7"} stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id={`${id}bead`} x1="0.2" x2="0.7" y1="0" y2="1">
          <stop offset="0" stopColor="#0c1424" stopOpacity="0.5" />
          <stop offset="0.45" stopColor="#dfeaf6" stopOpacity="0.32" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.85" />
        </linearGradient>
        <linearGradient id={`${id}stream`} x1="0" x2="1">
          <stop offset="0" stopColor={liquid.deep} />
          <stop offset="0.3" stopColor={liquid.glow} />
          <stop offset="0.55" stopColor={liquid.deep} />
          <stop offset="0.85" stopColor={liquid.glow} />
          <stop offset="1" stopColor={liquid.deep} />
        </linearGradient>
        <radialGradient id={`${id}cast`}>
          <stop offset="0" stopColor={liquid.glow} stopOpacity="0.6" />
          <stop offset="1" stopColor={liquid.glow} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}shadow`}>
          <stop offset="0" stopColor="#0a1222" stopOpacity="0.75" />
          <stop offset="0.62" stopColor="#0a1222" stopOpacity="0.45" />
          <stop offset="1" stopColor="#0a1222" stopOpacity="0" />
        </radialGradient>
      </defs>

      <ellipse cx={CX} cy={FLOOR + 14} rx={Math.max(BASE_X, 100) + 60} ry="25" fill={url("cast")} />
      <ellipse cx={CX} cy={FLOOR + 7} rx={BASE_X + 8} ry="17" fill={url("shadow")} />

      {shape === "jug" && (
        <g fill="none" strokeLinecap="round">
          <path d="M302 200C392 176 398 268 376 344C360 400 344 424 330 440" stroke={edgeInk} strokeOpacity={dark ? 0.8 : 0.5} strokeWidth="27" />
          <path d="M302 200C392 176 398 268 376 344C360 400 344 424 330 440" stroke={dark ? "#35558c" : "#dbe6f2"} strokeWidth="21" />
          <path d="M306 195C382 178 390 262 370 338C356 390 342 414 330 430" stroke="#fff" strokeOpacity="0.85" strokeWidth="5" />
        </g>
      )}

      {shape === "jar" && (
        <g fill="none" strokeLinecap="round">
          <path d="M318 268C382 248 386 330 378 404C372 466 350 494 322 500" stroke={edgeInk} strokeOpacity={dark ? 0.8 : 0.5} strokeWidth="29" />
          <path d="M318 268C382 248 386 330 378 404C372 466 350 494 322 500" stroke={dark ? "#35558c" : "#dbe6f2"} strokeWidth="23" />
          <path d="M322 263C374 248 378 328 371 400C365 456 346 482 322 490" stroke="#fff" strokeOpacity="0.85" strokeWidth="5" />
        </g>
      )}
      {shape === "footed" && (
        <g>
          <ellipse cx={CX} cy={FLOOR - 4} rx="98" ry="17" fill={dark ? "#6f8fbd" : "#b9c8da"} stroke={edgeInk} strokeOpacity="0.6" strokeWidth="2.5" />
          <ellipse cx={CX} cy={FLOOR - 9} rx="90" ry="12" fill={dark ? "#a9c4e6" : "#e8f0f8"} />
          <path d={`M182 ${BASE_Y - 6}Q194 536 190 600Q188 628 154 ${FLOOR - 8}Q200 ${FLOOR + 3} 246 ${FLOOR - 8}Q212 628 210 600Q206 536 218 ${BASE_Y - 6}Z`} fill={dark ? "#8dabd3" : "#cbd8e6"} stroke={edgeInk} strokeOpacity="0.55" strokeWidth="2.5" />
          <path d={`M195 ${BASE_Y + 14}Q200 552 197 606Q194 626 180 634`} stroke="#fff" strokeOpacity="0.95" strokeWidth="5" strokeLinecap="round" fill="none" />
        </g>
      )}

      {/* Back of the rim, seen through the glass */}
      <ellipse cx={CX} cy={RIM_Y} rx={RIM_X - 2} ry="24" fill={dark ? "#9fc0ea" : "#c9d8ea"} fillOpacity={dark ? 0.12 : 0.3} stroke={edgeInk} strokeOpacity="0.55" strokeWidth="2.5" />
      <path d={`M${wallL(RIM_Y)} ${RIM_Y}A${RIM_X - WALL} 18 0 0 1 ${wallR(RIM_Y)} ${RIM_Y}`} fill="none" stroke="#fff" strokeOpacity="0.8" strokeWidth="2" />

      <g clipPath={url("in")}>
        {pour && !clear && (
          <path d={`M${CX - 9} ${LEVEL}Q${CX} ${HEEL_Y} ${CX - 11} ${HEEL_Y}H${CX + 11}Q${CX} ${HEEL_Y} ${CX + 9} ${LEVEL}Z`} fill={url("stream")} />
        )}
        <g className={pour ? "pg-rise" : undefined}>
          <g opacity={liquid.body}>
            <g clipPath={url("drink")}>
              <rect x="0" y={LEVEL - 4} width="400" height={BASE_Y - LEVEL} fill={url("body")} />
              <rect x="0" y={LEVEL - 4} width="400" height={BASE_Y - LEVEL} fill={url("core")} />
              <rect x="0" y={LEVEL - 4} width="400" height={BASE_Y - LEVEL} fill={url("low")} />
            </g>
          </g>
            {sunk.map((at, i) => (
              <Ice key={i} at={at} tint={clearOnLight ? "#7089a5" : clear ? "#fff" : liquid.glow} deep={clearOnLight ? "#fff" : liquid.deep} line={clearOnLight ? "#4c6786" : "#fff"} wet={clear ? 0.35 + i * 0.1 : 0.6 + i * 0.12} />
            ))}
            <g>
              {bubbles.map((b, i) => (
                <circle key={i} cx={b.x} cy={b.y} r={b.r} fill="#fff" fillOpacity={b.r > 3 ? 0.2 : clearOnLight ? 0.95 : 0.6} stroke={clearOnLight ? "#7f99b2" : "#fff"} strokeOpacity={b.r > 3 || clearOnLight ? 0.75 : 0} strokeWidth="0.9" />
              ))}
            </g>
            <ellipse cx={CX} cy={LEVEL} rx={levelX} ry="21" fill={liquid.top} opacity={Math.max(0.35, liquid.body)} />
            {floating.map((at, i) => (
              <Ice key={i} at={at} tint={clearOnLight ? "#839cb8" : clear ? "#f4faff" : liquid.glow} deep={clearOnLight ? "#fff" : liquid.deep} line={clearOnLight ? "#4c6786" : "#fff"} wet={i > 2 ? 0.35 : 0} />
            ))}
            {/* The drink closes over the lower half of the floating ice */}
            <g clipPath={url("drink")}>
              <rect x="0" y={LEVEL} width="400" height="190" fill={url("close")} opacity={liquid.body * 0.62} />
            </g>

        {!still && (
          <g>
            <path
              d={`M${CX - levelX - 2} ${LEVEL - 4}A${levelX + 2} 21 0 0 1 ${CX + levelX + 2} ${LEVEL - 4}L${CX + levelX} ${headBottom - 6}Q${CX + levelX * 0.72} ${headBottom + 13} ${CX + levelX * 0.42} ${headBottom + 14}T${CX + 14} ${headBottom + 21}T${CX - levelX * 0.4} ${headBottom + 13}T${CX - levelX} ${headBottom - 8}Z`}
              fill={liquid.foam}
            />
            <path
              d={`M${CX - levelX} ${LEVEL}A${levelX} 21 0 0 0 ${CX + levelX} ${LEVEL}L${CX + levelX} ${headBottom - 6}Q${CX + levelX * 0.72} ${headBottom + 13} ${CX + levelX * 0.42} ${headBottom + 14}T${CX + 14} ${headBottom + 21}T${CX - levelX * 0.4} ${headBottom + 13}T${CX - levelX} ${headBottom - 8}Z`}
              fill={liquid.foamShade}
              opacity="0.55"
            />
            {foam.map((f, i) => (
              <circle key={i} cx={f.x} cy={f.y} r={f.r} fill={f.lit > 0.5 ? "#fff" : liquid.foam} fillOpacity={f.lit > 0.5 ? 0.5 : 0.9} stroke={liquid.foamShade} strokeOpacity="0.6" strokeWidth="0.8" />
            ))}
          </g>
        )}
        {clearOnLight && (
          <g fill="none">
            {/* The drink bends the dark of the room into a line just inside each wall */}
            <path d={`M${wallL(LEVEL) + 5} ${LEVEL + 8}L${wallL(HEEL_Y) + 6} ${HEEL_Y - 16}`} stroke="#1d3350" strokeOpacity="0.62" strokeWidth="6" strokeLinecap="round" />
            <path d={`M${wallR(LEVEL) - 5} ${LEVEL + 8}L${wallR(HEEL_Y) - 6} ${HEEL_Y - 16}`} stroke="#1d3350" strokeOpacity="0.7" strokeWidth="8" strokeLinecap="round" />
            <path d={`M${wallL(LEVEL) + 17} ${LEVEL + 30}L${wallL(HEEL_Y) + 15} ${HEEL_Y - 40}M${wallR(LEVEL) - 20} ${LEVEL + 40}L${wallR(HEEL_Y) - 18} ${HEEL_Y - 60}`} stroke="#4a6684" strokeOpacity="0.38" strokeWidth="5" strokeLinecap="round" />
            <path d={`M${CX - levelX} ${LEVEL}A${levelX} 21 0 0 0 ${CX + levelX} ${LEVEL}`} stroke="#35506e" strokeOpacity="0.75" strokeWidth="3" transform={`translate(0 ${liquid.head + 8})`} />
          </g>
        )}
        {still && (
          <path d={`M${CX - levelX} ${LEVEL}A${levelX} 21 0 0 0 ${CX + levelX} ${LEVEL}`} fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="3" />
        )}
        </g>
      </g>

      {pour && (
        <g className="pg-stream">
          <path d={`M${CX - 13} -14C${CX - 13} 40 ${CX - 8} 80 ${CX - 9} ${LEVEL + 4}Q${CX} ${LEVEL + 12} ${CX + 9} ${LEVEL + 4}C${CX + 8} 80 ${CX + 13} 40 ${CX + 13} -14Z`} fill={url("stream")} opacity={Math.max(0.5, liquid.body)} />
          <path d={`M${CX - 5} -10C${CX - 6} 50 ${CX - 2} 90 ${CX - 4} ${LEVEL - 6}`} fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="3" strokeLinecap="round" />
          <path d={`M${CX + 7} 10C${CX + 6} 60 ${CX + 4} 80 ${CX + 5} ${LEVEL - 20}`} fill="none" stroke="#fff" strokeOpacity="0.3" strokeWidth="2" strokeLinecap="round" />
          {/* Foam thrown up where it lands, so it climbs with the drink. A still one has none to throw. */}
          {!still && (
          <g className="pg-rise">
          {[[-26, 2, 9], [-14, -5, 8], [0, 3, 12], [15, -4, 9], [27, 3, 8], [-37, 7, 5], [39, 7, 6]].map(([x, y, r], i) => (
            <circle key={i} cx={CX + x!} cy={LEVEL + y!} r={r} fill={liquid.foam} stroke={liquid.foamShade} strokeOpacity="0.55" strokeWidth="1" />
          ))}
          {[[-34, -26, 3], [30, -34, 2.4], [-20, -44, 2], [44, -18, 2.6]].map(([x, y, r], i) => (
            <circle key={`d${i}`} cx={CX + x!} cy={LEVEL + y!} r={r} fill={liquid.glow} opacity="0.9" />
          ))}
          </g>
          )}
        </g>
      )}

      {/* The solid foot */}
      <path
        d={`M${r1(CX - half(HEEL_Y) + 4)} ${HEEL_Y - 4}Q${CX} ${HEEL_Y + 42} ${r1(CX + half(HEEL_Y) - 4)} ${HEEL_Y - 4}L${CX + BASE_X} ${BASE_Y - 14}Q${CX + BASE_X - 1} ${BASE_Y} ${CX + BASE_X - 16} ${BASE_Y + 5}Q${CX} ${BASE_Y + 21} ${CX - BASE_X + 16} ${BASE_Y + 5}Q${CX - BASE_X + 1} ${BASE_Y} ${CX - BASE_X} ${BASE_Y - 14}Z`}
        fill={url("heel")}
      />
      <path d={`M${CX - BASE_X + 24} ${HEEL_Y + 26}Q${CX} ${HEEL_Y + 54} ${CX + BASE_X - 24} ${HEEL_Y + 26}Q${CX} ${HEEL_Y + 36} ${CX - BASE_X + 24} ${HEEL_Y + 26}Z`} fill={liquid.glow} opacity={0.4 + liquid.body * 0.35} />
      <path d={`M${CX - BASE_X + 12} ${BASE_Y - 10}Q${CX} ${BASE_Y + 11} ${CX + BASE_X - 12} ${BASE_Y - 10}`} fill="none" stroke="#fff" strokeOpacity="0.95" strokeWidth="4" strokeLinecap="round" />
      <path d={`M${CX - BASE_X + 6} ${HEEL_Y + 12}L${CX - BASE_X + 12} ${BASE_Y - 20}`} stroke="#fff" strokeOpacity="0.8" strokeWidth="5" strokeLinecap="round" />
      <path d={`M${CX + BASE_X - 6} ${HEEL_Y + 12}L${CX + BASE_X - 12} ${BASE_Y - 20}`} stroke={edgeInk} strokeOpacity="0.35" strokeWidth="5" strokeLinecap="round" />

      {/* Wall of the glass, water on it, and the window it reflects */}
      <path d={`${outer}Z`} fill={url("shade")} />
      {beads.map((b, i) => (
        <g key={i}>
          <ellipse cx={b.x} cy={b.y} rx={b.r} ry={b.long} fill={url("bead")} />
          {b.r > 2 && <circle cx={r1(b.x - b.r * 0.3)} cy={r1(b.y - b.long * 0.42)} r={r1(b.r * 0.26)} fill="#fff" />}
        </g>
      ))}
      <path d={`M${CX - 128 * slim} ${RIM_Y + 40}Q${CX - 124 * slim} ${RIM_Y + 30} ${CX - 114 * slim} ${RIM_Y + 32}L${CX - 98 * slim} ${RIM_Y + 36}L${CX - 78 * slim} ${HEEL_Y - 32}Q${CX - 90 * slim} ${HEEL_Y - 24} ${CX - 96 * slim} ${HEEL_Y - 36}Z`} fill={url("window")} />
      <path d={`M${CX + 122 * slim} ${RIM_Y + 60}L${CX + 130 * slim} ${RIM_Y + 60}L${CX + 100 * slim} ${HEEL_Y - 72}L${CX + 95 * slim} ${HEEL_Y - 72}Z`} fill={url("window")} opacity="0.75" />
      {shape === "sport" && (
        <g fill="none" strokeLinecap="round">
          {/* Facets cut from the waist down, dark on one side of each edge and light on the other */}
          {[-0.74, -0.4, 0, 0.4, 0.74].map((at) => (
            <g key={at}>
              <path d={`M${r1(CX + half(420) * at)} 420L${r1(CX + half(HEEL_Y) * at)} ${HEEL_Y + 6}`} stroke={liquid.deep} strokeOpacity="0.6" strokeWidth="7" />
              <path d={`M${r1(CX + half(420) * at - 5)} 424L${r1(CX + half(HEEL_Y) * at - 5)} ${HEEL_Y + 2}`} stroke="#fff" strokeOpacity="0.62" strokeWidth="3.4" />
            </g>
          ))}
          <path d={[-0.98, -0.74, -0.4, 0, 0.4, 0.74].map((at, i, all) => { const next = all[i + 1] ?? 0.98; return `M${r1(CX + half(420) * at)} 420Q${r1(CX + (half(400) * (at + next)) / 2)} 392 ${r1(CX + half(420) * next)} 420`; }).join("")} stroke="#fff" strokeOpacity="0.7" strokeWidth="3.4" />
        </g>
      )}
      {shape === "jar" && (
        <g fill="none" strokeLinecap="round">
          {/* The thread a lid would screw onto */}
          {[186, 206].map((y) => (
            <g key={y}>
              <path d={`M${CX - half(y) + 3} ${y}Q${CX} ${y + 28} ${CX + half(y) - 3} ${y}`} stroke={edgeInk} strokeOpacity="0.45" strokeWidth="5" />
              <path d={`M${CX - half(y) + 3} ${y - 4}Q${CX} ${y + 24} ${CX + half(y) - 3} ${y - 4}`} stroke="#fff" strokeOpacity="0.85" strokeWidth="3" />
            </g>
          ))}
        </g>
      )}
      <path d={outer} fill="none" stroke={edgeInk} strokeOpacity={dark ? 0.75 : 0.6} strokeWidth="2.5" />

      {/* Front lip */}
      <path d={`M${CX - RIM_X + 1} ${RIM_Y}A${RIM_X - 1} 24 0 0 0 ${CX + RIM_X - 1} ${RIM_Y}`} fill="none" stroke={dark ? "#8db0dc" : "#6e829c"} strokeWidth="9" strokeOpacity="0.75" />
      <path d={`M${CX - RIM_X + 3} ${RIM_Y}A${RIM_X - 3} 22 0 0 0 ${CX + RIM_X - 3} ${RIM_Y}`} fill="none" stroke="#fff" strokeWidth="4" strokeOpacity="0.95" />
      {shape === "tea" && <Lemon id={id} x={CX + RIM_X - 14} y={RIM_Y - 2} />}
      {shape === "sport" && <HalfOrange x={CX + RIM_X - 34} y={RIM_Y + 4} />}
      {shape === "flared" && <Lime x={CX + RIM_X - 16} y={RIM_Y + 6} />}
      {shape === "jar" && <Raspberries x={CX} y={RIM_Y - 8} />}
      {shape === "footed" && <Cherries x={CX - RIM_X + 22} y={RIM_Y + 6} />}
    </svg>
  );
}
