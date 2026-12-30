import catalog from "./catalog.json";
import names from "./names.json";
import printed from "./sheet-dates.json";

export const SLUG = "idi";
export const HOME = "/idi";
export const COMPANY = "International Distributors, Inc.";

export const SALES = { label: "Sales", phone: "(671) 649-1530", tel: "tel:+16716491530", fax: "(671) 649-1540", email: "sales@idiguam.com" };
export const ACCOUNTING = { label: "Accounting", phone: "(671) 649-1535", tel: "tel:+16716491535", fax: "(671) 649-1612", email: "ar@idiguam.com" };
export const INFO_EMAIL = "info@idiguam.com";
export const ADDRESS = ["151 Boman Street", "Barrigada, GU 96913-1426"] as const;

export const MAP = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("International Distributors, 151 Boman Street, Barrigada, Guam 96913")}`;

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** "Prices December 24 to 30" as "Prices Dec 24 to 30". */
export const shorter = (line: string) => line.replace(new RegExp(`\\b(?:${MONTH_NAMES.join("|")})\\b`, "g"), (month) => month.slice(0, 3));
/** "2026-12-31" as "December 31". */
const monthDay = (date: string) => `${MONTH_NAMES[Number(date.slice(5, 7)) - 1]} ${Number(date.slice(8))}`;

/**
 * Every sheet's date, deadline and link is in sheet-dates.json and nowhere else. `says` is IDI's own word for it, and `day` is the only day, the last day of the prices, or the day orders are due.
 * After changing it, print the stickers again (the command is at the top of make.py, with the private art files). check-searches.mjs fails while a sticker is behind.
 */
export const AS_OF = monthDay(printed.checked);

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

type Says = "Prices" | "Effective" | "Orders due" | "Special orders due";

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
  /** The date IDI prints on the sheet. Air-flown prints no price date, only the day orders are due, and Cheese only the day special orders are. */
  dated: [word: Says, day: string];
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

const SEVEN: Omit<Sheet, "dated" | "ends">[] = [
  { id: "produce", name: "Produce", tag: "Produce", inline: "produce", covers: "fresh fruit, vegetables and eggs", art: "orange", picture: "An orange, close up, with its stem scar", ink: "#180600", ground: "#EFA451", print: "#17307C" },
  { id: "air", name: "Air-flown produce", tag: "Air-flown", inline: "air-flown produce", covers: "berries, herbs and vegetables", art: "blueberries", picture: "Fresh blueberries with their pale bloom", ink: "#172200", ground: "#DFE6A0", print: "#1B4FD1" },
  { id: "cheese", name: "Cheese", tag: "Cheese", inline: "cheese", covers: "cheese and sour cream", art: "cheese", picture: "A block of cheese with round holes and its rind, close up", ink: "#2B1600", ground: "#F0E0C2", print: "#A50F1A" },
  { id: "freeze", name: "Freeze", tag: "Freeze", inline: "freeze", covers: "frozen meat and seafood", art: "salmon", picture: "Frozen salmon portions, white with frost", ink: "#04193A", ground: "#B2DCEB", print: "#C22A05" },
  { id: "specialty", name: "Specialty", tag: "Specialty", inline: "specialty", covers: "chocolate, nuts and fruit puree", art: "chocolate", picture: "A broken slab of dark chocolate with almonds and pistachios", ink: "#140A00", ground: "#EFB241", print: "#3A1050" },
  { id: "lechef", name: "Le Chef bakery", tag: "Le Chef", inline: "Le Chef bakery", covers: "breads, pastries and desserts", art: "croissant", picture: "A whole croissant and a few flakes", ink: "#2A1002", ground: "#EDD1A9", print: "#12306E" },
  { id: "snack", name: "Bread and snack", tag: "Snack", inline: "bread and snack", covers: "bread, buns, mini donuts and pastries", art: "donuts", picture: "Mini donuts under powdered sugar", ink: "#1E1000", ground: "#E9AB1A", print: "#1A2BD8" },
];

export const SHEETS: Sheet[] = SEVEN.map((s) => {
  const { says, from, day }: { says: string; from?: string; day: string } = printed.sheets[s.id];
  // "December 24 to 30", and "December 31 to January 6" when it runs into the next month.
  const until = from?.slice(0, 7) === day.slice(0, 7) ? Number(day.slice(8)) : monthDay(day);
  return { ...s, dated: [says as Says, from ? `${monthDay(from)} to ${until}` : monthDay(day)], ends: says === "Effective" ? undefined : day };
});

/** Whether its prices or its order day have gone by. `today` is the day on Guam, "2026-12-31". */
export const isOver = (s: Sheet, today: string) => s.ends !== undefined && today > s.ends;
/** The last day in it: "December 24 to 30" ends on "December 30". */
const lastDay = (s: Sheet) => (s.ends ? monthDay(s.ends) : s.dated[1]);
/** "Orders due" as "Orders were due", once the day is past. */
const were = (says: Says) => (says === "Prices" ? "Prices ended" : says.replace("due", "were due"));
/** "Prices December 24 to 30", and once that's past, "Prices ended December 30". */
export const dateLine = (s: Sheet, today: string) => (!isOver(s, today) ? `${s.dated[0]} ${s.dated[1]}` : `${were(s.dated[0])} ${lastDay(s)}`);
/** The same beside a question to Sales. */
export const dateRow = (s: Sheet, today: string): [string, string] => [s.dated[0], !isOver(s, today) ? s.dated[1] : s.dated[0] === "Prices" ? `Ended ${lastDay(s)}` : `${lastDay(s)}, now past`];
/** What to ask for once it's past. */
const NEXT = { Prices: "Ask for the current sheet.", "Orders due": "Ask about the next order.", "Special orders due": "Ask about the next order.", Effective: "" };
/** The sheet's own date. The day we read it is said once, above the seven, and again beside each question. */
export const dated = (s: Sheet, today: string) => `${shorter(dateLine(s, today))}${isOver(s, today) ? "." : ""}`.replace(/(\bto|\b[A-Z][a-z]{2}|[Pp]rices|Effective|\bdue|ended|\d+(?= to)) /g, "$1\u00a0");
export const askNext = (s: Sheet, today: string) => (isOver(s, today) ? NEXT[s.dated[0]] : "");

/** "Fresh fruit, vegetables and eggs" */
export const onIt = (s: Sheet) => s.covers.charAt(0).toUpperCase() + s.covers.slice(1);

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

/** Screens that get the upright picture of a sheet. */
export const TALL = "(max-width: 699px), (max-width: 1100px) and (orientation: portrait)";
/** The upright pictures at about twice a phone's own pixels: more can't be seen under a sticker, and it's what a weak signal waits for. The same words are in site.json, for the first one. */
export const TALL_SIZES = "(max-width: 699px) 72vw, 100vw";
