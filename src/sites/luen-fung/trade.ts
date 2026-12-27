import { COOKED_MARK, HOT_MARK } from "./means";
/**
 * Trade phrases and printed codes, each made into one word, so "head on" can't match a line that
 * says "head off, shell on". The digit keeps them from ever being taken for a misspelling.
 */
const PHRASES: [typed: RegExp, word: string][] = [
  [/\bhoso\b/g, "1headon 1shellon"],
  [/\bhlso\b/g, "1headoff 1shellon"],
  [/\bhead[- ]?on\b|\bh[-/]on\b/g, "1headon"],
  [/\bhead[- ]?(?:off|less)\b/g, "1headoff"],
  [/\bh\/l\b/g, "1hl"],
  [/\bh\/o\b/g, "1ho"],
  [/\bs\/o\b/g, "1so"],
  [/\bshell[- ]?on\b/g, "1shellon"],
  [/\bs[-/]on\b/g, "1son"],
  [/\bshell[- ]?(?:off|less)\b/g, "1shelloff"],
  [/\btail[- ]?on\b|\bt[-/]on\b/g, "1tailon"],
  [/\btail[- ]?(?:off|less)\b|\bt[-/]off\b/g, "1tailoff"],
  [/\bpeeled (?:and|&|n) deveined\b|\bp ?[&/] ?d\b|\bpnd\b/g, "1peeled"],
  [/\b(?:skin|rind)[- ]?on\b|\bskn?[-/]on\b/g, "1skinon"],
  [/\bskin[- ]?(?:off|less)\b|\bskls\b/g, "1skinoff"],
  [/\bhalf (?:and|&|n) half\b/g, "1halfhalf"],
  [/\bb ?\/ ?t\b|\bbt\b(?! )|\bbt(?= (?:shrimp|prawn|\d))|\bblack tigers?\b|\btigers?(?= (?:shrimp|prawn))/g, "1tiger"],
  [/\bbone[- ]?in\b|\bb\/in?\b/g, "1bonein"],
  [/\bbone[- ]?(?:less|out|off)\b|\bbnls\b/g, "1boneless"],
];

const PARTS = /\b(?:without|no|w\/o|minus) (?:the |any |its )?(heads?|shell?s?|tails?|skins?|rinds?|bones?)\b(?:\s*(?:and|or|&|,)\s*(?:no |without )?(heads?|shells?|tails?|skins?|rinds?|bones?)\b)?/g;
/** "No head on" is head off. */
const PART_ON = /\b(?:without|no|not|w\/o|minus|except|but) (?:the |any )?(head|shell|tail|skin|bone)[- ]?(on|off|in|less)\b/g;
/** "Without shells" is shell off, the way the list marks it. */
export const withoutParts = (query: string) =>
  query.replace(PART_ON, (_, part: string, how: string) => (part === "bone" ? (how === "in" ? "boneless" : "bone in") : `${part} ${how === "on" ? "off" : "on"}`)).replace(PARTS, (_, a: string, b?: string) => [a, b].filter((x): x is string => !!x).map((x) => `${x.replace(/s$/, "").replace(/^shel$/, "shell").replace("rind", "skin")} off`).join(" "));

