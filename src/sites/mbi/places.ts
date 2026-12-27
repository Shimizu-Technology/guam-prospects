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
  /** A "no" is in the same sentence, so it could be the office they don't want. Then `office` is `either`: they pick. */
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

/** Any "no" at all. Wider than the kit's, because here a wrong yes sends the message to the wrong office. */
const NO = /\b(?:no|not|dont|don['’]?t|do not|never|nor|neither|without|instead|rather than|except|excluding|avoid|skip|other than|anywhere but|anyone but|away from|stop|cancel|wrong|mistake|isn['’]?t|aren['’]?t|won['’]?t|can['’]?t|cannot|shouldn['’]?t|doesn['’]?t|didn['’]?t|wasn['’]?t|outside(?: of)?|beyond|used to|closed|moved from|left)\b/i;

/** Where they say it's for. Undefined when they name no place. */
export function placeIn(text: string): Place | undefined {
  const place = whereIn(text);
  if (!place) return undefined;
  const beside = text.split(/(?<=[.!?])\s+|\n+/).filter((sentence) => whereIn(sentence));
  const no = beside.some((sentence) => NO.test(sentence) || saysNo(sentence));
  return { ...place, name: written(place.name), ...(no && { office: "either" as const, no }) };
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
