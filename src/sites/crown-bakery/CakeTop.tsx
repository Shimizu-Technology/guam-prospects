/** A cake from above at 10 units to the inch, piped the way their Haupia cake is finished: a plain top and a shell border. */
export function CakeTop({ w, h, round }: { w: number; h: number; round: boolean }) {
  const W = w * 10;
  const H = h * 10;
  const dots: [number, number][] = [];
  if (round) {
    for (let i = 0; i < 26; i++) dots.push([W / 2 + Math.cos((i / 26) * Math.PI * 2) * (W / 2 - 5), H / 2 + Math.sin((i / 26) * Math.PI * 2) * (H / 2 - 5)]);
  } else {
    const nx = Math.round((W - 10) / 10);
    const ny = Math.round((H - 10) / 10);
    for (let i = 0; i <= nx; i++) dots.push([5 + ((W - 10) * i) / nx, 5], [5 + ((W - 10) * i) / nx, H - 5]);
    for (let i = 1; i < ny; i++) dots.push([5, 5 + ((H - 10) * i) / ny], [W - 5, 5 + ((H - 10) * i) / ny]);
  }
  return (
    <svg viewBox={`-6 -6 ${W + 12} ${H + 14}`} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="cb-shell" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fffdf4" />
          <stop offset="0.6" stopColor="#f3e6c0" />
          <stop offset="1" stopColor="#cdb67c" />
        </radialGradient>
        <linearGradient id="cb-icing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fffdf3" />
          <stop offset="1" stopColor="#f1e4bd" />
        </linearGradient>
      </defs>
      {round ? <circle cx={W / 2} cy={H / 2 + 4} r={W / 2 + 4} fill="#0c3b2a" opacity="0.25" /> : <rect x="-3" y="1" width={W + 6} height={H + 6} rx="5" fill="#0c3b2a" opacity="0.25" />}
      {round ? <circle cx={W / 2} cy={H / 2} r={W / 2} fill="url(#cb-icing)" /> : <rect width={W} height={H} rx="4" fill="url(#cb-icing)" />}
      {dots.map(([x, y], i) => (
        <circle key={i} cx={Math.round(x * 10) / 10} cy={Math.round(y * 10) / 10} r="6" fill="url(#cb-shell)" />
      ))}
    </svg>
  );
}

/** Stands in for a cake's photo: the same cake from a little above, on its board. The red one is their Guam flag cake, without the print. */
export function CakeArt({ red = false }: { red?: boolean }) {
  const ring = (cy: number, rx: number, ry: number, from: number, to: number, n: number) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1)).map((t) => [Math.round(150 + Math.cos(t) * rx), Math.round(cy + Math.sin(t) * ry)] as const);
  const [side, shade, pipe, light, top, edge] = red ? ["#b8242b", "#7e141c", "#c62f35", "#e25a5a", "#2c5585", "#1d3c66"] : ["#f7efd8", "#d8c79b", "#fbf5e2", "#fffdf6", "#fffbef", "#f1e4bd"];
  const shells = (at: (readonly [number, number])[], r: number) =>
    at.map(([x, y]) => (
      <g key={`${x} ${y}`}>
        <circle cx={x} cy={y} r={r} fill={shade} />
        <circle cx={x} cy={y - 1.5} r={r - 1} fill={pipe} />
        <circle cx={x - r * 0.3} cy={y - r * 0.4} r={r * 0.35} fill={light} />
      </g>
    ));
  const id = red ? "cb-red" : "cb-pale";
  return (
    <svg viewBox="0 0 300 236" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}-side`} x1="0" x2="1">
          <stop offset="0" stopColor={shade} />
          <stop offset="0.35" stopColor={side} />
          <stop offset="1" stopColor={shade} />
        </linearGradient>
        <linearGradient id={`${id}-top`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={edge} />
        </linearGradient>
      </defs>
      <ellipse cx="150" cy="180" rx="146" ry="54" fill="#9a7a33" />
      <ellipse cx="150" cy="176" rx="146" ry="54" fill="#dcbb68" />
      <path d="M28,74V166C28,232 272,232 272,166V74Z" fill={`url(#${id}-side)`} />
      <ellipse cx="150" cy="74" rx="122" ry="48" fill={`url(#${id}-top)`} />
      {shells(ring(74, 119, 46, Math.PI, Math.PI * 2, 15), 9)}
      {shells(ring(168, 121, 46, 0, Math.PI, 15), 10)}
      {shells(ring(76, 119, 47, 0, Math.PI, 15), 11)}
    </svg>
  );
}
