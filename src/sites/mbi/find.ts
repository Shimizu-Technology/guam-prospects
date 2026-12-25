import { fold, searchItems } from "../../kit/search.ts";
import type { Product } from "./hours";

const parts = (p: Product) => [`${p.brand} ${p.name}`, ...(p.kinds ?? []), p.pack ?? "", p.find ?? ""];
const words = (p: Product) => parts(p).join(" ");

/** "Ox and Palm" and "Ox & Palm" read the same. */
const plain = (text: string) => ` ${fold(text.replace(/\band\b/gi, " "))} `;
const tight = (text: string) => plain(text).replaceAll(" ", "");
const stem = (word: string) => (word.length > 4 && word.endsWith("ies") ? word.slice(0, -3) : word.length > 3 ? word.replace(/e?s$/, "") : word);

export interface Found {
  items: Product[];
  /** The words as typed aren't on anything listed; these are the nearest spelling. */
  close: boolean;
}

/**
 * "ice cream" means ice cream, not iced coffee with cream: the words as typed win when anything has them.
 * The kit forgives small misspellings after that, and those are marked as close, not as found.
 */
export function find(products: readonly Product[], query: string): Found {
  const phrase = plain(query);
  const asTyped = phrase.trim().includes(" ") ? products.filter((p) => parts(p).some((part) => plain(part).includes(phrase))) : [];
  if (asTyped.length > 0) return { items: asTyped, close: false };
  const items = searchItems(products, query, words);
  const typed = phrase.trim().split(" ").filter((w) => !/^(oz|ounces?|ml|lbs?|pounds?|kg|for|of|the|with|a|in|an|x)$/.test(w));
  const spelled = (p: Product) => typed.every((w) => tight(words(p)).includes(stem(w)));
  return { items, close: items.length > 0 && !items.some(spelled) };
}
