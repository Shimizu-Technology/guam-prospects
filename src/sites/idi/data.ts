import catalog from "./catalog.json";
import names from "./names.json";

export const SLUG = "idi";
export const HOME = "/idi";
export const COMPANY = "International Distributors, Inc.";

export const SALES = { label: "Sales", phone: "(671) 649-1530", tel: "tel:+16716491530", fax: "(671) 649-1540", email: "sales@idiguam.com" };
export const ACCOUNTING = { label: "Accounting", phone: "(671) 649-1535", tel: "tel:+16716491535", fax: "(671) 649-1612", email: "ar@idiguam.com" };
export const INFO_EMAIL = "info@idiguam.com";
export const ADDRESS = ["151 Boman Street", "Barrigada, GU 96913-1426"] as const;

/** "December 22" as "Dec 22". */
export const short = (day: string) => day.replace(/^([A-Z][a-z]{2})[a-z]+/, "$1");

/** The day the sheet dates below were read off IDI's own site. */
export const AS_OF = "December 25";

export type SheetId = "produce" | "air" | "cheese" | "freeze" | "specialty" | "lechef" | "snack";

export interface Sheet {
  id: SheetId;
  /** As IDI names the sheet. */
  name: string;
  /** Mid-sentence: "today's produce sheet". */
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
  { id: "produce", name: "Produce", inline: "produce", changed: "December 22", art: "orange", picture: "The skin of an orange, close up", ink: "#260B00", ground: "#F98A16", print: "#17307C" },
  { id: "air", name: "Air-flown produce", inline: "air-flown produce", changed: "December 23", art: "grapes", picture: "Green grapes, close up", ink: "#172200", ground: "#A9C62A", print: "#1B4FD1" },
  { id: "cheese", name: "Cheese", inline: "cheese", changed: "November 28", art: "cheese", picture: "The cut face of a cheese, with round holes", ink: "#2B1600", ground: "#F1D372", print: "#A50F1A" },
  { id: "freeze", name: "Freeze", inline: "freeze", changed: "December 24", art: "ice", picture: "Ice cubes, close up", ink: "#04193A", ground: "#8FD0F3", print: "#C22A05" },
  { id: "specialty", name: "Specialty", inline: "specialty", changed: "November 20", art: "can", picture: "A gold can lid with a ring pull", ink: "#1E1000", ground: "#EDBA45", print: "#3A1050" },
  { id: "lechef", name: "Le Chef bakery", inline: "Le Chef bakery", changed: "November 20", art: "croissant", picture: "The crust of a croissant", ink: "#2A1002", ground: "#EFD6A8", print: "#12306E" },
  { id: "snack", name: "Snack", inline: "snack", changed: "August 3", art: "bag", picture: "A shiny pink snack bag", ink: "#26000F", ground: "#F2C52B", print: "#1A2BD8" },
];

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
  brand: item.brand,
  pack: item.packSize,
  group: GROUPS[item.category] ?? item.category,
}));

export const BREAD_GROUPS = [...new Set(BREADS.map((b) => b.group))];

/** Other words a kitchen might type. */
const ALSO: [RegExp, string][] = [
  [/hot dog/i, "hotdog frank sausage roll"],
  [/hamburger/i, "burger slider"],
  [/white round/i, "sliced white bread sandwich toast"],
  [/honey wheat/i, "sliced whole wheat bread brown sandwich toast"],
  [/butterbread/i, "sliced bread sandwich toast"],
  [/ciabatta/i, "roll panini bun"],
  [/donut/i, "doughnut"],
  [/danish|horns|snails|claw/i, "pastry"],
  [/cheesecake|cake|brownie/i, "cake dessert"],
  [/croissant/i, "crescent viennoiserie pastry"],
  [/puff pastry/i, "dough"],
  [/dough|batter/i, "frozen bake off mix"],
  [/chocolate|fudge/i, "choc cocoa"],
];

export const breadText = (b: Bread) =>
  [b.name, b.size, b.brand, b.pack, b.group, ...ALSO.filter(([re]) => re.test(b.name)).map(([, words]) => words)].filter(Boolean).join(" ");

/**
 * Food words that belong to a different price sheet. They only choose which sheet to point at;
 * the page never says an item is on it.
 */
export const HINTS: { sheet: SheetId; words: string[] }[] = [
  { sheet: "snack", words: "snack chips candy crackers".split(" ") },
  { sheet: "freeze", words: "freeze frozen freezer".split(" ") },
  { sheet: "cheese", words: "cheese cheddar mozzarella parmesan provolone swiss gouda feta brie ricotta".split(" ") },
  {
    sheet: "produce",
    words:
      "produce fruit vegetable veggie salad greens romaine lettuce iceberg tomato onion scallion potato carrot celery cabbage broccoli cauliflower cucumber zucchini squash eggplant pepper capsicum jalapeno ginger garlic mushroom spinach kale arugula herb cilantro parsley basil mint corn bean asparagus radish beet bokchoy apple orange lemon lime grape melon watermelon cantaloupe honeydew pineapple mango papaya banana avocado strawberry blueberry raspberry berry cherry peach plum pear kiwi pomegranate grapefruit tangerine".split(" "),
  },
];
