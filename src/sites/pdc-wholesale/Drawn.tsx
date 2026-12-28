import { getPrivateImage } from "../../lib/privateAssets";
import { SLUG } from "./data";

/* Drawings that stand in for each photo, in the photo's own coordinates so the floor paint still lines up. */

type Point = [x: number, y: number];
const poly = (points: Point[]) => points.map((p) => p.map(Math.round).join(",")).join(" ");

const DOOR_LEFT = [212, 604, 988];

export function DrawnDoors() {
  return (
    <svg className="scene-img" viewBox="0 0 1365 2048" role="img" aria-label="Three yellow roll-up doors marked B1, B2 and B3 in a warehouse. B1 is raised, with banana cases stacked behind it.">
      <rect width="1365" height="1260" fill="#26332f" />
      {Array.from({ length: 15 }, (_, i) => (
        <rect key={i} y={i * 46} width="1365" height="5" fill="#1c2825" />
      ))}
      {[84, 366, 520, 628, 690].map((y, i) => (
        <rect key={y} y={y} width="1365" height={44 - i * 8} fill={i % 2 ? "#9c3d26" : "#b4452a"} />
      ))}
      <path d="M0 260 180 640M260 0 150 640M620 0 580 640M1110 0 940 640M1365 380 1180 660" stroke="#8d3521" strokeWidth="16" />
      <path d="M10 134h500M276 550h286M984 560h274M876 720h192" stroke="#f3f7f0" strokeWidth="16" />
      <rect x="180" y="905" width="1160" height="350" fill="#b9bdb4" />
      <rect y="1254" width="1365" height="794" fill="#55503f" />
      <path d="M770 1254 1365 1912M0 1450h1365M120 1254 0 1330" stroke="#3d392d" strokeWidth="5" />
      <path d="M212 984h326v254H212z" fill="#e4dccb" />
      <path d="M284 1040h136v190H284z" fill="#a85b2c" />
      <path d="M284 1068h136M284 1100h136M284 1132h136M284 1164h136M284 1196h136" stroke="#e0a53a" strokeWidth="7" />
      {DOOR_LEFT.map((x, i) => {
        const y = i === 0 ? 716 : 990;
        return (
          <g key={x}>
            <path d={`M${x - 14} ${i ? 680 : 668}v580M${x + 334} ${i ? 680 : 668}v580`} stroke="#8c958f" strokeWidth="16" />
            <rect x={x} y={y} width="320" height="264" fill="#e3ae32" />
            {Array.from({ length: 12 }, (_, r) => (
              <rect key={r} x={x} y={y + 18 + r * 21} width="320" height="3" fill="#b9861f" />
            ))}
            <rect x={x + 118} y={y + 140} width="84" height="46" rx="16" fill="#8fa19b" stroke="#1b2624" strokeWidth="8" />
            <text x={x + 160} y={y + 88} textAnchor="middle" fontWeight="900" fontSize="38" fill="#14211f">
              B{i + 1}
            </text>
            <rect x={x} y={y + 262} width="320" height="7" fill="#f4f4ea" />
          </g>
        );
      })}
    </svg>
  );
}

