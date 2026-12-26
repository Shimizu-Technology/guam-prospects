import catalog from "./catalog.json";
import names from "./names.json";

export const SLUG = "idi";
export const HOME = "/idi";
export const COMPANY = "International Distributors, Inc.";

export const SALES = { label: "Sales", phone: "(671) 649-1530", tel: "tel:+16716491530", fax: "(671) 649-1540", email: "sales@idiguam.com" };
export const ACCOUNTING = { label: "Accounting", phone: "(671) 649-1535", tel: "tel:+16716491535", fax: "(671) 649-1612", email: "ar@idiguam.com" };
export const INFO_EMAIL = "info@idiguam.com";
export const ADDRESS = ["151 Boman Street", "Barrigada, GU 96913-1426"] as const;

export const MAP = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("International Distributors, 151 Boman Street, Barrigada, Guam 96913")}`;

/** "December 22" as "Dec 22". */
export const short = (day: string) => day.replace(/^([A-Z][a-z]{2})[a-z]+/, "$1");

/** The day the sheet dates below were read off IDI's own site. */
export const AS_OF = "December 25";

export type SheetId = "produce" | "air" | "cheese" | "freeze" | "specialty" | "lechef" | "snack";

export interface Sheet {
  id: SheetId;
  /** As IDI names the sheet. */
  name: string;
  /** Under the small sticker. */
  tag: string;
  /** Mid-sentence: "the current produce sheet". */
  inline: string;
  changed: string;
  /** Private image stem: <art>-phone, <art>-wide, <art>-light. */
  art: string;
  /** What the picture is, for people who can't see it. */
  picture: string;
  /** Text color over the picture, and the flat color shown until (or without) it. */
  ink: string;
  ground: string;
  /** Color of the print on the label under the sticker. */
  print: string;
}

export const SHEETS: Sheet[] = [
  { id: "produce", name: "Produce", tag: "Produce", inline: "produce", changed: "December 22", art: "orange", picture: "An orange, close up, with its stem scar", ink: "#180600", ground: "#EFA451", print: "#17307C" },
  { id: "air", name: "Air-flown produce", tag: "Air-flown", inline: "air-flown produce", changed: "December 23", art: "grapes", picture: "Green grapes on the stem", ink: "#172200", ground: "#DFE6A0", print: "#1B4FD1" },
  { id: "cheese", name: "Cheese", tag: "Cheese", inline: "cheese", changed: "November 28", art: "cheese", picture: "A block of cheese with round holes and its rind, close up", ink: "#2B1600", ground: "#F0E0C2", print: "#A50F1A" },
  { id: "freeze", name: "Freeze", tag: "Freeze", inline: "freeze", changed: "December 24", art: "ice", picture: "Clear ice cubes", ink: "#04193A", ground: "#B2DCEB", print: "#C22A05" },
  { id: "specialty", name: "Specialty", tag: "Specialty", inline: "specialty", changed: "November 20", art: "can", picture: "A gold can lid with a ring pull", ink: "#140A00", ground: "#EEB43F", print: "#3A1050" },
  { id: "lechef", name: "Le Chef bakery", tag: "Le Chef", inline: "Le Chef bakery", changed: "November 20", art: "croissant", picture: "A whole croissant and a few flakes", ink: "#2A1002", ground: "#EDD1A9", print: "#12306E" },
  { id: "snack", name: "Snack", tag: "Snack", inline: "snack", changed: "August 3", art: "bag", picture: "A shiny pink snack bag", ink: "#26000F", ground: "#EBB62C", print: "#1A2BD8" },
];

/** Always both halves: when the sheet changed, and when that was checked. */
export const changed = (s: Sheet) => `Changed ${short(s.changed)}, as of ${short(AS_OF)}`.replace(/(as|of|[A-Z][a-z]{2}) /g, "$1\u00a0");

export const sheetById = (id: string | null) => SHEETS.find((s) => s.id === id);

export const ISLANDS = ["Guam", "Rota", "Tinian", "Saipan", "Majuro"] as const;

export interface Bread {
  id: string;
  /** Says what it is by itself: "Blueberry bagel", not "Blueberry". */
  name: string;
  size?: string;
  brand: string;
  pack: string;
  group: string;
}

const GROUPS: Record<string, string> = { "Snack Packs": "Snack packs", Dessert: "Desserts", Bread: "Bread and buns" };

export const BREADS: Bread[] = catalog.items.map((item) => ({
  id: item.id,
  ...((names as Record<string, { name: string; size?: string }>)[item.id] ?? { name: item.description }),
  brand: item.brand.replace("'", "’"),
  pack: item.packSize,
  group: GROUPS[item.category] ?? item.category,
}));

export const BREAD_GROUPS = [...new Set(BREADS.map((b) => b.group))];
