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

export function DrawnTrucks() {
  return (
    <svg className="scene-img" viewBox="0 0 1356 1356" role="img" aria-label="PDC Wholesale delivery trucks parked in a yard">
      <rect width="1356" height="1356" fill="#c9d6d4" />
      <path d="M0 130 240 60 620 110 900 50 1356 100v900H0z" fill="#5d7246" />
      <path d="M0 330 300 260 700 350 1050 280 1356 340v660H0z" fill="#48603a" />
      <rect y="980" width="1356" height="376" fill="#a39b8b" />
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

/** A plain ribbed wall panel, for close-up photos that have no drawing of their own. */
export function DrawnPanel({ tone, label }: { tone: "steel" | "crate" | "door" | "wall"; label: string }) {
  return <div className="panel" data-tone={tone} role="img" aria-label={label} />;
}