/** The ripening-room door up close, measured off their photo of B2: four panels, five slats to a panel, hinges on the seams. */
/** The door's four panels, and a sliver of a fifth over the top. Each is five slats deep. */
const SEAMS = [122, 380, 638, 896];
const SLAT = 51.6;
/** Marks on the door, always the same ones. */
const marks = (count: number, draw: (next: () => number, i: number) => string) => {
  let seed = 90210 + count;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, (_, i) => draw(next, i)).join("");
};
const fleck = (next: () => number) => `M${(next() * 180).toFixed(1)} ${(next() * 150).toFixed(1)}h${(1 + next() * 5).toFixed(1)}v${(0.8 + next() * 2).toFixed(1)}h-3z`;
const DIRT = marks(130, fleck);
const GLINT = marks(90, (next) => fleck(next));
/** Forklifts and pallets catch it low down, and mostly in the middle. */
const SCRAPES = marks(46, (next) => {
  const [x, y, long] = [60 + next() * 1200, 1044 - next() ** 2 * 190, 8 + next() ** 3 * 120];
  return `M${x.toFixed(0)} ${y.toFixed(0)}l${long.toFixed(0)} ${(next() * 5 - 2.5).toFixed(1)}`;
});
/** Paint gone along the slats' edges, thickest by the tracks where the door rubs on its way up. */
const RUBBED = marks(150, (next) => {
  const side = next() < 0.5;
  const reach = next() ** 2.4 * 330;
  const y = 122 + Math.round(next() * 18) * SLAT + 49;
  return `M${(side ? 30 + reach : 1320 - reach).toFixed(0)} ${y.toFixed(1)}h${((side ? 1 : -1) * (5 + next() ** 2 * 46)).toFixed(0)}`;
});
/** Bare spots and dust on the hinge plates and the sign. */
const WORN = marks(34, (next) => `M${(next() * 190).toFixed(0)} ${(next() * 120).toFixed(0)}l${(next() * 9 - 2).toFixed(1)} ${(next() * 5).toFixed(1)}`);
/** Sheet metal is never quite flat, so the light pools on it. */
const WAVES = [[250, 560, 250, 70, 1], [1090, 740, 230, 60, 1], [280, 800, 260, 62, 0], [1060, 480, 240, 66, 0], [760, 960, 330, 46, 0]];

