import { useId } from "react";
import { C } from "./colors";
import { Hatch } from "./Hatch";
import { GoodsMark, type GoodsId } from "./Goods";

/** The Tokyo waterfront. Stands on the bottom edge of its box. */
export function Tokyo({ className }: { className?: string }) {
  const ink = useId();
  const windows = (x: number, y: number, cols: number, rows: number, fill: string) =>
    Array.from({ length: cols * rows }, (_, i) => (
      <rect key={i} x={x + (i % cols) * 9} y={y + Math.floor(i / cols) * 11} width="5" height="6" fill={fill} />
    ));
  return (
    <svg className={className} viewBox="0 0 380 190" aria-hidden="true">
      <Hatch id={ink} />
      {/* far row */}
      <g fill={C.rose}>
        <path d="M0 96h40V70h34v120H0zM92 60h30v130H92zM128 88h44v102h-44zM232 54h34v136h-34zM270 82h40v108h-40zM196 98h30v92h-30z" />
        <path d="M100 60V44h14v16zM246 54V34h4v20z" />
      </g>
      {/* lattice tower */}
      <g stroke={C.red} fill="none" strokeLinejoin="round">
        <path d="M184 4v34" stroke={C.white} strokeWidth="3" />
        <path d="M184 34c-2 60-10 104-34 156M184 34c2 60 10 104 34 156" strokeWidth="5" />
        <path d="M178 82h12M173 112h22M165 144h38" strokeWidth="5" />
        <path d="M179 84l14 27M189 84l-14 27M174 114l26 29M194 114l-26 29" strokeWidth="2.2" />
        <path d="M163 190c4-22 38-22 42 0" strokeWidth="4" />
      </g>
      <path d="M174 100h20v9h-20z" fill={C.white} />
      {/* near row */}
      <path d="M10 118h52v72H10z" fill={C.plum} />
      {windows(17, 126, 5, 5, C.pink)}
      <path d="M66 102h42v88H66z" fill={C.ink} />
      {windows(72, 110, 4, 7, C.logo)}
      <path d="M108 132h36v58h-36z" fill={C.white} />
      {windows(113, 139, 3, 4, C.mist)}
      <path d="M222 122h38v68h-38z" fill={C.white} />
      {windows(227, 129, 3, 5, C.mist)}
      <path d="M260 106h34v84h-34z" fill={C.plum} />
      {windows(265, 114, 3, 6, C.pink)}
      <path d="M52 118h10v72H52zM98 102h10v88H98zM136 132h8v58h-8zM252 122h8v68h-8zM285 106h9v84h-9z" fill={`url(#${ink})`} />
      {/* quay crane */}
      <g fill="none" stroke={C.ink} strokeWidth="5">
        <path d="M318 188V96M346 188V96M312 96h66M318 130h28" />
        <path d="M332 96V66l44 28M332 66l-22 28" strokeWidth="3" />
        <path d="M366 98v26" strokeWidth="2.5" />
      </g>
      <path d="M354 124h24v14h-24z" fill={C.yellow} />
      <path d="M294 182h86v8h-86z" fill={C.ink} />
      <path d="M298 168h26v14h-26z" fill={C.logo} />
    </svg>
  );
}

