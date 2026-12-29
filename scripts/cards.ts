import fs from "node:fs";
import path from "node:path";
import type { ShowcaseItem } from "./showcase.ts";

/**
 * Each concept's place in the opening of `/`: `card.json` (short name, kind, colors, how deep it
 * sits in the water) and `card.svg` (its drawing). A concept keeps both in src/sites/<slug>/; the
 * ones on their own addresses are in src/pages/landing/cards/. An entry with neither still gets a
 * place on the page, with its phone screenshot or a paper boat.
 */
const ROOT = path.resolve(import.meta.dirname, "..");

export function cardFiles(item: ShowcaseItem): { json: string; svg: string } {
  const slug = item.external ? "" : item.href.replaceAll("/", "");
  const base = item.external ? `src/pages/landing/cards/${item.id}` : `src/sites/${slug}/card`;
  return { json: `${base}.json`, svg: `${base}.svg` };
}

/** Shown on the page. Everything in a card is public, so a field that isn't in one of these lists stops the build. */
const SHOWN = ["label", "kind", "sky", "sea", "ink", "order", "sink", "hint", "idea", "mark"];
/** Only searched. */
const SEARCHED = ["names", "find", "is", "words"];

type Card = Record<string, unknown>;
export function checkedCard(json: string, card: Card): Card {
  const unknown = Object.keys(card).filter((field) => !SHOWN.includes(field) && !SEARCHED.includes(field));
  if (unknown.length > 0) throw new Error(`cards: ${json} has fields the page doesn't use: ${unknown.join(", ")}`);
  return card;
}
const read = (json: string) => checkedCard(json, JSON.parse(fs.readFileSync(path.join(ROOT, json), "utf8")));
const only = (fields: string[], card: Card) => Object.fromEntries(fields.filter((field) => field in card).map((field) => [field, card[field]]));

/** `names`, `find`, `is` and `words` from each card: only for search, so they load when someone goes to type. */
export function cardWordsModule(items: ShowcaseItem[]): string {
  const entries = items.flatMap((item) => {
    const { json } = cardFiles(item);
    if (!fs.existsSync(path.join(ROOT, json))) return [];
    return [`${JSON.stringify(item.id)}: ${JSON.stringify(only(SEARCHED, read(json)))}`];
  });
  return `export const cardWords = { ${entries.join(", ")} };`;
}

export function cardModule(items: ShowcaseItem[]): string {
  const imports: string[] = [];
  const entries: string[] = [];
  items.forEach((item, i) => {
    const { json, svg } = cardFiles(item);
    if (!fs.existsSync(path.join(ROOT, json))) return;
    const card = only(SHOWN, read(json));
    let art = "";
    if (fs.existsSync(path.join(ROOT, svg))) {
      const box = /viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/.exec(fs.readFileSync(path.join(ROOT, svg), "utf8"));
      if (!box) throw new Error(`cards: ${svg} needs a viewBox`);
      // Always a file of its own: inlined drawings would ride along with every concept's first load.
      imports.push(`import art${i} from ${JSON.stringify(`/${svg}?no-inline`)};`);
      art = `, art: art${i}, ratio: ${(Number(box[1]) / Number(box[2])).toFixed(3)}`;
    }
    entries.push(`${JSON.stringify(item.id)}: { ...${JSON.stringify(card)}${art} }`);
  });
  return `${imports.join("\n")}\nexport const cards = { ${entries.join(", ")} };`;
}
