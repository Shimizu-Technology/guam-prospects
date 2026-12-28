/** Everything here comes from what American Bakery publishes about itself. */
export const BUSINESS = {
  name: "American Bakery",
  phone: "+1\u00a0(671)\u00a0588-1501",
  tel: "tel:+16715881501",
  login: "https://americanbakeryguam.com/bake/wsuser/login",
  signup: "https://americanbakeryguam.com/bake/wsuser/login/signup",
  office: ["2149 Army Drive, Suite #1", "Tamuning, Guam 96913"],
};

export interface Store {
  name: string;
  what?: string;
  address: [string, string];
  hours: string;
  map: string;
}

const mapLink = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

export const STORES: Store[] = [
  {
    name: "Army Drive",
    what: "Main store and factory",
    address: ["2301 Army Drive", "Tamuning, Guam 96913"],
    hours: "Every day, 6 am to 7 pm",
    map: mapLink("American Bakery, 2301 Army Drive, Tamuning, Guam 96913"),
  },
  {
    name: "Micronesia Mall",
    address: ["1088 W Marine Corps Drive", "Dededo, Guam 96929"],
    hours: "Every day, 10 am to 8 pm",
    map: mapLink("American Bakery, Micronesia Mall, Dededo, Guam"),
  },
];

export interface Bread {
  name: string;
  pack: string;
  group: GroupId;
  /** Other words a buyer might type. “Sliced” only where their own page or picture shows slices. */
  also?: string;
}

export type GroupId = "loaves" | "crumbs" | "buns" | "rolls" | "flat" | "sweet" | "pies";

export const GROUPS: { id: GroupId; name: string; short: string }[] = [
  { id: "loaves", name: "Loaves and toast", short: "Loaves" },
  { id: "buns", name: "Buns", short: "Buns" },
  { id: "rolls", name: "Rolls", short: "Rolls" },
  { id: "flat", name: "Pita, focaccia and muffins", short: "Pita & focaccia" },
  { id: "sweet", name: "Sweet rolls and pastries", short: "Sweet" },
  { id: "crumbs", name: "Croutons and crumbs", short: "Croutons" },
  { id: "pies", name: "Pies", short: "Pies" },
];

export const BREADS: Bread[] = [
  { name: "Pullman, Regular", pack: "24 oz loaf", group: "loaves", also: "white sliced sandwich enriched loaf" },
  { name: "Pullman", pack: "28 oz loaf", group: "loaves", also: "white sliced sandwich enriched loaf" },
  { name: "Texas Toast, Regular", pack: "24 oz loaf", group: "loaves", also: "thick cut sliced thick loaf" },
  { name: "Texas Toast", pack: "28 oz loaf", group: "loaves", also: "thick cut sliced thick loaf" },
  { name: "Texas Toast, Uncut Loaf", pack: "Whole loaf, not sliced", group: "loaves" },
  { name: "Wheat Bread Pullman", pack: "24 oz loaf", group: "loaves", also: "brown sliced loaf" },
  { name: "Wheat Bread", pack: "28 oz loaf", group: "loaves", also: "brown sliced loaf" },
  { name: "Wheat Bread, Regular", pack: "16 oz loaf", group: "loaves", also: "brown loaf" },
  { name: "Japanese Pullman", pack: "Sold by the loaf", group: "loaves", also: "shokupan sliced loaf" },
  { name: "Japanese Pullman, Half Loaf", pack: "Sold by the half loaf", group: "loaves", also: "shokupan sliced" },
  { name: "Japanese Pullman, Uncut", pack: "Whole loaf, not sliced", group: "loaves", also: "shokupan loaf" },
  { name: "Wheat Japanese Pullman", pack: "Sold by the loaf", group: "loaves", also: "shokupan sliced loaf" },
  { name: "Wheat Japanese Pullman, Half Loaf", pack: "Sold by the half loaf", group: "loaves", also: "shokupan sliced" },
  { name: "Sourdough Loaf", pack: "Sold by the loaf", group: "loaves", also: "sliced" },
  { name: "Wheat Raisin Loaf", pack: "Ask how it’s packed", group: "loaves", also: "sliced" },
  { name: "Butter Toast", pack: "16 oz pack", group: "loaves", also: "sliced" },
  { name: "Roman Meal", pack: "Regular loaf, Roman Meal brand", group: "loaves", also: "loaf" },
  { name: "Sungrain Whole Wheat", pack: "16 oz loaf, Sungrain brand", group: "loaves", also: "whole grain wheat loaf" },

  { name: "Croutons", pack: "16 oz bag", group: "crumbs" },
  { name: "Bread Crumbs", pack: "16 oz bag", group: "crumbs" },

  { name: "Hamburger Buns", pack: "6 to a pack, 12 oz", group: "buns", also: "burger plain" },
  { name: "Hamburger Buns with Seeds", pack: "6 to a pack", group: "buns", also: "burger" },
  { name: "King Hamburger Buns", pack: "5 inches across, 4 to a pack", group: "buns", also: "burger large big" },
  { name: "Wheat Hamburger Buns", pack: "6 to a pack", group: "buns", also: "burger" },
  { name: "Hot Dog Buns", pack: "6 to a pack", group: "buns", also: "plain" },
  { name: "Wheat Hot Dog Buns", pack: "6 to a pack", group: "buns" },
  { name: "Brioche Buns", pack: "4 to a pack", group: "buns", also: "burger" },
  { name: "King Sweet Buns", pack: "4 to a pack", group: "buns", also: "burger large" },
  { name: "Pan de Leche Bun", pack: "6 to a pack", group: "buns", also: "milk leche bread" },
  { name: "Stick Bun", pack: "6 to a pack", group: "buns" },

  { name: "Pan de Sal", pack: "10 to a pack", group: "rolls", also: "filipino bread" },
  { name: "Pan de Leche, Large", pack: "6 to a pack", group: "rolls", also: "milk leche filipino bread" },
  { name: "Pan de Leche, Small", pack: "9 to a pack", group: "rolls", also: "milk leche filipino bread" },
  { name: "Japanese Dinner Roll", pack: "12 to a pack", group: "rolls" },
  { name: "Wheat Dinner Roll", pack: "12 to a pack", group: "rolls" },
  { name: "Taro Rolls", pack: "12 to a pack", group: "rolls", also: "purple" },
  { name: "Butter Roll", pack: "Ask how it’s packed", group: "rolls" },
  { name: "Spanish Roll", pack: "Sold by the piece", group: "rolls", also: "filipino" },
  { name: "Spanish Roll, 4-pack", pack: "4 to a pack", group: "rolls", also: "filipino" },
  { name: "Raisin Roll", pack: "Sliced in 12 pieces", group: "rolls", also: "sliced" },

  { name: "Focaccia", pack: "By the piece, or by the sheet wholesale", group: "flat", also: "flatbread bread round sheet" },
  { name: "Pita Bread", pack: "9 inches across, sold by the piece", group: "flat", also: "flatbread pocket" },
  { name: "English Muffin, Regular", pack: "6 to a pack", group: "flat" },
  { name: "English Muffin, Wheat", pack: "6 to a pack", group: "flat" },

  { name: "Cinnamon Rolls", pack: "6 to a pack", group: "sweet" },
  { name: "Cream Cheese Roll", pack: "Sold by the piece", group: "sweet" },
  { name: "Cream Cheese Roll, 4-pack", pack: "4 to a pack", group: "sweet" },
  { name: "Kababayan Cupcakes", pack: "6 to a pack", group: "sweet", also: "filipino" },
  { name: "Apple Turnover", pack: "4 to a pack", group: "sweet" },
  { name: "Star Roll Butter", pack: "Ask how it’s packed", group: "sweet" },

  { name: "Pumpkin Pie", pack: "9 inches, sold by the piece", group: "pies" },
  { name: "Custard Pie", pack: "9 inches", group: "pies" },
  { name: "Pie Crust", pack: "9 inches, sold by the piece", group: "pies", also: "shell" },
];