/** The white metal warehouse in Harmon, from its photo: low gable, sliding door, black lettering. */
export function Harmon({ arrived, className }: { arrived?: GoodsId; className?: string }) {
  const ink = useId();
  return (
    <svg className={className} viewBox="0 0 460 210" role="img" aria-label="S.P.E. GUAM">
      <Hatch id={ink} />
      {/* the green behind it */}
      <path d="M2 210c-6-24 6-40 22-38 8-14 30-14 38 2v36zM404 210v-40c8-14 26-14 34 0 16-2 24 14 18 40z" fill={C.leaf} />
      <path d="M2 210c-2-14 8-24 18-20 8-6 20-2 20 8v12zM418 210c-2-22 10-32 20-26 14-4 22 8 18 26z" fill={C.forest} />
      {/* side wall and front */}
      <path d="M34 72 62 50v152H34z" fill={C.mist} />
      <path d="M34 72 62 50v152H34z" fill={`url(#${ink})`} />
      <path d="M62 50 262 34l148 44v124H62z" fill={C.white} />
      <path d="M58 52 262 34l152 45v-8L262 26 58 43 30 66v8z" fill={C.mist} />
      <g stroke={C.foam} strokeWidth="2">
        {Array.from({ length: 24 }, (_, i) => (
          <path key={i} d={`M${76 + i * 14} ${i < 14 ? 56 - i : 42 + (i - 13) * 4.2}V200`} />
        ))}
      </g>
      {/* tall shutters at the left */}
      <path d="M78 104h34v74H78z" fill={C.foam} stroke={C.mist} strokeWidth="3" />
      <path d="M95 104v74M78 140h34" stroke={C.mist} strokeWidth="3" />
      {/* canopy and door */}
      <path d="M150 106h142v96H150z" fill={C.foam} />
      <path d="M182 122h72v80h-72z" fill={C.night} />
      {arrived ? (
        <g className="spe-arrived" transform="translate(186 142) scale(.68)">
          <GoodsMark id={arrived} />
        </g>
      ) : (
        <g>
          <path d="M188 172h28v28h-28z" fill={C.tan} />
          <path d="M218 160h30v40h-30z" fill={C.foam} />
          <path d="M218 172h30v4h-30z" fill={C.logo} />
          <path d="M200 172h4v28h-4z" fill={C.wood} />
          <path d="M192 150h20v22h-20z" fill={C.foam} />
        </g>
      )}
      <path d="M152 109h138v11H152z" fill={`url(#${ink})`} />
      <path d="M142 102h158v7H142z" fill={C.ink} />
      <path d="M147 109h5v93h-5zM290 109h5v93h-5z" fill={C.ink} />
      <text x="126" y="90" className="spe-lettering" fill={C.ink}>
        S.P.E. GUAM
      </text>
      <path d="M46 202h380v8H46z" fill={C.cream} />
      <path d="M46 202h380v3H46z" fill={C.white} />
    </svg>
  );
}

