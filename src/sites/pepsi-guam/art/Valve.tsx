import { useId } from "react";

/** A counter valve: the black body, the lever a glass pushes, and the spout. 200 by 214; the spout ends at y = 116. */
export function Valve({ className }: { className?: string }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const url = (name: string) => `url(#${id}${name})`;
  return (
    <svg className={className} viewBox="0 0 200 214" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}chrome`} x1="0" x2="1">
          <stop offset="0" stopColor="#46536a" />
          <stop offset="0.14" stopColor="#c9d5e3" />
          <stop offset="0.3" stopColor="#fff" />
          <stop offset="0.46" stopColor="#8796ab" />
          <stop offset="0.58" stopColor="#5b6a80" />
          <stop offset="0.8" stopColor="#e2eaf4" />
          <stop offset="1" stopColor="#3f4c61" />
        </linearGradient>
        <linearGradient id={`${id}black`} x1="0" x2="1">
          <stop offset="0" stopColor="#0c111b" />
          <stop offset="0.2" stopColor="#3a465a" />
          <stop offset="0.32" stopColor="#1b2333" />
          <stop offset="0.75" stopColor="#141b29" />
          <stop offset="0.92" stopColor="#313d52" />
          <stop offset="1" stopColor="#0a0e17" />
        </linearGradient>
        <linearGradient id={`${id}lever`} x1="0" x2="1">
          <stop offset="0" stopColor="#6c7b91" />
          <stop offset="0.3" stopColor="#eef4fa" />
          <stop offset="0.6" stopColor="#a5b4c7" />
          <stop offset="1" stopColor="#5b6980" />
        </linearGradient>
        <linearGradient id={`${id}drop`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#0d1626" stopOpacity="0.5" />
          <stop offset="1" stopColor="#0d1626" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Lever behind, with the pad a glass leans on */}
      <path d="M86 40H114V150H86Z" fill={url("lever")} />
      <path d="M74 136Q100 128 126 136L130 196Q100 208 70 196Z" fill={url("black")} />
      <path d="M80 142Q100 136 120 142" stroke="#7587a1" strokeOpacity="0.7" strokeWidth="2" fill="none" />
      {/* Body */}
      <path d="M34 0H166V34Q166 46 154 48L140 50H60L46 48Q34 46 34 34Z" fill={url("black")} />
      <path d="M34 0H166V14H34Z" fill={url("drop")} />
      <path d="M44 42Q100 47 156 42" stroke="#8294ae" strokeOpacity="0.55" strokeWidth="1.6" fill="none" />
      {/* Collar and spout */}
      <path d="M58 50H142V63Q142 68 137 68H63Q58 68 58 63Z" fill={url("chrome")} />
      <path d="M60 57H140" stroke="#1d283a" strokeOpacity="0.4" strokeWidth="1.5" />
      <path d="M66 68H134L122 104Q121 108 117 108H83Q79 108 78 104Z" fill={url("black")} />
      <path d="M82 73L89 102" stroke="#8799b4" strokeOpacity="0.7" strokeWidth="3" strokeLinecap="round" />
      <path d="M84 108H116L114 116H86Z" fill={url("chrome")} />
    </svg>
  );
}
