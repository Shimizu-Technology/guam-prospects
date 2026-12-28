/** The same cup at the end of the page: finished, with the ice left. */
export function EmptyCup({ className }: { className?: string }) {
  return (
    <svg viewBox="20 -130 440 560" aria-hidden="true" focusable="false" className={className}>
      <path d="M49 0A191 26 0 0 1 431 0L382 400A142 20 0 0 1 98 400Z" fill="#fff" opacity={0.09} />
      <ellipse cx={240} cy={0} rx={191} ry={26} fill="#fff" opacity={0.08} />
      <path d="M49 0A191 26 0 0 1 431 0" fill="none" stroke="#F7F2E2" strokeWidth={5} opacity={0.75} />
      <g transform="translate(258 372) rotate(15)">
        <rect x={-13} y={-500} width={26} height={490} fill="#F7F2E2" />
        <clipPath id="tbs-straw-end">
          <rect x={-13} y={-500} width={26} height={490} />
        </clipPath>
        <g clipPath="url(#tbs-straw-end)" fill="#A3173A">
          {Array.from({ length: 16 }, (_, i) => (
            <path key={i} d={`M-13 ${-500 + i * 34}L13 ${-514 + i * 34}V${-497 + i * 34}L-13 ${-483 + i * 34}Z`} />
          ))}
        </g>
        <rect x={5} y={-500} width={8} height={490} fill="#2A150B" opacity={0.2} />
        <ellipse cx={0} cy={-500} rx={13} ry={4.4} fill="#CBBF9E" />
      </g>
      {/* What's left */}
      <path d="M91 346A149 20 0 0 0 389 346L382 400A142 20 0 0 1 98 400Z" fill="#D07A24" opacity={0.9} />
      <path d="M96 384A144 20 0 0 0 384 384L382 400A142 20 0 0 1 98 400Z" fill="#A3173A" />
      <ellipse cx={240} cy={346} rx={149} ry={20} fill="#E9A65A" />
      <g fill="#fff" stroke="#fff" strokeLinejoin="round" strokeWidth={6}>
        <g transform="translate(168 334) rotate(-12) scale(1.7)">
          <path d="M-20 -13L2 -22L22 -12L0 -2Z" opacity={0.75} />
          <path d="M-20 -8L-1 3L-1 25L-20 13Z" opacity={0.4} />
          <path d="M4 3L22 -7L22 14L4 25Z" opacity={0.24} />
        </g>
        <g transform="translate(314 340) rotate(16) scale(1.45)">
          <path d="M-20 -13L2 -22L22 -12L0 -2Z" opacity={0.75} />
          <path d="M-20 -8L-1 3L-1 25L-20 13Z" opacity={0.4} />
          <path d="M4 3L22 -7L22 14L4 25Z" opacity={0.24} />
        </g>
        <g transform="translate(236 292) rotate(6) scale(1.3)">
          <path d="M-20 -13L2 -22L22 -12L0 -2Z" opacity={0.75} />
          <path d="M-20 -8L-1 3L-1 25L-20 13Z" opacity={0.4} />
          <path d="M4 3L22 -7L22 14L4 25Z" opacity={0.24} />
        </g>
      </g>
      {/* Front rim and glass edges, over everything */}
      <path d="M49 0A191 26 0 0 0 431 0" fill="none" stroke="#F7F2E2" strokeWidth={6} />
      <path d="M49 0L98 400A142 20 0 0 0 382 400L431 0" fill="none" stroke="#F7F2E2" strokeWidth={3} opacity={0.5} />
      <path d="M74 44L112 356" stroke="#fff" strokeWidth={13} opacity={0.3} strokeLinecap="round" />
      <path d="M95 48L124 290" stroke="#fff" strokeWidth={4} opacity={0.3} strokeLinecap="round" />
      <path d="M404 60L376 300" stroke="#fff" strokeWidth={5} opacity={0.25} strokeLinecap="round" />
    </svg>
  );
}
