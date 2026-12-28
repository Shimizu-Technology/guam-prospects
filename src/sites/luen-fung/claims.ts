import { dietRequest } from "../../kit/diet";
import { plainText, single } from "./read";
import { withoutParts } from "./trade";

/**
 * What a line, or a buyer, says a thing is or goes without: gluten free, no salt added, kosher.
 *
 * The same reader takes both, and a line only answers when it prints the very claim that was asked for.
 * So "no salt" isn't "no salt added", and "less sodium" isn't "low sodium". Foods to leave out, allergies
 * and diets are read by the kit first; no line can answer those unless it prints the claim.
 */
const NUTRIENT = "sodium|salt|sugar|fat|carb|carbohydrate|calorie|cholesterol|caffeine";
const CLAIM_WORDS =
  /\b(?:kosher|halal|vegetarian|vegan|organic|decaf|keto|diabetic|plant[- ]based|grass[- ]fed|cage[- ]free|free[- ]range|wild[- ]caught|antibiotic|hormone|non[- ]?gmo|gmo)\b/g;
/** "No rush" and "no more" say nothing about the food. Nor does "free delivery". */
const NOT_A_CLAIM = /^(?:more|rush|problem|worr\w+|thank\w*|left|longer|one|idea|charge|deliver\w*|shipping|sample|get|got|for|offer|have|is|it|are|the|you|ask|call|with|sure|yet|today|tomorrow|just|only|than|food|of|in|to|a|an|do|does)$/;

const flat = (text: string) => ` ${plainText(text).replace(/\bgf\b/g, "gluten free").replace(/\bw\/o(?:ut)?\b/g, "without").replace(/'/g, "").replace(/[^a-z0-9#]+/g, " ").replace(/\bglut+[ae]n+\b/g, "gluten").trim()} `;

interface Claims {
  claims: Set<string>;
  /** The text without them. */
  rest: string;
}
export function claimsIn(text: string): Claims {
  const claims = new Set<string>();
  let rest = flat(text);
  const take = (find: RegExp, name: (...m: string[]) => string) => {
    rest = rest.replace(find, (...m: string[]) => {
      const claim = name(...m);
      if (!claim) return m[0] ?? "";
      claims.add(claim);
      return " ";
    });
  };
  const none = (x = "") => (NOT_A_CLAIM.test(x) || /^\d/.test(x) ? "" : `no ${single(x)}`);
  take(/\b(?:no|without) (?:added|any added) ([a-z]+)\b|\b(?:no|without) ([a-z]+) added\b/g, (_, a, b) => `no added ${single((a ?? b) as string)}`);
  take(new RegExp(`\\b(low|lower|less|lesser|reduced|light|lite|high) (${NUTRIENT})s?\\b`, "g"), (_, how = "", what = "") => `${how.replace(/^lower$/, "low").replace(/^lesser$/, "less")} ${what}`);
  take(CLAIM_WORDS, (word) => (word ?? "").replace(/-/g, " "));
  // "Free of nuts", then "nut free" and "nutfree", then "no nuts".
  take(/\bfree (?:of|from) ([a-z]+)\b/g, (_, x) => none(x));
  take(/\b([a-z]{2,}) free\b(?! (?:delivery|deliver|shipping|sample|samples|range)\b)/g, (_, x) => none(x));
  take(/\b(gluten|sugar|salt|fat|dairy|nut|peanut|egg|soy|msg)(?:free|less)\b/g, (_, x) => none(x));
  take(/\b(?:no|not|non|without|zero|minus|except|avoid) (?:any |the |a )?([a-z]+)\b/g, (_, x) => none(x));
  return { claims, rest: rest.replace(/\s+/g, " ").trim() };
}

const printed = new Map<string, Set<string>>();
/** The claims printed in a line's name. */
export function claimsOn(description: string): Set<string> {
  let known = printed.get(description);
  if (!known) printed.set(description, (known = claimsIn(description).claims));
  return known;
}

/** Whether a line prints it. Several lines say LESS SODIUM and none say LOW SODIUM, so one brings up the other, name and all. */
function prints(description: string, claim: string): boolean {
  const on = claimsOn(description);
  return on.has(claim) || (/^(?:low|reduced) sodium$/.test(claim) && on.has("less sodium")) || (claim === "no salt" && /\bUNSALTED\b/.test(description));
}
/** Every claim that's printed somewhere on the list. */
let anywhere: Set<string> | null = null;
const ABOUT_FOOD = new RegExp(`^no (?:added )?(?:${NUTRIENT}|msg|gluten|preservative|additive|gmo|hormone|antibiotic)$`);

export interface Need {
  /** Whether a line prints everything asked for, or either one where the buyer said "or". */
  met: (description: string) => boolean;
  /** What's left to look for. */
  rest: string;
  /** Foods they don't want, which no line shown can be. */
  avoid: string[];
  /** It's about what someone can or can't eat, so it covers everything they asked for. */
  diet: boolean;
}
/** What was asked for beyond the thing itself, or null when nothing was. */
export function needIn(typed: string, every: string[], names: string[], isFood: (word: string) => boolean): Need | null {
  // SWEET & LOW is a brand, whatever follows it.
  const brand = names.map((n) => n.toLowerCase()).find((n) => typed.toLowerCase().startsWith(`${n} `));
  const text = withoutParts(brand ? typed.toLowerCase().slice(brand.length + 1) : typed.toLowerCase());
  const { claims, rest } = claimsIn(text);
  const asked = dietRequest(text, { names, isFood });
  if (claims.size > 0) anywhere ??= new Set(every.flatMap((d) => [...claimsOn(d)]));
  // "No substitutions" and "not seasoned" say nothing about what someone can eat.
  const real = [...claims].filter((c) => !c.startsWith("no ") || ABOUT_FOOD.test(c) || anywhere?.has(c));
  if (real.length === 0 && !asked) return null;
  // An allergy, or a food to leave out that isn't worded as a claim. No line can answer that.
  const more = real.length === 0 || dietRequest(rest, { names, isFood }) !== null;
  const either = /\bor\b/.test(text);
  return {
    avoid: asked?.kind === "avoid" ? asked.foods : [],
    diet: asked !== null,
    met: (d) => !more && real[either ? "some" : "every"]((c) => prints(d, c)),
    rest: either ? rest.replace(/\bor\b/g, " ").replace(/\s+/g, " ").trim() : rest.replace(/^and\b|\band$/g, "").trim(),
  };
}
