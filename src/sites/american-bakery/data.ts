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
  what: string;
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
    what: "Our store at the mall",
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
  { id: "crumbs", name: "Croutons and crumbs", short: "Croutons" },
  { id: "flat", name: "Pita, focaccia and muffins", short: "Pita & focaccia" },
  { id: "sweet", name: "Sweet rolls and pastries", short: "Sweet" },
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
  { name: "Roman Meal", pack: "Regular loaf", group: "loaves", also: "loaf" },
  { name: "Sungrain Whole Wheat", pack: "16 oz loaf", group: "loaves", also: "whole grain wheat loaf" },

  { name: "Croutons", pack: "16 oz bag", group: "crumbs" },
  { name: "Bread Crumbs", pack: "16 oz bag", group: "crumbs" },

  { name: "Hamburger Buns", pack: "6 to a pack, 12 oz", group: "buns", also: "burger plain unseeded" },
  { name: "Hamburger Buns with Seeds", pack: "6 to a pack", group: "buns", also: "burger" },
  { name: "King Hamburger Buns", pack: "5 inches across, 4 to a pack", group: "buns", also: "burger large big" },
  { name: "Wheat Hamburger Buns", pack: "6 to a pack", group: "buns", also: "burger" },
  { name: "Hot Dog Buns", pack: "6 to a pack", group: "buns" },
  { name: "Wheat Hot Dog Buns", pack: "6 to a pack", group: "buns" },
  { name: "Brioche Buns", pack: "4 to a pack", group: "buns", also: "burger" },
  { name: "King Sweet Buns", pack: "4 to a pack", group: "buns", also: "burger large" },
  { name: "Pan de Leche Bun", pack: "6 to a pack", group: "buns", also: "milk leche" },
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
  main: Bread;
  /** Published size, where there is one. */
  size?: string;
  note: string;
  art: string;
}

/** The loaf from end to end, in the order it lies on the board. */
export const CUTS: Cut[] = [
  {
    id: "sliced",
    tab: "Sliced",
    main: bread("Pullman, Regular"),
    size: "24 oz loaf",
    note: "Our signature white bread. We call it “the first to sell out” at local supermarkets.",
    art: "a white loaf cut into thick slices, standing in a row on the board",
  },
  {
    id: "thick",
    tab: "Thick",
    main: bread("Texas Toast, Regular"),
    size: "24 oz loaf",
    note: "Cut thick, for toast.",
    art: "a golden loaf with three thick slices leaning in front of it",
  },
  {
    id: "whole",
    tab: "Whole",
    main: bread("Texas Toast, Uncut Loaf"),
    size: "Whole loaf",
    note: "Not sliced, so you cut it as thick as you like.",
    art: "a long golden loaf with a row of domes along its top, not cut anywhere",
  },
  {
    id: "croutons",
    tab: "Croutons",
    main: bread("Croutons"),
    size: "16 oz bag",
    note: "For salads and soup.",
    art: "a pile of croutons",
  },
  {
    id: "crumbs",
    tab: "Crumbs",
    main: bread("Bread Crumbs"),
    size: "16 oz bag",
    note: "For breading, topping and binding.",
    art: "a heap of bread crumbs",
  },
];
