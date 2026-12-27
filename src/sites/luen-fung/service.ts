import { ADDRESS, EMAIL, EMAILS, HOURS, type Day } from "./facts";
import { plainText } from "./read";
import { CANT_TELL } from "./says";
import { ELSEWHERE_NAMED, ON_GUAM, PLACED_IN } from "./words";

const DELIVERS = "Our drivers deliver to restaurants and hotels all over Guam.";
const NO_TIMES = "Delivery times aren’t listed here.";
const NOT_HARMON = "Harmon’s own hours, address and phone aren’t listed here.";
const OPEN = `General hours: ${HOURS.map((h) => `${h.days}, ${h.time.replace(/^C/, "c")}`).join(". ")}.`;
const OFFICE = `Main office, Tamuning: ${ADDRESS.join(", ")}. Walk-ins are welcome.`;
const REACH = `Main office, Tamuning: 646-7072 · ${EMAIL}`;

const DELIVERY = /\b(?:deliver(?:y|ies|ed|ing|s)?|drivers?|drop(?:ping|ped)?[- ]?offs?(?= (?:in|at|to|on|for (?:me|us|free)|days?|times?|service)\b)|shipping|shipped|ship(?! biscuits?\b))\b/;
const HOURS_ASKED = /\b(?:open(?! (?:a|an|our|my)\b)|(?<!\b(?:just|we|i|newly|recently) )opened(?! (?:a|an|our|my)\b)|opens|(?<!\b(?:we|i|we're|we are|i'm|i am|were|im) (?:just |now |newly )?)opening(?! (?:a|an|our|my|up|soon|next|this|in)\b)|close|closed|closes|closing|hours|holidays?)\b/;
const WHERE =
  /\b(?:walk[- ]?ins?|pick(?:ed|ing)?[- ]?ups?|(?:i|we|people|customers|someone) (?:just )?come (?:in|by|over)|^come in$|visit|located|locations?|address|directions? to|warehouses?|distribution cent(?:er|re)|office|parking|where (?:in \w+ )?(?:are|r) (?:you|u|ya)|sell to (?:just |only )?(?:the )?(?:general )?(?:public|anyone|anybody|individuals?|regular (?:people|customers|folks)|walk[- ]?ins|people|families|households|consumers|customers|everyone)|open to (?:the )?public|where is your)\b/;
/** What's left of an hours question once "open" is out of it. */
const WHEN = /\b(?:(?:what|which) (?:times?|days?)|times?|days?|when|how late|how early|until|till|til|today|tonight|tomorrow|now|still|right now|on (?:the )?weekends?|weekends?|weekdays?|(?:on )?(?:sun|mon|tues|wednes|thurs|fri|satur)days?|(?:in )?the (?:morning|evening|afternoon)|for lunch)\b/g;
const CONTACT = /\b(?:e-?mails?(?: address(?:es)?)?|phone(?: numbers?)?|telephone|contact|call you|reach you|whatsapp)\b/;
/** Questions they publish nothing about. */
const UNPUBLISHED =
  /\b(?:on sale|sales?(?! rep)|specials?|discounts?|deals?|promos?|promotions?|hiring|hire|jobs?|careers?|apply|application|accounts?|credit|(?:take|accept)(?:ing)? (?:cash|checks?|cheques?|cards?|visa|mastercard|amex|venmo|paypal|zelle|apple pay|debit)|(?:by|with|in) (?:(?:a|my|our) )?(?:cards?|checks?|cash)|net (?:\d{2}|terms|days)|payment terms|minimums?|cut[- ]?offs?|payments?|pay|paying|invoices?|refunds?|returns?|exchange|samples?|catalog(?:ue)?s?|managers?|wholesale (?:price|account)s?|membership|(?:single|individual) (?:cans?|pieces?|items?|units?|packs?|bottles?)(?= or\b)|(?:only |just )?by the case$|(?:split|break(?: open)?) (?:a |the )?cases?(?! of\b)|(?<!\b(?:no|not|without|non|except|but) )retail(?! (?:pack|size|box|bag)\w*)|cater(?:ing)?|repairs?)\b/;
const ASKED = [DELIVERY, HOURS_ASKED, WHERE, CONTACT, UNPUBLISHED];

/** The desks with an address of their own, by the words a buyer has for them. */
const DESKS: [asked: RegExp, label: (typeof EMAILS)[number]["label"]][] = [
  [/\bproduce\b/, "Produce"],
  [/\b(?:accounting|accountant)\b/, "Accounting"],
  [/\b(?:retail sales|sales|retail)\b/, "Retail sales"],
];

/** A place that's only where they are, or where they think we sell: "from the Tumon hotel", "opening a cafe in Yigo", "do you sell ice in Harmon". */
const SITED = /\b(?:from|open(?:ed|ing)?|located|based|this is|here)\b|\b(?:do|does|did|can|are|is|got|have)\b.*\b(?:sell|have|carry|stock|selling|buy|find)\b/;
/** When they come, how much it takes, and how often: none of it is published. */
const TIMES = /\b(?:hours|times?|when|how (?:soon|fast|long|early|late))\b/;
const TERMS = /\b(?:minimums?|cut[- ]?offs?|schedules?|days?|how often|routes?|fees?|charges?|same[- ]day|next[- ]day|weekends?|saturdays?|sundays?|holidays?)\b/;
/** They say restaurants and hotels. Anywhere else is a question. */
const TO_WHERE =
  /\b(?:(?:my|our|a|the|to|for) )(?:[a-z]+ )?(?:stores?|super ?markets?|markets?|mini ?marts?|groceries|grocery|shops?|schools?|church(?:es)?|baker(?:y|ies)|offices?|warehouses?|houses?|homes?|apartments?|condos?|food trucks?|gas stations?)\b|\bhome deliver\w*|\bresidential\b|\boff[- ]island\b|\bother islands?\b/;

