import type { CutName } from "./art/art";
import rangeJson from "./range.json";

export const SLUG = "foremost";
export const GUAM = {
  label: "Foremost Foods, Guam",
  phone: "(671) 649-2653",
  fax: "(671) 649-9746",
  address: ["161 U.S. Army Juan C. Fejeran St.", "Barrigada Heights, Guam 96913"],
};
export const SAIPAN = {
  label: "Foremost Foods, Saipan",
  phone: "(670) 235-2653",
  address: ["Lot 1774-1 Chalan Pale Arnold Rd.", "Chalan Laulau, Saipan, MP 96950"],
};
export const tel = (phone: string) => `tel:+1${phone.replace(/\D/g, "")}`;
export const mapUrl = (address: string[]) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.join(", "))}`;

export type GroupId = "milk" | "water" | "coffee" | "ice-cream" | "dairy" | "fountain" | "packaged" | "more";

export interface Product {
  id: string;
  group: GroupId;
  name: string;
  /** Name on an inquiry, where the list name is short. */
  full?: string;
  /** Size as published. Empty when no size is published. */
  pack: string;
  kind?: string;
  /** Key of the traced outline in art/cutouts.json, and of the photo. */
  cut?: CutName;
  /** Height on the shelf, as a percentage of the tallest pack. */
  tall?: number;
  tint?: string;
  /** Set in a spot when the company shows no photo of this item. */
  mark?: string;
  /** Takes a double-width place on the shelf. */
  lead?: boolean;
  also?: string;
  unsized?: boolean;
}

export const PRODUCTS = rangeJson as Product[];

export interface Group {
  id: GroupId;
  side: "foremost" | "coke";
  /** On the filter. */
  short: string;
  title: string;
  note?: string;
}

export const GROUPS: Group[] = [
  { id: "milk", side: "foremost", short: "Milk", title: "Milk", note: "Foremost ultra-pasteurized milk, whole and 1% low-fat." },
  { id: "water", side: "foremost", short: "Water", title: "Water", note: "Quench, Foremost’s purified water." },
  { id: "coffee", side: "foremost", short: "Coffee", title: "Iced coffee", note: "Foremost Blend in cans, and Super Coffee." },
  { id: "ice-cream", side: "foremost", short: "Ice cream", title: "Ice cream", note: "Indulgence, Foremost’s premium ice cream. Ask us about tub sizes." },
  { id: "dairy", side: "foremost", short: "Dairy & shakes", title: "Dairy and shakes", note: "Three more brands we carry. Ask which items we bring in." },
  { id: "fountain", side: "coke", short: "Fountain", title: "Fountain", note: "Syrup, tea concentrate and gas for a drinks fountain." },
  { id: "packaged", side: "coke", short: "Cans & bottles", title: "Cans and bottles" },
  { id: "more", side: "coke", short: "More brands", title: "More brands", note: "Also on our Coca-Cola brand list." },
];

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’.]/g, "")
    .replace(/[^a-z0-9%]+/g, " ")
    .trim();

export function searchProducts(query: string, group: GroupId | null): Product[] {
  const words = fold(query).split(" ").filter(Boolean);
  return PRODUCTS.filter((p) => {
    if (group && p.group !== group) return false;
    const g = GROUPS.find((x) => x.id === p.group);
    const text = fold(`${p.name} ${p.full ?? ""} ${p.kind ?? ""} ${p.pack} ${p.also ?? ""} ${g?.title} ${g?.short}`);
    return words.every((w) => text.includes(w));
  });
}

export interface Island {
  id: string;
  name: string;
  area: string;
}
export const HOME_ISLAND: Island = {
  id: "guam",
  name: "Guam",
  area: "Our warehouse and offices are here, in Barrigada Heights.",
};
export const ISLANDS: Island[] = [
  HOME_ISLAND,
  { id: "saipan", name: "Saipan", area: "We have a branch here, in Chalan Laulau." },
  { id: "tinian", name: "Tinian", area: "Northern Mariana Islands" },
  { id: "rota", name: "Rota", area: "Northern Mariana Islands" },
  { id: "palau", name: "Palau", area: "" },
  { id: "yap", name: "Yap", area: "Federated States of Micronesia" },
  { id: "chuuk", name: "Chuuk", area: "Federated States of Micronesia" },
  { id: "pohnpei", name: "Pohnpei", area: "Federated States of Micronesia" },
  { id: "kosrae", name: "Kosrae", area: "Federated States of Micronesia" },
  { id: "majuro", name: "Majuro", area: "Marshall Islands" },
];
