import type { ReactNode } from "react";
import { CREAM, ESPRESSO } from "../data";
import { Can, front, lane, slice, type Solid } from "./solid";

const STEEL = "#CFCABD";
const SHINE = "#F4F2EA";
const MID = "#A8A397";
const DEEP = "#8E8A80";
const DARK = "#4A453D";

/** The housing bows toward you, so every line across it is the same shallow curve. */
const bow = (x0: number, x1: number, y: number, dip: number) => `M${x0} ${y}Q350 ${y + dip * 2} ${x1} ${y}`;
const panel = (x0: number, x1: number, y0: number, y1: number, dip: number) =>
  `${bow(x0, x1, y0, dip)}L${x1} ${y1}Q350 ${y1 + dip * 2} ${x0} ${y1}Z`;

/** Espresso cup, upside down on the warmer. */
function Warming({ x, y, tone }: { x: number; y: number; tone: string }) {
  const cup: Solid = { cx: x, y0: y - 44, a: 22, y1: y, b: 32 };
  return (
    <g>
      <ellipse cx={x + 5} cy={y + 2} rx={38} ry={7} fill={ESPRESSO} opacity={0.28} />
      <path d={`M${x + 27} ${y - 32}q19 -2 17 13q-2 13 -15 12`} fill="none" stroke={tone} strokeWidth={6} />
      <path d={`M${x + 29} ${y - 7}q13 1 15 -12`} fill="none" stroke={ESPRESSO} strokeWidth={6} opacity={0.18} />
      <Can {...cup} fill={tone} top="#FFFDF5" shade={0.8} />
      <ellipse cx={x} cy={y - 45} rx={14} ry={2.8} fill="#CBBF9E" />
    </g>
  );
}

function Gauge({ x, y, turn }: { x: number; y: number; turn: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle cy={2.5} r={25} fill={ESPRESSO} opacity={0.5} />
      <circle r={24} fill={DEEP} />
      <path d="M-24 0A24 24 0 0 1 17 -17L14 -14A20 20 0 0 0 -20 0Z" fill="#fff" opacity={0.8} />
      <circle r={19.5} fill={CREAM} />
      <path d="M-13.8 13.8A19.5 19.5 0 0 0 19.5 0H15A15 15 0 0 1 -10.6 10.6Z" fill={ESPRESSO} opacity={0.1} />
      {[-120, -80, -40, 0, 40, 80, 120].map((a) => (
        <path key={a} d="M0 -16.5V-12" transform={`rotate(${a})`} stroke={a > 60 ? "#A3173A" : ESPRESSO} strokeWidth={2.4} />
      ))}
      <path d="M-2.4 5L0 -13L2.4 5Z" transform={`rotate(${turn})`} fill="#A3173A" />
      <circle r={3.6} fill={ESPRESSO} />
      <path d="M-14 -6A15 15 0 0 1 -3 -14.6" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" opacity={0.9} />
    </g>
  );
}

function Buttons({ x, y, slope }: { x: number; y: number; slope: number }) {
  return (
    <>
      {[-1.5, -0.5, 0.5, 1.5].map((i) => (
        <g key={i} transform={`translate(${x + i * 21} ${y + i * slope})`}>
          <circle cy={1.6} r={8.4} fill="#000" opacity={0.45} />
          <circle r={7.8} fill={i === -1.5 ? "#A3173A" : "#E9E0C8"} />
          <path d="M-5 -1.5A5.4 5.4 0 0 1 1 -5.2" fill="none" stroke="#fff" strokeWidth={2.4} strokeLinecap="round" opacity={0.9} />
        </g>
      ))}
    </>
  );
}