/** A small restaurant with its front wall taken off, ready to open. */
export function Restaurant({ className }: { className?: string }) {
  const ink = useId();
  const goods = (id: GoodsId, x: number, y: number, s: number) => (
    <g transform={`translate(${x} ${y - 84 * s}) scale(${s})`}>
      <GoodsMark id={id} />
    </g>
  );
  return (
    <svg className={className} viewBox="0 0 820 400" aria-hidden="true">
      <Hatch id={ink} />
      {/* roof and room */}
      <path d="M24 70h772l-26-40H50z" fill={C.ink} />
      <path d="M40 70h740v330H40z" fill={C.cream} />
      <path d="M40 70h740v16H40z" fill="#e9d6ae" />
      <path d="M40 70h740v16H40z" fill={`url(#${ink})`} />
      <path d="M40 388h740v12H40z" fill={C.wood} />
      <path d="M40 70h12v330H40zM768 70h12v330h-12z" fill={C.wood} />
      {/* kitchen side */}
      <path d="M52 86h388v302H52z" fill={C.foam} />
      <g stroke={C.mist} strokeWidth="2">
        <path d="M52 236h388M52 206h388M52 176h388M100 176v70M148 176v70M196 176v70M244 176v70M292 176v70M340 176v70M388 176v70" />
      </g>
      {/* hood */}
      <path d="M86 86h30v24H86z" fill="#9fb6c9" />
      <path d="M64 142 84 108h140l20 34z" fill={C.mist} />
      <path d="M64 142h180v9H64z" fill="#9fb6c9" />
      {/* shelf */}
      <path d="M268 158h154v7H268z" fill={C.ink} />
      {goods("foodpack", 270, 158, 0.6)}
      {goods("soy", 332, 158, 0.56)}
      <g transform="translate(392 118)">
        <path d="M0 30h28v10H0z" fill={C.logo} />
        <path d="M0 20h28v10H0z" fill={C.white} />
        <path d="M0 10h28v10H0z" fill={C.logo} />
      </g>
      {/* range */}
      <path d="M72 258h172v130H72z" fill="#9fb6c9" />
      <path d="M72 258h172v14H72z" fill={C.ink} />
      <path d="M86 300h66v64H86zM164 300h66v64h-66z" fill={C.mist} />
      <path d="M216 272h28v116h-28zM202 108h22l20 34h-28z" fill={`url(#${ink})`} />
      <path d="M94 308h50M172 308h50" stroke={C.ink} strokeWidth="5" strokeLinecap="round" />
      <path d="M88 284h.1M110 284h.1M132 284h.1M184 284h.1M206 284h.1M228 284h.1" stroke={C.yellow} strokeWidth="8" strokeLinecap="round" />
      <path d="M86 204h66v48a6 6 0 0 1-6 6H92a6 6 0 0 1-6-6z" fill={C.white} />
      <path d="M130 204h22v48a6 6 0 0 1-6 6h-16z" fill={C.mist} />
      <path d="M80 198h78v8H80z" fill={C.ink} />
      <path d="M110 198a9 9 0 0 1 18 0" stroke={C.ink} strokeWidth="5" fill="none" />
      <path d="M170 240h52c0 12-8 18-18 18h-16c-10 0-18-6-18-18z" fill={C.ink} />
      <path d="M220 242l32-10" stroke={C.wood} strokeWidth="6" strokeLinecap="round" />
      <path d="M182 232c-5-8 5-12 0-20M198 232c-5-8 5-12 0-20M212 230c-5-8 5-12 0-20" stroke={C.white} strokeWidth="4" fill="none" strokeLinecap="round" />
      {/* bench */}
      <path d="M264 262h176v10H264z" fill={C.white} />
      <path d="M270 272h164v116H270z" fill={C.mist} />
      <path d="M270 326h164v6H270z" fill="#9fb6c9" />
      {goods("rice", 276, 388, 0.62)}
      {goods("kitchen", 362, 388, 0.64)}
      <path d="M284 252h92v10h-92z" fill={C.wood} />
      {goods("tofu", 296, 256, 0.44)}
      <path d="M392 262v-34h30v34z" fill={C.ink} />
      <path d="M396 228c0-16 22-16 22 0z" fill={C.white} />
      <path d="M402 244h10" stroke={C.yellow} strokeWidth="5" strokeLinecap="round" />
      {/* dining side */}
      <path d="M440 86h12v302h-12z" fill={C.wood} />
      <path d="M452 86h316v302H452z" fill={C.cream} />
      <path d="M452 300h316v88H452z" fill="#f1dfb9" />
      {/* doorway curtain */}
      <path d="M632 110h110v8H632z" fill={C.wood} />
      <path d="M640 118h30v74h-30zM673 118h30v74h-30zM706 118h30v74h-30z" fill={C.sea} />
      <path d="M640 160h96v8h-96z" fill={C.white} />
      <path d="M640 118h96v270h-96z" fill={C.ink} opacity=".08" />
      {/* lamps */}
      <path d="M506 86v42M578 86v42" stroke={C.ink} strokeWidth="3" />
      <path d="M484 152c0-16 10-26 22-26s22 10 22 26zM556 152c0-16 10-26 22-26s22 10 22 26z" fill={C.yellow} />
      {/* counter, stools */}
      <path d="M452 262h168v14H452z" fill={C.wood} />
      <path d="M452 276h154v112H452z" fill={C.tan} />
      <path d="M480 276v112M508 276v112M536 276v112M564 276v112M592 276v112" stroke={C.wood} strokeWidth="2" />
      <path d="M452 276h154v14H452z" fill={`url(#${ink})`} />
      {goods("noodles", 470, 262, 0.62)}
      {goods("drinks", 550, 262, 0.5)}
      <g fill={C.plum}>
        <path d="M478 324h48v9h-48zM548 324h48v9h-48z" />
        <path d="M499 333h6v55h-6zM569 333h6v55h-6zM486 380h32v8h-32zM556 380h32v8h-32z" fill={C.ink} />
      </g>
    </svg>
  );
}