export function DrawnDoor({ mark }: { mark: string }) {
  // Their own bananas, seen dimly through the window
  const room = getPrivateImage(SLUG, "bananas")?.srcSets.find(({ type }) => type === "image/webp")?.srcSet.split(" ")[0];
  return (
    <svg className="roll-drawn" viewBox="0 0 1350 1080" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="pdc-slat" x2="0" y2="1">
          <stop offset="0" stopColor="#dcb65c" />
          <stop offset="0.1" stopColor="#cba344" />
          <stop offset="0.7" stopColor="#c59b3c" />
          <stop offset="0.93" stopColor="#b48a31" />
          <stop offset="0.95" stopColor="#75571b" />
          <stop offset="1" stopColor="#8a6824" />
        </linearGradient>
        <pattern id="pdc-slats" width="1350" height={SLAT} y={SEAMS[0]} patternUnits="userSpaceOnUse">
          <rect width="1350" height={SLAT} fill="url(#pdc-slat)" />
        </pattern>
        {/* The skin is embossed, and dusty */}
        <pattern id="pdc-skin" width="180" height="150" patternUnits="userSpaceOnUse">
          <path d={DIRT} fill="#5b420f" opacity="0.2" />
          <path d={GLINT} fill="#fff0c0" opacity="0.17" transform="translate(3 2)" />
        </pattern>
        <linearGradient id="pdc-steel">
          <stop offset="0" stopColor="#5f6763" />
          <stop offset="0.35" stopColor="#9da39d" />
          <stop offset="0.6" stopColor="#8a918b" />
          <stop offset="1" stopColor="#666e69" />
        </linearGradient>
        <linearGradient id="pdc-hinge" x2="0" y2="1">
          <stop offset="0" stopColor="#f6f7f2" />
          <stop offset="1" stopColor="#a9aea6" />
        </linearGradient>
        {/* Galvanized plate that's had years of dust */}
        <linearGradient id="pdc-plate" x1="0.1" x2="0.4" y2="1">
          <stop offset="0" stopColor="#c6c2ab" />
          <stop offset="0.45" stopColor="#a5a290" />
          <stop offset="1" stopColor="#787666" />
        </linearGradient>
        <linearGradient id="pdc-sign" x1="0.15" x2="0.5" y2="1">
          <stop offset="0" stopColor="#a24a3b" />
          <stop offset="0.5" stopColor="#8f3b2f" />
          <stop offset="1" stopColor="#762f25" />
        </linearGradient>
        {/* The tracks stand proud of the door, so its edges are always in their shade. */}
        <linearGradient id="pdc-track">
          <stop offset="0" stopColor="#0d0902" stopOpacity="0.85" />
          <stop offset="0.35" stopColor="#0d0902" stopOpacity="0.5" />
          <stop offset="1" stopColor="#0d0902" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="pdc-glass" x2="0.6" y2="1">
          <stop offset="0" stopColor="#8d9a92" />
          <stop offset="0.4" stopColor="#49564f" />
          <stop offset="1" stopColor="#252d29" />
        </linearGradient>
        {/* Tube lights overhead, a little left of the middle, and the walls either side */}
        <radialGradient id="pdc-light" cx="0.44" cy="0.46" r="0.5">
          <stop offset="0" stopColor="#fff3cf" stopOpacity="0.34" />
          <stop offset="1" stopColor="#fff3cf" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="pdc-sides">
          <stop offset="0" stopColor="#1f1503" stopOpacity="0.62" />
          <stop offset="0.14" stopColor="#1f1503" stopOpacity="0.2" />
          <stop offset="0.36" stopColor="#1f1503" stopOpacity="0" />
          <stop offset="0.66" stopColor="#1f1503" stopOpacity="0.04" />
          <stop offset="0.88" stopColor="#1f1503" stopOpacity="0.27" />
          <stop offset="1" stopColor="#1f1503" stopOpacity="0.66" />
        </linearGradient>
        <linearGradient id="pdc-low" x2="0" y2="1">
          <stop offset="0" stopColor="#1f1503" stopOpacity="0.2" />
          <stop offset="0.4" stopColor="#1f1503" stopOpacity="0" />
          <stop offset="0.76" stopColor="#1f1503" stopOpacity="0" />
          <stop offset="1" stopColor="#1f1503" stopOpacity="0.42" />
        </linearGradient>
        {["#fff0c4", "#33230a"].map((color, i) => (
          <radialGradient key={color} id={`pdc-wave-${i}`}>
            <stop offset="0" stopColor={color} stopOpacity="0.2" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </radialGradient>
        ))}
        <filter id="pdc-far" x="0" y="0" width="1" height="1">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <filter id="pdc-grain" x="0" y="0" width="1" height="1">
          <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="2" seed="4" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <linearGradient id="pdc-run" x2="0" y2="1">
          <stop offset="0" stopColor="#4d3208" stopOpacity="0.42" />
          <stop offset="1" stopColor="#4d3208" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="1350" height="1080" fill="url(#pdc-slats)" />
      <rect width="1350" height="1080" fill="url(#pdc-skin)" />
      {WAVES.map(([x, y, rx, ry, dark]) => (
        <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill={`url(#pdc-wave-${dark})`} />
      ))}
      {SEAMS.map((y) => (
        <g key={y}>
          <path d={`M0 ${y - 9}h1350v7H0z`} fill="#4a340b" opacity="0.32" />
          <path d={`M0 ${y - 2}h1350`} stroke="#2f2006" strokeWidth="6" />
          <path d={`M0 ${y + 3}h1350`} stroke="#ecca78" strokeWidth="2.5" opacity="0.75" />
        </g>
      ))}
      <path d={RUBBED} fill="none" stroke="#3a2a0c" strokeWidth="3" opacity="0.4" />
      <path d={RUBBED} fill="none" stroke="#d9d2bb" strokeWidth="1.5" opacity="0.55" transform="translate(2 -1)" />
      <path d={SCRAPES} fill="none" stroke="#2c2413" strokeWidth="2" opacity="0.26" />
      <path d={SCRAPES} fill="none" stroke="#f4dda0" strokeWidth="1.2" opacity="0.32" transform="translate(5 2)" />
      {/* The skin has creased where something leaned on it, as it has on the real one */}
      <path d="M382 899c9 30-2 52 6 84s-3 58 2 97" fill="none" stroke="#5d430f" strokeWidth="3" opacity="0.7" />
      <path d="M385 899c9 30-2 52 6 84s-3 58 2 97" fill="none" stroke="#f0d58e" strokeWidth="1.6" opacity="0.6" />
      <rect width="1350" height="1080" fill="url(#pdc-light)" />
      {SEAMS.flatMap((y) =>
        [465, 875].map((x) => (
          <g key={`${x} ${y}`}>
            <path d={`M${x - 9} ${y + 13}h16l-5 ${70 + ((x * y) % 60)}h-6z`} fill="url(#pdc-run)" />
            <path d={`M${x - 21} ${y - 10}h46v28h-46z`} fill="#2f2006" opacity="0.4" />
            <path d={`M${x - 23} ${y - 15}h46v11h-46zM${x - 23} ${y + 2}h46v11h-46z`} fill="url(#pdc-plate)" />
            <path d={`M${x - 23} ${y + 12.5}h46M${x - 23} ${y - 4.5}h46`} stroke="#2f2006" strokeWidth="1.6" opacity="0.6" />
            <path d={`M${x - 20} ${y - 14}h${12 + (x % 17)}M${x + 4} ${y + 3}h${9 + (y % 9)}`} stroke="#ece7d2" strokeWidth="1.4" opacity="0.6" />
            <path d={`M${x + 2} ${y - 8}l9 3M${x - 12} ${y + 9}l8 -3`} stroke="#6b4d22" strokeWidth="2.4" opacity="0.5" />
            <path d={`M${x - 14} ${y - 1}h28`} stroke="#3c3f39" strokeWidth="7" />
            <path d={`M${x - 15} ${y - 9.5}h.1M${x + 15} ${y - 9.5}h.1M${x - 15} ${y + 7.5}h.1M${x + 15} ${y + 7.5}h.1`} stroke="#5c6058" strokeWidth="5" strokeLinecap="round" />
          </g>
        )),
      )}
      {/* Stencilled, and rubbed since */}
      <text x="670" y="497" textAnchor="middle" fontWeight="800" fontSize="58" letterSpacing="6" fill="#17201d" opacity="0.92">
        {mark}
      </text>
      <path d="M578 517h196v118H578z" fill="#2f2006" opacity="0.38" transform="translate(3 5)" />
      <rect x="575" y="512" width="190" height="120" rx="7" fill="url(#pdc-sign)" />
      <path d="M575 519a7 7 0 0 1 7-7h176a7 7 0 0 1 7 7l-190 58z" fill="#fff" opacity="0.09" />
      <rect x="581" y="518" width="178" height="108" rx="4" fill="none" stroke="#d9c6b0" strokeWidth="2.5" opacity="0.8" />
      <g fill="#e4d5c0" fontWeight="800" fontSize="29" textAnchor="middle">
        <text x="670" y="551">ETHYLENE</text>
        <text x="670" y="583">GAS</text>
        <text x="670" y="615">IN USE</text>
      </g>
      <clipPath id="pdc-badge">
        <rect x="575" y="512" width="190" height="120" rx="7" />
      </clipPath>
      <g clipPath="url(#pdc-badge)">
        <rect x="575" y="512" width="190" height="120" fill="url(#pdc-skin)" />
        <path d={WORN} fill="none" stroke="#3b1712" strokeWidth="2.6" opacity="0.38" transform="translate(575 512)" />
        <path d={WORN} fill="none" stroke="#e9c9a4" strokeWidth="1.3" opacity="0.34" transform="translate(577 513)" />
        <path d="M575 632v-26c26 12 60 18 96 18s70-4 94-14v22z" fill="#2a0f0a" opacity="0.28" />
        <path d="M575 512h9l-9 8zM765 632v-11l-12 11zM765 540l-4 5 4 6z" fill="#b89043" opacity="0.8" />
      </g>
      {/* Thick rubber round a double pane, with the room dim behind it */}
      <rect x="498" y="672" width="344" height="196" rx="60" fill="#fbe3a0" opacity="0.32" transform="translate(0 4)" />
      <rect x="498" y="668" width="344" height="196" rx="60" fill="#121817" />
      <rect x="506" y="674" width="328" height="182" rx="54" fill="none" stroke="#4c5653" strokeWidth="3" opacity="0.8" />
      <clipPath id="pdc-pane">
        <rect x="522" y="691" width="296" height="150" rx="42" />
      </clipPath>
      <g clipPath="url(#pdc-pane)">
        <rect x="522" y="691" width="296" height="150" fill="url(#pdc-glass)" />
        {room ? (
          <>
            <image href={room} x="430" y="640" width="480" height="260" preserveAspectRatio="xMidYMid slice" filter="url(#pdc-far)" />
            <rect x="522" y="691" width="296" height="150" fill="#101b17" opacity="0.5" />
          </>
        ) : (
          <>
            <path d="M560 770h74v80h-74zM640 752h92v96h-92zM738 776h60v80h-60z" fill="#8a5c2e" opacity="0.5" />
            <path d="M560 800h74M640 784h92M640 816h92M738 806h60" stroke="#c98d4a" strokeWidth="4" opacity="0.4" />
          </>
        )}
        <path d="M540 706h120l-16 9H536zM690 712h84l-10 7h-80z" fill="#f4f8ee" opacity="0.75" />
        <path d="M576 691h84l-94 150h-62zM706 691h26l-94 150h-26z" fill="#e8f0ea" opacity="0.13" />
      </g>
      <rect x="522" y="691" width="296" height="150" rx="42" fill="none" stroke="#050807" strokeWidth="5" />
      {[0, 1322].map((x) => (
        <rect key={x} x={x} width="28" height="1080" fill="url(#pdc-steel)" />
      ))}
      <path d="M28 0h74v1080H28z" fill="url(#pdc-track)" />
      <path d="M28 0h74v1080H28z" fill="url(#pdc-track)" transform="matrix(-1 0 0 1 1350 0)" />
      <rect y="1052" width="1350" height="28" fill="url(#pdc-hinge)" />
      <path d="M0 1052h1350M0 1066h1350" stroke="#70766e" strokeWidth="2.5" />
      <rect width="1350" height="1080" fill="url(#pdc-sides)" />
      <rect width="1350" height="1080" fill="url(#pdc-low)" />
      {/* The same grain as the photo behind it */}
      <rect width="1350" height="1080" filter="url(#pdc-grain)" opacity="0.2" style={{ mixBlendMode: "overlay" }} />
    </svg>
  );
}

