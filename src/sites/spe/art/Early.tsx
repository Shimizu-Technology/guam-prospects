import { useId } from "react";
import { C } from "./colors";
import { Hatch } from "./Hatch";

/** An early 1970s four-engine jet, closed up: a stripe down the side, round windows and thin engines hung under the wing. */
export function OldPlane({ className }: { className?: string }) {
  const clip = useId();
  const ink = useId();
  const body = "M18 100C60 84 110 78 160 78H446c44 0 78 14 98 34 5 6 2 12-6 15-24 8-56 11-92 11H176C112 138 60 126 20 108c-5-3-6-6-2-8z";
  return (
    <svg className={className} viewBox="0 0 552 216" aria-hidden="true">
      <clipPath id={clip}>
        <path d={body} />
      </clipPath>
      <Hatch id={ink} />
      {/* far wing, its engines, and the far tailplane */}
      <path d="M330 84 246 40h-20l46 44z" fill={C.pale} />
      <path d="M250 50h34c6 0 8 3 8 6s-2 6-8 6h-30z" fill={C.logo} />
      <path d="M66 92 34 72h20l46 14z" fill={C.pale} />
      {/* fin, with the aerial that points forward from its tip */}
      <path d="M58 14h46" stroke={C.ink} strokeWidth="3" strokeLinecap="round" />
      <path d="M36 98 40 10h32l58 72z" fill={C.white} />
      <path d="M38 54 39.4 24H83l24 30z" fill={C.red} />
      <path d="M36 98 38 66l30-16 62 32z" fill={`url(#${ink})`} />
      {/* body: white above, a blue stripe, bare metal below */}
      <path d={body} fill={C.white} />
      <g clipPath={`url(#${clip})`}>
        <path d="M0 117h560v40H0z" fill={C.mist} />
        <path d="M0 122h560v40H0z" fill={`url(#${ink})`} />
        <path d="M0 99h452c34 0 58 3 84 10v5c-26-3-50-3-84-3H0z" fill={C.sea} />
        <path d="M0 114h500v3H0z" fill={C.red} />
      </g>
      {Array.from({ length: 27 }, (_, i) => (
        <circle key={i} cx={122 + i * 12.4} cy="105" r="3.1" fill={C.foam} />
      ))}
      {/* doors */}
      <path d="M106 90h11v26h-11zM462 90h11v26h-11z" fill="none" stroke={C.pale} strokeWidth="2" />
      {/* cockpit */}
      <path d="M490 88c12 3 22 8 31 14l-24 1a8 8 0 0 1-8-8z" fill={C.ink} />
      <path d="M500 91v12M510 95l1 8" stroke={C.white} strokeWidth="2.5" />
      {/* near tailplane */}
      <path d="M44 106 6 128h24l72-20z" fill={C.logo} />
      <path d="M30 128l72-20H78L18 128z" fill={`url(#${ink})`} />
      {/* near wing */}
      <path d="M352 126H232L112 204h26z" fill={C.logo} />
      <path d="M352 126h-52L122 204h16z" fill={`url(#${ink})`} />
      <path d="M232 126h22L122 204h-10z" fill={C.pale} />
      {/* near engines, long and thin */}
      <Engine x={250} y={152} />
      <Engine x={186} y={184} />
    </svg>
  );
}

function Engine({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M20-10h22l4 12H14z" fill={C.logo} />
      <path d="M-4 5C8 0 20 0 56 0c5 0 7 4 7 8.5S61 17 56 17H16C8 17 2 14-4 11z" fill={C.white} />
      <path d="M-4 11c12 1 40 1 66 0-1 4-3 6-6 6H16C8 17 2 14-4 11z" fill={C.mist} />
      <path d="M30 0h6v17h-6z" fill={C.red} />
      <ellipse cx="57" cy="8.5" rx="4.5" ry="8" fill={C.ink} />
    </g>
  );
}

