import { refusals, ruledOut } from "../../kit/guard.ts";
import { sizesIn } from "./words.ts";

/**
 * A few everyday messages, told the short way: "last guy sent gum, we need Kit Kat" is "Kit Kat, no gum". It's used only when the
 * search can't read a message itself, and only if the kit reads the same no. What's left is searched like any order, so a
 * second no in it still counts. What they typed is never changed.
 */
const X = String.raw`(?:the |our |that |all the )?(?<x>[a-z][a-z&-]*(?: [a-z&-]+){0,3}?)`;
const WISH = String.raw`(?:(?:so|but|and) )?(?:(?:we|i) )?(?:(?:really |just |only )?(?:need|want|wanted|send|get)(?: us| me)?(?: just| only)?|only|just)(?: the| some)?`;
const LATER = String.raw`(?:, ?|; ?|\. ?| (?=(?:so|but) ))${WISH} (?<y>.+?)`;
const FORMS = [
  `(?:we|i) (?:ordered|got|bought) ${X} by (?:mistake|accident)${LATER}`,
  `(?:(?:the|my|our) )?(?:last|other) guy (?:already )?(?:sent|sends|brings|brought)(?: us| me)? ${X}${LATER}(?:,? not (?:that|those))?`,
  `(?:(?:we are|were|im|i am) )?(?:all )?out of (?:space|room) for ${X}${LATER}`,
  // Nothing says where a list ends before "we still got tons", so the order has no commas in it.
  `(?:${WISH} (?<y>[^,;.]+?)|(?<z>[^,;.]+?) (?:please|pls)), ?${X} (?:we|i) still (?:got|have) (?:tons|plenty|lots|enough)`,
  String.raw`(?:${WISH} )?(?<y>[^,;.()]+?) \(x ${X}\)`,
  `${WISH} (?<y>[^,;.]+?), ?not ${X} ones(?:, ?(?:those|they) (?:are|were) too (?:big|small))?`,
  `(?<y>[^,;.]+?)(?: please| pls)?,? (?:but )?(?:we|i) (?:do not|dont|really dont) (?:want|need|like) (?:any |all |the )*(?<x>[a-z][a-z&-]*(?: [a-z&-]+){0,3}?)`,
  `(?:please )?sub (?!out )(?<y>[^,;.]+?) for ${X}`,
].map((form) => new RegExp(`^${form}(?: (?:please|pls|thanks))?[ .!]*$`));
/** Anything here may carry the no, or the wish, on to the other thing. */
const TIES = /\b(?:also|as well|same|either|neither|both|too(?! (?:big|small)\b)|if|unless|again|back|instead|or)\b/;

export interface Retold {
  text: string;
  /** Only what they want. */
  want: string;
  /** Part of the message can't be checked against what the rows print. */
  part?: boolean;
  /** The unit of a size they turned down. */
  size?: string;
}
export function retold(text: string): Retold | undefined {
  const said = text.toLowerCase().replace(/['’]/g, "").replace(/\s+/g, " ").trim();
  if (said.length > 160 || TIES.test(said)) return undefined;
  const kept = /^(?:please )?(?:do not|dont) cancel (?:the|my|our) ([^,;.!?]+?)(?: please)?[ .!]*$/.exec(said)?.[1];
  if (kept) return { text: kept, want: kept };
  const pack = /^([^,;.!?]+), ?no (?:fewer|less) than [a-z0-9]+ (?:per|to a|in a) pack[ .!]*$/.exec(said)?.[1];
  if (pack) return { text: pack, want: pack, part: true };
  const sized = new RegExp(String.raw`^([^;.!?]+?),? ?(?:but )?(?:no|not)(?: the| any)? (?<size>\d+(?:\.\d+)? ?[a-z]+?)s?(?: please)?[ .!]*$`).exec(said);
  const [size] = sizesIn(sized?.groups?.size ?? "");
  if (sized?.[1] && size && ruledOut(text, sized.groups?.size ?? "")) return { text: sized[1], want: sized[1], size: size.replace(/[\d.]+/, "") };
  for (const form of FORMS) {
    const { x, y, z } = form.exec(said)?.groups ?? {};
    const want = y ?? z;
    if (!x || !want) continue;
    const agrees = said.includes("sub ") || (ruledOut(text, x) && !ruledOut(text, want));
    const mixed = [...refusals(x).wanted].some((word) => refusals(want).wanted.has(word));
    return agrees && !mixed && !/\band\b/.test(x) ? { text: `${want}, no ${x}`, want } : undefined;
  }
  return undefined;
}
/** Water with no flavor is plain water. The kit reads this one as a no to water. */
export const plainWater = (text: string) => /^\s*no flavou?r water[\s.!]*$/i.test(text);