/** Racks down one side of an aisle, or both, running to a vanishing point. */
export function DrawnAisle({
  width,
  height,
  vanish: [vx, vy],
  sides,
  floor,
  wall,
  upright,
  label,
}: {
  width: number;
  height: number;
  vanish: Point;
  sides: ("left" | "right")[];
  floor: string;
  wall: string;
  upright: string;
  label: string;
}) {
  const at = ([x, y]: Point, t: number): Point => [vx + (x - vx) * t, vy + (y - vy) * t];
  const depths = Array.from({ length: 9 }, (_, i) => 1 / (1 + i * 0.42));
  const levels = [height * 0.96, height * 0.66, height * 0.34, height * 0.02];
  const box = ["#b98a56", "#a97a48", "#c89c68"];
  return (
    <svg className="scene-img" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <rect width={width} height={height} fill={wall} />
      <polygon points={poly([[0, height], [width, height], [width, vy + (height - vy) * 0.2], [0, vy + (height - vy) * 0.2]])} fill={floor} />
      {depths.slice(0, 7).map((t) => (
        <polygon key={t} points={poly([at([vx - 90, 0], t), at([vx + 90, 0], t), at([vx + 90, 26], t), at([vx - 90, 26], t)])} fill="#f1f5ee" />
      ))}
      {sides.flatMap((side) => {
        const x = side === "right" ? width * 1.02 : -width * 0.02;
        return depths
          .slice(0, -1)
          .flatMap((near, i) => {
            const far = depths[i + 1] ?? near;
            const inset = near + (far - near) * 0.12;
            const deep = near + (far - near) * 0.88;
            return levels.slice(0, 3).flatMap((base, level) => {
              const top = base - height * (level === 1 ? 0.22 : 0.25);
              return [
                <polygon key={`${side}${i}${level}b`} points={poly([at([x, base], inset), at([x, base], deep), at([x, top], deep), at([x, top], inset)])} fill={box[(i + level) % 3]} />,
                <polyline key={`${side}${i}${level}t`} points={poly([at([x, (base + top) / 2], inset), at([x, (base + top) / 2], deep)])} stroke="#7d5730" strokeWidth={5 * near} />,
                <polyline key={`${side}${i}${level}r`} points={poly([at([x, base + height * 0.02], near), at([x, base + height * 0.02], far)])} stroke={upright} strokeWidth={26 * near} />,
                <polyline key={`${side}${i}${level}u`} points={poly([at([x, height], far), at([x, 0], far)])} stroke={upright} strokeWidth={16 * far} />,
              ];
            });
          })
          .reverse();
      })}
    </svg>
  );
}

