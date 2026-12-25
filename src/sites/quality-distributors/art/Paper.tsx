import { BLUE, ICE, INK, MID, RED, WHITE, many, swell } from "./ink";
import { At, FINE, Fill, HALF, HEAVY, Line, PALE, Shape } from "./Marks";

/** A paper reel on its side, end toward you. */
function Reel({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <At x={x} y={y} s={s}>
      <Shape d="M0 -90H96C132 -90 150 -50 150 0C150 50 132 90 96 90H0Z" f={WHITE} w={3.2} />
      <Fill d="M0 30H146C140 66 122 90 96 90H0Z" f={HALF} />
      <Fill d={many(9, (t) => swell(34, -76 + t * 92, 92, -78 + t * 92, 140 - (t - 0.8) ** 2 * 20, -74 + t * 92, 1.2))} f={MID} />
      <Shape d="M-60 0C-60 -52 -34 -90 0 -90C34 -90 60 -52 60 0C60 52 34 90 0 90C-34 90 -60 52 -60 0Z" f={ICE} w={3.2} />
      {[0.86, 0.72, 0.58, 0.46].map((k) => (
        <ellipse key={k} rx={60 * k} ry={90 * k} fill="none" stroke={INK} strokeWidth={1.1} />
      ))}
      {[0.94, 0.79, 0.65, 0.52].map((k) => (
        <ellipse key={k} rx={60 * k} ry={90 * k} fill="none" stroke={MID} strokeWidth={1.4} />
      ))}
      <ellipse rx={20} ry={30} fill={RED} stroke={INK} strokeWidth={2.6} />
      <ellipse rx={12} ry={19} fill={INK} />
      <Fill d="M20 -80C44 -66 60 -36 60 0C60 52 34 90 0 90C26 60 40 -20 20 -80Z" f={PALE} />
    </At>
  );
}

function Roll({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <At x={x} y={y} s={s}>
      <Shape d="M-40 -30V32C-40 46 40 46 40 32V-30Z" w={2.8} />
      <Fill d="M18 -22C32 -23 40 -26 40 -30V32C40 38 30 41 16 42Z" f={FINE} />
      <Line d="M-40 0C-40 14 40 14 40 0" s={MID} w={2} />
      <Line d="M-20 -21V41M4 -20V42" s={ICE} w={3} />
      <Shape d="M-40 -30C-40 -44 40 -44 40 -30C40 -16 -40 -16 -40 -30Z" f={ICE} w={2.6} />
      <Line d="M-28 -30C-28 -39 28 -39 28 -30C28 -21 -28 -21 -28 -30Z" s={MID} w={1.6} />
      <Shape d="M-14 -30C-14 -36 14 -36 14 -30C14 -24 -14 -24 -14 -30Z" f={INK} w={2} />
    </At>
  );
}

function Carton({ x, y, w = 130, h = 84, c = WHITE }: { x: number; y: number; w?: number; h?: number; c?: string }) {
  return (
    <At x={x} y={y}>
      <Shape d={`M0 0H${w}V${h}H0Z`} f={c} w={3} />
      <Shape d={`M0 0L20 -16H${w + 20}L${w} 0Z`} f={ICE} w={2.6} />
      <Shape d={`M${w} 0L${w + 20} -16V${h - 16}L${w} ${h}Z`} f={ICE} w={2.6} />
      <Fill d={`M${w} 0L${w + 20} -16V${h - 16}L${w} ${h}Z`} f={HEAVY} />
      <Line d={`M${w / 2 - 9} 0V${h * 0.34}H${w / 2 + 9}V0L${w / 2 + 29} -16M${w / 2 - 9} 0L${w / 2 + 11} -16`} s={c === WHITE ? INK : WHITE} w={1.6} />
      <Line d={`M14 ${h - 26}H${w * 0.44}M14 ${h - 15}H${w * 0.32}`} s={c === WHITE ? BLUE : WHITE} w={3.6} />
    </At>
  );
}

/** Reels, rolls, towels and napkins. 560 x 380. */
export function PaperGoods() {
  return (
    <>
      <Reel x={78} y={92} s={0.98} />
      <Shape d="M2 181H232V197H2Z" w={2.8} />
      <Line d="M10 187H90M60 192H150M140 186H222" w={1} />
      <Reel x={78} y={286} s={0.98} />
      <Carton x={262} y={296} w={138} h={78} c={RED} />
      <Carton x={418} y={296} w={120} h={78} />
      <Carton x={418} y={196} w={120} h={82} c={RED} />
      <Shape d="M262 170H400V282H262Z" w={3} />
      <Shape d="M262 170L280 156H418L400 170Z" f={ICE} w={2.6} />
      <Shape d="M400 170L418 156V268L400 282Z" f={ICE} w={2.6} />
      <Fill d="M400 170L418 156V268L400 282Z" f={HALF} />
      <Line d={many(17, (t) => `M263 ${176 + t * 100}H399`)} s={MID} w={1.5} />
      <Shape d="M262 206H400V246H262Z" f={BLUE} w={2.4} />
      <Line d="M276 220H346M276 232H320" s={WHITE} w={4} />
      <Roll x={302} y={116} s={0.98} />
      <Roll x={384} y={116} s={0.98} />
      <Roll x={344} y={48} s={0.98} />
      <At x={478} y={58}>
        <Shape d="M-38 -44V108C-38 122 38 122 38 108V-44Z" w={3} />
        <Fill d="M14 -36C30 -37 38 -40 38 -44V108C38 114 28 117 12 118Z" f={HALF} />
        <Fill d={many(7, (t) => many(4, (k) => `M${-28 + k * 34} ${-22 + t * 118}l5 4l-5 4l-5 -4z`))} f={MID} />
        <Line d="M-38 34C-38 48 38 48 38 34" s={MID} w={2} />
        <Shape d="M-38 -44C-38 -58 38 -58 38 -44C38 -30 -38 -30 -38 -44Z" f={ICE} w={2.8} />
        <Line d="M-26 -44C-26 -53 26 -53 26 -44C26 -35 -26 -35 -26 -44Z" s={MID} w={1.6} />
        <Shape d="M-12 -44C-12 -50 12 -50 12 -44C12 -38 -12 -38 -12 -44Z" f={INK} w={2} />
      </At>
    </>
  );
}
