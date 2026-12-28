/**
 * "Seafood from Asia", "US beef", "local bananas": where a food comes from. No line on the list prints that, so a food asked for by place
 * is never shown as a match. The page says what the company publishes about its main lines instead.
 */

const LANDS =
  "asia|japan|(?:south )?korea|china|taiwan|thailand|vietnam|indonesia|india|malaysia|singapore|hong kong|(?:the )?philippines|(?:the )?p\\.?i\\.?(?= )|australia|new zealand|canada|mexico|chile|peru|ecuador|brazil|europe|norway|spain|italy|france|hawaii|california|florida|washington|texas|(?:the )?(?:usa|u\\.s\\.a\\.?|u\\.s\\.?|united states|states|mainland)|america|overseas|abroad|off[- ]island|guam|saipan";
const FROM_A_LAND =
  "asian|japanese|korean|chinese|taiwanese|thai|vietnamese|indonesian|indian|filipino|philippine|pinoy|australian|aussie|canadian|chilean|european|norwegian|american|imported|import|domestic|foreign|stateside|local|locally[- ](?:grown|raised|made|caught)|(?:usa?|u\\.s\\.a?\\.?|guam|america|japan|korea|china|asia)[- ](?:grown|raised|made|caught|produced|sourced|farmed)";
/** Dishes, and foods that only share a word with a place. "Korean pears" and "Chinese cabbage" are asked for by place, and no record prints one. */
const KIND_OF =
  /\b(?:chinese food|american (?:cheese|chop suey)|japanese (?:curry|food)|korean (?:bbq|food)|filipino food|hawaiian (?:rolls?|bread|punch|pizza)|thai (?:basil|chil\w+|tea|food)|asian (?:salads?|food)|american food)\b/i;
const PLACE = "restaurant|resto|school|church|club|store|market|mart|bakery|grill|place|bbq|cafe|party|class|embassy|consulate|society|association|community|village|kitchen|hotel|bar|deli|guests?|visitors?|tourists?|customers?|friends?|family|wedding|fiesta|night|day|new year|style|bank|legion|airlines?|memorial|holiday";
const PEOPLE = /\b(?:guests?|visitors?|tourists?|customers?|friends?|family|relatives|groups?|teams?|crew|people|students?|soldiers?|sailors?|troops|players?|flights?|we|i|chef|who|vendor|supplier|company|cousins?)\b/i;