/** Bare floor, seen from the ripening doors. */
export function DrawnFloor() {
  return (
    <svg className="scene-img" viewBox="0 0 1365 718" aria-hidden="true">
      <rect width="1365" height="718" fill="#5b5647" />
      <path d="M0 122h1365M0 470h1365M740 0l330 718M500 0 190 718" stroke="#454134" strokeWidth="6" />
    </svg>
  );
}

export function DrawnTrucks() {
  return (
    <svg className="scene-img" viewBox="0 0 1356 1356" preserveAspectRatio="xMidYMid slice" role="img" aria-label="PDC Wholesale delivery trucks parked in a yard">
      <rect width="1356" height="1356" fill="#c9d6d4" />
      <path d="M0 130 240 60 620 110 900 50 1356 100v900H0z" fill="#5d7246" />
      <path d="M0 330 300 260 700 350 1050 280 1356 340v660H0z" fill="#48603a" />
      <rect y="980" width="1356" height="376" fill="#4f4c45" />
      {[90, 610, 1056].map((x, i) => (
        <g key={x}>
          <rect x={x} y={i ? 520 : 600} width={i ? 400 : 420} height={i ? 370 : 310} fill="#f5f4ee" stroke="#8f8a7e" strokeWidth="10" />
          <rect x={x} y={i ? 890 : 910} width={i ? 400 : 420} height="60" fill="#26302f" />
          <circle cx={x + 90} cy="960" r="56" fill="#1a2121" />
          <circle cx={x + (i ? 310 : 330)} cy="960" r="56" fill="#1a2121" />
          {i > 0 && (
            <text x={x + 200} y="720" textAnchor="middle" fontWeight="700" fontSize="116" fill="#1c2426">
              PDC
            </text>
          )}
        </g>
      ))}
      <path d="M120 640h250v130H120z" fill="#31413f" />
    </svg>
  );
}

