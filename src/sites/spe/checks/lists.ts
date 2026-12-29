import { search } from "../find";
import { LISTED } from "../listed";
import { noCards } from "./japanese";

/** A plain list with one no at the end of the message. It is about the whole list, so nothing is shown. */
const NO_AT_THE_END = [
  "I don't need", "we don't need", "I don't want", "we don't want anymore", "didn't sell", "didn't sell last month", "never sold", "won't sell", "can wait", "not needed", "are not needed", "aren't needed", "no longer needed", "are not wanted", "are not selling", "aren't moving",
  "are out", "no thanks", "is a no", "are a no go", "not this time", "not today", "not this week", "elsewhere", "we get elsewhere", "are covered", "bombed", "we have enough", "we have plenty", "I already have", "nobody buys", "nobody eats", "are done", "next time", "maybe later", "another time",
  "skip", "cancel", "please remove", "please cancel", "on hold", "hold off", "are overstocked", "are too expensive", "are off the menu", "we can do without", "went bad", "we stopped serving", "we no longer carry", "do not send", "leave out", "no", "no please", "no tnx", "no thx", "no ty", "not needed tnx", "cancel, cheers", "I don't need, thanks", "I don't need right now",
];
/** What may stand after a list without turning it down, or that turns down something else. The list is still on the page. */
const STILL_WANTED = ["please", ", no rush", ", not urgent", ", can't wait", ", don't be late", ", not until Friday", ", no later than Friday", " next week", ", we ran out", " are out, please send more", " are sold out here, send 2 cs", ", I don't need pizza", ", no pizza please", ", no need to call", ", no substitutions", ", never tried them before", ", we already have an account"];

const WORDS = ["salmon", "cabbage", "brown rice", "miso", "udon", "tofu", "nori", "gyoza", "mayonnaise", "candy", "green tea", "chopsticks", "bento boxes", "detergent", "slippers", "kadomatsu"];
const lines = (query: string) => search(query).found.map(({ line }) => line.id).sort().join(" ");

export function lists(check: (group: string, what: string, got: string, want: string) => void) {
  for (const [i, a] of WORDS.entries()) {
    const [b, c] = [WORDS[(i + 1) % WORDS.length]!, WORDS[(i + 6) % WORDS.length]!];
    for (const list of [`${a} and ${b}`, `${a}, ${b}`, `${a} & ${b}`, `the ${a} and ${b}`, `${a}, ${b} and ${c}`, `${a}, ${b}, ${c}`]) {
      for (const no of NO_AT_THE_END) {
        const query = `${list} ${no}`;
        noCards(check, "a list ending in a no", query);
        const { other } = search(query);
        check("a list ending in a no", `${JSON.stringify(query)} keeps its words`, "text" in other ? (other.text ?? "") : "", query);
      }
      for (const rest of STILL_WANTED) check("a list still wanted", JSON.stringify(list + rest), lines(`${list}${rest.startsWith("please") ? " " : ""}${rest}`), lines(list));
    }
    // One of them is named again, or another thing is, so the no is about that.
    for (const query of [`${a} and ${b}, I don't need ${c}`, `${a} and ${b}, no ${c}`]) check("a list still wanted", JSON.stringify(query), lines(query), lines(`${a} and ${b}`));
    for (const query of [`no ${a}, just ${b}`, `${b}, I don't need ${a}`, `${b} and ${a}, ${a} not needed`, `${a} and ${b}, ${a} not needed`]) check("a list still wanted", JSON.stringify(query), lines(query), lines(b));
  }
  check("a list still wanted", "every line is known", String(LISTED.length > 0 && WORDS.every((word) => lines(word) !== "")), "true");
}
