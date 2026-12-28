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

/** "Prices December 24 to 30" as "Prices Dec 24 to 30". */
export const shorter = (line: string) => line.replace(/\b(January|February|December|November|October|September|August)\b/, (month) => month.slice(0, 3));

/** The day the sheet dates and the food words below were read off IDI's own site. */
export const AS_OF = "December 28";

export type SheetId = "produce" | "air" | "cheese" | "freeze" | "specialty" | "lechef" | "snack";

/**
 * The foods printed on each sheet on that day, as plain words. They only choose which sheet to show: the page never says an item is on it or in stock.
 * One sheet each, the one it mostly belongs to; "sour-cream" is two words. When the sheets change, read them again and run
 * `IDI_SHEETS=<folder of the seven as text> node src/sites/idi/check-searches.mjs --sheets`.
 */
export const SHEET_FOODS: Partial<Record<SheetId, string>> = {
  produce:
    "fruit vegetable apple avocado banana grape grapefruit kiwi lemon lime mandarin mango melon cantaloupe honeydew watermelon orange pear pineapple strawberry " +
    "asparagus beet pepper broccolini broccoli cabbage choy carrot brussel sprout cauliflower celery chili jalapeno poblano serrano tomatillo cilantro parsley cucumber garlic ginger kale lettuce romaine spring-mix mushroom portabella " +
    "onion leek potato radish daikon taro salad shallot snow-pea spinach squash butternut kabocha zucchini tomato yam egg",
  air: "blackberry blueberry raspberry artichoke chard collard eggplant endive fennel escarole frisee radicchio shitaki arugula basil chive dill mint oregano rosemary tarragon thyme marjoram sage habanero anaheim herb alfalfa green-bean mustard-green",
  cheese: "cheese asiago boursin brie cheddar edam feta gorgonzola gouda gruyere jarlsberg kasseri manchego mascarpone monterey monterey-jack pepper-jack sour-cream mozzarella parmesan pecorino romano provolone swiss",
  freeze: "shellfish fish meat poultry mussel hamachi izumidai salmon snapper shrimp beef patty ribeye bacon pork rib sausage chicken wing thigh turkey lamb frank",
  specialty: "chocolate cocoa marmalade puree cranberry apricot pistachio almond pecan walnut nut macaroon gelatin granola mustard almond-flour chocolate-chip sundried-tomato",
};

export interface Sheet {
  id: SheetId;
  /** As IDI names the sheet. */
  name: string;
  /** Under the small sticker. */
  tag: string;
  /** Mid-sentence: "the current produce sheet". */
  inline: string;
  /** What the sheet is for, never what's in stock: "The Freeze sheet covers frozen meat and seafood." */
  covers: string;
  /** The date IDI prints on the sheet. Cheese and Air-flown print no price date, only the day orders are due. */
  dated: [word: "Prices" | "Effective" | "Orders due", day: string];
  /** The last day those prices or orders run. The page says so by itself from the next day on, Guam time. */
  ends?: string;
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
  { id: "produce", name: "Produce", tag: "Produce", inline: "produce", covers: "fresh fruit, vegetables and eggs", dated: ["Prices", "December 24 to 30"], ends: "2026-12-30", art: "orange", picture: "An orange, close up, with its stem scar", ink: "#180600", ground: "#EFA451", print: "#17307C" },
  { id: "air", name: "Air-flown produce", tag: "Air-flown", inline: "air-flown produce", covers: "berries, herbs and vegetables", dated: ["Orders due", "December 24"], ends: "2026-12-24", art: "grapes", picture: "Green grapes on the stem", ink: "#172200", ground: "#DFE6A0", print: "#1B4FD1" },
  { id: "cheese", name: "Cheese", tag: "Cheese", inline: "cheese", covers: "cheese and sour cream", dated: ["Orders due", "December 4"], ends: "2026-12-04", art: "cheese", picture: "A block of cheese with round holes and its rind, close up", ink: "#2B1600", ground: "#F0E0C2", print: "#A50F1A" },
  { id: "freeze", name: "Freeze", tag: "Freeze", inline: "freeze", covers: "frozen meat and seafood", dated: ["Effective", "December 28"], art: "ice", picture: "Clear ice cubes", ink: "#04193A", ground: "#B2DCEB", print: "#C22A05" },
  { id: "specialty", name: "Specialty", tag: "Specialty", inline: "specialty", covers: "chocolate, nuts and fruit puree", dated: ["Effective", "November 23"], art: "chocolate", picture: "A broken slab of dark chocolate with almonds and pistachios", ink: "#140A00", ground: "#EFB241", print: "#3A1050" },
  { id: "lechef", name: "Le Chef bakery", tag: "Le Chef", inline: "Le Chef bakery", covers: "breads, pastries and desserts", dated: ["Effective", "November 23"], art: "croissant", picture: "A whole croissant and a few flakes", ink: "#2A1002", ground: "#EDD1A9", print: "#12306E" },
  { id: "snack", name: "Bread and snack", tag: "Snack", inline: "bread and snack", covers: "bread, buns, mini donuts and pastries", dated: ["Effective", "August 10"], art: "donuts", picture: "Mini donuts under powdered sugar", ink: "#1E1000", ground: "#E9AB1A", print: "#1A2BD8" },
];

/** Whether its prices or its order day have gone by. `today` is the day on Guam, "2026-12-31". */
export const isOver = (s: Sheet, today: string) => s.ends !== undefined && today > s.ends;
/** The last day in it: "December 24 to 30" ends on "December 30". */
const lastDay = (s: Sheet) => s.dated[1].replace(/\d+ to /, "");
/** "Prices December 24 to 30", and once that's past, "Prices ended December 30". */
export const dateLine = (s: Sheet, today: string) => (!isOver(s, today) ? `${s.dated[0]} ${s.dated[1]}` : `${s.dated[0] === "Prices" ? "Prices ended" : "Orders were due"} ${lastDay(s)}`);
/** The same beside a question to Sales. */
export const dateRow = (s: Sheet, today: string): [string, string] => [s.dated[0], !isOver(s, today) ? s.dated[1] : s.dated[0] === "Prices" ? `Ended ${lastDay(s)}` : `${lastDay(s)}, now past`];
/** What to ask for once it's past. */
const NEXT = { Prices: "Ask for this week’s.", "Orders due": "Ask about the next order.", Effective: "" };
/** The sheet's own date. The day we read it is said once, above the seven, and again beside each question. */
export const dated = (s: Sheet, today: string) => `${shorter(dateLine(s, today))}${isOver(s, today) ? "." : ""}`.replace(/(\bto|\b[A-Z][a-z]{2}|[Pp]rices|Effective|\bdue|ended|\d+(?= to)) /g, "$1\u00a0");
export const askNext = (s: Sheet, today: string) => (isOver(s, today) ? NEXT[s.dated[0]] : "");

export const sheetById = (id: string | null) => SHEETS.find((s) => s.id === id);

export const ISLANDS = ["Guam", "Rota", "Tinian", "Saipan", "Majuro"] as const;
/** Not "five islands": Majuro is an atoll. */
export const WHERE = `${ISLANDS.slice(0, -1).join(", ")} and ${ISLANDS[ISLANDS.length - 1]}`;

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

/** As people say it: "Le Chef", not "Le Chef Bakery". */
export const brandName = (b: Bread) => b.brand.replace(/ Bakery$/, "");

export const BREAD_GROUPS = [...new Set(BREADS.map((b) => b.group))];