/* ---- Close-ups ---- */

const crop = { className: "drawn", preserveAspectRatio: "xMidYMid slice", role: "img" } as const;
const grid = (columns: number, rows: number) => Array.from({ length: columns * rows }, (_, i): Point => [i % columns, Math.floor(i / columns)]);

/** Banana cases, stacked the way they come off the forklift. */
export function DrawnBananas() {
  return (
    <svg {...crop} viewBox="0 0 960 800" aria-label="Stacked cases of bananas">
      <rect width="960" height="800" fill="#6b4425" />
      {grid(4, 5).map(([c, r]) => (
        <g key={`${c}-${r}`} transform={`translate(${c * 320 - (r % 2) * 160 - 40} ${r * 164 - 6})`}>
          <rect width="314" height="158" fill={["#c99457", "#bf8848", "#d09d62"][(c + r) % 3]} />
          <rect y="104" width="314" height="30" fill="#b4452a" />
          <ellipse cx="42" cy="50" rx="24" ry="13" fill="#5d3a1e" />
          <g fill="none" strokeLinecap="round" transform="translate(124 18)">
            <path d="M58 4C14 14-4 44 6 72M60 4C32 22 22 48 34 76M62 4c-8 22-4 48 14 68M64 4c10 20 26 38 48 44" stroke="#8f6410" strokeWidth="21" />
            <path d="M58 4C14 14-4 44 6 72M60 4C32 22 22 48 34 76M62 4c-8 22-4 48 14 68M64 4c10 20 26 38 48 44" stroke="#f3c22f" strokeWidth="15" />
            <path d="M60 2v-12" stroke="#5f6f2a" strokeWidth="12" />
          </g>
        </g>
      ))}
    </svg>
  );
}

