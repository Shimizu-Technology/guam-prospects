import { BLUE, INK, MID, RED, WHITE } from "./ink";
import { DEEPS, Fill, Line, Shape } from "./Marks";

/* Coastlines from the U.S. Census Bureau's public-domain boundary files, each in its true shape and size. */
const GUAM = "M38.9 663.7L41.7 660.4L45.6 658L53.7 657.6L57.8 658.5L61.4 656.9L62.5 658.4L66.7 656.8L68 655.7L68.4 654L71.5 655L75.5 652.5L76.2 653.3L80.3 653.6L82.6 653.6L83.4 652.5L83.9 653.6L88.7 652.4L90.7 649.1L90.4 648L89 647.6L88.7 646.1L89.7 644.5L92.7 643.3L95.5 644.7L98.1 643.8L100.5 640.7L100.9 639.4L99.9 638.4L99.5 633.8L101.7 631.1L102.8 627.4L104.5 626.2L106 622.4L108.9 620.1L110.7 615L110.9 603.8L114.2 599.5L115.9 595.6L118.5 593.5L121.3 594.1L124.8 596.5L131.6 604.5L134.4 610.2L141.1 611.9L149.6 611.8L150.4 613.3L147.8 620.4L145.1 622.9L144.4 625.3L145 628.1L140.6 638.5L129.1 643.9L129.1 646.6L127.4 648.6L122.7 650.4L115.5 658.5L114 658.7L111 661.2L107.4 665.5L104.8 665.8L103.4 667.1L101.3 670.7L97.8 670.4L94.2 671.8L93.6 673.8L95.2 675.4L94 676.3L92.5 680.2L89.5 682.4L90.9 684.4L89 691.4L89.7 713.1L86.7 719.3L85 719.7L85.3 721L83.8 722.3L81.6 721.3L82.4 723.3L78.3 724.8L79.8 726.2L78.4 726.7L76.8 729.9L74.5 731.8L73.5 732L72.2 730.6L67.9 732.3L62.3 730.7L61.5 728.8L58.4 729.4L57.1 726.7L53.3 723.7L53.5 719.1L52.5 718.5L51.9 716.3L53.7 714.6L51.6 713.2L52.1 712.1L51 711.5L50.4 709.5L51.9 708.4L50.1 707.5L49.5 706.4L50.1 704.3L49.3 704.2L48.1 701.6L44.8 699.9L47.1 697.5L50.2 689.2L50.1 687.4L52.5 683.6L53.8 679.6L52.2 675.8L46.1 672.9L45.6 670L40.9 667.2Z";
const SAIPAN = "M392.1 95.1L393.4 93.8L392.8 91.6L395.5 85.7L395.4 82.7L398 80.1L400 73.8L401 69.4L401 61.5L402.6 62.3L405.1 61.7L406 59.5L408 59.1L408.5 57.3L410.1 56.8L413 53.6L420.9 50L423.9 45.3L432 37.4L434.5 38.6L438.3 44.2L437 47.7L433.2 47.1L431.8 48L432.1 50.1L430.7 53L431.5 54.1L430.4 55.4L429.1 55.6L427.8 58.1L425.9 58.5L421.3 65L422.3 66.8L422.1 68.6L420.9 70L421.1 71.6L423.2 74.1L423.9 77L427 79.3L425.7 80.4L424.4 84.8L419.9 84.5L417.6 81L415.6 80.4L411.7 81.9L409.1 87.8L409 90L410.4 92.5L414 94.9L412 104.2L410.8 104.4L410.2 102L408.8 100.3L401.1 99.3L398 100L397 97.8Z";
const ROTA = "M204.7 435L205.3 432.8L211.6 427L212.7 424.4L217.3 418.9L222 419.2L229.5 416.8L237.6 411.2L244.2 407.9L251 408.3L260.1 411.1L260.3 412.7L258.4 416.4L258.1 421.4L254.4 423.7L252.7 424.4L250.6 423.4L247.9 423.5L244.2 424.5L240.5 428.1L240.1 430L240.8 431.4L237.7 433.2L236.8 435.2L234.7 436.8L232.2 436.6L230.2 437.7L225.4 436.5L222.6 438.2L220.7 438.4L219.8 437.8L220.5 435.5L219 431.7L212.3 428.5L210 430.2L207 434.9L205.2 436.1Z";
const TINIAN = "M356.6 130L358.8 123.5L361.4 122.2L362.1 118.9L361.4 117.8L377.3 101.7L381 106.9L380.5 113L381.8 116.3L378.2 120.1L378.4 124.6L380.8 129.1L384.1 129.9L386.7 133.8L384.7 141.9L383.4 143.8L384 146L382.7 147.9L382.6 150.1L383.8 153.6L382.2 153.4L380.2 154.5L379.3 155.9L379.6 157.2L377.2 161L375.3 162.3L373.7 162.1L372.6 160.5L371.8 156L372.9 151.6L371 147.9L369.8 148.1L366.8 145.7L366.7 142.4L365.4 140.8L365.2 139L360 139.4L357.7 137.8L358.7 132.8Z";

