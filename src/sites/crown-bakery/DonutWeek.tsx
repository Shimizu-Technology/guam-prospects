import { Link } from "react-router";
import { BASE, Photo } from "./Frame";
import { weekday, weekdayIndex } from "./order-clock";
import { r1, seeded } from "./random";

const MADE: Record<number, string> = { 0: "Maple bacon", 2: "Ube", 3: "Maple bacon", 4: "Ube" };

/** Seven stripes off the side of the donut box, one for each day. */
export function WeekStrip({ today }: { today: number }) {
  const first = today - weekdayIndex(today);
  return (
    <ol className="cb-days">
      {Array.from({ length: 7 }, (_, i) => (
        <li key={i} aria-current={first + i === today ? "date" : undefined}>
          <span className="cb-day-name">
            {weekday(first + i).slice(0, 3)}
            <span className="cb-day-rest">{weekday(first + i).slice(3)}</span>
          </span>
          {MADE[i] && (
            <>
              <Donut kind={MADE[i] === "Ube" ? "ube" : "maple"} />
              <span className="cb-day-made">{MADE[i]}</span>
            </>
          )}
          {first + i === today && <span className="cb-day-today">Today</span>}
        </li>
      ))}
    </ol>
  );
}

export function DonutWeek({ today }: { today: number }) {
  return (
    <section className="cb-week" aria-labelledby="cb-week">
      <div className="cb-wrap cb-week-head">
        <div>
          <h2 id="cb-week">Two donuts have their own days.</h2>
          <p>Maple bacon is made on Sunday and Wednesday. Ube, with ube cream or toasted coconut, is made on Tuesday and Thursday.</p>
          <Link className="cb-textlink" to={`${BASE}/donuts`}>
            See every donut
          </Link>
        </div>
        <Photo name="ube" alt="Ube cream being piped onto purple-glazed donuts, with a row topped in toasted coconut" sizes="(max-width: 699px) 100vw, 400px" fallback={<UbeDrawing />} />
      </div>
      <WeekStrip today={today} />
    </section>
  );
}

const BITS: [number, number, number][] = [
  [30, 32, 20], [46, 22, -30], [66, 21, 12], [86, 31, 50], [95, 47, -20], [24, 48, 70], [34, 62, -12], [52, 68, 24], [72, 69, -34], [88, 61, 10], [38, 44, 40], [80, 44, -50],
];

/** Toasted coconut, thrown on in a ring around the hole. */
const coconut = (() => {
  const rand = seeded(17);
  return Array.from({ length: 58 }, () => {
    const a = rand() * Math.PI * 2;
    const reach = 0.52 + rand() * 0.44;
    return {
      x: r1(60 + Math.cos(a) * 48 * reach),
      y: r1(38 + Math.sin(a) * 27 * reach),
      rot: r1(rand() * 180),
      long: r1(5 + rand() * 7),
      fill: ["#fbedcb", "#eccb8c", "#d29a51", "#a9682f"][Math.floor(rand() * 4)]!,
    };
  });
})();

export function Donut({ kind }: { kind: "ube" | "maple" }) {
  const glaze = kind === "ube" ? ["#8a4fa0", "#5b2a72", "#371448"] : ["#d79a55", "#a9662a", "#6f3d15"];
  return (
    <svg className="cb-donut" viewBox="0 0 120 96" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`cb-gl-${kind}`} cx="0.36" cy="0.26" r="0.85">
          <stop offset="0" stopColor={glaze[0]} />
          <stop offset="0.55" stopColor={glaze[1]} />
          <stop offset="1" stopColor={glaze[2]} />
        </radialGradient>
      </defs>
      <ellipse cx="60" cy="86" rx="50" ry="7" fill="#05251a" opacity="0.28" />
      <path d="M9,48 C8,72 28,89 60,89 C92,89 112,72 111,48Z" fill="#b8712f" />
      <path d="M10,56 C22,75 98,75 110,56 C109,61 107,65 104,69 C86,82 34,82 16,69 C13,65 11,61 10,56Z" fill="#e6b771" />
      <path d="M6,46 C6,22 30,9 60,9 C90,9 114,22 114,46 C114,58 107,63 100,62 C94,72 84,66 78,68 C70,76 58,68 50,71 C40,74 34,65 25,66 C14,65 6,58 6,46Z" fill={`url(#cb-gl-${kind})`} />
      <ellipse cx="60" cy="42" rx="17" ry="9" fill="#2a1208" />
      <path d="M43,42 C46,51 74,51 77,42 C76,49 69,53 60,53 C51,53 44,49 43,42Z" fill="#d69a55" />
      <path d="M22,34 C30,20 48,14 66,15 C50,19 34,26 26,39Z" fill="#fff" opacity="0.4" />
      {kind === "ube"
        ? coconut.map((c, i) => <rect key={i} x={c.x - c.long / 2} y={c.y - 0.9} width={c.long} height="1.8" rx="0.8" transform={`rotate(${c.rot} ${c.x} ${c.y})`} fill={c.fill} />)
        : BITS.map(([x, y, rot], i) => (
            <path key={i} d={`M${x - 5},${y - 2} l4,-2 l6,2 l1,4 l-5,2 l-6,-2Z`} transform={`rotate(${rot} ${x} ${y})`} fill={i % 3 ? "#7e2618" : "#b5523a"} stroke="#4d140b" strokeWidth="0.6" />
          ))}
    </svg>
  );
}

export function UbeDrawing() {
  return (
    <div className="cb-ube-row">
      <Donut kind="ube" />
    </div>
  );
}