/** An early 1970s freighter: masts with their own cargo booms, and crates, drums and sacks on deck instead of containers. */
export function OldShip({ className }: { className?: string }) {
  const ink = useId();
  const net = useId();
  return (
    <svg className={className} viewBox="0 0 640 300" aria-hidden="true">
      <Hatch id={ink} />
      <pattern id={net} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
        <path d="M0 0H9M0 0V9" stroke={C.ink} strokeWidth="2" />
      </pattern>
      {/* funnel and house */}
      <path d="M96 96 102 34h42l6 62z" fill={C.yellow} />
      <path d="M101 46h44l1 12h-46z" fill={C.white} />
      <path d="M102 34h42l1 10h-44z" fill={C.ink} />
      <path d="M132 34h12l6 62h-14z" fill={`url(#${ink})`} />
      <path d="M44 176v-46h158v46z" fill={C.white} />
      <path d="M62 130V96h122v34z" fill={C.white} />
      <path d="M128 96V68h62v28z" fill={C.white} />
      <path d="M34 126h176v6H34zM54 92h140v6H54zM122 63h74v6h-74z" fill={C.mist} />
      <path d="M136 75h48v10h-48z" fill={C.ink} />
      <path d="M148 75v10M160 75v10M172 75v10" stroke={C.white} strokeWidth="3" />
      {[76, 96, 116, 136, 156].map((x) => (
        <circle key={x} cx={x + 6} cy="113" r="5" fill={C.ink} />
      ))}
      {[62, 84, 106, 128, 150, 172].map((x) => (
        <circle key={x} cx={x + 6} cy="150" r="5" fill={C.ink} />
      ))}
      <path d="M184 130h18v46h-18zM170 98h14v30h-14z" fill={`url(#${ink})`} />
      {/* a lifeboat */}
      <path d="M50 118h40c-2 8-8 12-20 12s-18-4-20-12z" fill={C.coral} />
      {/* masts with cargo booms, and the wires that hold them */}
      <g stroke={C.ink} strokeWidth="2" fill="none">
        <path d="M300 36 236 66M300 36l66 24M480 36l-66 24M480 36l64 34M300 36v0M560 134 480 36" />
      </g>
      <g strokeLinecap="round" fill="none">
        <path d="M298 156 236 66M302 156l64-96M478 156l-64-96M482 156l62-86" stroke={C.tan} strokeWidth="6" />
        <path d="M300 176V26M480 176V26" stroke={C.white} strokeWidth="9" />
        <path d="M286 44h28M466 44h28" stroke={C.white} strokeWidth="6" />
        <path d="M303 176V26M483 176V26" stroke={C.mist} strokeWidth="3" />
      </g>
      {/* a net of boxes on its way down into the hold */}
      <path d="M390 60v32" stroke={C.ink} strokeWidth="2" />
      <path d="M366 60h48" stroke={C.ink} strokeWidth="2" />
      <path d="M390 90l-24 18M390 90l24 18" stroke={C.ink} strokeWidth="2" />
      <path d="M368 106h44v22c-8 8-36 8-44 0z" fill={C.tan} />
      <path d="M368 106h20v14h-20zM390 114h22v14h-22z" fill={C.cream} />
      <path d="M366 104h48v24c-10 9-38 9-48 0z" fill={`url(#${net})`} />
      {/* on deck: crates, drums and sacks */}
      <Wood x={222} y={140} size={36} />
      <Wood x={234} y={112} size={28} />
      <Wood x={322} y={146} size={30} />
      <path d="M430 146h34v30h-34z" fill={C.cream} />
      <path d="M430 158h34M447 146v30" stroke={C.tan} strokeWidth="3" />
      {[506, 526].map((x) => (
        <g key={x}>
          <path d={`M${x} 148h18v28h-18z`} fill={x === 506 ? C.red : C.logo} />
          <path d={`M${x} 156h18M${x} 167h18`} stroke={C.white} strokeWidth="2" />
        </g>
      ))}
      {/* hull: rounded stern, raking bow, a white line and a red bottom */}
      <path d="M14 172H526c34-2 66-14 98-34-12 44-30 86-50 116-6 12-14 20-28 20H62c-24 0-38-34-48-102z" fill={C.ink} />
      <path d="M18 184H532c32-3 60-12 86-26l-4 12c-24 12-52 20-82 22H20z" fill={C.white} />
      <path d="M36 242H581c-10 22-18 32-35 32H62c-11 0-19-10-26-32z" fill={C.red} />
      <path d="M36 254H574c-8 14-15 20-28 20H62c-9 0-16-7-22-20z" fill={`url(#${ink})`} />
      {[60, 92, 124, 156, 188].map((x) => (
        <circle key={x} cx={x} cy="210" r="5" fill={C.pale} />
      ))}
      <path d="M578 184v16M570 194c0 12 16 12 16 0" stroke={C.pale} strokeWidth="4.5" fill="none" strokeLinecap="round" />
      {/* the sea in front of the hull */}
      <path d={`M-8 266${"q12-9 24 0t24 0".repeat(14)}V320H-8z`} fill={C.sea} />
      <path d={`M-8 262${"q12-9 24 0t24 0".repeat(14)}`} stroke={C.white} strokeWidth="5" strokeLinecap="round" fill="none" />
    </svg>
  );
}

function Wood({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size / 36})`}>
      <path d="M0 0h36v36H0z" fill={C.tan} />
      <path d="M0 0h36v5H0zM0 31h36v5H0zM0 0h5v36H0zM31 0h5v36h-5z" fill={C.wood} />
      <path d="M5 31 31 5" stroke={C.wood} strokeWidth="4" />
    </g>
  );
}
