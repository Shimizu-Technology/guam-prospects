export const limit = 100;
export const delivery = "Do you deliver to us?";
export const itemHint = "Enter an item or a question in words.";
export const replyHint = "Enter a phone number with area code or a valid email address.";

export function hasWords(text: string) {
  return /\p{L}/u.test(text) && !/^(nope|n\/a|null|undefined)$/i.test(text.trim());
}

export function validReply(value: string) {
  const text = value.trim();
  if (
    /^[^\s@.]+(?:\.[^\s@.]+)*@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.[a-z]{2,}$/i.test(
      text,
    )
  )
    return true;
  if (!/^\+?[\d(). -]+$/.test(text)) return false;
  const digits = text.replace(/\D/g, "");
  if (/^(\d)\1+$/.test(digits)) return false;
  if (text.startsWith("+") && !digits.startsWith("1")) return /^[2-9]\d{7,14}$/.test(digits);
  return /^1?[2-9]\d{2}[2-9]\d{6}$/.test(digits);
}

export function problem(value: string) {
  if (!hasWords(value)) return itemHint;
  if (value.trim().length > limit) return "Shorten this to 100 characters.";
  return "";
}

// Keep requests in the speaker's own words, even without a question mark.
// Unit counts and product codes are item descriptions, not commands.
const openings =
  /^(?:who|what|when|where|why|how|which|whose|can|could|do|does|did|will|would|should|may|is|are|was|were|have|has|any|i|we|you|my|our|your|it|they|there)\b/i;
const requests =
  /^(?:please|hello|hi|håfa|looking|need|want|seeking|send|tell|give|help|quote|cancel|change|stop|return|replace|check|call|contact|email|deliver|pick up|order|price|prices|cost|hours|open|closed|delivery|jobs?|hiring|repair|complaint|refund|missing|wrong|damaged|late|thanks|thank you|status|checking|inquiring|interested|request|find|lost|confirm|ship|buy|sell|reorder|bring|trying|still|pickup|pick-up)\b/i;
const clauses =
  /\b(?:is|are|was|were|has|have|had|need|want|arrived|received|came|delivered|broke|didn['’]t|doesn['’]t|never|hasn['’]t|available|in stock|on hand|for sale|by (?:tomorrow|next|monday|tuesday|wednesday|thursday|friday|saturday|sunday))\b/i;

function sentence(text: string) {
  return /[?!]|[.。]$/u.test(text) || openings.test(text) || requests.test(text) || clauses.test(text);
}

export function question(value: string, amount = "", when = "") {
  if (problem(value)) return "";
  const text = value.trim();
  const howMuch = amount.trim();
  const date = when.trim();
  const byCase = /\bcases?$/i.test(howMuch) && !/\bcase(s)?\b/i.test(text);
  const ask = sentence(text) ? text : `Do you sell ${text}${byCase ? " by the case" : ""}?`;
  if (!howMuch && !date) return ask;
  const day =
    /^(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day\b|\d{1,4}[-/]\d|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* \d)/i.test(
      date,
    )
      ? "on " + date
      : date;
  const need = [howMuch || "this", day].filter(Boolean).join(" ");
  return ask + (/[.?!]$/.test(ask) ? " " : "\n") + "We need " + need + (/[.?!]$/.test(need) ? "" : ".");
}
