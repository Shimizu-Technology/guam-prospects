/**
 * Clean architectural illustration shown only when git-ignored private warehouse photos
 * are absent (such as in public CI builds). Echoes the Barrigada warehouse silhouette,
 * shipping containers, delivery trucks, yellow ramp curbs, and Guam sky.
 */
export function WarehouseFallback() {
  return (
    <svg
      className="pg-warehouse-fallback"
      viewBox="0 0 1200 600"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="Illustration of the Pacific Grocers Barrigada warehouse with shipping containers and two white delivery trucks at the ramp."
    >
      <defs>
        <linearGradient id="pg-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1b6bb8" />
          <stop offset="100%" stopColor="#84bae8" />
        </linearGradient>
      </defs>
      <rect width="1200" height="330" fill="url(#pg-sky)" />
      {/* Stucco warehouse facade */}
      <polygon points="140,245 1080,140 1130,175 1130,360 140,360" fill="#efece1" />
      <polygon points="140,290 1080,220 1130,245 1130,275 140,320" fill="#8b7362" />
      {/* Yard asphalt */}
      <rect y="355" width="1200" height="245" fill="#464a4f" />
      {/* Shipping containers */}
      <rect x="115" y="295" width="185" height="82" fill="#e8e5db" stroke="#b9b4a6" />
      <rect x="308" y="286" width="175" height="92" fill="#7c3329" />
      {/* Two white Isuzu delivery trucks */}
      <rect x="520" y="286" width="170" height="92" rx="4" fill="#f7f7f4" />
      <rect x="498" y="316" width="52" height="62" rx="4" fill="#ffffff" />
      <rect x="580" y="282" width="180" height="98" rx="4" fill="#ffffff" />
      <rect x="556" y="316" width="56" height="64" rx="4" fill="#f4f6f9" />
      {/* Concrete ramp and yellow curbs */}
      <polygon points="562,402 790,355 865,355 645,428" fill="#dfd7c8" />
      <line x1="560" y1="404" x2="788" y2="356" stroke="#f6d448" strokeWidth="6" />
      <line x1="365" y1="395" x2="515" y2="378" stroke="#f6d448" strokeWidth="5" />
    </svg>
  );
}
