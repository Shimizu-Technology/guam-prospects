export function DishroomSchematic() {
  return (
    <figure style={{ margin: 0 }}>
      <div className="eg-schematic-grid">
        {/* STATION 01: LOW-TEMP DISHMACHINE */}
        <svg
          viewBox="0 0 460 320"
          role="img"
          aria-label="Technical schematic of Station 01: a low-temp door-type dishmachine fed by an automatic chemical dispenser and 5 US gallon chlorine pail, marking the final rinse test point at 100 ppm target (50–200 ppm, EPA Reg. No. 1677-52-541)."
          className="eg-schematic-svg"
        >
          {[92, 184, 276, 368].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="320" stroke="rgba(124, 196, 255, 0.08)" strokeWidth="1" />
          ))}
          {[64, 128, 192, 256].map((y) => (
            <line key={y} x1="0" y1={y} x2="460" y2={y} stroke="rgba(124, 196, 255, 0.08)" strokeWidth="1" />
          ))}

          {/* Floor line */}
          <line x1="22" y1="274" x2="438" y2="274" stroke="rgba(255, 255, 255, 0.35)" strokeWidth="1.5" />

          <text x="24" y="30" fill="#7CC4FF" fontSize="11.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace" letterSpacing="0.05em">
            STATION 01 · LOW-TEMP DISHMACHINE (CHLORINE)
          </text>

          {/* Wall-mounted automatic chemical dispenser */}
          <rect x="34" y="58" width="84" height="56" rx="2" fill="#0E2C52" stroke="#7CC4FF" strokeWidth="1.5" />
          <circle cx="62" cy="86" r="11" fill="none" stroke="#FFFFFF" strokeWidth="1.4" />
          <circle cx="62" cy="86" r="3.5" fill="#7CC4FF" />
          <rect x="86" y="72" width="22" height="11" rx="1" fill="#7CC4FF" fillOpacity="0.25" stroke="#7CC4FF" strokeWidth="1" />
          <line x1="86" y1="92" x2="108" y2="92" stroke="#9EC0E6" strokeWidth="1.4" />
          <text x="76" y="130" textAnchor="middle" fill="#9EC0E6" fontSize="10" fontFamily="IBM Plex Mono, monospace">
            AUTO DISPENSER
          </text>

          {/* 5 US gal chlorine pail */}
          <rect x="42" y="202" width="68" height="72" rx="3" fill="#0E2C52" stroke="#FFFFFF" strokeWidth="1.6" />
          <line x1="42" y1="215" x2="110" y2="215" stroke="#FFFFFF" strokeWidth="1.3" />
          <rect x="51" y="226" width="50" height="28" fill="#006BD3" fillOpacity="0.4" stroke="#7CC4FF" strokeWidth="1" />
          <text x="76" y="244" textAnchor="middle" fill="#FFFFFF" fontSize="10.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
            5 GAL
          </text>
          <text x="76" y="294" textAnchor="middle" fill="#C2D4E8" fontSize="10" fontFamily="IBM Plex Mono, monospace">
            PROD. 8000016
          </text>

          {/* Suction & feed tubing */}
          <path d="M 76 202 L 76 114" fill="none" stroke="#7CC4FF" strokeWidth="1.8" strokeDasharray="5 3" />
          <path d="M 118 86 L 194 86 L 194 114" fill="none" stroke="#7CC4FF" strokeWidth="2" />

          {/* Commercial door-type dishmachine */}
          <line x1="184" y1="234" x2="184" y2="274" stroke="#FFFFFF" strokeWidth="2.2" />
          <line x1="376" y1="234" x2="376" y2="274" stroke="#FFFFFF" strokeWidth="2.2" />
          <line x1="175" y1="274" x2="193" y2="274" stroke="#FFFFFF" strokeWidth="2.5" />
          <line x1="367" y1="274" x2="385" y2="274" stroke="#FFFFFF" strokeWidth="2.5" />

          <rect x="174" y="182" width="212" height="52" rx="2" fill="#0E2C52" stroke="#FFFFFF" strokeWidth="1.8" />
          <rect x="174" y="90" width="212" height="92" rx="2" fill="#0A2240" stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M 164 142 L 164 108 L 396 108 L 396 142" fill="none" stroke="#9EC0E6" strokeWidth="2" />

          {/* Spray arm & dish rack */}
          <line x1="194" y1="120" x2="366" y2="120" stroke="#7CC4FF" strokeWidth="1.6" />
          {[218, 248, 278, 308, 338].map((rx) => (
            <line key={rx} x1={rx} y1="122" x2={rx} y2="142" stroke="#7CC4FF" strokeWidth="1.2" strokeDasharray="2 3" />
          ))}
          <rect x="198" y="150" width="164" height="22" rx="1" fill="none" stroke="#FFFFFF" strokeOpacity="0.65" strokeWidth="1.2" />
          {[218, 238, 258, 278, 298, 318, 338].map((px) => (
            <line key={px} x1={px} y1="150" x2={px} y2="172" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1" />
          ))}

          {/* Final rinse test point */}
          <circle cx="280" cy="142" r="7.5" fill="#006BD3" stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M 288 142 L 408 142 L 408 190" fill="none" stroke="#7CC4FF" strokeWidth="1.3" />
          <rect x="242" y="190" width="194" height="40" rx="2" fill="#071930" stroke="#7CC4FF" strokeWidth="1.2" />
          <text x="252" y="207" fill="#FFFFFF" fontSize="10.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
            TARGET: 100 PPM Cl2
          </text>
          <text x="252" y="222" fill="#7CC4FF" fontSize="10" fontFamily="IBM Plex Mono, monospace">
            50–200 PPM · EPA 1677-52-541
          </text>

          <text x="280" y="294" textAnchor="middle" fill="#C2D4E8" fontSize="10" fontFamily="IBM Plex Mono, monospace">
            FINAL RINSE · DO NOT USE ON SILVER
          </text>
        </svg>

        {/* STATION 02: 3-COMPARTMENT SINK */}
        <svg
          viewBox="0 0 460 320"
          role="img"
          aria-label="Technical schematic of Station 02: a three-compartment sink (Wash, Rinse, Sanitize) with a wall proportioner feeding Oasis 146 Multi-Quat Sanitizer into the third basin, marking 150–400 / 200–400 ppm active quat and 1-minute contact time (EPA Reg. No. 1677-198)."
          className="eg-schematic-svg"
        >
          {[92, 184, 276, 368].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="320" stroke="rgba(248, 113, 113, 0.08)" strokeWidth="1" />
          ))}
          {[64, 128, 192, 256].map((y) => (
            <line key={y} x1="0" y1={y} x2="460" y2={y} stroke="rgba(248, 113, 113, 0.08)" strokeWidth="1" />
          ))}

          {/* Floor line */}
          <line x1="22" y1="274" x2="438" y2="274" stroke="rgba(255, 255, 255, 0.35)" strokeWidth="1.5" />

          <text x="24" y="30" fill="#FCA5A5" fontSize="11.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace" letterSpacing="0.05em">
            STATION 02 · 3RD-SINK SANITIZER (OASIS 146)
          </text>

          {/* Wall proportioner & Oasis 146 container */}
          <rect x="292" y="58" width="58" height="42" rx="2" fill="#0E2C52" stroke="#F87171" strokeWidth="1.5" />
          <circle cx="321" cy="79" r="9" fill="none" stroke="#FFFFFF" strokeWidth="1.4" />
          <text x="321" y="50" textAnchor="middle" fill="#FCA5A5" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
            PROPORTIONER
          </text>

          <rect x="374" y="60" width="54" height="64" rx="3" fill="#0E2C52" stroke="#FFFFFF" strokeWidth="1.5" />
          <rect x="383" y="79" width="36" height="30" fill="#C81E2B" fillOpacity="0.6" stroke="#FCA5A5" strokeWidth="1" />
          <text x="401" y="98" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
            146
          </text>
          <path d="M 374 79 L 350 79" fill="none" stroke="#F87171" strokeWidth="1.6" strokeDasharray="4 2" />
          <path d="M 321 100 L 321 170" fill="none" stroke="#F87171" strokeWidth="2" />

          {/* 3-Compartment sink */}
          <rect x="30" y="128" width="352" height="24" fill="#0E2C52" stroke="#FFFFFF" strokeWidth="1.5" />
          <path d="M 148 128 L 148 106 C 148 97 166 97 166 108 L 166 122" fill="none" stroke="#FFFFFF" strokeWidth="1.8" />

          <rect x="30" y="152" width="352" height="68" fill="#0A2240" stroke="#FFFFFF" strokeWidth="1.8" />
          <line x1="147" y1="152" x2="147" y2="220" stroke="#FFFFFF" strokeWidth="1.5" />
          <line x1="264" y1="152" x2="264" y2="220" stroke="#FFFFFF" strokeWidth="1.5" />

          {/* Basin water fills */}
          <rect x="33" y="174" width="111" height="43" fill="rgba(124, 196, 255, 0.14)" />
          <rect x="150" y="174" width="111" height="43" fill="rgba(124, 196, 255, 0.14)" />
          <rect x="267" y="172" width="112" height="45" fill="rgba(248, 113, 113, 0.28)" />
          <line x1="267" y1="172" x2="379" y2="172" stroke="#F87171" strokeWidth="1.5" />

          <text x="88" y="200" textAnchor="middle" fill="#9EC0E6" fontSize="11" fontFamily="IBM Plex Mono, monospace">
            1 · WASH
          </text>
          <text x="206" y="200" textAnchor="middle" fill="#9EC0E6" fontSize="11" fontFamily="IBM Plex Mono, monospace">
            2 · RINSE
          </text>
          <text x="323" y="200" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
            3 · SANITIZE
          </text>

          {/* Sink legs */}
          <line x1="42" y1="220" x2="42" y2="274" stroke="#FFFFFF" strokeWidth="2.2" />
          <line x1="370" y1="220" x2="370" y2="274" stroke="#FFFFFF" strokeWidth="2.2" />
          <line x1="42" y1="256" x2="370" y2="256" stroke="rgba(255, 255, 255, 0.35)" strokeWidth="1.2" />

          {/* 3rd-sink test point callout */}
          <circle cx="321" cy="172" r="7.5" fill="#C81E2B" stroke="#FFFFFF" strokeWidth="1.8" />
          <path d="M 321 180 L 321 248 L 284 248" fill="none" stroke="#F87171" strokeWidth="1.3" />
          <rect x="52" y="228" width="232" height="40" rx="2" fill="#071930" stroke="#F87171" strokeWidth="1.2" />
          <text x="62" y="245" fill="#FFFFFF" fontSize="10.5" fontWeight="600" fontFamily="IBM Plex Mono, monospace">
            150–400 / 200–400 PPM QUAT
          </text>
          <text x="62" y="260" fill="#FCA5A5" fontSize="10" fontFamily="IBM Plex Mono, monospace">
            MIN. 1 MIN · EPA 1677-198
          </text>

          <text x="230" y="294" textAnchor="middle" fill="#C2D4E8" fontSize="10" fontFamily="IBM Plex Mono, monospace">
            NO-RINSE QUAT · 3RD SINK, SPRAY, MOP BUCKETS
          </text>
        </svg>
      </div>
      <figcaption
        className="eg-mono"
        style={{
          marginTop: "12px",
          fontSize: "0.78rem",
          color: "#9EC0E6",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: "8px",
        }}
      >
        <span>FIG. 01 — Commercial dishroom &amp; 3-compartment sink test points</span>
        <span>Product labels &amp; health inspector rules govern on site</span>
      </figcaption>
    </figure>
  );
}
