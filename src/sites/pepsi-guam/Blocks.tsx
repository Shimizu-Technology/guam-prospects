/** Painted block wall. Each course is a little different, so it doesn't look tiled. */
export function Blocks({ className = "pg-blocks" }: { className?: string }) {
  const tones = [0.05, 0.02, 0.07, 0.0, 0.04, 0.09, 0.01, 0.06];
  return (
    <svg className={className} aria-hidden="true" focusable="false">
      <defs>
        <pattern id="pg-blockwork" width="480" height="256" patternUnits="userSpaceOnUse">
          <rect width="480" height="256" fill="#3a2c21" />
          {[0, 1, 2, 3].map((row) =>
            [0, 1, 2, 3, 4].map((col) => {
              const x = col * 120 - (row % 2) * 60;
              return (
                <g key={`${row}${col}`}>
                  <rect x={x + 1.5} y={row * 64 + 1.5} width="117" height="61" rx="2" fill="#5b4633" />
                  <rect x={x + 1.5} y={row * 64 + 1.5} width="117" height="61" rx="2" fill="#ffd9a0" opacity={tones[(row * 3 + (col % 4) * 2) % 8]} />
                  <path d={`M${x + 3} ${row * 64 + 2.5}H${x + 117}`} stroke="#ffdca8" strokeOpacity="0.16" strokeWidth="1.5" />
                </g>
              );
            }),
          )}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#pg-blockwork)" />
    </svg>
  );
}