/** A flat-bottomed Guam cloud. */
export function Cloud({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 240 70" aria-hidden="true">
      <path d="M0 70c2-18 22-24 38-18 4-26 42-34 58-12 14-22 58-20 66 8 18-12 40-4 42 10 16-4 32 0 36 12z" fill={C.white} />
    </svg>
  );
}

/** Tokyo Mart in Tamuning: dusty pink walls, a yellow sign with red letters, glass front. */
export function Storefront({ className }: { className?: string }) {
  const wall = "#c98f87";
  const shade = "#a96f6b";
  const ink = useId();
  return (
    <svg className={className} viewBox="0 0 640 280" role="img" aria-label="TOKYO MART">
      <Hatch id={ink} />
      <path d="M20 78h450v202H20z" fill={wall} />
      <path d="M20 70h450v14H20z" fill={shade} />
      <path d="M450 100 546 14l84 74v192H450z" fill="#d6a099" />
      <path d="M442 104 546 8l92 80v14L546 24 442 118z" fill={shade} />
      <path d="M546 52l24 24-24 24-24-24z" fill={C.logo} />
      <path d="M546 62l14 14-14 14-14-14z" fill={C.pale} />
      <path d="M476 142h140v138H476z" fill={shade} />
      <path d="M490 156h112v124H490z" fill={C.plum} />
      <path d="M476 142h140v14H476zM20 142h430v18H20zM450 118h26v24h-26z" fill={`url(#${ink})`} />
      {/* sign */}
      <path d="M112 92h276v50H112z" fill={C.yellow} />
      <path d="M112 136h276v6H112z" fill="#d9bd16" />
      <text x="250" y="129" textAnchor="middle" className="spe-sign" fill={C.red}>
        TOKYO MART
      </text>
      {/* glass front */}
      <path d="M44 160h404v108H44z" fill={C.ink} />
      <path d="M50 166h92v96H50zM148 166h92v96h-92zM322 166h120v96H322z" fill="#2f5273" />
      <path d="M50 166h40l-40 60zM148 166h40l-40 60zM322 166h46l-46 66z" fill={C.logo} opacity=".5" />
      <path d="M50 236h92v5H50zM148 236h92v5h-92zM322 236h120v5H322z" fill={C.cream} />
      <g transform="translate(54 191) scale(.54)">
        <GoodsMark id="noodles" />
      </g>
      <g transform="translate(152 191) scale(.54)">
        <GoodsMark id="soy" />
      </g>
      <g transform="translate(328 191) scale(.54)">
        <GoodsMark id="rice" />
      </g>
      <g transform="translate(386 191) scale(.54)">
        <GoodsMark id="drinks" />
      </g>
      <path d="M248 160h66v120h-66z" fill={C.ink} />
      <path d="M253 166h26v108h-26zM283 166h26v108h-26z" fill={C.pale} />
      <path d="M276 214v18M286 214v18" stroke={C.ink} strokeWidth="4" strokeLinecap="round" />
      {/* columns */}
      <path d="M20 84h22v196H20zM240 142h12v138h-12zM450 118h26v162h-26z" fill={wall} />
      <path d="M20 232h22v48H20zM240 232h12v48h-12zM450 232h26v48h-26z" fill={C.plum} />
      <path d="M20 270h450v10H20z" fill={C.cream} />
    </svg>
  );
}
