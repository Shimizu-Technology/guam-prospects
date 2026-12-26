import type { Pad, Product, StripTest } from "./data.ts";
import { SHARED_CODE } from "./data.ts";
import { packOf, QUANTITY, type Found } from "./find.ts";
import { sized } from "./sizes.ts";
import { plain, single } from "./spelling.ts";

/*
 * The message to the office. There are two kinds:
 *
 * - Every word typed is already on the sheet (the product's name, its code, its pack, how many):
 *   one plain question.
 * - Anything is left over: what was typed, letter for letter, is the message. Nothing is rewritten,
 *   and nothing is added to it but the item it was asked beside.
 */

/** One question about one thing, ready to preview. */
export interface AskAbout {
  title: string;
  /** What it's about, line by line, in the message. */
  about: [label: string, value: string][];
  question: string;
  /** Which of several. */
  pick?: { label: string; row: string; options: string[]; chosen?: string };
  /** One line the buyer can fill in. */
  line?: { label: string; row: string; hint?: string; unit?: string; required?: boolean };
}

export const NOT_SURE = "Not sure yet";
const HELP = "Can you help with this?";

/** The only words that can be dropped without losing anything. */
const FILLER = new Set("a an the do does you u have got carry sell any some please pls i we need want can could get buy me us of hi hello".split(" "));

const POLITE = String.raw`(?:(?:hi|hello|hey|hafa adai|good (?:morning|afternoon|evening|day)|please|pls|so|and|also|ok|okay|sir|maam|there)[\s,.!]+)*`;
/** A question or a request already says what it wants. */
const ASKS = new RegExp(
  String.raw`\?|^\s*${POLITE}(?:(?:who|whos|what|whats|when|where|why|how|which|is|are|does|do|did|will|would|should|could|has|have you|anyone|anybody)\b|can (?:i|we|you|u|it|they|this|that|the|someone|anyone|my|our|your)\b|(?:(?:i|we|you guys|my \w+|our \w+)(?: \w+)? )?(?:need|needs|want|wants|wanna|would like|looking)\b|(?:i|we)['’]?(?:d| would) like\b|(?:send|give|get|bring|tell|help|call|email|text|let|quote|deliver|ship|show) (?:me|us|to|it|them|my|our|the|\d)\b)`,
  "i",
);
/** What was typed, as it was typed. A few words that don't ask anything get one fixed line under them. */
export const asTyped = (typed: string) => (ASKS.test(typed) ? typed : `${typed}\n${HELP}`);

const caution = (p: Product): [string, string][] => (p.caution ? [p.caution] : []);
const packLabel = (k: { size: string; code?: string }) => (k.code ? `${k.size} (${k.code})` : k.size);
const PACK = { label: "Which pack?", row: "Pack" };
const SILVER: [string, string] = ["Label says", "Ultra San™ is not for silver or silver plate."];

/** The model or product inside this row that was typed out, longest first: ES-2000HT before ES-2000. */
function named(p: Product, typed: string): string | undefined {
  const names = [...(p.models ?? []), ...(p.names ?? [])].sort((a, b) => b.length - a.length);
  const flat = (text: string) => plain(text).replace(/ /g, "");
  const said = typed.toLowerCase();
  return names.find((name) => new RegExp(String.raw`(?<![a-z\d])${[...flat(name)].join("[^a-z\\d]*")}(?![a-z\d])`).test(said.replace(/[™®]/g, "")));
}

/** Words of what was typed that this sheet doesn't already say. */
function leftOver(typed: string, says: string, { size, code, count }: { size?: boolean; code?: string; count?: string }): string[] {
  let rest = typed;
  if (count) rest = rest.replace(count, " ");
  if (code) rest = rest.replace(new RegExp(`#?${[...code.replace(/\D/g, "")].join("[\\s-]?")}`), " ");
  if (size) rest = sized(rest).rest;
  const words = plain(rest).split(" ").filter((w) => w && !FILLER.has(w));
  const printed = plain(says).split(" ");
  // "es2000" is ES-2000.
  if (words.join("") === plain(says.split("\n")[0]!).replace(/ /g, "")) return [];
  return words.filter((w) => !printed.some((t) => t === w || single(t) === single(w)));
}

function plainQuestion(p: Product, name?: string): string {
  if (name) {
    const model = p.models?.includes(name);
    return p.program ? `Do you run ${name} on Guam, and what does it cost?` : `Is ${model ? "the " : ""}${name} available on Guam, and what does it cost?`;
  }
  if (p.program) return p.program.replace(/\?$/, ", and what does it cost?");
  if (p.models) return `Which ${p.inAsk} do you have on Guam, and what do they cost?`;
  if (p.inAsk) return `What do you have on Guam for ${p.inAsk}, and what does it cost?`;
  return `${p.be ?? "Is"} ${p.name} available on Guam, and what ${p.be?.startsWith("Are") ? "do they" : "does it"} cost?`;
}