const BY_KIND = new RegExp(`(?<![\\p{L}\\d'’-])(?:${FROM_A_LAND}|${LANDS})(?=[ -]+(?!(?:${PLACE})\\b)\\p{L})`, "giu");
const BY_LAND = new RegExp(`(?<![\\p{L}])(?:(?:come|comes|coming|made|grown|raised|caught|packed|produced|product|farmed|processed|sourced|shipped)s? (?:in|of|from)|(?:is|are) from|from|out of) (?:the )?(?:${LANDS})(?![\\p{L}])`, "giu");
const AT_THE_END = new RegExp(`[\\s(,-]+(?:the )?(?:${LANDS}|imported|domestic|local|american|asian)(?: only)?\\)?\\s*[?!.]*\\s*$`, "iu");
/** "Send us beef" isn't about the United States. */
const US = /(?<=(?:^|[\n,;(\d]|\b(?:need|want|any|have|got|carry|sell|some|the|more|for|of|and|or|about|your|only|fresh|frozen)) *)us(?= (?:beef|chicken|pork|meats?|seafood|fish|produce|fruits?|grown|made|raised|farmed)\b)|(?<=\b(?:from|in) (?:the )?)(?<!\b(?:no|nope|pass|yes|order|request|hello|hi|love) from )us(?=\s*(?:$|[?!.,;\n]|please|pls))|(?<=\b(?:beef|chicken|pork|seafood|meat|fish|goods) )US(?=\s*(?:$|[?.,]))/gi;

/** "US bananas", in capitals and ahead of the food. "US Grade A" is a grade. */
const US_FIRST = /(?<!\b(?:send|give|get|bring|sell|ship|for|let|with|call|tell|contact|help|to|at|from|of|and|drop|show|save|deliver|supply|text|email|reach|join|than)\s+(?:to )?)\bUS(?=\s+(?!(?:grade|choice|prime|select|fancy|guys|folks|all|two|too|both|here|at|in|on|a|an|the|some|any|your|and|or|for|to|if|when|is|are|[Ff]\p{L}{1,2}d\p{L}{0,2})\b)\p{L}{3})|^\s*us(?=\s+(?!(?:guys|folks|all|two|too|both|here|some|any|your|and|the|[Ff]\p{L}{1,3}d\p{L}{0,2})\b)\p{L}{3})/gu;

/** "Where is your seafood from?" "What country is the beef from?" */
const WHERE_FROM = /\b(?:where|what country|which country)\b(?!.*\b(?:get|buy|order|pick ?up|find)\b).{0,40}\b(?:from|come|comes|sourced|grown|raised|made|caught)\b|\bcountry of origin\b|\borigin of\b/i;

export type Line = "seafood" | "canned" | "meat" | "all" | "any";

export interface Placed {
  /** The parts of the order that name a place, in the buyer's words. */
  foods: string[];
  /** What's left of the order. */
  rest: string;
  /** Which of the company's published lines it's about. */
  line: Line;
}

const ASIA = "asian?|japan(?:ese)?|(?:south )?korean?|chin(?:a|ese)|taiwan(?:ese)?|thai(?:land)?|vietnam(?:ese)?|indonesian?|indian?|malaysia|singapore|hong kong|(?:the )?philippines?|filipino|pinoy|p\\.?i\\.?|imported|import|overseas|off[- ]island|abroad|foreign";
const STATESIDE = "(?:the )?(?:usa?|u\\.s\\.a?\\.?|united states|states|mainland)|american?|stateside|domestic|california|florida|washington|texas|hawaii|imported|import|off[- ]island";
/** What the company publishes only answers for the places it names. "US fish sticks" against "seafood from Asia" is one to confirm. */
const FITS: Record<Line, RegExp> = Object.fromEntries(Object.entries({ seafood: ASIA, meat: STATESIDE, canned: `${ASIA}|${STATESIDE}`, all: `${ASIA}|${STATESIDE}`, any: ".*" }).map(([line, lands]) => [line, new RegExp(`^(?:${lands})(?:[- ](?:grown|raised|made|caught|produced|sourced|farmed))?$`, "i")])) as Record<Line, RegExp>;
const EVERY_LAND = new RegExp(`(?<![\\p{L}])(?:${FROM_A_LAND}|${LANDS})(?![\\p{L}])`, "giu");
const lineOf = (text: string, group: boolean): Line => {
  const line = mainLine(text, group);
  return [...text.matchAll(EVERY_LAND)].every(([land]) => FITS[line].test(land.trim())) ? line : "any";
};
const mainLine = (text: string, group: boolean): Line => {
  const about: Line[] = (
  [
    /\b(?:sea ?food|fish\w*|tuna|shrimps?|prawns?|salmon|mahi|squid|crabs?|lobsters?|tilapia|ahi|mackerel|shellfish|clams?|oysters?|mussels?|scallops?|octopus)\b/i.test(text) && "seafood",
    /\b(?:canned|cans?|tinned)\b/i.test(text) && "canned",
    /\b(?:beef|steaks?|chicken|pork|meats?)\b/i.test(text) && "meat",
  ] as (Line | false)[]).filter((line) => line !== false);
  return about.length === 1 ? about[0]! : about.length > 1 ? "all" : group ? "all" : "any";
};

/** What was asked for by where it's from, or null when nothing was. `isFood` says whether a piece names a food at all. */
export function byPlace(typed: string, isFood: (text: string) => boolean): Placed | null {
  if (WHERE_FROM.test(typed) && (isFood(typed) || /\b(?:foods?|meats?|sea ?food|produce|goods)\b/i.test(typed))) return { foods: [typed.trim()], rest: "", line: lineOf(typed, !isFood(typed)) };
  const shouted = typed === typed.toUpperCase();
  const pork = /\bpork( ?(?:and|&|n|'n'?) ?)beans?\b/i.exec(typed)?.[1];
  // "Pork and beans" is one food, whatever comes before it.
  const text = (shouted ? typed : typed.replace(US_FIRST, "USA")).replace(US, "USA").replace(/\bpork ?(?:and|&|n|'n'?) ?(?=beans?\b)/gi, (all) => `${all.slice(0, 4)}_`);
  const asSaid = (words: string) => words.replace(/(?<=pork)_/gi, pork ?? " ");
  const pieces = text.split(/(\s*(?:[,;\n+]|[.!?](?=\s|$)|\s&\s|\b(?:and|or|plus)\b)\s*)/i);
  const goods = (piece: string) => /\b(?:goods?|foods?|items?|products?|stuff|things?|anything|something|what|meats?|sea ?food|produce)\b/i.test(piece);
  const named = pieces.map((piece, i): "land" | "kind" | "also" | null => {
    if (i % 2 === 1) return null;
    const land = [...piece.matchAll(BY_LAND)].find((at) => !PEOPLE.test(piece.slice(0, at.index).split(/\s+/).slice(-5).join(" ")));
    if (land) return "land";
    const kind = [...piece.matchAll(BY_KIND)].some((at) => {
      const after = piece.slice(at.index + at[0].length).trim().split(/\s+/).slice(0, 3).join(" ");
      return isFood(after) || /^(?:grown |raised |made |canned |frozen |fresh )*(?:goods?|items?|products?|stuff|foods?)\b/i.test(after);
    });
    if (kind && !KIND_OF.test(piece)) return "kind";
    const end = AT_THE_END.exec(piece);
    return end && end.index > 0 && (isFood(piece.slice(0, end.index)) || goods(piece)) && !/\b(?:in|on|to|at|around|near|for|from|on the|'?re|are|is|open)\s*$/i.test(piece.slice(0, end.index)) && !/^\W*guam\b|\bguam\W*$/i.test(end[0]) ? "land" : null;
  });
  if (!named.some(Boolean)) return null;
  const amount = (piece = "") => /^\W*\d/.test(piece);
  // "Beef, chicken and pork from the US" is all three. "US beef, chicken and pork" is too. An amount starts a new line of the order.
  for (let i = 0; i < pieces.length; i += 2) {
    if (named[i] === "land") for (let at = i; at > 1 && !amount(pieces[at]) && !/[.;\n!?]/.test(pieces[at - 1]!) && !(amount(pieces[at - 2]) && /,/.test(pieces[at - 1]!)); at -= 2) named[at - 2] ??= "also";
    if (named[i] === "kind") for (let at = i + 2; at < pieces.length && !/[.;\n!?]/.test(pieces[at - 1]!) && /^\W*(?:beef|chicken|pork|turkey|fish|seafood|meats?|poultry)\W*(?:please|pls)?\W*$/i.test(pieces[at]!); at += 2) named[at] ??= "also";
  }
  const own = pieces.filter((piece, i) => named[i] && (named[i] !== "also" || isFood(piece)));
  const rest = pieces.map((piece, i) => (i % 2 === 1 ? piece : named[i] ? "" : piece)).join("");
  const about = own.join(" ");
  if (!own.some((piece) => isFood(piece) || goods(piece))) return null;
  return { foods: own.map((piece) => asSaid(piece).trim().replace(/^(?:\W|\d+ ?(?:cs|cases?|bags?|lbs?)\b)+/i, "")).filter(Boolean), rest: asSaid(rest), line: lineOf(about, goods(about) && !isFood(about.replace(/\b(?:goods?|foods?|items?|products?|stuff|meats?|sea ?food)\b/gi, " "))) };
}

/** A place in front of a food that has a kind of its own: "asian pears". */
export const namesPlace = (typed: string) => KIND_OF.test(typed);