/** Tap for the steam: a fluted knob facing you. */
function Knob({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={3} cy={6} rx={25} ry={24} fill={ESPRESSO} opacity={0.3} />
      <circle r={23} fill={DEEP} />
      <circle r={21} fill={ESPRESSO} />
      {Array.from({ length: 12 }, (_, i) => (
        <path key={i} d="M0 -20.5V-15.5" transform={`rotate(${i * 30})`} stroke="#6B4A36" strokeWidth={3.4} strokeLinecap="round" />
      ))}
      <circle r={12.5} fill="#4A2A18" />
      <circle r={6} fill="#DDB15F" />
      <path d="M-3.4 -1.5A3.7 3.7 0 0 1 0 -3.8" stroke="#fff" strokeWidth={1.8} fill="none" strokeLinecap="round" />
      <path d="M-16.5 -7A18 18 0 0 1 -6 -16.8" fill="none" stroke="#fff" strokeWidth={3.6} strokeLinecap="round" opacity={0.55} />
    </g>
  );
}

/** Group head, portafilter, two streams and the cup catching them. */
function Group({ x }: { x: number }) {
  const cup: Solid = { cx: x, y0: 372, a: 37, y1: 414, b: 23 };
  return (
    <g>
      {/* What the group throws on the back wall */}
      <path d={`M${x - 40} 250H${x + 66}V318Q${x + 14} 336 ${x - 40} 318Z`} fill={ESPRESSO} opacity={0.26} />
      <Can cx={x} y0={236} a={41} y1={264} b={44} fill={DEEP} />
      <Can cx={x} y0={264} a={53} y1={284} b={53} fill={MID} top={SHINE} />
      <path d={front(slice({ cx: x, y0: 264, a: 53, y1: 284, b: 53 }, 279, 284, 0.5))} fill={ESPRESSO} opacity={0.45} />
      {/* Basket and its double spout */}
      <path d={`M${x - 9} 306H${x + 9}V318H${x - 9}Z`} fill={DEEP} />
      <path d={`M${x} 314C${x - 4} 324 ${x - 15} 322 ${x - 15} 337M${x} 314C${x + 4} 324 ${x + 15} 322 ${x + 15} 337`} fill="none" stroke={DEEP} strokeWidth={11} strokeLinecap="butt" />
      <path d={`M${x - 3} 315C${x - 7} 323 ${x - 17.5} 322 ${x - 17.5} 337M${x + 3} 318C${x + 7} 324 ${x + 12.5} 324 ${x + 12.5} 337`} fill="none" stroke="#fff" strokeWidth={2.6} opacity={0.75} />
      <Can cx={x} y0={285} a={45} y1={306} b={38} fill={STEEL} />
      <path d={lane({ cx: x, y0: 285, a: 45, y1: 306, b: 38 }, 0.45, 0.72)} fill={ESPRESSO} opacity={0.2} />
      {/* Handle, swung out to the right */}
      <g transform={`translate(${x + 26} 299) rotate(-57)`}>
        <path d="M-7 0H7L8 20H-8Z" fill={DEEP} />
        <path d="M-7 0H-3L-4 20H-8Z" fill="#fff" opacity={0.7} />
        <path d="M-9 18H9V26H-9Z" fill="#DDB15F" />
        <path d="M-9 18H-4V26H-9Z" fill="#fff" opacity={0.5} />
        <path d="M-9 26H9C10 44 14 62 14 80Q14 92 0 92Q-14 92 -14 80C-14 62 -10 44 -9 26Z" fill="#3A1D10" />
        <path d="M3 26H9C10 44 14 62 14 80Q14 92 0 92C8 80 6 48 3 26Z" fill="#000" opacity={0.3} />
        <path d="M-5.5 32C-6 48 -9.5 62 -9.5 78" fill="none" stroke="#fff" strokeWidth={3.6} strokeLinecap="round" opacity={0.5} />
        <path d="M-13.6 76Q0 83 13.6 76" fill="none" stroke="#DDB15F" strokeWidth={3} />
      </g>
      {/* Coffee */}
      <path d={`M${x - 18} 337H${x - 12}L${x - 12.6} 372H${x - 16.4}ZM${x + 12} 337H${x + 18}L${x + 16.4} 372H${x + 12.6}Z`} fill="#6B3010" />
      <path d={`M${x - 17.4} 337H${x - 15.6}L${x - 15} 372H${x - 16.4}ZM${x + 12.6} 337H${x + 14.4}L${x + 14} 372H${x + 12.6}Z`} fill="#E3AC62" />
      {/* Saucer and cup */}
      <ellipse cx={x + 6} cy={421} rx={62} ry={11} fill={ESPRESSO} opacity={0.4} />
      <ellipse cx={x} cy={417} rx={54} ry={9.5} fill="#CBBF9E" />
      <ellipse cx={x} cy={414.5} rx={54} ry={9.5} fill={CREAM} />
      <ellipse cx={x + 3} cy={415} rx={31} ry={5} fill={ESPRESSO} opacity={0.16} />
      <path d={`M${x - 33} 381C${x - 56} 377 ${x - 55} 405 ${x - 28} 402`} fill="none" stroke={CREAM} strokeWidth={7.5} />
      <path d={`M${x - 34} 380C${x - 52} 377 ${x - 53} 392 ${x - 46} 398`} fill="none" stroke="#fff" strokeWidth={2.6} opacity={0.9} />
      <Can {...cup} fill={CREAM} shade={0.85} />
      <ellipse cx={x} cy={372} rx={37} ry={6.4} fill="#fff" />
      <ellipse cx={x} cy={373} rx={32.5} ry={4.9} fill="#8D5423" />
      <path d={`M${x - 29} 373.4A30 4.2 0 0 1 ${x + 12} 369.8M${x + 26} 374.4A27 3.6 0 0 1 ${x - 8} 376.8`} fill="none" stroke="#E3AC62" strokeWidth={2.4} strokeLinecap="round" />
    </g>
  );
}