export function askAboutProduct(p: Product, typed = "", found: Found | null = null): AskAbout {
  const name = named(p, typed);
  const packs = (p.packs ?? []).map(packLabel);
  const pack = found ? packOf(p, found) : undefined;
  const count = typed.match(QUANTITY)?.length === 1 ? typed.match(QUANTITY)![0].replace(/\s+of$/i, "") : undefined;
  const says = [name ?? p.name, p.name, name && p.names?.includes(name) ? "" : (p.inAsk ?? ""), p.reg ?? ""].join("\n");
  // The code printed for two things isn't beside either pack, so it gets a line of its own.
  const shared = !!pack && !!found?.codes.includes(SHARED_CODE.code) && SHARED_CODE.items.some((i) => i.id === p.id);
  const left = typed ? leftOver(typed, `${says}\n${pack?.size ?? ""}`, { size: !!pack && !!found?.size, code: shared ? SHARED_CODE.code : pack?.code, count }) : [];
  const own = left.length > 0;
  const reg = p.reg && /1677/.test(typed) ? [["EPA Reg. No.", p.reg.replace(/^.*\s/, "")] as [string, string]] : [];

  return {
    title: `Ask about ${name ?? p.inAsk ?? p.name}`,
    about: [
      [p.program ? "Program" : "Product", name && p.names?.includes(name) && !p.name.includes(name) ? `${name} (${p.name})` : p.name],
      ...(name && p.models?.includes(name) ? [["Model", name] as [string, string]] : []),
      ...reg,
      ...(shared && !pack.code ? [["Code", SHARED_CODE.code] as [string, string]] : []),
      ...(count && !own ? [["How many", count] as [string, string]] : []),
      ...(packs.length === 1 && (!found?.size || pack) ? [["Pack", packs[0]!] as [string, string]] : []),
      ...caution(p),
      ...(found?.needs.includes("silver") && p.id !== "ultra-san" ? [SILVER] : []),
    ],
    // A size that isn't on the list stays in the buyer's words, with no listed pack beside it.
    pick: packs.length > 1 && (!found?.size || pack || !own) ? { ...PACK, options: [...packs, NOT_SURE], chosen: pack && packLabel(pack) } : undefined,
    question: own ? asTyped(typed) : plainQuestion(p, name),
  };
}

/** One code, two things: the buyer says which. */
export const askAboutSharedCode = (typed: string): AskAbout => ({
  title: `Ask about ${SHARED_CODE.code}`,
  about: [["Code", SHARED_CODE.code]],
  pick: { label: "Which one do you mean?", row: "Item", options: [...SHARED_CODE.items.map((i) => i.label), NOT_SURE] },
  question: leftOver(typed, "", { code: SHARED_CODE.code }).length > 0 ? asTyped(typed) : `Is ${SHARED_CODE.code} available on Guam, and what does it cost?`,
});

export const askAboutStrips = (typed: string): AskAbout => ({
  title: "Ask about test strips",
  about: [["About", "Test strips"]],
  line: { label: "Sanitizer you use (optional)", row: "We use" },
  question: leftOver(typed, "test strips", {}).length > 0 ? asTyped(typed) : "Which test strips fit our sanitizer, and what do they cost?",
});

/** Their words, and nothing else. */
export const askAnything = (typed = ""): AskAbout => ({ title: "Ask a question", about: [], question: typed && asTyped(typed) });

export const askAboutPad = (pad: Pad): AskAbout => ({
  title: `Ask about ${pad.inAsk}`,
  about: [pad.program ? ["Program", pad.program] : ["About", pad.name]],
  question: `What do you have on Guam for ${pad.inAsk}?`,
});

/** The chart has six numbers and a kit can show others, so only the cook can say what it read. */
export const askAboutReading = (test: StripTest): AskAbout => ({
  title: "Ask about this reading",
  about: [
    ["Test", `${test.place}, ${test.strip.toLowerCase()}`],
    ["Product", test.product],
    ["Label says", test.caution],
  ],
  line: {
    label: "What your kit read, ppm",
    row: "Reading",
    hint: "Between two numbers? Type both.",
    unit: "ppm",
    required: true,
  },
  question: "Can you help with this reading?",
});

/** The message as the office would get it. */
export function messageFor(ask: AskAbout, said: { pick?: string; line?: string; question: string; from: string }): string {
  const line = said.line?.trim();
  const unit = ask.line?.unit;
  const rows = [
    ...(ask.line?.required ? [[ask.line.row, unit && line && !new RegExp(`${unit}$`, "i").test(line) ? `${line} ${unit}` : (line ?? "")]] : []),
    ...ask.about,
    ...(ask.pick && said.pick ? [[ask.pick.row, said.pick]] : []),
    ...(ask.line && !ask.line.required && line ? [[ask.line.row, line]] : []),
  ];
  return [...rows.map(([label, value]) => `${label}: ${value}`), "", said.question.trim(), "", said.from].join("\n").trim();
}