export interface Service {
  /** What's published, a sentence for each question. Empty when only a place was named. */
  facts: string[];
  /** The desk it goes to, where they publish one. */
  to?: string;
  /** The day they'd come by, where they named one. */
  day?: Day;
  /** What was typed without the words that made it a question for the company, and without the place. */
  rest: string;
}
const WEEK = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
/** The day they'd come, and the time. */
function dayIn(text: string): Day | undefined {
  const named = text.match(/\b(?:(today|now|tonight|this (?:morning|afternoon|evening)|same day)|(tomorrow|tmrw|tmr)|(sun|mon|tue|wed|thu|fri|sat)(?:s|nes|rs|ur)?(?:days?)?)\b/);
  const time = text.match(/\b(1[0-2]|[1-9])(?::([0-5]\d))? ?(a\.?m|p\.?m)\b/);
  const at = time ? (Number(time[1]) % 12) * 60 + Number(time[2] ?? 0) + (time[3]?.startsWith("p") ? 720 : 0) : undefined;
  if (!named) return undefined;
  const on = named[1] ? "today" : named[2] ? "tomorrow" : WEEK.indexOf(named[3] ?? "");
  return { on, ...(at === undefined ? {} : { at }) };
}

/** Whether it asks the company something, or names a place, and what's published about that. */
export function serviceIn(typed: string): Service | null {
  const text = plainText(typed);
  const asked = ASKED.filter((is) => is.test(text));
  const here = ON_GUAM.test(text);
  const elsewhere = ELSEWHERE_NAMED.test(text);
  if (asked.length === 0 && !here && !elsewhere) return null;

  const has = (is: RegExp) => asked.includes(is);
  const mail = /\be-?mails?\b/.test(text);
  const desk = mail ? DESKS.find(([is]) => is.test(text))?.[1] : undefined;
  let rest = text.replace(/\bfree(?= deliver| shipping| sample)/g, " ");
  if (desk) for (const [is] of DESKS) rest = rest.replace(new RegExp(is.source, "g"), " ");
  for (const is of asked) rest = rest.replace(new RegExp(`(?:any |the )?${is.source}(?: (?:on|of|for|at|to)\\b)?`, "g"), " ");
  if (asked.includes(HOURS_ASKED)) rest = rest.replace(WHEN, " ");
  if (asked.includes(DELIVERY)) rest = rest.replace(new RegExp(TO_WHERE.source, "g"), " ").replace(new RegExp(TERMS.source, "g"), " ");
  // "Deliver to Dededo restaurant", "for our hotel in Tumon".
  if (asked.includes(DELIVERY) || here) rest = rest.replace(PLACED_IN, " ").replace(/\b(?:(?:to|at|for) )?(?:(?:my|our|the|a) )?(?:restaurants?|hotels?|cafes?)\b/g, " ");
  rest = rest.replace(PLACED_IN, " ").replace(asked.length + (here ? 1 : 0) > 0 ? /\b(?:on |by |for )?(?:mon|tues?|wed|thurs?|fri|sat|sun)\b(?=[\s.!?]*$)/ : /$^/, " ").replace(/\s+/g, " ").trim();

  const toDesk = EMAILS.find((e) => e.label === desk);
  if (toDesk) return { facts: [`${toDesk.label}: ${toDesk.address}`], to: toDesk.address, rest };

  const deliver = has(DELIVERY);
  if (elsewhere) return { facts: [CANT_TELL, ...(deliver ? [DELIVERS] : [])], rest };
  const facts: string[] = [];
  if (deliver) {
    if (has(HOURS_ASKED) || TIMES.test(text)) facts.push(NO_TIMES);
    else if (TERMS.test(text) || TO_WHERE.test(text)) facts.push(CANT_TELL);
    facts.push(DELIVERS);
    if (has(HOURS_ASKED) && !/\bholidays?\b/.test(text)) facts.push(OPEN);
    if (has(CONTACT)) facts.push(REACH);
    return { facts, rest };
  }
  // By itself, it's their distribution center they mean.
  if (/\bharmon\b/.test(text) && (/^\W*(?:(?:the|in|at|your) )*harmon(?: guam)?(?: (?:branch|store|center|location|site))?\W*$/.test(text) || has(HOURS_ASKED) || has(WHERE) || has(CONTACT))) facts.push(NOT_HARMON);
  if (has(HOURS_ASKED)) {
    // Their holiday hours aren't published.
    if (/\bholidays?\b|thanksgiving|christmas|new year|easter|labor day|memorial day|liberation day|fourth of july/.test(text)) facts.push(CANT_TELL);
    facts.push(OPEN);
  }
  if (has(WHERE)) facts.push(OFFICE);
  if (has(CONTACT)) facts.push(REACH);
  if (facts.length === 0) facts.push(asked.length > 0 ? CANT_TELL : SITED.test(text) || (/\bguam\b/.test(text) && !ON_GUAM.test(text.replace(/\bguam\b/g, " "))) ? "" : DELIVERS);
  // Their holiday hours aren't published, so a day that may be one isn't answered.
  const day = (has(HOURS_ASKED) || has(WHERE)) && !facts.includes(CANT_TELL) && !facts.includes(NOT_HARMON) ? dayIn(text) : undefined;
  return { facts: facts.filter(Boolean), rest, ...(day ? { day } : {}) };
}
