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
  /** The name as they typed it. */
  name: string;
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

/** Where they say it's for. Undefined when they name no place. */
export function placeIn(text: string): Place | undefined {
  const zip = (island: Island) => ZIP.find(([pattern, id]) => id === island && pattern.test(text))?.[0].exec(text)?.[0];
  const guam = named(text, NAMES.guam) ?? zip("guam");
  const cnmi = named(text, NAMES.cnmi) ?? zip("cnmi");
  if (guam && cnmi) return { office: "either", name: `${guam} and ${cnmi}` };
  if (guam) return { office: "guam", name: guam };
  if (cnmi) return { office: "cnmi", name: cnmi };
  const other = named(text, ELSEWHERE);
  return other ? { office: "either", name: other } : undefined;
}

/** The same text without the places, for finding the product. Only for looking: nothing here is shown or sent. */
export function withoutPlaces(text: string): string {
  return text.replace(PLACE, " ");
}