/** Engraved water: lines that echo the coast and thin out to sea. */
function Water({ d }: { d: string }) {
  return (
    <>
      {[46, 34, 24, 16, 9].map((w, i) => (
        <g key={w}>
          <path d={d} fill="none" stroke={MID} strokeWidth={w * 2 + 1.6 - i * 0.1} strokeLinejoin="round" opacity={0.35 + i * 0.13} />
          <path d={d} fill="none" stroke="#e6f0f8" strokeWidth={w * 2 - 0.6} strokeLinejoin="round" />
        </g>
      ))}
    </>
  );
}

function Rose() {
  const point = "M0 -46L7 -7L0 0ZM0 -46L-7 -7L0 0Z";
  return (
    <>
      <circle r={30} fill="none" stroke={BLUE} strokeWidth={1.4} />
      <circle r={25} fill="none" stroke={BLUE} strokeWidth={0.8} />
      {[45, 135, 225, 315].map((a) => (
        <path key={a} d="M0 -28L5 -5L0 0L-5 -5Z" fill={MID} stroke={INK} strokeWidth={1} transform={`rotate(${a})`} />
      ))}
      {[0, 90, 180, 270].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <path d={point} fill={WHITE} stroke={INK} strokeWidth={1.3} strokeLinejoin="round" />
          <path d="M0 -46L7 -7L0 0Z" fill={a === 0 ? RED : INK} />
        </g>
      ))}
    </>
  );
}

const LEAN = "translate(100 512) rotate(14) translate(-100 -640)";

const NAMES: { name: string; x: number; y: number; kind?: string; end?: boolean }[] = [
  { name: "Guam", x: 170, y: 604 },
  { name: "Harmon", x: 192, y: 500, kind: "qd-chart-here" },
  { name: "Rota", x: 278, y: 439, kind: "qd-chart-small" },
  { name: "Tinian", x: 325, y: 289, kind: "qd-chart-small", end: true },
  { name: "Saipan", x: 375, y: 199, end: true },
  { name: "Distances not to scale", x: 600, y: 604, kind: "qd-chart-scale", end: true },
];

/** The open water between them is a third narrower than it is, so the islands can be drawn larger. The chart says so. */
const ISLES = [
  { d: GUAM, main: true, at: undefined },
  { d: SAIPAN, main: true, at: "translate(-90 180)" },
  { d: TINIAN, main: false, at: "translate(-90 180)" },
  { d: ROTA, main: false, at: "translate(-44 80)" },
];

/** Guam, Rota, Tinian and Saipan, leaning a little so the chain fits a phone. */
export function Chart() {
  return (
    <svg className="qd-chart" viewBox="0 146 620 480" role="img" aria-label="Chart from Guam in the south, past Rota and Tinian, to Saipan in the north. Guam and Saipan are in red: we supplied both by 2011.">
      <g transform={LEAN}>
        {ISLES.map(({ d, at }) => (
          <g key={d} transform={at}>
            <Water d={d} />
          </g>
        ))}
        {ISLES.map(({ d, main, at }) => (
          <g key={d} transform={at}>
            <Shape d={d} f={main ? RED : WHITE} s={main ? undefined : BLUE} w={main ? 2.4 : 1.6} />
            {main && <Fill d={d} f={DEEPS} o={0.35} />}
          </g>
        ))}
        <circle cx={103.8} cy={644.3} r={6} fill={WHITE} stroke={INK} strokeWidth={3} />
      </g>
      <Line d="M109 514L184 494" w={1.8} />
      <g transform="translate(505 424) rotate(14) scale(1.5)">
        <Rose />
        <text className="qd-chart-north" y={-54} textAnchor="middle">
          N
        </text>
      </g>
      <g transform="translate(372 546)">
        <rect y={-19} width={24} height={24} fill={RED} stroke={INK} strokeWidth={2.4} />
        <text className="qd-chart-here" x={36}>
          Supplied by 2011
        </text>
      </g>
      {NAMES.map(({ name, x, y, kind, end }) => (
        <text key={name} x={x} y={y} className={kind} textAnchor={end ? "end" : undefined}>
          {name}
        </text>
      ))}
    </svg>
  );
}