export const bread = (name: string): Bread => {
  const found = BREADS.find((b) => b.name === name);
  if (!found) throw new Error(`No bread called ${name}`);
  return found;
};

export interface Cut {
  id: string;
  tab: string;
  /** The button, naming what it asks about. */
  ask: string;
  main: Bread;
  /** Published size, where there is one. */
  size?: string;
  note: string;
  art: string;
}

/** From the loaf to the crumb: one drawn loaf, taken further apart at each step. */
export const CUTS: Cut[] = [
  {
    id: "whole",
    tab: "Whole",
    ask: "Ask about this loaf",
    main: bread("Texas Toast, Uncut Loaf"),
    note: "A whole loaf, not sliced, so you cut it to suit your menu.",
    art: "a whole square loaf, not sliced",
  },
  {
    id: "toast",
    tab: "Toast",
    ask: "Ask about Texas Toast",
    main: bread("Texas Toast, Regular"),
    size: "24 oz loaf",
    note: "Comes in a 28 oz loaf too. Ask about slice thickness.",
    art: "the same loaf cut into thick slices that lean on each other",
  },
  {
    id: "sliced",
    tab: "Sliced",
    ask: "Ask about Pullman",
    main: bread("Pullman"),
    size: "28 oz loaf",
    note: "Our sliced white bread. We say it’s the first to sell out at local supermarkets.",
    art: "the same loaf cut into sandwich slices",
  },
  {
    id: "croutons",
    tab: "Croutons",
    ask: "Ask about croutons",
    main: bread("Croutons"),
    size: "16 oz bag",
    note: "Made from loaf bread, for salads and soup.",
    art: "the same loaf cut into croutons, in a clear bag with a red and a blue stripe",
  },
  {
    id: "crumbs",
    tab: "Crumbs",
    ask: "Ask about bread crumbs",
    main: bread("Bread Crumbs"),
    size: "16 oz bag",
    note: "Made from loaf bread, for breading and topping.",
    art: "the same loaf as bread crumbs, in a clear bag with a red and a blue stripe",
  },
];

/** The pack as it's shown: "4 to a pack" stays on one line. */
export const packLine = (b: Bread) => b.pack.replace(/\d+ to a pack/, (size) => size.replaceAll(" ", "\u00a0"));
