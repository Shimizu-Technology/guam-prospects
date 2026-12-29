import { BAY, DOORS, type DoorId } from "./bays";

/* Drawings that stand in for each photo, in the photo's own coordinates so the floor paint still lines up. */

type Point = [x: number, y: number];

/** The three doors down, where they hang in the photo, so the moving ones land on them. */
export function DrawnDoors() {
  return (
    <svg className="scene-img" viewBox="0 0 1365 1420" role="img" aria-label="Three yellow roll-up doors in a warehouse, numbered B1, B2 and B3">
      <rect width="1365" height="200" fill="#26332f" />
      <path d="M0 40h1365M0 8h1365" stroke="#b4452a" strokeWidth="16" />
      <g transform="translate(0 100)">
        <rect width="1365" height="720" fill="#26332f" />
        {Array.from({ length: 9 }, (_, i) => (
          <rect key={i} y={i * 34} width="1365" height="4" fill="#1c2825" />
        ))}
        {[10, 88, 150, 206, 244].map((y, i) => (
          <rect key={y} y={y} width="1365" height={18 - i * 2} fill={i % 2 ? "#9c3d26" : "#b4452a"} />
        ))}
        <path d="M100 0 210 130M260 0 196 130M1365 0 1130 230" stroke="#8d3521" strokeWidth="14" />
        <path d="M276 12h286M984 20h274M876 182h192M434 262h152" stroke="#f3f7f0" strokeWidth="9" />
        <path d="M205 306h820l90 60" fill="none" stroke="#a9b0ab" strokeWidth="24" />
        <path d="M180 366h1156v350H180z" fill="#b9bdb4" />
        <path d="M180 366h1156v14H180z" fill="#d3d6cd" />
        <path d="M0 160h190v250H0zM0 470h130v250H0z" fill="#a8783f" />
        <path d="M0 220h190M0 280h190M0 340h190M0 540h130M0 610h130" stroke="#7d5730" strokeWidth="5" />
        <rect y="714" width="1365" height="606" fill="#55503f" />
        <path d="M770 716 1365 1375M0 910h1365" stroke="#3d392d" strokeWidth="5" />
        {[208, 552, 595, 936, 975, 1318].map((x) => (
          <path key={x} d={`M${x} 130v584`} stroke="#8c958f" strokeWidth="10" />
        ))}
      </g>
      {DOORS.map(({ id, box: [x, y] }) => (
        <svg key={id} x={x} y={y} width={BAY.width} height={BAY.height} viewBox={`0 0 ${BAY.width} ${BAY.height}`}>
          <DoorFace id={id} />
        </svg>
      ))}
    </svg>
  );
}

function DoorFace({ id }: { id: DoorId }) {
  return (
    <>
      <path d={`M3 2h${BAY.width - 6}v${BAY.height - 8}H3z`} fill="#e3ae32" />
      {Array.from({ length: 18 }, (_, r) => (
        <path key={r} d={`M3 ${18 + r * 14}h${BAY.width - 6}`} stroke="#b9861f" strokeWidth={r % 5 === 4 ? 3 : 1.4} />
      ))}
      <path d={`M3 2h8v${BAY.height - 8}H3zM${BAY.width - 11} 2h8v${BAY.height - 8}h-8zM3 2h${BAY.width - 6}v4H3zM3 ${BAY.height - 11}h${BAY.width - 6}v5H3z`} fill="#dfe3da" />
      <rect x="132" y="146" width="84" height="46" rx="16" fill="#8fa19b" stroke="#1b2624" strokeWidth="7" />
      <text x={BAY.width / 2} y="94" textAnchor="middle" fontWeight="800" fontSize="22" letterSpacing="2" fill="#14211f">
        B{DOORS.findIndex((door) => door.id === id) + 1}
      </text>
      <rect x="149" y="100" width="50" height="33" rx="3" fill="#b4322c" />
    </>
  );
}

/** One door by itself, to go up and down. */
export function DrawnDoor({ id }: { id: DoorId }) {
  return (
    <svg className="bay-art" viewBox={`0 0 ${BAY.width} ${BAY.height}`} aria-hidden="true">
      <DoorFace id={id} />
    </svg>
  );
}

/** What's behind it: cases of bananas, an aisle of racks, or racks with sacks. */
export function DrawnRoom({ id }: { id: DoorId }) {
  const box = ["#b98a56", "#a97a48", "#c89c68"];
  return (
    <svg className="bay-art" viewBox={`0 0 ${BAY.width} ${BAY.height}`} aria-hidden="true">
      <rect width={BAY.width} height={BAY.height} fill="#141c1b" />
      <path d={`M10 8h${BAY.width - 20}v186H10z`} fill={id === "dry" ? "#3a4a44" : "#a7aba0"} />
      <path d={`M10 194h${BAY.width - 20}v84H10z`} fill="#4c493d" />
      <path d="M150 20l50 16" stroke="#f3f7f0" strokeWidth="6" />
      {id === "bananas"
        ? grid(2, 8).map(([c, r]) => (
            <g key={`${c}-${r}`} transform={`translate(${84 + c * 72} ${58 + r * 22})`}>
              <rect width="70" height="20" fill={["#c99457", "#bf8848", "#d09d62"][(c + r) % 3]} />
              <rect y="12" width="70" height="5" fill="#b4452a" />
            </g>
          ))
        : grid(4, 6).map(([c, r]) => (
            <g key={`${c}-${r}`}>
              <rect x={86 + c * 62} y={(r > 2 ? 116 : 12) + (r % 3) * 30 + c * 4} width="58" height="28" fill={id === "dry" && (c + r) % 3 === 0 ? "#dfe3da" : box[(c + r) % 3]} />
              <path d={`M${82 + c * 62} 10v210M82 ${108 + c * 2}h258M82 ${210 + c * 2}h258`} stroke={id === "dry" ? "#9b2f2b" : "#d8cfbd"} strokeWidth="4" />
            </g>
          ))}
      <path d={`M0 0h${BAY.width}v26H0z`} fill="#0b1211" opacity="0.4" />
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
