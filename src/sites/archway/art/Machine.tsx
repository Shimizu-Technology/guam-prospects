import { CREAM, ESPRESSO } from "../data";

function Group({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <path d="M-46 214H46V244Q46 252 38 252H-38Q-46 252 -46 244Z" fill="#8E8A80" />
      <path d="M-46 214H-28V252H-38Q-46 252 -46 244Z" fill="#fff" opacity={0.4} />
      <path d="M-54 252H54V268Q54 276 46 276H-46Q-54 276 -54 268Z" fill="#5C5850" />
      {/* Handle */}
      <path d="M-13 266H13V282L10 322Q8 332 0 332Q-8 332 -10 322L-13 282Z" fill={ESPRESSO} />
      <path d="M-8 284L-6 320" stroke="#fff" strokeWidth={4} opacity={0.3} strokeLinecap="round" />
      <path d="M-26 276V290M26 276V290" stroke="#5C5850" strokeWidth={10} strokeLinecap="round" />
      <path d="M-26 296V352M26 296V352" stroke="#7A4217" strokeWidth={4} />
      {/* Cup */}
      <path d="M-44 352H44L36 396Q34 402 28 402H-28Q-34 402 -36 396Z" fill={CREAM} />
      <path d="M20 352H44L36 396Q34 402 28 402H14Z" fill={ESPRESSO} opacity={0.13} />
      <path d="M44 360Q64 360 60 376Q56 388 38 386" fill="none" stroke={CREAM} strokeWidth={7} />
      <ellipse cx={0} cy={352} rx={44} ry={6} fill="#B8752F" />
      <ellipse cx={0} cy={352} rx={44} ry={6} fill="none" stroke="#fff" strokeWidth={3} />
      {/* Buttons */}
      {[-30, -10, 10, 30].map((b) => (
        <circle key={b} cx={b} cy={186} r={6.5} fill={b === -30 ? "#A3173A" : CREAM} />
      ))}
    </g>
  );
}

/** A two-group espresso machine, drawn plain: no maker's mark. */
export function MachineDrawing({ className }: { className?: string }) {
  return (
    <svg viewBox="112 40 676 426" role="img" aria-label="Drawing of a two-group espresso machine pulling two coffees" className={className}>
      {/* Cups on the warmer */}
      {[250, 338, 426, 514, 602].map((x, i) => (
        <g key={x} transform={`translate(${x} ${i % 2 ? 52 : 50})`}>
          <path d="M0 0H64L58 38H6Z" fill={i % 2 ? "#E9E0C8" : CREAM} />
          <path d="M44 0H64L58 38H42Z" fill={ESPRESSO} opacity={0.12} />
          <path d="M6 38H58V44H6Z" fill="#CBBF9E" />
        </g>
      ))}
      <path d="M186 92H714" stroke="#E4E0D5" strokeWidth={7} strokeLinecap="round" />
      <path d="M200 74V94M700 74V94" stroke="#E4E0D5" strokeWidth={7} strokeLinecap="round" />
      {/* Body */}
      <path d="M150 118Q152 96 176 96H724Q748 96 750 118L770 214H130Z" fill="#C9C5BA" />
      <path d="M150 118Q152 96 176 96H724Q748 96 750 118L752 126H148Z" fill="#F4F2EA" />
      <path d="M176 126H262L234 214H140Z" fill="#fff" opacity={0.4} />
      <path d="M640 126H668L650 214H622Z" fill="#fff" opacity={0.35} />
      <path d="M288 160H612V206H288Z" fill={ESPRESSO} />
      <path d="M160 214H740V402H160Z" fill="#6E6A61" />
      <path d="M160 214H740V240H160Z" fill={ESPRESSO} opacity={0.3} />
      <path d="M130 214H196V430H142Q130 430 130 418Z" fill="#B4AFA3" />
      <path d="M130 214H146V430H142Q130 430 130 418Z" fill="#fff" opacity={0.5} />
      <path d="M704 214H770V418Q770 430 758 430H704Z" fill="#A8A397" />
      <path d="M754 214H770V418Q770 430 758 430H754Z" fill={ESPRESSO} opacity={0.2} />
      {/* Gauges */}
      {[418, 482].map((x, i) => (
        <g key={x} transform={`translate(${x} 183)`}>
          <circle r={17} fill={CREAM} />
          <path d={i ? "M0 0L9 -8" : "M0 0L-6 -10"} stroke="#A3173A" strokeWidth={3} strokeLinecap="round" />
          <circle r={2.6} fill={ESPRESSO} />
        </g>
      ))}
      <Group x={336} />
      <Group x={564} />
      {/* Steam wands */}
      <path d="M226 236C214 282 216 330 224 372M674 236C686 282 684 330 676 372" fill="none" stroke="#E4E0D5" strokeWidth={9} strokeLinecap="round" />
      <path d="M224 352L225 374M676 352L675 374" stroke={ESPRESSO} strokeWidth={13} strokeLinecap="round" />
      <circle cx={222} cy={196} r={15} fill={ESPRESSO} />
      <circle cx={678} cy={196} r={15} fill={ESPRESSO} />
      <path d="M212 192H232M668 192H688" stroke="#fff" strokeWidth={3} opacity={0.4} strokeLinecap="round" />
      {/* Drip tray */}
      <path d="M130 402H770V436Q770 448 758 448H142Q130 448 130 436Z" fill="#C9C5BA" />
      <path d="M130 402H770V411H130Z" fill="#F4F2EA" />
      {Array.from({ length: 27 }, (_, i) => (
        <path key={i} d={`M${206 + i * 18} 419H${215 + i * 18}V431H${206 + i * 18}Z`} fill={ESPRESSO} opacity={0.7} />
      ))}
      <path d="M160 448H214V464H160ZM686 448H740V464H686Z" fill={ESPRESSO} />
    </svg>
  );
}