/** A bone-in loin at the bandsaw. */
export function DrawnSaw() {
  return (
    <svg {...crop} viewBox="0 0 1300 760" aria-label="A bone-in cut of pork on a bandsaw table">
      <rect width="1300" height="760" fill="#aebdc1" />
      <path d="M0 0h1300v70H0zM0 210h1300v6H0zM0 380h1300v6H0z" fill="#9aabb0" />
      <path d="M560 0h210v116H560z" fill="#5d7076" />
      <path d="M592 24h146v66H592z" fill="#74878c" />
      <rect y="560" width="1300" height="200" fill="#7d9097" />
      <rect y="560" width="1300" height="12" fill="#d5dfe0" />
      <path d="M0 640h1300M0 712h1300" stroke="#6d8087" strokeWidth="5" />
      <path d="M300 566c-46-94-24-226 78-272 118-52 310-52 440-18 116 30 184 120 172 214-4 40-20 66-46 76z" fill="#b4574f" />
      <path d="M330 560c-52-92-22-204 68-240 122-46 290-42 400-14 106 28 166 104 158 186-4 36-18 58-36 68z" fill="#f7e7d6" />
      <path d="M366 552c-44-78-18-168 62-198 108-38 254-36 352-10 92 24 142 86 136 154-2 28-12 44-26 54z" fill="#d9786c" />
      <path d="M446 548c-22-62 2-122 62-136s112 24 118 74-16 62-16 62zM676 548c-20-56 8-114 66-122s106 30 106 74-14 48-14 48z" fill="#eb9d8f" />
      <path d="M470 470c34-40 72 6 124-24M700 484c36-32 60 8 116-18M408 420c60-46 130-20 190-40" fill="none" stroke="#f7e7d6" strokeWidth="9" strokeLinecap="round" />
      <path d="M626 344c22-18 62-14 70 10s-14 38-18 70 6 96-16 122-36-14-32-48 8-60 2-86-22-52-6-68z" fill="#fbf4e6" stroke="#e0c3a4" strokeWidth="6" />
      <rect x="655" y="90" width="17" height="478" fill="#e6ecec" />
      <rect x="655" y="90" width="5" height="478" fill="#5f7177" />
    </svg>
  );
}

/** Clear bags of chopped lettuce in a blue crate. */
export function DrawnCrate() {
  const greens = ["#b8d16a", "#d6e59a", "#94b84a", "#e6efbd"];
  const bags: [x: number, y: number, turn: number][] = [
    [40, 60, -5],
    [500, 30, 6],
    [-60, 400, 4],
    [400, 370, -4],
    [800, 420, 5],
  ];
  return (
    <svg {...crop} viewBox="0 0 1000 1000" aria-label="Clear bags of chopped lettuce in a blue produce crate">
      <rect width="1000" height="1000" fill="#084558" />
      {bags.map(([x, y, turn], b) => (
        <g key={b} transform={`translate(${x} ${y}) rotate(${turn} 230 180)`}>
          <path d="M20 44C130 6 330 10 450 40c26 90 24 230-4 300-120 34-300 32-420-4C0 250 0 130 20 44z" fill="#a9c65c" />
          {Array.from({ length: 42 }, (_, i) => {
            const cx = 52 + ((i * 97 + b * 31) % 370);
            const cy = 56 + ((i * 61 + b * 47) % 250);
            return <path key={i} d={`M${cx} ${cy}l34 -14 26 20 -12 28 -36 6 -20 -18z`} fill={greens[(i + b) % 4]} transform={`rotate(${(i * 53) % 180} ${cx + 20} ${cy + 10})`} />;
          })}
          <path d="M20 44C130 6 330 10 450 40l-6 26C330 40 130 36 26 70z" fill="#f4f8e6" opacity="0.75" />
          <path d="M70 110c-14 60-12 120 0 176M404 96c12 50 10 90 2 130" fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" opacity="0.65" />
          <text x="236" y="212" textAnchor="middle" fontWeight="800" fontSize="92" fill="#fff" opacity="0.92">
            PDC
          </text>
        </g>
      ))}
      <path d="M0 800h1000v200H0z" fill="#0e7596" />
      <path d="M0 800h1000v26H0z" fill="#2a92b3" />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={24 + i * 110} y="862" width="76" height="98" rx="10" fill="#084558" />
      ))}
    </svg>
  );
}