function Wand({ x, dir }: { x: number; dir: 1 | -1 }) {
  const tube = `M0 0C${2 * dir} 34 ${16 * dir} 60 ${13 * dir} 116`;
  return (
    <g transform={`translate(${x} 256)`}>
      <Can cx={0} y0={-16} a={13} y1={-2} b={13} fill={MID} />
      <circle cy={5} r={10.5} fill={STEEL} />
      <path d="M-7 3A8 8 0 0 1 0 -3" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" />
      <path d={tube} transform="translate(0 8)" fill="none" stroke={DEEP} strokeWidth={11} />
      <path d={tube} transform="translate(-1.6 8)" fill="none" stroke={SHINE} strokeWidth={5} />
      {/* Grip, then the nozzle */}
      <path d={`M${14.6 * dir} 72L${14 * dir} 104`} stroke={ESPRESSO} strokeWidth={16} />
      <path d={`M${14.6 * dir - 4} 74L${14 * dir - 4} 102`} stroke="#fff" strokeWidth={2.8} opacity={0.45} strokeLinecap="round" />
      <g transform={`translate(${13 * dir} 122)`}>
        <Can cx={0} y0={0} a={6.5} y1={9} b={6.5} fill={STEEL} />
        <Can cx={0} y0={9} a={8.5} y1={20} b={4.6} fill={MID} top={SHINE} />
        <circle cx={-1} cy={19} r={1.5} fill={ESPRESSO} />
      </g>
    </g>
  );
}

const jug = (x: number): Solid => ({ cx: x, y0: 372, a: 25, y1: 418, b: 32 });

/** Milk jug under the right-hand wand, in two parts so the nozzle can sit in the milk. */
function JugBack({ x }: { x: number }) {
  return (
    <g>
      <ellipse cx={x + 6} cy={423} rx={41} ry={8} fill={ESPRESSO} opacity={0.4} />
      <path d={`M${x + 24} 381C${x + 48} 377 ${x + 47} 410 ${x + 29} 409`} fill="none" stroke={DEEP} strokeWidth={7} />
      <path d={`M${x + 25} 379.6C${x + 45} 377 ${x + 47} 394 ${x + 43} 402`} fill="none" stroke="#fff" strokeWidth={2.4} opacity={0.8} />
      <ellipse cx={x} cy={372} rx={25} ry={5} fill={SHINE} />
      <ellipse cx={x} cy={373} rx={22.5} ry={3.8} fill={DEEP} />
      <ellipse cx={x} cy={374.5} rx={20} ry={2.8} fill="#FFFDF5" />
    </g>
  );
}

