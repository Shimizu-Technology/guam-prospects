import { ADDRESS, EMAIL, HOURS } from "./facts";
import { CANT_TELL } from "./says";

const DELIVERS = "Our drivers deliver to restaurants and hotels all over Guam.";

/** Questions for the company, and what it publishes about each. An empty answer means it publishes nothing. */
const SERVICE: [asked: RegExp, says: string][] = [
  [/\b(?:deliver(?:y|ies|ed|ing|s)?|drivers?|shipping|shipped|ship(?! biscuits?\b))\b/, DELIVERS],
  [/\b(?:open|opened|opens|opening|close|closed|closes|closing|hours|holidays?)\b/, `${HOURS.map((h) => `${h.days}: ${h.time.replace(/^C/, "c")}`).join(". ")}.`],
  [
    /\b(?:walk[- ]?ins?|pick(?:ed|ing)?[- ]?ups?|(?:i|we|people|customers|someone) (?:just )?come (?:in|by|over)|^come in$|visit|located|locations?|address|directions? to|warehouses?|office|parking|where (?:in \w+ )?(?:are|r) (?:you|u|ya)|sell to (?:the )?(?:public|anyone|individuals?)|open to (?:the )?public|where is your)\b/,
    `Walk-ins are welcome at our main office: ${ADDRESS.join(", ")}.`,
  ],
  [/\b(?:e-?mail|phone|telephone|contact|call you|reach you|whatsapp)\b/, `646-7072 · ${EMAIL}`],
  [
    /\b(?:on sale|sales?(?! rep)|specials?|discounts?|deals?|promos?|promotions?|hiring|hire|jobs?|careers?|apply|application|accounts?|credit|minimums?|payments?|pay|paying|invoices?|refunds?|returns?|exchange|samples?|catalog(?:ue)?s?|managers?|wholesale (?:price|account)s?|membership|retail|cater(?:ing)?|repairs?)\b/,
    "",
  ],
];

/** Anywhere but Guam. What's published about the main office doesn't answer for there. */
const ELSEWHERE =
  /\b(?:saipan|garapan|susupe|chalan kanoa|tinian|rota|cnmi|marianas|palau|chuuk|pohnpei|kosrae|yap|majuro|marshalls?|micronesia|fsm|off[- ]island|other islands?|(?:to|in) (?:hawaii|japan|korea|china|the (?:philippines|states|mainland)|manila)|(?:my|our|a) (?:house|home|apartment|condo)|home deliver\w*|residential)\b/;

export interface Service {
  /** What's published, a sentence for each question. */
  facts: string[];
  /** What was typed without the words that made it a question for the company. */
  rest: string;
}
export function serviceIn(typed: string): Service | null {
  const text = typed.toLowerCase().replace(/[’‘`]/g, "'");
  const asked = SERVICE.filter(([is]) => is.test(text));
  if (asked.length === 0) return null;
  const rest = asked.reduce((t, [is]) => t.replace(new RegExp(`(?:any |the )?${is.source}(?: (?:on|of|for|at|to)\\b)?`, "g"), " "), text.replace(/\bfree(?= deliver| shipping| sample)/g, " "));
  const facts = asked.map(([, says]) => says).filter(Boolean);
  return { facts: ELSEWHERE.test(text) ? [CANT_TELL, ...facts.filter((f) => f === DELIVERS)] : facts, rest: rest.replace(/\s+/g, " ").trim() };
}