const OPPOSITES: [asked: RegExp, isnt: string][] = [
  [/\b1headoff\b/, "1headon"],
  // Nobody can say what H/O stands for, so it goes when head-on does.
  [/\b1headoff\b/, "1ho"],
  [/\b1headon\b/, "1headoff"],
  [/\b1shelloff\b|\b1peeled\b|\bpeeled\b/, "1shellon"],
  [/\b1shellon\b|\bunpeeled\b/, "1peeled"],
  [/\b1tailoff\b/, "1tailon"],
  [/\b1tailon\b/, "1tailoff"],
  [/\b1skinoff\b/, "1skinon"],
  [/\b1skinon\b/, "1skinoff"],
  [/\b1boneless\b/, "1bonein"],
  [/\b1bonein\b/, "1boneless"],
  [/\braw\b(?! sugar)/, "1cooked"],
  [/\bcooked\b/, "1raw"],
  [/(?<!hot ?(?:\/|or|and|&) ?)\bmild\b(?! ?(?:\/|or|and|&) ?hot)/, "1hot"],
  [/\b(?:spicy|hot (?=sausage|link|wing|frank))/, "1mild"],
  [/\bunsalted\b/, "1salted"],
  [/\bsalted\b/, "1unsalted"],
  [/\bunsweetened\b/, "1sweetened"],
  [/\bsweetened\b/, "1unsweetened"],
];
/** "Not raw" and "not too spicy" don't ask for either. */
const DENIED = /\b(?:no|not|non|without|never|nothing|isn'?t|less)[ -](?:(?:too|so|very|any|the|all|that) )*[a-z]+(?: (?:or|nor|and) (?=raw|cooked|mild|hot|spicy|salted)[a-z]+)?/g;
/** The marks a line can't have if it's what was asked for: "head off, no shell" is never shell on. */
export function opposites(query: string): string[] {
  const asked = asTyped(query);
  const wanted = asked.replace(DENIED, " ");
  const isnt = OPPOSITES.filter(([is]) => is.test(is.source.includes("1") ? asked : wanted)).map(([, mark]) => mark);
  // "Is it skin on or skinless" asks for both.
  // Neither does "raw or cooked".
  if (isnt.includes("1raw") && isnt.includes("1cooked")) return isnt.filter((mark) => mark !== "1raw" && mark !== "1cooked" && !asked.includes(mark));
  return isnt.filter((mark) => !asked.includes(mark));
}

/** What was typed, with every trade phrase as its one word. */
export function asTyped(query: string): string {
  let q = withoutParts(query.toLowerCase());
  for (const [typed, word] of PHRASES) q = q.replace(typed, word);
  return q;
}

/** The same words for a line, from the marks printed on it. */
export function tradeMarks(d: string): string {
  const shrimp = /^SHRIMP/.test(d);
  const marks: [boolean, string][] = [
    [shrimp && /H[-/]ON\b/.test(d), "1headon"],
    // Peeled and deveined shrimp has its head off too, though the line doesn't say so.
    [shrimp && /H\/L\b|\bP[&/]D\b/.test(d), "1headoff"],
    [/^SHRIMP.*\bB\/T\b/.test(d), "1tiger"],
    [/\bH\/L\b/.test(d), "1hl"],
    [/\bH\/O\b/.test(d), "1ho"],
    [/\bS\/O\b/.test(d), "1so"],
    [/[-/ ]S[-/]ON\b/.test(d), "1son"],
    [(shrimp && /[-/ ]S[-/]ON\b/.test(d)) || /^(OYSTER|MUSSEL|CLAM|SCALLOP)\b.*\bSHELL\b/.test(d), "1shellon"],
    // Peeled shrimp has its shell off.
    [shrimp && /\bP[&/]D\b/.test(d), "1peeled 1shelloff"],
    [/HALF & HALF/.test(d), "1halfhalf"],
    [/\bT-ON\b/.test(d), "1tailon"],
    [/\bT-OFF\b/.test(d), "1tailoff"],
    [/\bSKI?N?-ON\b|\bRIND-ON\b|\bSKIN ON\b|^PORK.*\bSKINS\b/.test(d) || /^FISH.* S-ON\b/.test(d), "1skinon"],
    [/\bSKLS\b|\bSKIN ?LESS\b|\bSKI?N[- ]OFF\b|\bBL\/SL\b/.test(d), "1skinoff"],
    [/\bRAW\b|UNCOOKED/.test(d), "1raw"],
    [COOKED_MARK.test(d) && !/\bRAW\b/.test(d), "1cooked"],
    [HOT_MARK.test(d) && !/\bMILD\b(?!\/HOT)/.test(d), "1hot"],
    [/\bMILD\b(?!\/HOT)/.test(d), "1mild"],
    [/(?<!UN)SALTED/.test(d), "1salted"],
    [/UNSALTED/.test(d), "1unsalted"],
    [/(?<!UN)SWEETEN/.test(d), "1sweetened"],
    [/UNSWEETEN/.test(d), "1unsweetened"],
    [/\bB(?:\/|-)IN?\b|\bBONE[- ]IN\b/.test(d), "1bonein"],
    [/\bBNLS\b|\bBONELESS\b|\bBL\/SL\b/.test(d), "1boneless"],
  ];
  return marks
    .filter(([is]) => is)
    .map(([, word]) => word)
    .join(" ");
}