function JugFront({ x }: { x: number }) {
  return (
    <g>
      <Can {...jug(x)} fill={STEEL} />
      <path d={front(slice(jug(x), 408, 411, 0.3))} fill={ESPRESSO} opacity={0.14} />
      <path d={`M${x - 25} 372C${x - 31} 371 ${x - 36} 367 ${x - 37} 363C${x - 33} 366 ${x - 24} 368 ${x - 19} 368.6L${x - 21} 388C${x - 22} 380 ${x - 23} 376 ${x - 25} 372Z`} fill={SHINE} />
    </g>
  );
}

function Post({ x }: { x: number }) {
  return (
    <Can cx={x} y0={232} a={25} y1={412} b={25} fill={STEEL}>
      <path d={lane({ cx: x, y0: 232, a: 25, y1: 412, b: 25 }, -0.2, 0.2)} fill={ESPRESSO} opacity={0.08} />
    </Can>
  );
}

function Tray({ children }: { children: ReactNode }) {
  return (
    <g>
      <path d="M96 404H604L656 446H44Z" fill={DEEP} />
      <path d="M96 404H604L609 408H91Z" fill="#fff" opacity={0.5} />
      {Array.from({ length: 19 }, (_, i) => {
        const a = 112 + i * 25.3;
        const b = 68 + i * 30;
        return (
          <g key={i}>
            <path d={`M${a} 411H${a + 12}L${b + 17} 440H${b}Z`} fill={ESPRESSO} opacity={0.82} />
            <path d={`M${a + 12} 411H${a + 14}L${b + 20} 440H${b + 17}Z`} fill="#fff" opacity={0.35} />
          </g>
        );
      })}
      {children}
      {/* Front lip, bowed like the housing */}
      <path d={`M44 446H656V486Q656 498 644 498H56Q44 498 44 486Z`} fill="#C9C5BA" />
      <path d="M44 446H656V453H44Z" fill={SHINE} />
      <path d="M44 453H656V457H44Z" fill={ESPRESSO} opacity={0.14} />
      <path d="M44 478H656V486Q656 498 644 498H56Q44 498 44 486Z" fill={MID} />
      <path d="M92 457H176L148 498H64ZM196 457H208L180 498H168ZM534 457H556L528 498H506Z" fill="#fff" opacity={0.36} />
      <path d="M612 446H656V486Q656 498 644 498H612Z" fill={ESPRESSO} opacity={0.14} />
      {/* Pull for the tray */}
      <path d="M292 464H408Q414 464 414 470V474Q414 480 408 480H292Q286 480 286 474V470Q286 464 292 464Z" fill={DARK} />
      <path d="M292 476H408Q413 476 414 473V474Q414 480 408 480H292Q286 480 286 474V473Q287 476 292 476Z" fill="#fff" opacity={0.6} />
      {[62, 638].map((x) => (
        <g key={x} transform={`translate(${x} 470)`}>
          <circle r={5} fill={DEEP} />
          <path d="M-3 -2.4L3 2.4" stroke={ESPRESSO} strokeWidth={1.8} />
        </g>
      ))}
      {[104, 596].map((x) => (
        <Can key={x} cx={x} y0={496} a={27} y1={513} b={23} fill={ESPRESSO} gloss={0.5} />
      ))}
    </g>
  );
}

