import { useId, useSyncExternalStore } from "react";
import { CREAM, ESPRESSO } from "../data";
import { letters } from "../print";
import { Can, front, lane, Ribs, slice, type Solid } from "./solid";

interface Fit {
  rows: string[];
  size: number;
}

const pen = document.createElement("canvas").getContext("2d");
let widths = new Map<string, number>();

/** How wide a line prints at a type size of 1. */
function widthOf(text: string): number {
  const known = widths.get(text);
  if (known !== undefined) return known;
  let width = letters(text).length * 0.62;
  if (pen) {
    pen.font = "800 100px Solway, Georgia, serif";
    // Matches the tightening on .tbs-letter.
    width = pen.measureText(text).width / 100;
  }
  // Emoji come from another font, which a canvas can measure narrower than the page draws.
  width = Math.max(width, letters(text).reduce((sum, one) => sum + (/\p{Extended_Pictographic}/u.test(one) ? 1.5 : 0), 0));
  widths.set(text, width);
  return width;
}

/** Lines are measured again once the real lettering has loaded. */
let loads = 0;
const onLoad = (change: () => void) => {
  const again = () => {
    widths = new Map();
    loads += 1;
    change();
  };
  document.fonts.addEventListener("loadingdone", again);
  return () => document.fonts.removeEventListener("loadingdone", again);
};

/** A word cut into even pieces of at most `most` letters, hyphenated where that reads as one word. */
function chop(word: string, most: number): string[] {
  const all = letters(word);
  const each = Math.ceil(all.length / Math.ceil(all.length / most));
  const pieces: string[] = [];
  for (let i = 0; i < all.length; i += each) {
    const joined = /[\p{Script=Latin}\p{N}]/u.test(all[i + each - 1] ?? "") && /[\p{Script=Latin}\p{N}]/u.test(all[i + each] ?? "");
    pieces.push(all.slice(i, i + each).join("") + (joined ? "-" : ""));
  }
  return pieces;
}