/** Racks seen straight on: cases above, onion sacks below. A clipboard, when someone is counting. */
export function DrawnRack({ clipboard, label }: { clipboard?: boolean; label: string }) {
  return (
    <svg {...crop} viewBox="0 0 800 1000" aria-label={label}>
      <rect width="800" height="1000" fill="#3c4a47" />
      {[0, 340].map((y, shelf) => (
        <g key={y} transform={`translate(0 ${y})`}>
          {grid(5, 3).map(([c, r]) => (
            <g key={`${c}-${r}`} transform={`translate(${c * 172 - 26} ${34 + r * 88})`}>
              <rect width="166" height="84" fill={["#d2a469", "#c79655", "#dab27c"][(c * 2 + r + shelf) % 3]} />
              <rect y="50" width="166" height="13" fill={shelf ? "#47733e" : "#b4452a"} />
              <rect x="64" y="14" width="38" height="16" rx="8" fill="#6f4a26" />
            </g>
          ))}
          <rect y="298" width="800" height="30" fill="#d9ceb8" />
          <rect y="322" width="800" height="6" fill="#a4977d" />
        </g>
      ))}
      {grid(4, 3).map(([c, r]) => (
        <g key={`${c}-${r}`} transform={`translate(${c * 216 - 30 - (r % 2) * 60} ${700 + r * 100})`}>
          <path d="M14 10C70-6 160-4 214 12c12 26 12 60 0 82C150 108 70 106 12 94-2 70 0 34 14 10z" fill={(c + r) % 2 ? "#a83a3f" : "#bb4a4a"} />
          <path d="M20 30h190M16 52h200M20 74h190M60 6v94M112 2v102M164 6v94" stroke="#dc8076" strokeWidth="3" />
        </g>
      ))}
      <path d="M30 0h30v1000H30zM740 0h30v1000h-30z" fill="#ede3cf" />
      {clipboard && (
        <g transform="rotate(-7 400 520)">
          <rect x="190" y="250" width="420" height="560" rx="10" fill="#7a5230" />
          <rect x="216" y="306" width="368" height="478" fill="#fbf8ef" />
          <path d="M320 226h160v64H320z" fill="#a9b3b3" />
          {Array.from({ length: 8 }, (_, i) => (
            <g key={i}>
              <rect x="244" y={346 + i * 52} width="26" height="26" fill="none" stroke="#0f2327" strokeWidth="5" />
              <rect x="292" y={355 + i * 52} width={[230, 180, 250, 200, 160, 240, 190, 220][i]} height="8" fill="#9aa6a6" />
              {i < 5 && <path d={`M248 ${358 + i * 52}l10 11 22-28`} fill="none" stroke="#b4452a" strokeWidth="7" />}
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

function Latte({ x, s }: { x: number; s: number }) {
  return (
    <g transform={`translate(${x} ${560 - 330 * s}) scale(${s})`}>
      <path d="M34 120 6 330h148L126 120z" fill="#8d8778" />
      <path d="M34 120 6 330h52l12-210z" fill="#a59f8e" />
      <path d="M-14 40C-8 96 30 128 80 128s88-32 94-88z" fill="#787365" />
      <path d="M-14 40h188l-10 22H-6z" fill="#b3ad9b" />
    </g>
  );
}

/** The street sign, between latte stones. */
export function DrawnSign() {
  return (
    <svg {...crop} viewBox="0 0 1920 692" aria-label="The PDC Wholesale sign on Mendioka Street, between latte stones">
      <rect width="1920" height="692" fill="#a9cbe0" />
      <path d="M0 330C260 250 460 330 700 300s420-70 680-10 380 10 540-20v300H0z" fill="#5d7f4c" />
      <path d="M560 300h1000v220H560z" fill="#e9e4d6" />
      <path d="M560 300h1000v34H560z" fill="#2f7f5f" />
      {[620, 850, 1080, 1310].map((x) => (
        <rect key={x} x={x} y="400" width="170" height="120" fill="#c6c4b8" />
      ))}
      <path d="M0 520c400-30 1400-30 1920 0v172H0z" fill="#7da04a" />
      <path d="M0 610c500-40 1400-40 1920 0v82H0z" fill="#698c3c" />
      <Latte x={250} s={1.35} />
      <Latte x={1490} s={1.15} />
      <path d="M690 270h540v300H690z" fill="#f7f5ec" />
      <path d="M670 240h580v40H670zM670 556h580v44H670z" fill="#3f9a78" />
      <path d="M752 312h416v136H752z" fill="#e2632a" />
      <text x="960" y="420" textAnchor="middle" fontWeight="900" fontSize="128" fill="#14211f">
        PDC
      </text>
      <text x="960" y="516" textAnchor="middle" fontWeight="800" fontSize="50" letterSpacing="8" fill="#14211f">
        WHOLESALE
      </text>
    </svg>
  );
}