/** A two-group espresso machine, drawn plain: no maker's mark. */
export function MachineDrawing({ className }: { className?: string }) {
  return (
    <svg viewBox="36 32 628 490" role="img" aria-label="Drawing of a two-group espresso machine pulling two coffees" className={className}>
      {/* Warmer: a steel shelf with a rail, cups upside down on it */}
      <path d="M116 100H584L634 142V160H66V142Z" fill={MID} />
      <path d="M116 100H584L589 104H111Z" fill="#fff" opacity={0.55} />
      <path d="M190 104H236L196 142H140ZM470 104H486L516 142H496Z" fill="#fff" opacity={0.28} />
      <path d="M112 84H588" stroke={DEEP} strokeWidth={5} strokeLinecap="round" />
      <path d="M112 84V102M588 84V102" stroke={DEEP} strokeWidth={5} strokeLinecap="round" />
      {[178, 264, 350, 436, 522].map((x, i) => (
        <Warming key={x} x={x} y={122} tone={i % 2 ? "#E9DCBE" : CREAM} />
      ))}
      {/* Rail across the front */}
      {[80, 214, 350, 486, 620].map((x) => (
        <path key={x} d={`M${x} 112V146`} stroke={STEEL} strokeWidth={6} strokeLinecap="round" />
      ))}
      <path d="M112 84L80 112M588 84L620 112" stroke={STEEL} strokeWidth={6} strokeLinecap="round" />
      <path d="M80 112H620" stroke={STEEL} strokeWidth={8} strokeLinecap="round" />
      <path d="M80 110.4H620" stroke="#fff" strokeWidth={2.6} strokeLinecap="round" opacity={0.95} />

      {/* Back wall of the working space */}
      <path d="M92 226H608V412H92Z" fill="#6E6A61" />
      <path d="M150 226H262L236 412H124ZM300 226H318L292 412H274ZM446 226H520L494 412H420Z" fill="#fff" opacity={0.09} />
      <path d="M350 250V404" stroke={ESPRESSO} strokeWidth={2.5} opacity={0.4} />
      <path d="M352.5 250V404" stroke="#fff" strokeWidth={1.5} opacity={0.22} />
      <path d="M92 382H608V412H92Z" fill={ESPRESSO} opacity={0.24} />
      <path d={panel(92, 608, 226, 252, 10)} fill={ESPRESSO} opacity={0.42} />

      <Tray>
        <Post x={92} />
        <Post x={608} />
        <Group x={240} />
        <Group x={432} />
        <JugBack x={550} />
      </Tray>
      <Wand x={146} dir={-1} />
      <Wand x={539} dir={1} />
      <JugFront x={550} />

      {/* Housing */}
      <path d={panel(58, 642, 142, 232, 8)} fill={STEEL} />
      <path d={panel(58, 642, 142, 152, 8)} fill={SHINE} />
      <path d={panel(58, 642, 152, 168, 8)} fill="#fff" opacity={0.28} />
      <path d={panel(58, 642, 200, 232, 8)} fill={MID} opacity={0.75} />
      <path d={panel(58, 642, 222, 232, 8)} fill={ESPRESSO} opacity={0.32} />
      <path d={panel(58, 642, 217, 221, 8)} fill="#fff" opacity={0.6} />
      <clipPath id="tbs-housing">
        <path d={panel(58, 642, 142, 232, 8)} />
      </clipPath>
      <g clipPath="url(#tbs-housing)">
      <path d="M58 142H72V260H58Z" fill={ESPRESSO} opacity={0.24} />
      <path d="M80 140H112L92 260H60ZM122 140H130L110 260H102ZM166 140H172L152 260H146Z" fill="#fff" opacity={0.42} />
      <path d="M560 140H642V260H560Z" fill={ESPRESSO} opacity={0.12} />
      <path d="M612 140H642V260H612Z" fill={ESPRESSO} opacity={0.16} />
      <path d="M622 140H628V260H622Z" fill="#fff" opacity={0.35} />
      </g>

      {/* Control panel, let into the steel */}
      <path d="M176 170Q350 178 524 170V214Q350 222 176 214Z" fill="#fff" opacity={0.7} transform="translate(0 2.5)" />
      <path d="M176 170Q350 178 524 170V214Q350 222 176 214Z" fill={ESPRESSO} />
      <path d="M176 170Q350 178 524 170V176Q350 184 176 176Z" fill="#000" opacity={0.45} />
      <path d="M186 180H236L222 212H186Z" fill="#fff" opacity={0.08} />
      <Buttons x={238} y={196} slope={0.7} />
      <Buttons x={462} y={196} slope={-0.7} />
      <Gauge x={322} y={197} turn={-34} />
      <Gauge x={378} y={197} turn={22} />
      <Knob x={118} y={194} />
      <Knob x={582} y={194} />
    </svg>
  );
}
