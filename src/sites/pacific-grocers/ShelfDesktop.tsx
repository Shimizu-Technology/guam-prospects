import { formatCartonLines } from "./shelfText";

/**
 * Desktop store shelf illustration: a bold, tall panoramic grocery shelf bleeding past
 * both edges of the viewport. Consistent daylight from the upper-left models every
 * cylinder, curved wrap label, glass shoulder, turned carton, shaded back row, and
 * rightward cast shadow. Plain and unbranded throughout, with one unmistakable empty
 * gap centered above the yellow shelf tag. Typing places a plain kraft carton marked
 * with a bold "?" and the buyer's stenciled question into the gap.
 */
export function ShelfDesktop({ active, typedItem }: { active: boolean; typedItem: string }) {
  const trimmed = typedItem.trim();
  const hasTyped = trimmed.length > 0;
  const cartonLines = formatCartonLines(trimmed, 15);

  // Curved cylindrical wrap helper (top and bottom curve gently down for 3/4 shelf perspective)
  const wrapPath = (x: number, y: number, w: number, h: number, curve: number) =>
    `M ${x} ${y} Q ${x + w / 2} ${y + curve} ${x + w} ${y} L ${x + w} ${y + h} Q ${x + w / 2} ${y + h + curve} ${x} ${y + h} Z`;

  return (
    <svg
      className="pg-shelf-svg pg-shelf-svg-desktop"
      viewBox="0 0 1440 426"
      preserveAspectRatio="xMidYMax slice"
      role="img"
      aria-label={
        hasTyped
          ? `A sunlit store shelf stocked with unbranded cans, bottles, cartons, and rice sacks, with a plain question-marked carton asking about ${trimmed} in the center gap.`
          : "A sunlit store shelf stocked with unbranded cans, bottles, cartons, and rice sacks, with one empty gap in the center."
      }
    >
      <defs>
        {/* Perforated gondola pegboard */}
        <pattern id="pgd-peg" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="11" cy="11" r="1.35" fill="#918a7b" opacity="0.28" />
        </pattern>

        {/* Left-lit gondola backwall (warmer sunlit left, softer cool-warm shade right) */}
        <linearGradient id="pgd-wall" x1="0" y1="0" x2="1" y2="0.18">
          <stop offset="0%" stopColor="#efeade" />
          <stop offset="38%" stopColor="#ebe5d8" />
          <stop offset="72%" stopColor="#e1dacb" />
          <stop offset="100%" stopColor="#d4cdbe" />
        </linearGradient>

        {/* Vertical recess shading on backwall */}
        <linearGradient id="pgd-wall-v" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1b2330" stopOpacity="0.22" />
          <stop offset="12%" stopColor="#1b2330" stopOpacity="0.06" />
          <stop offset="52%" stopColor="#fffef8" stopOpacity="0.14" />
          <stop offset="88%" stopColor="#1b2330" stopOpacity="0.07" />
          <stop offset="100%" stopColor="#1b2330" stopOpacity="0.2" />
        </linearGradient>

        {/* Overhead shop bay light cone in the empty gap */}
        <radialGradient id="pgd-gap-light" cx="46%" cy="8%" r="62%">
          <stop offset="0%" stopColor="#fffef4" stopOpacity="0.96" />
          <stop offset="48%" stopColor="#fdf9e6" stopOpacity="0.46" />
          <stop offset="100%" stopColor="#fdf9e6" stopOpacity="0" />
        </radialGradient>

        {/* Upper shelf overhang valance */}
        <linearGradient id="pgd-valance" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#faf8f2" />
          <stop offset="68%" stopColor="#e4dfd2" />
          <stop offset="100%" stopColor="#b2ab9b" />
        </linearGradient>

        {/* Enameled white steel shelf deck (left-lit sheen) */}
        <linearGradient id="pgd-deck" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#bfb8a8" />
          <stop offset="12%" stopColor="#e5e0d4" />
          <stop offset="66%" stopColor="#f9f7f1" />
          <stop offset="94%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#ece7db" />
        </linearGradient>

        {/* Consistent LEFT-lit metallic rim & screw cap (highlight at 18-24%, core shadow 76-90%, bounce 100%) */}
        <linearGradient id="pgd-metal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#d2d8e0" />
          <stop offset="18%" stopColor="#ffffff" />
          <stop offset="42%" stopColor="#d6dce4" />
          <stop offset="78%" stopColor="#86909d" />
          <stop offset="93%" stopColor="#6c7582" />
          <stop offset="100%" stopColor="#949da9" />
        </linearGradient>

        {/* Recessed stamped tin lid top */}
        <linearGradient id="pgd-lid" x1="0" y1="0" x2="1" y2="0.3">
          <stop offset="0%" stopColor="#f3f6fa" />
          <stop offset="45%" stopColor="#cfd6df" />
          <stop offset="100%" stopColor="#939ca9" />
        </linearGradient>

        {/* Consistent LEFT-lit curved paper label wrap */}
        <linearGradient id="pgd-wrap" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#f6f1e4" />
          <stop offset="20%" stopColor="#fffef9" />
          <stop offset="52%" stopColor="#f2ebd9" />
          <stop offset="82%" stopColor="#d2c7b0" />
          <stop offset="94%" stopColor="#bfb39a" />
          <stop offset="100%" stopColor="#cfc4ad" />
        </linearGradient>

        {/* Cylindrical paints: ALL lit from the LEFT */}
        <linearGradient id="pgd-terra" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#be4f3c" />
          <stop offset="20%" stopColor="#e27a64" />
          <stop offset="46%" stopColor="#c6503c" />
          <stop offset="80%" stopColor="#8c2e20" />
          <stop offset="94%" stopColor="#6f2115" />
          <stop offset="100%" stopColor="#893224" />
        </linearGradient>

        <linearGradient id="pgd-cream" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ece4d2" />
          <stop offset="20%" stopColor="#fffef8" />
          <stop offset="52%" stopColor="#ece3cf" />
          <stop offset="84%" stopColor="#c5b99e" />
          <stop offset="94%" stopColor="#b0a387" />
          <stop offset="100%" stopColor="#c4b89f" />
        </linearGradient>

        <linearGradient id="pgd-olive" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#617852" />
          <stop offset="20%" stopColor="#92ad7e" />
          <stop offset="50%" stopColor="#617851" />
          <stop offset="82%" stopColor="#3c4f31" />
          <stop offset="94%" stopColor="#2c3b23" />
          <stop offset="100%" stopColor="#415536" />
        </linearGradient>

        <linearGradient id="pgd-navy-cyl" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#285085" />
          <stop offset="20%" stopColor="#5887c2" />
          <stop offset="48%" stopColor="#284f84" />
          <stop offset="82%" stopColor="#142d52" />
          <stop offset="94%" stopColor="#0d1f3c" />
          <stop offset="100%" stopColor="#1b3a66" />
        </linearGradient>

        <linearGradient id="pgd-ochre" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ca8f28" />
          <stop offset="20%" stopColor="#f5cf73" />
          <stop offset="50%" stopColor="#d19329" />
          <stop offset="82%" stopColor="#945f0f" />
          <stop offset="94%" stopColor="#764908" />
          <stop offset="100%" stopColor="#966213" />
        </linearGradient>

        {/* Translucent amber cooking oil */}
        <linearGradient id="pgd-oil" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#d48918" />
          <stop offset="18%" stopColor="#fbe07e" />
          <stop offset="38%" stopColor="#e8a72b" />
          <stop offset="76%" stopColor="#a85c0b" />
          <stop offset="92%" stopColor="#7d4105" />
          <stop offset="100%" stopColor="#b06914" />
        </linearGradient>

        {/* Glass bottles (left-lit specular + darker right wall + right bounce rim) */}
        <linearGradient id="pgd-glass-green" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#3c6747" />
          <stop offset="18%" stopColor="#8cc197" />
          <stop offset="38%" stopColor="#4c7a57" />
          <stop offset="78%" stopColor="#23412c" />
          <stop offset="92%" stopColor="#172c1d" />
          <stop offset="100%" stopColor="#365c40" />
        </linearGradient>

        <linearGradient id="pgd-glass-amber" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#ab5b16" />
          <stop offset="18%" stopColor="#f4ba66" />
          <stop offset="40%" stopColor="#cc7822" />
          <stop offset="78%" stopColor="#7b3c0b" />
          <stop offset="92%" stopColor="#582805" />
          <stop offset="100%" stopColor="#924a12" />
        </linearGradient>

        <linearGradient id="pgd-glass-berry" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#9c2c2d" />
          <stop offset="18%" stopColor="#e57570" />
          <stop offset="42%" stopColor="#b23a39" />
          <stop offset="78%" stopColor="#6a1b1c" />
          <stop offset="92%" stopColor="#4c1113" />
          <stop offset="100%" stopColor="#7c2526" />
        </linearGradient>

        {/* Frosted HDPE household jug */}
        <linearGradient id="pgd-jug-white" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#eef2f6" />
          <stop offset="18%" stopColor="#ffffff" />
          <stop offset="54%" stopColor="#e8eef4" />
          <stop offset="84%" stopColor="#bcc7d4" />
          <stop offset="95%" stopColor="#a2b0c1" />
          <stop offset="100%" stopColor="#c4ceda" />
        </linearGradient>

        {/* Blue curved label on white jug (left-lit) */}
        <linearGradient id="pgd-jug-label" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#2186c7" />
          <stop offset="22%" stopColor="#329fe3" />
          <stop offset="56%" stopColor="#1471b0" />
          <stop offset="88%" stopColor="#0c4d7e" />
          <stop offset="100%" stopColor="#125d94" />
        </linearGradient>

        {/* Stitched kraft rice sack (left-lit soft curvature) */}
        <linearGradient id="pgd-kraft" x1="0" y1="0" x2="1" y2="0.12">
          <stop offset="0%" stopColor="#ead6b2" />
          <stop offset="24%" stopColor="#f3e2c2" />
          <stop offset="58%" stopColor="#cfa974" />
          <stop offset="88%" stopColor="#a47d4a" />
          <stop offset="100%" stopColor="#8f6b3d" />
        </linearGradient>

        {/* Plain question carton kraft */}
        <linearGradient id="pgd-qbox-front" x1="0" y1="0" x2="1" y2="0.1">
          <stop offset="0%" stopColor="#ede0c7" />
          <stop offset="65%" stopColor="#e0cfa9" />
          <stop offset="100%" stopColor="#cfb98f" />
        </linearGradient>
        <linearGradient id="pgd-qbox-side" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#c1a87e" />
          <stop offset="100%" stopColor="#aa9066" />
        </linearGradient>

        {/* Cartons (left face sunlit, front face midtone, right face deep shade) */}
        <linearGradient id="pgd-box-blue-front" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#28528a" />
          <stop offset="100%" stopColor="#1a3a66" />
        </linearGradient>
        <linearGradient id="pgd-box-blue-lit" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#4675b2" />
          <stop offset="100%" stopColor="#315d96" />
        </linearGradient>
        <linearGradient id="pgd-box-sage" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#7f9b7e" />
          <stop offset="76%" stopColor="#5e785d" />
          <stop offset="100%" stopColor="#496048" />
        </linearGradient>
        <linearGradient id="pgd-box-butter" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#faf3df" />
          <stop offset="78%" stopColor="#e9dcb7" />
          <stop offset="100%" stopColor="#d0bf90" />
        </linearGradient>

        {/* Cast shadow fade (left opaque to right soft) */}
        <linearGradient id="pgd-cast" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#141e2b" stopOpacity="0.26" />
          <stop offset="65%" stopColor="#141e2b" stopOpacity="0.11" />
          <stop offset="100%" stopColor="#141e2b" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Recessed gondola backwall + pegboard */}
      <rect x="0" y="14" width="1440" height="360" fill="url(#pgd-wall)" />
      <rect x="0" y="20" width="1440" height="350" fill="url(#pgd-peg)" />
      <rect x="0" y="14" width="1440" height="360" fill="url(#pgd-wall-v)" />

      {/* Gondola steel upright slotted posts */}
      {[148, 502, 938, 1292].map((x) => (
        <g key={x} opacity="0.68">
          <rect x={x} y="14" width="16" height="358" fill="#c4beb0" />
          <rect x={x} y="14" width="3" height="358" fill="#ded9cd" />
          <rect x={x + 5} y="20" width="6" height="350" fill="#afa898" />
          {[36, 72, 108, 144, 180, 216, 252, 288, 324, 354].map((y) => (
            <rect key={y} x={x + 6.5} y={y} width="3" height="16" rx="1" fill="#7c7668" />
          ))}
        </g>
      ))}

      {/* Upper shelf overhang valance & bay light tube */}
      <rect x="0" y="0" width="1440" height="14" fill="url(#pgd-valance)" />
      <rect x="0" y="14" width="1440" height="18" fill="#141e2b" opacity="0.14" />
      <rect x="520" y="12" width="400" height="4" rx="2" fill="#fffdf2" opacity={active ? 0.96 : 0.62} />

      {/* Warm overhead bay light cone in the empty gap */}
      <rect
        className="pg-gap-glow"
        x="518"
        y="14"
        width="404"
        height="366"
        fill="url(#pgd-gap-light)"
        opacity={active ? 1 : 0.64}
      />

      {/* Steel shelf deck (deep perspective plane) */}
      <polygon points="0,372 1440,372 1440,426 0,426" fill="url(#pgd-deck)" />
      <line x1="0" y1="372" x2="1440" y2="372" stroke="#ada695" strokeWidth="1.5" />
      <line x1="0" y1="424" x2="1440" y2="424" stroke="#ffffff" strokeWidth="2.5" />

      {/* ================================================================
          SHADED SECOND ROW BEHIND (recessed deeper on shelf, shaded real forms)
         ================================================================ */}
      <g>
        {/* Left back row: shaded cans, bottles, and cartons peeking naturally through gaps */}
        {/* Back oil / tall tin behind far-left oil jug */}
        <path d="M22 140 V375 H114 V140 Z" fill="#7c4e1c" opacity="0.52" />
        <ellipse cx="68" cy="140" rx="46" ry="6" fill="#9a6b35" opacity="0.52" />

        {/* Back terracotta tin stacked behind front cans */}
        <path d="M138 156 V375 H224 V156 Z" fill="#63261d" opacity="0.56" />
        <ellipse cx="181" cy="156" rx="43" ry="6" fill="#884a40" opacity="0.52" />
        <path d="M138 228 Q181 235 224 228 V280 Q181 287 138 280 Z" fill="#b8b09e" opacity="0.44" />

        {/* Back glass bottles recessed behind front bottles */}
        <path d="M250 162 Q250 132 262 106 V78 H282 V106 Q294 132 294 162 V375 H250 Z" fill="#1f3b26" opacity="0.58" />
        <rect x="260" y="68" width="24" height="11" rx="2" fill="#78828e" opacity="0.58" />

        {/* Back warm kraft box recessed behind rice sack (shorter than sack cuff so no awkward top poke) */}
        <rect x="336" y="168" width="98" height="208" rx="3" fill="#826846" opacity="0.52" />
        <rect x="336" y="218" width="98" height="36" fill="#a89c86" opacity="0.4" />

        {/* Back navy carton recessed well below turned front carton top */}
        <rect x="424" y="138" width="76" height="238" rx="2" fill="#162b4a" opacity="0.58" />
        <rect x="424" y="196" width="76" height="46" fill="#97a1ad" opacity="0.34" />

        {/* Recessed shaded tin deep behind left-gap stack */}
        <path d="M510 228 V375 H574 V228 Z" fill="#8a8170" opacity="0.52" />
        <ellipse cx="542" cy="228" rx="32" ry="5" fill="#aba292" opacity="0.52" />
        <path d="M510 264 Q542 270 574 264 V290 Q542 296 510 290 Z" fill="#23426c" opacity="0.45" />

        {/* Right back row */}
        {/* Shaded second household jug behind white jug */}
        <path d="M888 164 Q888 134 916 124 V102 H940 V124 Q968 134 968 164 V375 H888 Z" fill="#8a99aa" opacity="0.54" />
        <rect x="912" y="90" width="32" height="13" rx="2" fill="#183d73" opacity="0.54" />

        {/* Shaded berry bottle behind front pair */}
        <path d="M1004 150 Q1004 120 1016 94 V68 H1036 V94 Q1048 120 1048 150 V375 H1004 Z" fill="#52191b" opacity="0.58" />
        <rect x="1014" y="58" width="24" height="11" rx="2" fill="#7c8591" opacity="0.55" />

        {/* Shaded tall olive box behind cartons */}
        <rect x="1148" y="142" width="70" height="234" rx="2" fill="#354835" opacity="0.54" />
        {/* Shaded tall tin behind olive/navy cans */}
        <path d="M1238 152 V375 H1312 V152 Z" fill="#253621" opacity="0.56" />
        <ellipse cx="1275" cy="152" rx="37" ry="5.5" fill="#465941" opacity="0.52" />
        {/* Shaded kraft box behind far-right sack */}
        <rect x="1348" y="168" width="84" height="208" rx="3" fill="#7a5b37" opacity="0.52" />

        {/* Soft ambient occlusion cast along back-row base line */}
        <rect x="0" y="364" width="576" height="14" fill="#141e2b" opacity="0.14" />
        <rect x="884" y="364" width="556" height="14" fill="#141e2b" opacity="0.14" />
      </g>

      {/* ================================================================
          LEFT OF THE GAP (x = -36 .. 568)
         ================================================================ */}

      {/* 1. Corrugated wholesale tray bleeding past far left edge (-36..48) */}
      <g>
        <polygon points="44,398 94,398 78,376 44,376" fill="url(#pgd-cast)" />
        <ellipse cx="6" cy="400" rx="50" ry="5" fill="#141e2b" opacity="0.34" />
        <rect x="-36" y="136" width="74" height="262" rx="3" fill="url(#pgd-kraft)" />
        <polygon points="38,136 52,146 52,394 38,398" fill="#8f6c3f" />
        {/* Tear-down display tray lip */}
        <path d="M-36 276 H38 V398 H-36 Z" fill="#bc9561" />
        <path d="M-16 276 Q4 298 22 276" fill="#dfca9f" />
        <line x1="-36" y1="276" x2="38" y2="276" stroke="#7d5c34" strokeWidth="1.5" />
      </g>

      {/* 2. Tall translucent amber cooking-oil jug (54..152) — ~320 units tall! */}
      <g>
        <polygon points="146,401 206,401 186,376 140,376" fill="url(#pgd-cast)" />
        <ellipse cx="104" cy="402" rx="50" ry="6" fill="#141e2b" opacity="0.38" />
        {/* Jug body */}
        <path
          d="M56 154 Q56 116 86 106 V86 H116 V106 Q150 116 150 156 V386 Q150 400 136 400 H70 Q56 400 56 386 Z"
          fill="url(#pgd-oil)"
        />
        {/* Molded side grip cutout with 3D inner lip depth */}
        <path
          d="M124 148 H135 Q141 148 141 158 V216 Q141 226 134 226 H124 Z"
          fill="#e6e0d3"
          stroke="#8a4c08"
          strokeWidth="1.6"
        />
        <path
          d="M124 150 H134 Q138 150 138 158 V214"
          fill="none"
          stroke="#753d05"
          strokeWidth="2.5"
          opacity="0.32"
        />
        <path
          d="M126 225 H135 Q140 225 140 216"
          fill="none"
          stroke="#fde59e"
          strokeWidth="1.8"
          opacity="0.7"
        />
        {/* Horizontal mold ribs near base */}
        <path d="M58 342 Q103 349 148 342" fill="none" stroke="#8c4e08" strokeWidth="1.4" opacity="0.38" />
        <path d="M58 358 Q103 365 148 358" fill="none" stroke="#8c4e08" strokeWidth="1.4" opacity="0.38" />
        {/* Liquid meniscus & bright shoulder */}
        <path d="M72 116 Q102 106 132 116 L138 136 H66 Z" fill="#fef0c2" opacity="0.58" />
        <path d="M66 136 Q102 142 138 136" fill="none" stroke="#a65d0a" strokeWidth="1.5" opacity="0.55" />
        {/* Ribbed red screw cap */}
        <rect x="82" y="68" width="38" height="19" rx="3" fill="#bd3d28" />
        <rect x="86" y="70" width="9" height="15" rx="1.5" fill="#f18b76" opacity="0.62" />
        <rect x="108" y="70" width="9" height="15" fill="#7d2214" opacity="0.45" />
        {/* Curved wrap paper label */}
        <path d={wrapPath(57, 212, 66, 98, 7)} fill="url(#pgd-wrap)" />
        <path d={wrapPath(57, 228, 66, 11, 7)} fill="#0a3e87" opacity="0.9" />
        <path d={wrapPath(57, 294, 66, 4, 7)} fill="#d48918" opacity="0.65" />
        {/* Left daylight specular highlight */}
        <rect x="66" y="128" width="9" height="256" rx="4.5" fill="#ffffff" opacity="0.42" />
      </g>

      {/* 3. Stacked ribbed terracotta pantry cans (162..254 — uneven slight offset on top can) */}
      <g>
        <polygon points="248,401 304,401 286,376 244,376" fill="url(#pgd-cast)" />
        <ellipse cx="208" cy="402" rx="48" ry="6" fill="#141e2b" opacity="0.4" />
        {/* Bottom can */}
        <path d="M164 252 V390 Q208 402 252 390 V252 Z" fill="url(#pgd-terra)" />
        <ellipse cx="208" cy="252" rx="44" ry="7.5" fill="url(#pgd-lid)" stroke="#8b95a3" strokeWidth="1.5" />
        {/* Curved tin corrugation ribs */}
        <path d="M165 268 Q208 276 251 268" fill="none" stroke="#6d1f14" strokeWidth="1.2" opacity="0.38" />
        <path d="M165 372 Q208 380 251 372" fill="none" stroke="#6d1f14" strokeWidth="1.2" opacity="0.38" />
        {/* Curved paper wrap label */}
        <path d={wrapPath(164, 282, 88, 74, 8)} fill="url(#pgd-wrap)" />
        <path d={wrapPath(164, 296, 88, 8, 8)} fill="#bc4c3a" opacity="0.88" />
        {/* Rolled silver bottom & top rims with crisp shadow groove under lip */}
        <path d="M164 391 Q208 403 252 391" fill="none" stroke="url(#pgd-metal)" strokeWidth="5.5" strokeLinecap="round" />
        <path d="M164 259 Q208 270 252 259" fill="none" stroke="#5d1a10" strokeWidth="2.2" opacity="0.35" />
        <path d="M164 253 Q208 264 252 253" fill="none" stroke="url(#pgd-metal)" strokeWidth="5.5" strokeLinecap="round" />
        <rect x="176" y="264" width="7" height="120" rx="3" fill="#ffffff" opacity="0.22" />

        {/* Upper stacked can — nudged 5px right for lived-in shelf feel */}
        <ellipse cx="212" cy="252" rx="43" ry="6" fill="#141e2b" opacity="0.28" />
        <path d="M170 124 V246 Q212 257 254 246 V124 Z" fill="url(#pgd-terra)" />
        <ellipse cx="212" cy="124" rx="42" ry="7.5" fill="url(#pgd-lid)" stroke="#8b95a3" strokeWidth="1.5" />
        <ellipse cx="212" cy="124" rx="31" ry="4.8" fill="none" stroke="#9ea7b4" strokeWidth="1.2" />
        <ellipse cx="212" cy="124" rx="19" ry="2.8" fill="none" stroke="#aeb7c4" strokeWidth="1" />
        <path d={wrapPath(170, 152, 84, 66, 7.5)} fill="url(#pgd-wrap)" />
        <path d={wrapPath(170, 166, 84, 7, 7.5)} fill="#bc4c3a" opacity="0.88" />
        <path d="M170 246 Q212 257 254 246" fill="none" stroke="url(#pgd-metal)" strokeWidth="5.2" strokeLinecap="round" />
        <path d="M170 131 Q212 141 254 131" fill="none" stroke="#5d1a10" strokeWidth="2" opacity="0.34" />
        <path d="M170 125 Q212 136 254 125" fill="none" stroke="url(#pgd-metal)" strokeWidth="5.5" strokeLinecap="round" />
        <rect x="181" y="136" width="6.5" height="104" rx="3" fill="#ffffff" opacity="0.22" />
      </g>

      {/* 4. Tall glass beverage bottle pair — staggered slightly front-to-back (264..346) */}
      <g>
        <polygon points="342,394 388,394 374,376 336,376" fill="url(#pgd-cast)" />
        {/* Back-right amber glass bottle (slightly tucked back at y=393) */}
        <ellipse cx="322" cy="394" rx="26" ry="4.5" fill="#141e2b" opacity="0.34" />
        <path
          d="M298 164 Q298 134 310 108 V78 H332 V108 Q344 134 344 164 V382 Q344 393 332 393 H310 Q298 393 298 382 Z"
          fill="url(#pgd-glass-amber)"
        />
        <rect x="308" y="66" width="26" height="14" rx="2.5" fill="url(#pgd-metal)" />
        <path d={wrapPath(299, 212, 44, 92, 5.5)} fill="url(#pgd-wrap)" />
        <path d={wrapPath(299, 226, 44, 7, 5.5)} fill="#c26e1a" opacity="0.9" />
        <path d="M306 160 Q307 132 314 108" fill="none" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" opacity="0.48" />
        <rect x="305" y="168" width="5.5" height="210" rx="2.75" fill="#ffffff" opacity="0.34" />

        {/* Front-left green glass bottle (pulled forward to y=401) */}
        <ellipse cx="284" cy="402" rx="27" ry="5" fill="#141e2b" opacity="0.42" />
        <path
          d="M259 156 Q259 124 272 96 V64 H296 V96 Q309 124 309 156 V389 Q309 401 296 401 H272 Q259 401 259 389 Z"
          fill="url(#pgd-glass-green)"
        />
        {/* Neck foil sleeve */}
        <path d="M271 64 H297 V94 Q284 99 271 94 Z" fill="url(#pgd-ochre)" opacity="0.9" />
        <rect x="270" y="52" width="28" height="14" rx="2.5" fill="url(#pgd-metal)" />
        {/* Thick glass bottom refraction */}
        <path d="M261 384 Q284 392 307 384 V394 Q284 402 261 394 Z" fill="#172c1d" opacity="0.45" />
        <path d={wrapPath(260, 206, 48, 98, 6)} fill="url(#pgd-wrap)" />
        <path d={wrapPath(260, 222, 48, 8, 6)} fill="#3f6b4b" opacity="0.9" />
        <path d="M267 154 Q268 124 276 96" fill="none" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" opacity="0.52" />
        <rect x="267" y="164" width="6.5" height="220" rx="3.25" fill="#ffffff" opacity="0.38" />
      </g>

      {/* 5. Plump stitched kraft rice / dry-grain sack (346..438 — tucked right beside bottles) */}
      <g>
        <polygon points="426,401 478,401 460,376 420,376" fill="url(#pgd-cast)" />
        <ellipse cx="392" cy="402" rx="48" ry="6.5" fill="#141e2b" opacity="0.4" />
        <path
          d="M358 124 L424 121 L420 150 Q442 212 438 382 Q437 401 416 401 H368 Q347 401 346 382 Q342 214 362 150 Z"
          fill="url(#pgd-kraft)"
        />
        {/* Folded & stitched kraft cuff */}
        <path d="M358 124 L424 121 L422 142 L360 144 Z" fill="#b48d59" />
        <line x1="362" y1="134" x2="420" y2="132" stroke="#6c4d26" strokeWidth="1.8" strokeDasharray="5 4" />
        {/* Soft fabric creases lit from left */}
        <path d="M356 196 Q392 216 428 194" fill="none" stroke="#997242" strokeWidth="2.2" opacity="0.48" />
        <path d="M350 336 Q392 352 434 334" fill="none" stroke="#8d683b" strokeWidth="2" opacity="0.42" />
        {/* Left highlight down slumped shoulder */}
        <path d="M366 154 Q354 248 358 378" fill="none" stroke="#fff6e2" strokeWidth="8" strokeLinecap="round" opacity="0.32" />
        {/* Curved sewn label patch */}
        <path d={wrapPath(354, 248, 76, 54, 7)} fill="url(#pgd-wrap)" />
        <path d={wrapPath(354, 248, 76, 12, 7)} fill="#0a3e87" opacity="0.9" />
      </g>

      {/* 6. TURNED ITEM: Tall navy dry-goods carton angled 3/4 toward the aisle (436..518) */}
      <g>
        <polygon points="502,396 558,396 534,372 496,372" fill="url(#pgd-cast)" />
        <polygon points="444,398 504,404 522,388 468,382" fill="#141e2b" opacity="0.38" />
        {/* Sunlit left angled side panel */}
        <polygon points="444,82 470,92 470,400 444,392" fill="url(#pgd-box-blue-lit)" />
        {/* Front panel turned slightly rightward */}
        <polygon points="470,92 522,78 522,388 470,400" fill="url(#pgd-box-blue-front)" />
        {/* Visible top flap plane */}
        <polygon points="444,82 496,70 522,78 470,92" fill="#5e8cc4" />
        <line x1="458" y1="86" x2="508" y2="74" stroke="#1e3f6e" strokeWidth="1.2" opacity="0.55" />
        {/* Wrapped band following the turned planes */}
        <polygon points="444,162 470,172 470,256 444,246" fill="#fcf8ed" />
        <polygon points="470,172 522,158 522,242 470,256" fill="#e2d9c4" />
        <polygon points="444,246 470,256 470,268 444,258" fill="#d9c293" />
        <polygon points="470,256 522,242 522,254 470,268" fill="#b79f70" />
        {/* Crisp sunlit corner edge highlight */}
        <line x1="470" y1="92" x2="470" y2="400" stroke="#9ec0ea" strokeWidth="1.4" opacity="0.65" />
      </g>

      {/* 7. Stacked wide pantry tins framing the LEFT edge of the empty gap (524..596) */}
      <g>
        {/* Dramatic rightward cast shadow spilling across the white steel deck into the empty gap! */}
        <polygon points="590,398 666,396 636,372 586,372" fill="url(#pgd-cast)" />
        <ellipse cx="560" cy="401" rx="39" ry="5.5" fill="#141e2b" opacity="0.42" />

        {/* Bottom tin */}
        <path d="M524 322 V393 Q560 403 596 393 V322 Z" fill="url(#pgd-cream)" />
        <path d={wrapPath(524, 344, 72, 24, 6)} fill="#0a3e87" opacity="0.92" />
        <path d="M522 393 Q560 404 598 393" fill="none" stroke="url(#pgd-metal)" strokeWidth="6" strokeLinecap="round" />
        <path d="M522 323 Q560 333 598 323" fill="none" stroke="url(#pgd-metal)" strokeWidth="5.5" strokeLinecap="round" />

        {/* Middle tin */}
        <ellipse cx="560" cy="322" rx="37" ry="5" fill="#141e2b" opacity="0.24" />
        <path d="M525 254 V318 Q560 327 595 318 V254 Z" fill="url(#pgd-cream)" />
        <path d={wrapPath(525, 274, 70, 22, 6)} fill="#0a3e87" opacity="0.92" />
        <path d="M523 318 Q560 328 597 318" fill="none" stroke="url(#pgd-metal)" strokeWidth="5.5" strokeLinecap="round" />
        <path d="M523 255 Q560 265 597 255" fill="none" stroke="url(#pgd-metal)" strokeWidth="5.5" strokeLinecap="round" />

        {/* Top ochre tin — nudged slightly left & slightly angled as if grazed when last item was grabbed */}
        <g transform="translate(-4, 0) rotate(-2 558 250)">
          <ellipse cx="560" cy="253" rx="35" ry="5" fill="#141e2b" opacity="0.26" />
          <path d="M526 190 V249 Q560 258 594 249 V190 Z" fill="url(#pgd-ochre)" />
          <ellipse cx="560" cy="190" rx="34" ry="6.5" fill="url(#pgd-lid)" stroke="#8b95a3" strokeWidth="1.4" />
          <ellipse cx="560" cy="190" rx="23" ry="3.8" fill="none" stroke="#9ea7b4" strokeWidth="1.1" />
          <path d="M524 249 Q560 259 596 249" fill="none" stroke="url(#pgd-metal)" strokeWidth="5.5" strokeLinecap="round" />
          <path d="M524 191 Q560 201 596 191" fill="none" stroke="url(#pgd-metal)" strokeWidth="5.5" strokeLinecap="round" />
          <rect x="536" y="200" width="5.5" height="44" rx="2.5" fill="#ffffff" opacity="0.3" />
        </g>
      </g>

      {/* ================================================================
          THE EMPTY GAP (x = 598 .. 844 — 246 units clear center bay)
          Untouched: sunlit steel deck & dusty resting rings.
          When typing: a plain kraft question carton marked with "?" and the
          buyer's stenciled item fills the gap, clearly reading as a question.
         ================================================================ */}
      <g>
        {/* Dusty circular resting rings where stock used to sit */}
        <ellipse cx="662" cy="393" rx="32" ry="5" fill="#cbc4b4" opacity="0.72" />
        <ellipse cx="722" cy="395" rx="36" ry="5.5" fill="#c6bfb0" opacity="0.78" />
        <ellipse cx="786" cy="393" rx="32" ry="5" fill="#cbc4b4" opacity="0.68" />
        <ellipse
          cx="722"
          cy="395"
          rx="30"
          ry="4.2"
          fill="none"
          stroke="#aea796"
          strokeWidth="1.1"
          opacity={active ? 0.85 : 0.48}
        />

        {/* Plain unprinted inquiry carton marked with "?" — appears when buyer types */}
        <g
          className={`pg-qcarton${hasTyped ? " pg-qcarton-visible" : ""}`}
          aria-hidden={!hasTyped}
        >
          {/* Soft cast shadow rightward */}
          <polygon points="814,398 854,398 842,376 808,376" fill="url(#pgd-cast)" opacity="0.82" />
          <ellipse cx="722" cy="399" rx="92" ry="6" fill="#141e2b" opacity="0.26" />

          {/* Plain corrugated kraft front + subtle 3/4 right side (translucent whisper so it reads unmistakably as a question, never stock) */}
          <polygon points="802,166 820,178 820,390 802,396" fill="url(#pgd-qbox-side)" fillOpacity="0.9" />
          <rect x="628" y="166" width="174" height="230" rx="2" fill="url(#pgd-qbox-front)" fillOpacity="0.92" />

          {/* Open cardboard top flaps lit from left */}
          <polygon points="628,166 644,145 713,145 713,166" fill="#f0e2c6" stroke="#b69d73" strokeWidth="1.2" />
          <polygon points="717,166 717,145 786,145 802,166" fill="#e1cfa9" stroke="#a68d64" strokeWidth="1.2" />
          <polygon points="802,166 786,145 802,155 820,178" fill="#c3aa7f" />

          {/* Left highlight along carton corner + subtle center seam */}
          <line x1="630" y1="168" x2="630" y2="394" stroke="#fff8e8" strokeWidth="2" opacity="0.7" />
          <line x1="802" y1="166" x2="802" y2="396" stroke="#997f56" strokeWidth="1.2" opacity="0.65" />
          <line x1="715" y1="166" x2="715" y2="194" stroke="#ad9268" strokeWidth="2" opacity="0.6" />

          {/* Single clean dashed navy silhouette around the outer perimeter so it unmistakably reads as a question */}
          <path
            d="M 628 166 L 628 396 L 802 396 L 820 390 L 820 178 L 802 166 Z"
            fill="none"
            stroke="#0a3e87"
            strokeWidth="2.2"
            strokeDasharray="8 6"
          />

          {/* Subtle stenciled shipping-box corner brackets inside front face */}
          <path d="M644 198 V182 H660 M786 198 V182 H770 M644 364 V380 H660 M786 364 V380 H770" fill="none" stroke="#0a3e87" strokeWidth="1.8" opacity="0.45" />

          {/* Large bold stenciled "?" */}
          <text
            x="715"
            y="274"
            textAnchor="middle"
            className="pg-qcarton-mark"
          >
            ?
          </text>

          {/* Buyer's typed item stenciled beneath the "?" */}
          {cartonLines.map((line, i) => (
            <text
              key={`${line}-${i}`}
              x="715"
              y={cartonLines.length === 1 ? 334 : 318 + i * 32}
              textAnchor="middle"
              className="pg-qcarton-word"
            >
              {line.toUpperCase()}
            </text>
          ))}
        </g>
      </g>

      {/* ================================================================
          RIGHT OF THE GAP (x = 856 .. 1480)
         ================================================================ */}

      {/* 8. Frosted white HDPE household jug framing RIGHT edge of gap (856..950) */}
      <g>
        <polygon points="942,400 1002,400 982,376 936,376" fill="url(#pgd-cast)" />
        <ellipse cx="904" cy="401" rx="48" ry="6" fill="#141e2b" opacity="0.38" />
        {/* Jug silhouette — sunlit bright white on left edge! */}
        <path
          d="M860 156 Q860 116 892 106 V80 H922 V106 Q950 116 950 158 V386 Q950 399 936 399 H874 Q860 399 860 386 Z"
          fill="url(#pgd-jug-white)"
        />
        {/* Recessed molded handle with inner rim depth */}
        <path
          d="M922 146 H934 Q940 146 940 156 V214 Q940 224 933 224 H922 Z"
          fill="#e2dcd0"
          stroke="#9aa8b8"
          strokeWidth="1.5"
        />
        <path d="M922 148 H933 Q937 148 937 156 V212" fill="none" stroke="#808fa1" strokeWidth="2.2" opacity="0.32" />
        <path d="M924 223 H934 Q939 223 939 214" fill="none" stroke="#ffffff" strokeWidth="1.6" opacity="0.8" />
        {/* Deep Pacific navy ribbed cap */}
        <rect x="888" y="64" width="38" height="18" rx="3" fill="#0a3e87" />
        <rect x="893" y="66" width="8" height="14" rx="1.5" fill="#4f8ce0" opacity="0.58" />
        {/* Curved ocean-blue wrap label */}
        <path d={wrapPath(861, 224, 64, 84, 7)} fill="url(#pgd-jug-label)" />
        <path d={wrapPath(861, 272, 64, 18, 7)} fill="url(#pgd-wrap)" opacity="0.94" />
        {/* Strong left highlight */}
        <rect x="870" y="130" width="10" height="252" rx="5" fill="#ffffff" opacity="0.82" />
      </g>

      {/* 9. Tall berry-red & golden-amber beverage bottles (968..1068) */}
      <g>
        <polygon points="1058,399 1110,399 1094,376 1052,376" fill="url(#pgd-cast)" />
        {/* Left berry bottle (forward at y=401) */}
        <ellipse cx="994" cy="402" rx="28" ry="5" fill="#141e2b" opacity="0.4" />
        <path
          d="M968 152 Q968 122 982 94 V64 H1006 V94 Q1020 122 1020 152 V389 Q1020 401 1007 401 H981 Q968 401 968 389 Z"
          fill="url(#pgd-glass-berry)"
        />
        <rect x="980" y="52" width="28" height="14" rx="2.5" fill="url(#pgd-metal)" />
        <path d={wrapPath(969, 206, 50, 94, 6)} fill="url(#pgd-wrap)" />
        <path d={wrapPath(969, 222, 50, 8, 6)} fill="#a83333" opacity="0.9" />
        <path d="M976 150 Q978 122 986 94" fill="none" stroke="#ffffff" strokeWidth="3.8" strokeLinecap="round" opacity="0.48" />
        <rect x="976" y="160" width="6" height="222" rx="3" fill="#ffffff" opacity="0.35" />

        {/* Right amber bottle (tucked slightly back at y=395) */}
        <ellipse cx="1044" cy="396" rx="26" ry="4.5" fill="#141e2b" opacity="0.34" />
        <path
          d="M1020 166 Q1020 136 1032 110 V82 H1054 V110 Q1066 136 1066 166 V384 Q1066 395 1054 395 H1032 Q1020 395 1020 384 Z"
          fill="url(#pgd-glass-amber)"
        />
        <rect x="1030" y="70" width="26" height="14" rx="2.5" fill="url(#pgd-metal)" />
        <path d={wrapPath(1021, 214, 44, 88, 5.5)} fill="url(#pgd-wrap)" />
        <path d={wrapPath(1021, 228, 44, 8, 5.5)} fill="#0b93d3" opacity="0.88" />
        <rect x="1028" y="170" width="5.5" height="206" rx="2.75" fill="#ffffff" opacity="0.36" />
      </g>

      {/* 10. Layered sage & butter-cream dry-goods cartons (1078..1194) */}
      <g>
        <polygon points="1166,400 1220,400 1202,376 1162,376" fill="url(#pgd-cast)" />
        {/* Back sage tall carton in true 3/4 top-down perspective */}
        <ellipse cx="1146" cy="394" rx="38" ry="5" fill="#141e2b" opacity="0.3" />
        <rect x="1114" y="104" width="64" height="288" rx="1.5" fill="url(#pgd-box-sage)" />
        <polygon points="1114,104 1128,95 1192,95 1178,104" fill="#92ae90" />
        <polygon points="1178,104 1192,95 1192,382 1178,392" fill="#3a4f3a" />
        <rect x="1114" y="168" width="64" height="72" fill="url(#pgd-wrap)" />
        <polygon points="1178,168 1192,159 1192,231 1178,240" fill="#cbc1ab" />

        {/* Front butter-cream carton in true 3/4 top-down perspective */}
        <ellipse cx="1118" cy="402" rx="42" ry="5.5" fill="#141e2b" opacity="0.38" />
        <rect x="1078" y="196" width="76" height="204" rx="1.5" fill="url(#pgd-box-butter)" />
        <polygon points="1078,196 1092,187 1168,187 1154,196" fill="#fcf7e7" />
        <polygon points="1154,196 1168,187 1168,390 1154,400" fill="#b4a071" />
        <line x1="1078" y1="210" x2="1154" y2="210" stroke="#cbb98a" strokeWidth="1.2" opacity="0.7" />
        <rect x="1078" y="242" width="76" height="36" fill="#b94836" opacity="0.92" />
        <polygon points="1154,242 1168,233 1168,269 1154,278" fill="#893022" opacity="0.92" />
        <rect x="1078" y="284" width="76" height="6" fill="#0a3e87" opacity="0.82" />
        <polygon points="1154,284 1168,275 1168,281 1154,290" fill="#072b5f" opacity="0.82" />
        <line x1="1080" y1="198" x2="1080" y2="398" stroke="#ffffff" strokeWidth="1.6" opacity="0.6" />
      </g>

      {/* 11. Stacked olive & marine pantry cans (1198..1288) */}
      <g>
        <polygon points="1282,400 1336,400 1318,376 1278,376" fill="url(#pgd-cast)" />
        <ellipse cx="1244" cy="401" rx="46" ry="6" fill="#141e2b" opacity="0.38" />
        {/* Bottom olive tin */}
        <path d="M1202 254 V390 Q1244 401 1286 390 V254 Z" fill="url(#pgd-olive)" />
        <path d={wrapPath(1202, 286, 84, 68, 7.5)} fill="url(#pgd-wrap)" />
        <path d="M1200 390 Q1244 402 1288 390" fill="none" stroke="url(#pgd-metal)" strokeWidth="6.5" strokeLinecap="round" />
        <path d="M1200 255 Q1244 266 1288 255" fill="none" stroke="url(#pgd-metal)" strokeWidth="6" strokeLinecap="round" />

        {/* Upper navy tin */}
        <ellipse cx="1244" cy="254" rx="42" ry="5.5" fill="#141e2b" opacity="0.28" />
        <path d="M1204 128 V248 Q1244 259 1284 248 V128 Z" fill="url(#pgd-navy-cyl)" />
        <ellipse cx="1244" cy="128" rx="40" ry="7" fill="url(#pgd-lid)" stroke="#8b95a3" strokeWidth="1.4" />
        <ellipse cx="1244" cy="128" rx="28" ry="4.5" fill="none" stroke="#9ea7b4" strokeWidth="1.1" />
        <path d={wrapPath(1204, 156, 80, 62, 7)} fill="url(#pgd-wrap)" />
        <path d="M1202 248 Q1244 260 1286 248" fill="none" stroke="url(#pgd-metal)" strokeWidth="6" strokeLinecap="round" />
        <path d="M1202 129 Q1244 140 1286 129" fill="none" stroke="url(#pgd-metal)" strokeWidth="6" strokeLinecap="round" />
      </g>

      {/* 12. Shouldered glass preserve jar with lug lid (1296..1366) */}
      <g>
        <polygon points="1360,400 1408,400 1392,376 1356,376" fill="url(#pgd-cast)" />
        <ellipse cx="1332" cy="401" rx="36" ry="5.5" fill="#141e2b" opacity="0.38" />
        <path
          d="M1298 214 Q1298 192 1312 184 V172 H1352 V184 Q1366 192 1366 214 V386 Q1366 400 1350 400 H1314 Q1298 400 1298 386 Z"
          fill="url(#pgd-ochre)"
        />
        <rect x="1306" y="154" width="52" height="20" rx="4" fill="url(#pgd-metal)" />
        <ellipse cx="1332" cy="154" rx="26" ry="4" fill="url(#pgd-lid)" />
        <path d={wrapPath(1299, 250, 66, 78, 6.5)} fill="url(#pgd-wrap)" />
        <path d={wrapPath(1299, 266, 66, 7, 6.5)} fill="#8f4d10" opacity="0.82" />
        <rect x="1307" y="204" width="7" height="178" rx="3.5" fill="#ffffff" opacity="0.4" />
      </g>

      {/* 13. Heavy kraft rice sack bleeding cleanly past right edge (1376..1484) */}
      <g>
        <ellipse cx="1426" cy="401" rx="52" ry="6.5" fill="#141e2b" opacity="0.38" />
        <path
          d="M1390 128 L1462 125 L1458 154 Q1480 218 1476 384 Q1475 401 1454 401 H1398 Q1377 401 1376 384 Q1372 218 1394 154 Z"
          fill="url(#pgd-kraft)"
        />
        <path d="M1390 128 L1462 125 L1460 146 L1392 148 Z" fill="#b48d59" />
        <path d={wrapPath(1386, 248, 82, 56, 7)} fill="url(#pgd-wrap)" />
        <path d={wrapPath(1386, 248, 82, 12, 7)} fill="#bc4c3a" opacity="0.88" />
      </g>
    </svg>
  );
}
