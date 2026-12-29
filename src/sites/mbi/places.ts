import { saysNo } from "../../kit/diet.ts";
import { fold } from "../../kit/search.ts";
import type { Island } from "./island";

/** Villages and islands a buyer names, and the office that looks after each. Public place names, both spellings. */
const NAMES: Record<Island, string[]> = {
  guam: (
    "guam,guahan,hagatna,agana,hagatna heights,agana heights,tamuning,tumon,dededo,yigo,mangilao,barrigada,mongmong,toto,maite,sinajana,asan,maina,piti,agat,hagat,santa rita,sumai,umatac,humatak,merizo,malesso," +
    "inarajan,inalahan,talofofo,talofofo bay,yona,chalan pago,ordot,harmon,andersen"
  ).split(","),
  cnmi: (
    "saipan,tinian,rota,luta,cnmi,nmi,commonwealth,northern marianas,northern mariana islands,garapan,susupe,chalan kanoa,chalan kiya,chalan lau lau,chalan laulau,san antonio,san jose,san roque,san vicente,capitol hill,capital hill," +
    "tanapag,dandan,koblerville,kagman,as lito,as matuis,as perdido,navy hill,gualo rai,oleai,marpi,lower base,obyan,songsong,sinapalo"
  ).split(","),
};
/** Sold to, but neither office is the plain answer. */
const ELSEWHERE = "palau,koror,chuuk,weno,pohnpei,kolonia,kosrae,yap,majuro,kwajalein,ebeye,marshall islands,marshalls,micronesia,fsm".split(",");
/** Every word of every place above. */
export const PLACE_WORDS = new Set([...NAMES.guam, ...NAMES.cnmi, ...ELSEWHERE].flatMap((name) => name.split(" ")));
const ZIP: [RegExp, Island][] = [
  [/\b969[123]\d\b/, "guam"],
  [/\b9695[012]\b/, "cnmi"],
];

const PLACE = new RegExp(
  String.raw`(?<![\p{L}\p{N}])(?:(?:to|for|in|on|at|from|near)\s+)?(?:${[...NAMES.guam, ...NAMES.cnmi, ...ELSEWHERE].sort((a, b) => b.length - a.length).map((name) => name.replace(/a/g, "[aåá]").replace(/n/g, "[nñ]")).join("|")})(?:['’]s)?(?![\p{L}\p{N}])|\b969(?:[123]\d|5[012])\b`,
  "giu",
);

export interface Place {
  /** The office for what they named. `either`: they named both, or somewhere else. */
  office: Island | "either";
  /** The name, written the way a sign would. */
  name: string;
  /** They said no to the place, so it could be the office they don't want. Then `office` is `either`: they pick. */
  no?: boolean;
}

