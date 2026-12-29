import { useId } from "react";
import { Ice, type Cube } from "./Glass";

const CUBES: Cube[] = [
  [112, 566, 74, 0.5, 0.4, 0.1], [200, 572, 78, 0.9, 0.9, 0.6], [288, 564, 72, 0.6, -0.5, 0.3],
  [70, 500, 72, 1.1, 0.5, 0.9], [156, 498, 78, 0.5, 1.0, -0.3], [246, 502, 80, 0.8, 0.4, 0.5], [326, 496, 70, 0.4, 0.7, 0.2],
  [100, 426, 78, 0.7, 0.8, 0.4], [196, 430, 76, 1.2, 0.2, -0.6], [288, 424, 78, 0.6, 0.3, 0.7],
  [84, 352, 70, 0.45, 0.6, 0.1], [156, 356, 76, 0.95, 1.1, 0.35], [240, 352, 78, 0.8, 0.5, -0.25], [312, 356, 68, 0.6, 0.9, 0.8],
  [140, 292, 66, 1.0, -0.4, 0.1], [204, 284, 72, 0.5, 0.8, 0.45], [266, 292, 66, 0.9, 0.35, 0.15],
];

const BAG =
  "M176 214C150 236 96 246 66 286C40 322 34 372 32 430C30 496 34 560 46 606C54 634 78 644 112 646C170 652 236 652 292 646C324 643 348 632 354 604C366 556 370 494 368 430C366 370 358 320 332 286C304 248 250 236 224 214Z";

/** A clear bag of ice with its neck tied off. Same foot and size as a glass, so it stands on the same shelf. */
export function IceBag({ className }: { className?: string }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  const url = (name: string) => `url(#${id}${name})`;
  return (
    <svg className={className} viewBox="0 52 400 638" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={`${id}bag`}>
          <path d={BAG} />
        </clipPath>
        <linearGradient id={`${id}film`} x1="0" x2="1">
          <stop offset="0" stopColor="#eaf5ff" stopOpacity="0.7" />
          <stop offset="0.1" stopColor="#cfe5fb" stopOpacity="0.22" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.04" />
          <stop offset="0.88" stopColor="#a9cbee" stopOpacity="0.28" />
          <stop offset="1" stopColor="#e6f3ff" stopOpacity="0.7" />
        </linearGradient>
        <linearGradient id={`${id}low`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#dcecfb" stopOpacity="0.5" />
          <stop offset="0.4" stopColor="#dcecfb" stopOpacity="0" />
          <stop offset="0.75" stopColor="#3c6aa8" stopOpacity="0" />
          <stop offset="1" stopColor="#3c6aa8" stopOpacity="0.45" />
        </linearGradient>
        <linearGradient id={`${id}neck`} x1="0" x2="1">
          <stop offset="0" stopColor="#9fc3ea" />
          <stop offset="0.3" stopColor="#f6fbff" />
          <stop offset="0.6" stopColor="#b5d2f0" />
          <stop offset="1" stopColor="#e9f4ff" />
        </linearGradient>
        <radialGradient id={`${id}shadow`}>
          <stop offset="0" stopColor="#030b22" stopOpacity="0.7" />
          <stop offset="1" stopColor="#030b22" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="200" cy="652" rx="190" ry="20" fill={url("shadow")} />
      <path d={BAG} fill="#7fabdd" fillOpacity="0.5" />
      <g clipPath={url("bag")}>
        {CUBES.map((at, i) => (
          <Ice key={i} at={at} tint="#d5e6f7" deep="#8fb0d6" wet={0} />
        ))}
        <path d={BAG} fill={url("low")} />
      </g>
      <path d={BAG} fill={url("film")} />
      {/* The gathered top, spreading above the tie */}
      <path d="M180 200C170 164 146 128 118 104C138 96 154 100 166 108C172 92 188 80 200 84C212 78 230 92 236 108C250 98 268 96 284 106C256 130 230 164 220 200Z" fill={url("neck")} fillOpacity="0.86" stroke="#eef7ff" strokeWidth="3" strokeLinejoin="round" />
      <path d="M190 196C184 164 176 134 166 108M200 196V88M210 196C216 164 226 134 236 108" stroke="#5f8fc8" strokeOpacity="0.6" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* Pleats running down from the tie */}
      <path d="M182 220C164 244 128 256 104 286M194 222C186 250 170 262 160 292M208 222C216 250 232 264 240 294M218 220C240 246 276 258 300 290" stroke="#fff" strokeOpacity="0.8" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path d="M188 222C176 246 150 258 134 284M214 222C226 248 254 262 270 288" stroke="#4d7cb6" strokeOpacity="0.5" strokeWidth="3" fill="none" strokeLinecap="round" />
      <rect x="168" y="194" width="64" height="22" rx="10" fill="#c51e27" stroke="#6d0a10" strokeWidth="2.5" />
      <path d="M176 201H224" stroke="#fff" strokeOpacity="0.6" strokeWidth="3" strokeLinecap="round" />
      <path d="M228 208C246 214 254 226 252 240" stroke="#c51e27" strokeWidth="8" strokeLinecap="round" fill="none" />
      {/* Light along the film */}
      <path d="M62 330C52 372 50 440 56 520" stroke="#fff" strokeOpacity="0.85" strokeWidth="10" strokeLinecap="round" fill="none" />
      <path d="M344 344C352 392 352 452 346 520" stroke="#fff" strokeOpacity="0.5" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M92 318C124 300 148 312 176 302M232 306C262 298 284 316 310 322M70 566C110 584 150 574 190 590M240 588C280 578 312 588 336 572" stroke="#fff" strokeOpacity="0.55" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d={BAG} fill="none" stroke="#eaf5ff" strokeOpacity="0.9" strokeWidth="3.5" />
    </svg>
  );
}
