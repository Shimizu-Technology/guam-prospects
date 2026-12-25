import { Ball, CrackerTub, Jug, MayoJar } from "./Packs";

/* Store displays, drawn from the ones Cosmos products had at Pay-Less and Don Don Donki in 2025. */

function Hibiscus({ x, y, s = 1, c = "#e2344a", a = 0 }: { x: number; y: number; s?: number; c?: string; a?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
      {[0, 72, 144, 216, 288].map((turn) => (
        <g key={turn} transform={`rotate(${turn})`}>
          <path d="M0 2C-16-8-25-26-16-38-9-45-3-39 0-42 4-39 10-45 17-37 25-25 15-8 0 2Z" fill={c} />
          <path d="M0 0C-3-14-6-24-10-33M0 0V-37M0 0C3-14 6-24 11-32" stroke="#000" strokeOpacity=".16" strokeWidth="1.500" fill="none" />
          <path d="M-14-35C-19-27-16-18-10-12" stroke="#fff" strokeOpacity=".4" strokeWidth="2.500" fill="none" strokeLinecap="round" />
        </g>
      ))}
      <circle r="6" fill="#7d1026" />
      <path d="M0 0Q14-10 24-26" stroke="#ffd76a" strokeWidth="4" strokeLinecap="round" fill="none" />
      {[
        [24, -28],
        [18, -24],
        [27, -21],
        [15, -15],
        [22, -15],
      ].map(([u, v]) => (
        <circle key={`${u}${v}`} cx={u} cy={v} r="2.600" fill="#ffb01f" />
      ))}
    </g>
  );
}

function Leaf({ x, y, a, s = 1, c = "#1f8a4c" }: { x: number; y: number; a: number; s?: number; c?: string }) {
  const ribs = [-20, -40, -60, -80, -100, -118];
  return (
    <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
      <path d="M0 0C-10-14-34-18-44-40L-26-38C-40-48-48-62-46-80L-26-66C-36-82-38-98-30-114L-16-92C-18-114-10-134 0-150 10-134 18-114 16-92L30-114C38-98 36-82 26-66L46-80C48-62 40-48 26-38L44-40C34-18 10-14 0 0Z" fill={c} />
      <path d="M0 0C-10-14-34-18-44-40L-26-38C-40-48-48-62-46-80L-26-66C-36-82-38-98-30-114L-16-92C-18-114-10-134 0-150Z" fill="#fff" fillOpacity=".16" />
      <path d={`M0 6V-138${ribs.map((r) => `M0 ${r}L-20 ${r - 16}M0 ${r}L20 ${r - 16}`).join("")}`} stroke="#0d4d2a" strokeOpacity=".55" strokeWidth="2.500" fill="none" strokeLinecap="round" />
    </g>
  );
}