/** A piece that stays on one line, and whether a space comes before it. */
interface Piece {
  text: string;
  spaced: boolean;
}
/** Japanese, Chinese and emoji have no spaces, so a line can end after almost any character. */
const FREE = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー々〆\p{Extended_Pictographic}]/u;
const CAFE = /(スペシャルティ|コーヒー|カフェ|エスプレッソ|ロースターズ|ロースタリー|ロースター|ベーカリー|キッチン|ショップ|スタンド)/u;
const HAN = /^\p{Script=Han}/u;
const KATAKANA = /^[\p{Script=Katakana}ー]/u;
/** Never first on a line: long marks, small kana, closing marks. */
const HANGS = /^[ー々ぁぃぅぇぉっゃゅょゎァィゥェォッャュョヮヵヶ、。，．・：；？！」』）】〕〉》’”)\]!?.,:;]/u;
/** Never last on a line. */
const OPENS = /[「『（【〔〈《‘“([]$/u;

/** Where each Japanese or Chinese word starts, counted in letters. Without a word list to go by, any letter can start one. */
function starts(word: string, cut: Cut): Set<number> | undefined {
  if (cut === "anywhere" || !FREE.test(word) || typeof Intl.Segmenter !== "function") return undefined;
  const at = new Set<number>();
  let count = 0;
  const segments = Array.from(new Intl.Segmenter("ja", { granularity: "word" }).segment(word), ({ segment }) => segment);
  // The word list runs café words together: ティコーヒー.
  for (const segment of cut === "words" && CAFE.test(word) ? word.split(CAFE).filter(Boolean) : segments) {
    const before = letters(word)[count - 1] ?? "";
    // A run of katakana is one word, whatever the word list makes of it: タムニング. And 店 stays with 専門.
    const joined = (cut === "never" && KATAKANA.test(before) && KATAKANA.test(segment)) || (letters(segment).length === 1 && HAN.test(segment) && HAN.test(before));
    if (!joined) at.add(count);
    count += letters(segment).length;
  }
  return at;
}

/** Whether a run of katakana too long to print large can break: スペシャルティ / コーヒー, or as a last resort anywhere. */
type Cut = "never" | "words" | "anywhere";

function pieces(words: string[], cut: Cut = "never"): Piece[] {
  const out: Piece[] = [];
  for (const word of words) {
    const whole = starts(word, cut);
    letters(word).forEach((one, i) => {
      const last = out.at(-1);
      const before = letters(last?.text ?? "").at(-1) ?? "";
      if (i === 0) out.push({ text: one, spaced: true });
      else if (last && ((whole && !whole.has(i)) || HANGS.test(one) || OPENS.test(last.text) || !(FREE.test(one) || FREE.test(before)))) last.text += one;
      else out.push({ text: one, spaced: false });
    });
  }
  return out;
}

/** Break a café's name into the lines that let it print largest. A word is only cut when it would be too small to read whole. */
function fit(name: string, width: number, max: number, tall: number): Fit {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const whole = lay(pieces(words), width, max, tall);
  if (whole.size >= max * 0.3) return whole;
  const between = lay(pieces(words, "words"), width, max, tall);
  if (between.size >= max * 0.3 && between.size > whole.size) return between;
  return [14, 12, 10, 9, 8, 7, 6, 5]
    .map((most) => lay(pieces(words.flatMap((word) => (FREE.test(word) ? [word] : chop(word, most)))), width, max, tall))
    .concat(lay(pieces(words, "anywhere"), width, max, tall))
    .reduce((best, next) => (next.size > best.size ? next : best), whole);
}

function lay(list: Piece[], width: number, max: number, tall: number): Fit {
  const line = (from: number, to: number) => list.slice(from, to).map(({ text, spaced }, i) => (spaced && i > 0 ? ` ${text}` : text)).join("");
  let best: Fit = { rows: [line(0, list.length)], size: 0 };
  // Up to ten Japanese characters read best on one line or two.
  const most = list.some(({ spaced }, i) => i > 0 && !spaced) && letters(line(0, list.length)).length <= 10 ? 2 : Infinity;
  for (const limit of new Set(list.flatMap((_, i) => list.slice(i).map((__, j) => widthOf(line(i, i + j + 1)))))) {
    const rows: string[] = [];
    let from = 0;
    for (let to = 1; to <= list.length; to += 1) {
      if (to === list.length || widthOf(line(from, to + 1)) > limit) {
        rows.push(line(from, to));
        from = to;
      }
    }
    if (rows.length > most) continue;
    const size = Math.min(max, width / Math.max(...rows.map(widthOf)), tall / rows.length);
    // A name with no spaces reads best on few lines, so another line has to earn its place.
    const worth = list.some(({ spaced }, i) => i > 0 && !spaced) && rows.length > best.rows.length ? 1.2 : 1;
    if (size > best.size * worth) best = { rows, size };
  }
  return best;
}

/** Lettering that follows a curved surface and always fits it. */
function Printed({ name, cx, cy, width, bend, max, tall = max * 2.5, fill }: { name: string; cx: number; cy: number; width: number; bend: number; max: number; tall?: number; fill: string }) {
  const id = useId().replace(/[^a-z0-9]/gi, "");
  useSyncExternalStore(onLoad, () => loads);
  const { rows, size } = fit(name, width, max, tall);
  const lead = size * 1.02;
  const start = cy - ((rows.length - 1) * lead) / 2 + size * 0.32;
  return (
    <g className="tbs-letter" fill={fill} fontSize={size} textAnchor="middle">
      {rows.map((row, i) => {
        const y = start + i * lead;
        const arc = `${id}-${i}`;
        const reach = width * 0.75;
        return (
          <g key={arc}>
            <path id={arc} d={`M${cx - reach} ${y - bend}Q${cx} ${y + bend} ${cx + reach} ${y - bend}`} fill="none" />
            <text>
              <textPath href={`#${arc}`} startOffset="50%">
                {row}
              </textPath>
            </text>
          </g>
        );
      })}
    </g>
  );
}

interface Named {
  name: string;
}

/** Where it touches the table. */
const Ground = ({ cx, cy, rx, ry }: { cx: number; cy: number; rx: number; ry: number }) => (
  <g fill="#1b0b04">
    <ellipse cx={cx} cy={cy} rx={rx} ry={ry} opacity={0.16} />
    <ellipse cx={cx} cy={cy - ry * 0.15} rx={rx * 0.9} ry={ry * 0.62} opacity={0.24} />
  </g>
);

/** The near edge of a round thing at one height. */
const edge = (s: Solid) => `M${s.cx - s.a} ${s.y0}A${s.a} ${s.a * (s.tilt ?? 0.16)} 0 0 0 ${s.cx + s.a} ${s.y0}`;

const TILT = 0.14;
const STEEL = "#C9C5BA";
const PAPER = "#F1E8CF";
const KRAFT = "#BC8D47";

/** Insulated tumbler: painted steel between a bare collar and foot, under a clear lid with a slide. */
function Tumbler({ name }: Named) {
  const body: Solid = { cx: 612, y0: 152, a: 104, y1: 512, b: 75, tilt: TILT };
  const collar: Solid = { cx: 612, y0: 128, a: 107, y1: 152, b: 105, tilt: TILT };
  const foot: Solid = { cx: 612, y0: 512, a: 73, y1: 538, b: 70, tilt: TILT };
  const lid: Solid = { cx: 612, y0: 94, a: 110, y1: 129, b: 110, tilt: TILT };
  return (
    <g>
      <Ground cx={622} cy={545} rx={96} ry={14} />
      <Can {...foot} fill={STEEL} shade={1.3} />
      <path d={front(slice(foot, 512, 517))} fill="#1b0b04" opacity={0.3} />
      <Can {...body} fill="#A3173A">
        <path d={front(slice(body, 152, 168))} fill="#1b0b04" opacity={0.22} />
        <path d={front(slice(body, 486, 512))} fill="#1b0b04" opacity={0.16} />
      </Can>
      <path d={edge(slice(body, 486, 512))} fill="none" stroke="#fff" strokeWidth={2} opacity={0.3} />
      <Can {...collar} fill={STEEL} top="#8E8A80" shade={1.2} />
      <path d={edge(slice(collar, 145, 152))} fill="none" stroke="#1b0b04" strokeWidth={2} opacity={0.3} />
      {/* What's inside, seen through the lid */}
      <ellipse cx={612} cy={126} rx={96} ry={12.5} fill="#4A2412" />
      <path d="M530 122A96 12.5 0 0 1 650 114.6" fill="none" stroke="#C48640" strokeWidth={4} strokeLinecap="round" opacity={0.85} />
      <path d={front(lid)} fill="#fff" opacity={0.4} />
      <ellipse cx={612} cy={94} rx={110} ry={110 * TILT} fill="#fff" opacity={0.42} />
      <ellipse cx={612} cy={94} rx={110} ry={110 * TILT} fill="none" stroke="#fff" strokeWidth={4} opacity={0.95} />
      <ellipse cx={612} cy={96} rx={97} ry={97 * TILT} fill="none" stroke="#fff" strokeWidth={2} opacity={0.7} />
      <path d={lane(lid, -0.86, -0.68)} fill="#fff" opacity={0.75} />
      <path d={lane(lid, -0.6, -0.55)} fill="#fff" opacity={0.6} />
      <path d={lane(lid, 0.78, 0.86)} fill="#fff" opacity={0.6} />
      <path d={lane(lid, 0.92, 1)} fill="#1b0b04" opacity={0.12} />
      <path d={edge({ ...lid, y0: 129 })} fill="none" stroke="#fff" strokeWidth={3} opacity={0.9} />
      {/* Slide */}
      <path d="M562 92Q564 86 572 86H652Q660 86 662 92L664 101Q664 106 656 106H568Q560 106 560 101Z" fill="#1b0b04" opacity={0.3} transform="translate(3 3)" />
      <path d="M562 92Q564 86 572 86H652Q660 86 662 92L664 101Q664 106 656 106H568Q560 106 560 101Z" fill={ESPRESSO} />
      <path d="M564 91Q566 87 573 87H651Q658 87 660 91L661 95H563Z" fill="#6B4028" />
      <path d="M598 78H626Q630 78 630 82V95H594V82Q594 78 598 78Z" fill="#3F2415" />
      <path d="M598 78H626Q630 78 630 82H594Q594 78 598 78Z" fill="#8A5A3C" />
      <path d="M594 82H600V95H594Z" fill="#fff" opacity={0.25} />
      <Printed name={name} cx={612} cy={334} width={144} bend={13} max={52} fill={CREAM} />
    </g>
  );
}

const CUP: Solid = { cx: 310, y0: 124, a: 156, y1: 540, b: 116, tilt: TILT };

/** The paper side of the cup, with the seam where it's glued. */
function Cup({ foot }: { foot?: string }) {
  return (
    <>
      <Ground cx={322} cy={549} rx={142} ry={17} />
      <Can {...CUP} fill={PAPER}>
        {foot && <path d={front(slice(CUP, 496, 540))} fill={foot} />}
        {foot && <path d={front(slice(CUP, 484, 489))} fill={foot} />}
        <path d={front(slice(CUP, 124, 143))} fill="#1b0b04" opacity={0.2} />
        <path d={lane(CUP, 0.565, 0.576)} fill="#1b0b04" opacity={0.24} />
        <path d={lane(CUP, 0.576, 0.592)} fill="#fff" opacity={0.6} />
        <path d={front(slice(CUP, 531, 540))} fill="#1b0b04" opacity={0.2} />
      </Can>
      <path d={edge(slice(CUP, 531, 540))} fill="none" stroke="#fff" strokeWidth={1.8} opacity={0.5} />
    </>
  );
}

/** A sip lid snapped over the cup's rolled rim. */
function CupLid() {
  const rim: Solid = { cx: 310, y0: 117, a: 163, y1: 129, b: 161, tilt: TILT };
  const skirt: Solid = { cx: 310, y0: 90, a: 169, y1: 116, b: 170, tilt: TILT };
  const wall: Solid = { cx: 310, y0: 50, a: 148, y1: 87, b: 159, tilt: TILT };
  return (
    <>
      <Can {...rim} fill="#FFFAEB" shade={1.2} />
      <path d={edge({ ...rim, y0: 129, a: 161 })} fill="none" stroke="#1b0b04" strokeWidth={2} opacity={0.22} />
      <Can {...skirt} fill="#38200F" top="#6B4028" gloss={0.55} shade={1.4} />
      <path d={edge({ ...skirt, y0: 109, a: 170 })} fill="none" stroke="#1b0b04" strokeWidth={3} opacity={0.6} />
      <path d={edge({ ...skirt, y0: 113, a: 170 })} fill="none" stroke="#fff" strokeWidth={2} opacity={0.28} />
      <path d={front({ ...wall, y0: 84, a: 161, y1: 91, b: 163 })} fill="#1b0b04" opacity={0.45} />
      <Can {...wall} fill="#4A2A18" top="#7A4D32" gloss={0.6} shade={1.3} />
      {/* The dished top, the slot you sip from and the hole that lets air in */}
      <ellipse cx={310} cy={52} rx={136} ry={17} fill="#231108" />
      <ellipse cx={310} cy={56.5} rx={130} ry={13.6} fill="#54311D" />
      <path d="M186 54A130 13.6 0 0 1 300 43" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={0.24} />
      <path d="M338 61Q338 55.5 350 55.5H386Q398 55.5 398 60Q398 65.5 386 66H350Q338 66.5 338 61Z" fill="#7A4D32" />
      <path d="M344 61Q344 58 352 58H384Q392 58 392 60.6Q392 63.8 384 64H352Q344 64 344 61Z" fill="#0F0603" />
      <ellipse cx={236} cy={51} rx={5} ry={1.9} fill="#0F0603" />
      <path d="M176 60A148 20.7 0 0 0 292 70.6" fill="none" stroke="#fff" strokeWidth={3.4} strokeLinecap="round" opacity={0.5} />
    </>
  );
}

/** Disposable cup: bare paper, printed straight onto the side. */
function PaperCup({ name }: Named) {
  return (
    <g>
      <Cup foot="#A3173A" />
      <CupLid />
      <Printed name={name} cx={310} cy={330} width={208} bend={15} max={74} fill="#A3173A" />
    </g>
  );
}

const JACKET = slice(CUP, 216, 432, 5);

/** The corrugated sleeve that goes around a paper cup. */
function Sleeve({ name }: Named) {
  return (
    <g>
      <Can {...JACKET} fill={KRAFT} gloss={0.55} shade={1.1}>
        <Ribs of={JACKET} n={31} opacity={0.2} />
        <path d={lane(JACKET, 0.6, 0.612)} fill="#1b0b04" opacity={0.35} />
        <path d={lane(JACKET, 0.612, 0.63)} fill="#fff" opacity={0.3} />
        <path d={front(slice(JACKET, 420, 432))} fill="#1b0b04" opacity={0.16} />
      </Can>
      <path d={edge(JACKET)} fill="none" stroke="#E8C98C" strokeWidth={5} />
      <path d={edge({ ...JACKET, y0: 220 })} fill="none" stroke="#1b0b04" strokeWidth={2} opacity={0.25} />
      <Printed name={name} cx={310} cy={344} width={206} bend={15} max={70} fill={ESPRESSO} />
    </g>
  );
}

/** Java jacket on its own: an open ring, with the cup it fits only sketched in. */
function Jacket({ name }: Named) {
  const inside = slice(CUP, 216, 432, 5);
  return (
    <g>
      <Ground cx={322} cy={549} rx={136} ry={14} />
      <path d={front(CUP)} fill="#fff" opacity={0.34} />
      <ellipse cx={310} cy={CUP.y0} rx={CUP.a} ry={CUP.a * TILT} fill="#fff" opacity={0.3} />
      <g fill="none" stroke={ESPRESSO} strokeWidth={4} strokeDasharray="3 11" strokeLinecap="round" opacity={0.6}>
        <path d={front(CUP)} />
        <path d={`M${CUP.cx - CUP.a} ${CUP.y0}A${CUP.a} ${CUP.a * TILT} 0 0 1 ${CUP.cx + CUP.a} ${CUP.y0}`} />
      </g>
      {/* The far side, seen from inside */}
      <ellipse cx={inside.cx} cy={inside.y0} rx={inside.a} ry={inside.a * TILT} fill="#6B4E1C" />
      <path d={`M${inside.cx - inside.a} ${inside.y0}A${inside.a} ${inside.a * TILT} 0 0 1 ${inside.cx + inside.a} ${inside.y0}`} fill="none" stroke="#E8C98C" strokeWidth={5} />
      <Sleeve name={name} />
    </g>
  );
}

/** A stack of napkins, the top one with its corner turned back. */
function Napkin({ name }: Named) {
  return (
    <g>
      <path d="M6 160H216L226 176Q226 182 218 182H4Q-4 182 -3 176Z" fill="#1b0b04" opacity={0.26} />
      {[18, 14.4, 10.8, 7.2, 3.6].map((y, i) => (
        <g key={y} transform={`translate(${[1.6, -1.4, 1, -0.6, 0.8][i]} ${y})`}>
          <path d="M0 0H210V147Q210 150 207 150H3Q0 150 0 147Z" fill={i % 2 ? "#E3D8BC" : "#F4ECD6"} />
          <path d="M1 149.4H209" stroke="#1b0b04" strokeWidth={1.2} opacity={0.3} />
        </g>
      ))}
      <path d="M0 0H210V108L166 150H0Z" fill="#FFFDF6" />
      <path d="M105 0H210V108L166 150H105Z" fill="#1b0b04" opacity={0.045} />
      <path d="M0 0H10V150H0Z" fill="#1b0b04" opacity={0.05} />
      <path d="M105 0V150" stroke="#1b0b04" strokeWidth={1.6} opacity={0.13} />
      <path d="M107 0V150" stroke="#fff" strokeWidth={1.8} />
      <path d="M0 0H210" stroke="#fff" strokeWidth={2.4} />
      {/* Embossed border */}
      <path d="M9 9H201V104L163 141H9Z" fill="none" stroke="#A3173A" strokeWidth={2.4} strokeDasharray="0.1 6" strokeLinecap="round" opacity={0.6} />
      {/* The sheet below, then the corner */}
      <path d="M210 108V150H166Z" fill="#EDE3C9" />
      <path d="M210 108L166 150L161 118Q160 108 170 106.5Z" fill="#1b0b04" opacity={0.2} transform="translate(-4 3)" />
      <path d="M210 108L166 150C170 138 168 126 165 116Q163 107 172 107.6C186 109 198 110 210 108Z" fill="#E4D8B8" />
      <path d="M165 116Q163 107 172 107.6C186 109 198 110 210 108L204 113.6C192 115 180 113.6 174 113Q169 112.6 170 118C173 128 174 138 172.6 143.8L166 150C170 138 168 126 165 116Z" fill="#fff" opacity={0.75} />
      <Printed name={name} cx={100} cy={64} width={146} bend={0} max={40} tall={76} fill="#A3173A" />
    </g>
  );
}

/** One twisted paper cord. */
const Cord = ({ d, tone }: { d: string; tone: string }) => (
  <g fill="none">
    <path d={d} stroke="#5E4316" strokeWidth={11} />
    <path d={d} stroke={tone} strokeWidth={8.4} />
    <path d={d} stroke="#5E4316" strokeWidth={8.4} strokeDasharray="1.8 6.4" opacity={0.6} />
    <path d={d} stroke="#fff" strokeWidth={2.2} strokeDasharray="4 4.2" strokeDashoffset={3} opacity={0.4} />
  </g>
);

/** Kraft carrier with a gusseted side, open at the top. */
function Bag({ name }: Named) {
  return (
    <g>
      <path d="M22 396L230 398L266 372L284 380Q280 400 246 405H34Q18 404 22 396Z" fill="#1b0b04" opacity={0.26} />
      {/* Looking in: the far wall, and the folds of the sides in shadow */}
      <path d="M20 66L54 42H260L226 66Z" fill="#8F6B2C" />
      <path d="M20 66L54 42L66 66ZM226 66L260 42L204 66Z" fill="#1b0b04" opacity={0.42} />
      <path d="M20 66L30 59H236L226 66Z" fill="#1b0b04" opacity={0.4} />
      <path d="M98 42H206V52H98Z" fill="#C79C55" />
      <Cord d="M108 50C108 -16 196 -16 196 50" tone="#9A7433" />
      <path d="M54 42H260" stroke="#E8C98C" strokeWidth={2.6} />
      <Cord d="M74 76C74 2 168 2 168 76" tone="#C99D55" />
      {/* Side, folded in along its middle */}
      <path d="M226 66L260 42V372L226 398Z" fill="#A67E3E" />
      <path d="M226 66L243 60V346L226 398Z" fill="#1b0b04" opacity={0.36} />
      <path d="M243 60L260 42V372L243 346Z" fill="#1b0b04" opacity={0.14} />
      <path d="M243 346L260 372L226 398Z" fill="#C2974F" />
      <path d="M243 60V346L260 372M243 346L226 398" fill="none" stroke="#1b0b04" strokeWidth={1.8} opacity={0.4} />
      <path d="M260 42V372" stroke="#fff" strokeWidth={1.6} opacity={0.3} />
      {/* Front */}
      <path d="M20 66H226V398H20Z" fill="#CDA768" />
      <path d="M20 66H226V72L221 75L216 72L211 75L206 72L201 75L196 72L191 75L186 72L181 75L176 72L171 75L166 72L161 75L156 72L151 75L146 72L141 75L136 72L131 75L126 72L121 75L116 72L111 75L106 72L101 75L96 72L91 75L86 72L81 75L76 72L71 75L66 72L61 75L56 72L51 75L46 72L41 75L36 72L31 75L26 72L20 75Z" fill="#E3BF80" />
      <path d="M20 66H36V398H20ZM42 66H47V398H42Z" fill="#fff" opacity={0.24} />
      <path d="M190 66H226V398H190Z" fill="#1b0b04" opacity={0.09} />
      <path d="M210 66H226V398H210Z" fill="#1b0b04" opacity={0.12} />
      <path d="M217 66H219.6V398H217Z" fill="#fff" opacity={0.28} />
      <path d="M20 66H226" stroke="#fff" strokeWidth={2.4} opacity={0.65} />
      {/* Where the bottom folds up */}
      <path d="M20 350H226V398H20Z" fill="#1b0b04" opacity={0.1} />
      <path d="M20 350H226M20 398L64 350M226 398L182 350" fill="none" stroke="#1b0b04" strokeWidth={2} opacity={0.26} />
      <path d="M20 352.4H226" stroke="#fff" strokeWidth={2} opacity={0.42} />
      <path d="M20 392H226V398H20Z" fill="#1b0b04" opacity={0.14} />
      <Printed name={name} cx={123} cy={214} width={162} bend={0} max={56} fill={ESPRESSO} />
    </g>
  );
}

/** Paper cup in a java jacket, steel tumbler and napkin, all carrying one name. */
export function PrintedSet({ name }: Named) {
  return (
    <svg viewBox="120 10 860 590" role="img" aria-label={`Drawing of a paper cup in a java jacket, a tumbler and a napkin printed with “${name}”`} className="tbs-printed">
      <Tumbler name={name} />
      <Cup />
      <CupLid />
      <Sleeve name={name} />
      <g transform="translate(748 392) rotate(-6)">
        <Napkin name={name} />
      </g>
    </svg>
  );
}

const ITEMS = {
  cups: { Art: PaperCup, box: "120 26 380 542" },
  tumblers: { Art: Tumbler, box: "422 20 380 542" },
  napkins: { Art: Napkin, box: "-24 -176 258 360" },
  jackets: { Art: Jacket, box: "120 26 380 542" },
  packaging: { Art: Bag, box: "-6 -8 292 415" },
} as const;

export type PrintedItem = keyof typeof ITEMS;

export function PrintedOne({ item, name }: Named & { item: PrintedItem }) {
  const { Art, box } = ITEMS[item];
  return (
    <svg viewBox={box} preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      <Art name={name} />
    </svg>
  );
}