/** Matches in the folded text and hands back the words as typed, which line up one for one. */
function named(text: string, names: string[]): string | undefined {
  const typed = text.match(/[\p{L}\p{N}'’‘`.]+/gu) ?? [];
  const words = typed.map((word) => fold(word.replace(/['’]s$/i, "")));
  for (const [at] of words.entries()) {
    for (const size of [3, 2, 1]) {
      const run = words.slice(at, at + size).join(" ");
      if (at + size <= words.length && names.includes(run)) return typed.slice(at, at + size).join(" ").replace(/(?:['’]s)?[.’']*$/i, "");
    }
  }
  return undefined;
}

/** "rota" is Rota, "cnmi" is CNMI. */
const written = (name: string) =>
  name
    .split(" ")
    .map((word, i) => (/^(?:cnmi|nmi|fsm)$/i.test(word) ? word.toUpperCase() : i > 0 && /^(?:and|of|the)$/i.test(word) ? word.toLowerCase() : word.replace(/^\p{L}/u, (first) => first.toUpperCase())))
    .join(" ");

/** A verb that turns the place down wherever it stands beside it: "we don't deliver to Dededo", "our Agat store never got it". */
const TURNED =
  /\b(?:dont|don['’]?t|(?:do|does|did|is|are|was|were|will|can|could|should|would|has|have) not|never|nor|neither|instead|rather than|other than|anywhere but|anyone but|away from|stop|cancel|wrong|mistake|isn['’]?t|aren['’]?t|won['’]?t|can['’]?t|cannot|shouldn['’]?t|wouldn['’]?t|couldn['’]?t|doesn['’]?t|didn['’]?t|wasn['’]?t|weren['’]?t|hasn['’]?t|haven['’]?t|outside|beyond|used to|any ?more|closed|moved|left|skip|avoid)\b/i;
/** These don't turn anything down. */
const CALM = /\b(?:do not|don['’]?t|dont|never) (?:forget|worry|hesitate|mind)\b|\bwhat['’]?s left\b/gi;
/** A "no" on the next thing it names: the place, or butter. */
const NEXT = /\b(?:no|not|without|except(?: for)?|excluding|minus|skip|avoid)\b/gi;
/** Said between a "no" and a place, or after the "no" by itself: "no longer in Saipan", "not for our Tumon kitchen". Any other word is what the "no" is about. */
const ABOUT_PLACE =
  /^(?:in|on|at|to|for|from|near|of|via|by|the|a|an|our|my|your|this|that|it|is|us|we|any|all|and|or|longer|more|anymore|now|yet|needed|need|required|please|pls|thanks|thank|you|ok|sorry|based|located|open|office|offices|store|shop|branch|location|address|warehouse|island|side|number|one|ones|deliver(?:y|ies|ed)?|ship(?:ped|ping|ment|ments)?|pick ?up|service|sales|\p{L}+ing)$/iu;

/** True when a "no" in the message is about the place. "Deliver to Tumon, no salted butter" is about the butter. */
function turnsDown(text: string): boolean {
  const sentences = text.split(/(?<=[.!?])\s+|\n+/);
  return sentences.some((sentence, n) => {
    if (!whereIn(sentence)) return false;
    // "Guam? No."
    const said = [sentence, /^\s*(?:no|nope|not)\b[^\p{L}]*$/iu.test(sentences[n + 1] ?? "") ? "no" : ""].join(" ").replace(CALM, " ");
    // What each "no" is about, up to the place or the end of its own part. Those about goods are done with here.
    let about = false;
    const rest = said.replace(new RegExp(String.raw`(${NEXT.source})((?:(?!${NEXT.source})[^,;:.!?()\n])*)`, "gi"), (...[all, , after, at]: [string, string, string, number, ...unknown[]]) => {
      const place = whereIn(after) ? after.search(PLACE) : -1;
      const between = (place < 0 ? after : after.slice(0, place)).match(/[\p{L}\p{N}]+/gu) ?? [];
      if (/\b(?:do|does|did|is|are|was|were|will|can|could|should|would|has|have)\s+$/i.test(said.slice(0, at))) return all;
      if (between.every((word) => ABOUT_PLACE.test(word))) about = true;
      return place < 0 ? " , " : ` , ${after.slice(place)}`;
    });
    return about || rest.split(/[,;:()]|\bbut\b(?<!(?:anywhere|anyone) but)/i).some((part) => whereIn(part) && (TURNED.test(part) || saysNo(part)));
  });
}

const AT = String.raw`(?:(?:we|i)(?:\s+(?:are|am|r)|\s?['’]?(?:re|m))|(?:it|this)(?:['’]s|\s+is)|(?:please\s+|pls\s+)?(?:deliver|ship|send)(?:\s+it)?)\s`;
const NOT_THERE = new RegExp(String.raw`^\W*(?<out>not\s+(?:(?:in|on|to|for|from)\s+)?[\p{L}ñå' ]+?)[\s,;.–-]+(?:but\s+)?(?<on>${AT}.*)$`, "isu");
const HERE_NOT_THERE = new RegExp(String.raw`^\W*(?<on>${AT}[^,;.]+?)[\s,;.–-]+(?:and\s+)?(?<out>not\s+(?:(?:in|on|to|for|from)\s+)?[\p{L}ñå' ]+)\W*$`, "isu");

/** Where they say it's for. Undefined when they name no place. */
export function placeIn(text: string): Place | undefined {
  const place = whereIn(text);
  if (!place) return undefined;
  // "Not Saipan, we're on Guam", "deliver to Guam, not Saipan": one they turn down, one they're in.
  const { out = "", on = "" } = (NOT_THERE.exec(text) ?? HERE_NOT_THERE.exec(text))?.groups ?? {};
  const [here, there] = [whereIn(on), whereIn(out)];
  if (place.office === "either" && here && there && here.office !== "either" && there.office !== "either" && here.office !== there.office && !turnsDown(on)) return { ...here, name: written(here.name) };
  const no = turnsDown(text);
  return { ...place, name: written(place.name), ...(no && { office: "either" as const, no }) };
}

/** The office their own details point to, for a question that names no place: a village in the business's name, a 671 or 670 number. */
export function placeOf(business: string, reply: string): Place | undefined {
  const at = whereIn(business);
  const code = /(?<![\d])(?:\+?1[\s.-]*)?\(?(67[01])\)?[\s.-]*\d{3}[\s.-]*\d{4}(?!\d)/.exec(reply)?.[1];
  const number: Place | undefined = code ? { office: code === "671" ? "guam" : "cnmi", name: `a ${code} number` } : undefined;
  if (at && number && at.office !== number.office) return { office: "either", name: `${written(at.name)} and ${number.name}` };
  return at ? { ...at, name: written(at.name) } : number;
}
function whereIn(typed: string): Place | undefined {
  // "Guam-style corned beef" is a dish.
  const text = typed.replace(/[\p{L}ñå]+[-‐ ]style\b/giu, " ");
  const zip = (island: Island) => ZIP.find(([pattern, id]) => id === island && pattern.test(text))?.[0].exec(text)?.[0];
  const other = named(text, ELSEWHERE);
  const guam = named(text, NAMES.guam) ?? zip("guam");
  const cnmi = named(text, NAMES.cnmi) ?? zip("cnmi");
  if (guam && cnmi) return { office: "either", name: `${written(guam)} and ${written(cnmi)}` };
  // "From Guam to Palau", "Palau store, via Saipan": which office is theirs to say.
  if (other && (guam || cnmi)) return { office: "either", name: other };
  if (guam) return { office: "guam", name: guam };
  if (cnmi) return { office: "cnmi", name: cnmi };
  return other ? { office: "either", name: other } : undefined;
}

/** The same text without the places, for finding the product. Only for looking: nothing here is shown or sent. */
export function withoutPlaces(text: string): string {
  return text.replace(PLACE, " ");
}
