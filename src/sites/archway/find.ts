import { fold, searchItems } from "../../kit/search";
import { MACHINE_BRANDS, PARTNERS, PRODUCTS, type Product } from "./data";
import type { Ask } from "./ask";

/** Somewhere to go when what a buyer types isn't one of the listed items. */
export interface Lead {
  title: string;
  action: string;
  to?: string;
  ask?: Ask;
  /** One of these has to be typed. */
  keys: string;
  /** These can come along with it. */
  also?: string;
}

export function askPartner(name: string): Ask {
  return {
    title: `Ask about ${name}`,
    about: [["Brand", name]],
    question: `Which ${name} items do you carry, and what sizes do they come in?`,
  };
}

export const makerId = (name: string) => fold(name).replace(/ /g, "-");

const LEADS: Lead[] = [
  ...PARTNERS.map((name) => ({
    title: name,
    action: "Ask what we carry",
    ask: askPartner(name),
    keys: name.replace(/^Tea /, ""),
    also: name,
  })),
  ...MACHINE_BRANDS.map((name) => ({
    title: name,
    action: "Quote, service or parts",
    to: `/archway/machines#${makerId(name)}`,
    keys: name,
    also: "coffee espresso machine blender oven service parts repair quote",
  })),
  {
    title: "Boba",
    action: "Ask if we carry it",
    ask: {
      title: "Ask about boba",
      about: [["Looking for", "Boba and bubble tea supplies"]],
      question: "Do you carry boba or other bubble tea supplies?",
    },
    keys: "boba bubble tapioca pearls",
    also: "tea milk supplies",
  },
  {
    title: "Cups & printing",
    action: "Print your logo on cups, napkins and more",
    to: "/archway/printing",
    keys: "cups napkins tumblers jackets sleeves packaging printing printed logo custom lids",
    also: "java paper plastic coffee disposable cold hot branded",
  },
  {
    title: "Machines & service",
    action: "Quotes, service and parts",
    to: "/archway/machines",
    keys: "machines blenders ovens equipment parts repair service maintenance brewers",
    also: "coffee espresso tea rapid turbo commercial",
  },
  {
    title: "Contact",
    action: "Phone, address and hours",
    to: "/archway/contact",
    keys: "hours address phone email location contact",
    also: "open closed",
  },
];

/** "5 lb", "5lb" and "3-gallon" are one word, so a size never matches part of another number. */
const joinSizes = (text: string) => text.replace(/(\d)[\s-]*(lb|oz|kg|gallon|gal)s?\b/gi, (_, n: string, unit: string) => `${n}${unit.toLowerCase().slice(0, 3)}`);

const KIND: Record<Product["layer"], string> = {
  frappe: "frappe powder mix",
  coffee: "coffee beans",
  tea: "tea",
  smoothie: "smoothie base",
  syrup: "torani flavoring",
};

const TEXT = new Map(
  PRODUCTS.map((p) => [p, joinSizes(`${p.name} ${p.brand} ${p.group} ${KIND[p.layer]} ${p.pack.replace(/,[^,]*cup each/, "")}`)]),
);
const textOf = (p: Product) => TEXT.get(p) ?? "";

const has = (text: string, word: string) =>
  fold(text)
    .split(" ")
    .some((token) => token.startsWith(word));

export interface Found {
  items: Product[];
  leads: Lead[];
}

export function find(query: string): Found {
  const q = joinSizes(query);
  const words = fold(q).split(" ").filter(Boolean);
  if (words.length === 0) return { items: PRODUCTS, leads: [] };

  const items = PRODUCTS.filter((p) => words.every((w) => has(textOf(p), w)));
  const leads = LEADS.filter(
    (lead) => words.some((w) => w.length > 2 && has(lead.keys, w)) && words.every((w) => has(`${lead.keys} ${lead.also ?? ""}`, w)),
  );
  if (items.length > 0 || leads.length > 0) return { items, leads };

  // Nothing exact: forgive a slip, in the list first and then in the places to go.
  const close = searchItems(PRODUCTS, q, textOf);
  if (close.length > 0) return { items: close, leads: [] };
  return { items: [], leads: words.some((w) => w.length > 3) ? searchItems(LEADS, q, (lead) => lead.keys) : [] };
}
