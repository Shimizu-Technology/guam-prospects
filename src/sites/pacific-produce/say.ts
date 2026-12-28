import type { Item } from "./data.ts";
import type { Heard } from "./find.ts";

/** Every sentence a search answers with. A product is only named from a row that's on the list, or in the buyer's own words when it isn't. */

export const SEAFOOD_LINE = "Seafood from Asia is one of Pacific Produce’s main lines.";

const NOTHING = "Not on this list. Ask Pacific Produce.";
const CANT_TELL = "We can’t tell from here. Ask Pacific Produce.";
const REQUEST = "We couldn’t match the whole request. You can still ask about it.";
export const CAN_SIZE = "The records say “10 lb. size can.” Ask Pacific Produce to confirm the can size.";
/** What the company publishes about each line of food, for a search that names a place. */
const FROM = {
  seafood: SEAFOOD_LINE,
  canned: "Canned goods from Asia and the United States are one of Pacific Produce’s main lines.",
  meat: "Beef, chicken and pork from the United States are among Pacific Produce’s main lines.",
  all: "Pacific Produce’s main lines: beef, chicken and pork from the United States, seafood from Asia, and canned goods from both.",
  any: "Ask Pacific Produce to confirm the origin.",
};
export const UNSURE = "We may have read that wrong, so we haven’t guessed.";
export const AS_TYPED = "Your question goes as you typed it.";
export const BRAND = "Ask Pacific Produce to confirm the brand.";

const inWords = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names.join(""));

/** "Eggs" and "eggs, milk" are them. "Ahi" and "asparagus" are it. */
const them = (names: string[]) => (names.length > 1 || /(?:[^siu]|ie|oe)s$/i.test(names[0]?.trim() ?? "") ? "them" : "it");
const notListed = (names: string[]) => `Not on this list: ${names.join(", ")}. Ask Pacific Produce about ${them(names)}.`;

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "Pork" in the middle of a sentence is "pork". Portuguese sausage and Pullman ham keep their capitals. */
const inSentence = (name: string) => name.toLowerCase().replace(/^p(?=ullman|ortuguese)/, "P");

/** "Vegetable oil, 5 gallon" says its size. "Fruit snacks, assorted" needs it added. */
const sized = (it: Item) => `${it.name.toLowerCase()}${it.pack && !/\d/.test(it.name) ? ` (${it.pack.replace(/\.$/, "")})` : ""}`;

/** The row prints two versions, and they only want one. */
const twoWays = (either: string, brand = false) => `The records say “${either}.” Ask Pacific Produce to confirm the version${brand ? " and the brand" : ""}.`;

/** A row the way the site prints it, on one line: "Whole kernel corn, frozen, 2 lb. package". Nothing here comes from the search. */
const printed = (it: Item) => {
  const says = it.says && it.says !== "10% less fat" ? it.says.charAt(0).toLowerCase() + it.says.slice(1) : "";
  const state = it.state && !new RegExp(it.state === "canned" ? "can" : it.state, "i").test(`${it.name} ${says} ${it.pack ?? ""}`) ? it.state : "";
  return [it.name, says, state, it.pack?.replace(/\.$/, "")].filter(Boolean).join(", ");
};
/** They turned down every way it's listed. The rows say what those are, in the rows' own words, and the rest is a question. */
const theRows = (rows: Item[]) => (rows.length > 0 && rows.length < 5 ? `The records list ${inWords(rows.map((it) => `“${printed(it)}”`)).replace(/”$/, ".”")} Ask Pacific Produce about other versions.` : CANT_TELL);

/** What came after a no, when it could be either. */
export const whichWay = (what: string) => `Do you want ${what}, or no ${what}?`;

/** Every food in the order that has no row here, in their own words, so none is dropped in silence. */
export function alsoAsked({ unlisted = [], asked = [], held = [], lost = [], unsaid = [], bySize = [], placed = [], without = [], ways = [], mixed, leftOut = [], either, eitherBrand, seafood }: Heard<Item>): string[] {
  return [
    unlisted.length > 0 && notListed(unlisted),
    placed.length > 0 && `This list doesn’t show where a food comes from, so ask about ${inWords(placed)}.`,
    asked.length > 0 && `${capital(inWords(asked))}: ask what’s in ${them(asked)}.`,
    lost.length > 0 && `You also asked for ${inWords(lost)}. Ask Pacific Produce about ${them(lost)}.`,
    unsaid.length > 0 && `The records don’t say “${unsaid.join("” or “")}” either way. Ask Pacific Produce about that.`,
    leftOut.length > 0 && `We left out ${inWords(leftOut.map(inSentence))}.`,
    // The one thing they turned down that the page does name: which size it took "the big one" to be.
    bySize.length > 0 && `Left out: ${inWords(bySize.map((it) => sized(it)))}.`,
    held.length > 0 && `Left off to be safe: ${inWords([...new Set(held.map((it) => inSentence(it.name.replace(/, .*$/, ""))))])}.`,
    // Only when it's so: nothing left on the page is called that, and one of the rows could have it inside.
    without.length > 0 && `We left out ${inWords(without)}.${mixed ? " Ask Pacific Produce what’s in the rest." : ""}`,
    ways.length > 0 && `Left out: ${inWords(ways)}.`,
    either && twoWays(either, eitherBrand),
    seafood && SEAFOOD_LINE,
  ].filter((line): line is string => Boolean(line));
}

/** The heading over a search with no rows. It's also what a screen reader hears. Only an allergy, a diet or an ingredient is something nobody can tell from here. */
export const missed = ({ kind, diet, brand, origin, unlisted, only, either, eitherBrand, choose }: Heard<Item>) =>
  choose && kind === "need" ? whichWay(choose.what) : either ? twoWays(either, eitherBrand) : only ? theRows(only) : kind === "need" ? (diet ? CANT_TELL : REQUEST) : kind === "question" ? "That’s one for Pacific Produce." : origin ? FROM[origin] : brand ? BRAND : unlisted?.length ? notListed(unlisted) : NOTHING;