function Bamboo({ x, y, w, h, n }: { x: number; y: number; w: number; h: number; n: number }) {
  const each = w / n;
  const tones = ["#b9702f", "#a35d24", "#c9823c", "#94521f", "#b56a2b"];
  return (
    <>
      <rect x={x} y={y} width={w} height={h} fill="#4a260e" />
      {Array.from({ length: n }, (_, i) => {
        const left = x + i * each + 1;
        const wide = each - 2;
        const joints = [0.18, 0.52, 0.84].map((f) => y + h * ((f + i * 0.13) % 1));
        return (
          <g key={i}>
            <rect x={left} y={y} width={wide} height={h} fill={tones[(i * 3) % 5]} />
            <rect x={left} y={y} width={wide} height={h} fill="url(#cz-round)" />
            {joints.map((j) => (
              <path key={j} d={`M${left} ${j}Q${left + wide / 2} ${j + 4} ${left + wide} ${j}`} stroke="#4a260e" strokeWidth="2.600" fill="none" />
            ))}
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
      <path d={`M${x + w / 2 - 9} ${y}V${y + h * 0.36}h18V${y}`} fill="#e2c390" />
    </>
  );
}

export function Endcap({ className }: { className?: string }) {
  const jars = [0, 1];
  const sides = (left: number, rows: number) =>
    Array.from({ length: rows }, (_, r) => {
      const floor = 690 - r * 121;
      return (
        <g key={`${left}-${r}`}>
          <path d={`M${left + 4} ${floor - 26}H${left + 152}V${floor}H${left + 4}Z`} fill="#3a2a08" fillOpacity=".5" />
          {jars.map((j) => (
            <use key={j} href="#cz-jar" x={left + 4 + j * 75} y={floor - 108} width="73" height="101" />
          ))}
          <path d={`M${left} ${floor - 25}H${left + 156}V${floor}H${left}Z`} fill="#ffd21c" />
          <path d={`M${left} ${floor - 25}H${left + 156}V${floor}H${left}Z`} fill="url(#cz-face)" />
          <path d={`M${left + 14} ${floor - 12.5}H${left + 142}`} stroke="#2447b8" strokeWidth="6" />
        </g>
      );
    });
  return (
    <svg className={className} viewBox="0 -34 640 930" role="img" aria-label="Drawing of a store display: stacked SkyFlakes tubs between trays of Best Foods jars, on a bamboo base with hibiscus and palm leaves">
      <symbol id="cz-jar" viewBox="0 0 124 172">
        <MayoJar />
      </symbol>
      <symbol id="cz-tub" viewBox="0 0 184 94">
        <CrackerTub />
      </symbol>
            <Leaf x={206} y={150} a={-62} s={1.15} />
      <Leaf x={434} y={150} a={62} s={1.15} />
      <Leaf x={232} y={120} a={-30} s={1.1} c="#2aa35c" />
      <Leaf x={408} y={120} a={30} s={1.1} c="#2aa35c" />
      <Leaf x={320} y={130} a={0} s={1.05} />
      <Bamboo x={186} y={92} w={268} h={96} n={12} />
      <path d="M176 700V180H464V700Z" fill="#141c52" />
      <path d="M20 700V230H176V700ZM464 700V230H620V700Z" fill="#141c52" />
      {sides(18, 4)}
      {sides(466, 4)}
      {[0, 1, 2, 3, 4].flatMap((r) => [0, 1].map((k) => <use key={`${r}${k}`} href="#cz-tub" x={176 + k * 145} y={186 + r * 72} width="143" height="74" />))}
      {[0, 1].flatMap((r) => [0, 1].map((k) => <Case key={`${r}${k}`} x={176 + k * 144} y={550 + r * 70} w={144} h={70} />))}
      <Hibiscus x={222} y={130} s={0.95} a={-20} />
      <Hibiscus x={320} y={142} s={1.1} c="#f7629b" />
      <Hibiscus x={418} y={130} s={0.95} a={24} />
      <Bamboo x={8} y={690} w={624} h={206} n={26} />
      <path d="M8 690H632V700H8Z" fill="#000" fillOpacity=".28" />
      <Leaf x={196} y={810} a={-84} s={0.72} />
      <Leaf x={444} y={810} a={84} s={0.72} />
      <Leaf x={250} y={780} a={-38} s={0.6} c="#2aa35c" />
      <Leaf x={390} y={780} a={38} s={0.6} c="#2aa35c" />
      <Hibiscus x={214} y={804} s={1.05} a={-30} />
      <Hibiscus x={284} y={832} s={1.1} c="#f7629b" a={12} />
      <Hibiscus x={356} y={832} s={1.15} c="#ffb01f" a={-14} />
      <Hibiscus x={426} y={804} s={1.05} a={40} />
      <Hibiscus x={320} y={778} s={1.05} c="#e2344a" a={5} />
    </svg>
  );
}

const BALLOONS: [number, number, number, string][] = [
  [62, 386, 46, "#e2344a"],
  [78, 347, 38, "#ffffff"],
  [77, 283, 50, "#8fb4cf"],
  [114, 227, 36, "#e2344a"],
  [163, 198, 44, "#ffffff"],
  [193, 148, 52, "#8fb4cf"],
  [256, 111, 38, "#e2344a"],
  [327, 103, 46, "#ffffff"],
  [375, 79, 40, "#8fb4cf"],
  [450, 68, 54, "#e2344a"],
  [527, 89, 40, "#ffffff"],
  [575, 93, 48, "#8fb4cf"],
  [644, 111, 38, "#e2344a"],
  [709, 158, 50, "#ffffff"],
  [739, 188, 42, "#8fb4cf"],
  [786, 227, 36, "#e2344a"],
  [825, 293, 52, "#ffffff"],
  [824, 337, 40, "#8fb4cf"],
  [838, 386, 46, "#e2344a"],
  [42, 301, 20, "#ffffff"],
  [160, 229, 23, "#8fb4cf"],
  [272, 73, 26, "#e2344a"],
  [419, 109, 20, "#ffffff"],
  [628, 73, 23, "#8fb4cf"],
  [740, 229, 26, "#e2344a"],
  [870, 361, 20, "#ffffff"],
];

export function DetergentDisplay({ className }: { className?: string }) {
  const rows = [
    { floor: 340, n: 3 },
    { floor: 492, n: 4 },
    { floor: 644, n: 5 },
  ];
  return (
    <svg className={className} viewBox="0 0 900 800" role="img" aria-label="Drawing of a store display: rows of red OMO detergent bottles stacked on cartons under an arch of balloons">
      <symbol id="cz-jug" viewBox="0 0 140 192">
        <Jug />
      </symbol>
      {BALLOONS.map(([x, y, r, c]) => (
        <Ball key={`${x}-${y}`} x={x} y={y} r={r} c={c} />
      ))}
      {rows.map(({ floor, n }) => {
        const wide = n * 146;
        const left = 450 - wide / 2;
        return (
          <g key={floor}>
            {Array.from({ length: n }, (_, i) => (
              <Case key={i} x={left + i * 146} y={floor} w={146} h={104} />
            ))}
            {Array.from({ length: n }, (_, i) => (
              <use key={i} href="#cz-jug" x={left + i * 146 + 13} y={floor - 163} width="120" height="165" />
            ))}
          </g>
        );
      })}
      <path d="M50 740H850V790H50Z" fill="#df2b33" />
      <path d="M50 740H850V790H50Z" fill="url(#cz-down)" />
      <path d="M50 788H850V800H50Z" fill="#17181d" />
    </svg>
  );
}
