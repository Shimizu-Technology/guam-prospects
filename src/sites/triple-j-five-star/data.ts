export const SLUG = "triple-j-five-star";
export const BASE = `/${SLUG}`;
export const CAB = "Certified Angus Beef®";
export const SERIES = "https://www.youtube.com/@TripleJFiveStarWholesale/videos";
export const DIVISIONS = "https://www.triplej.net/about-us/divisions";
export const HEAD_OFFICE = "https://www.triplej.net/contact-us";

const episode = (id: string) => `https://www.youtube.com/watch?v=${id}`;

export interface Dish {
  name: string;
  watch: string;
}

export interface Cut {
  kind: "cut";
  id: string;
  name: string;
  /** How it reads mid-sentence. */
  said: string;
  dishes: Dish[];
  /** Other words a kitchen would type. */
  also: string;
  /** A choice the videos show, so sales can answer in one go. */
  choice?: string;
}

export interface Brand {
  kind: "brand";
  id: string;
  /** Written the way the parent company's page writes it. */
  name: string;
  also: string;
}

export type Item = Cut | Brand;

/** Every cut here has its own episode, and Certified Angus Beef is named in each one. */
export const CUTS: Cut[] = [
  {
    kind: "cut",
    id: "tenderloin",
    name: "Tenderloin",
    said: "tenderloin",
    dishes: [
      { name: "Holiday tenderloin", watch: episode("rU1CQ02ZJCI") },
      { name: "Beef Wellington", watch: episode("TjIN-c4kQ3Q") },
    ],
    also: "filet mignon fillet roast steak",
  },
  {
    kind: "cut",
    id: "brisket",
    name: "Brisket",
    said: "brisket",
    dishes: [
      { name: "Smoked brisket", watch: episode("bcZ0pU7svd8") },
      { name: "Brisket on focaccia", watch: episode("AYnybjVMlIA") },
      { name: "Muffuletta", watch: episode("0UYvU-ErVkU") },
      { name: "Tinala’ katne", watch: episode("5R5kn0T_4IQ") },
    ],
    also: "bbq barbecue smoker sandwich dried beef tinalak",
  },
  {
    kind: "cut",
    id: "tomahawk",
    name: "Tomahawk",
    said: "tomahawk",
    dishes: [
      { name: "Grilled tomahawk", watch: episode("wma4lj4kbqk") },
      { name: "Two-bone tomahawk", watch: episode("tTO-bmGQ7bo") },
    ],
    also: "steak bone in rib eye ribeye",
    choice: "One bone or two?",
  },
  {
    kind: "cut",
    id: "patties",
    name: "Beef patties",
    said: "beef patties",
    dishes: [
      { name: "Loco moco", watch: episode("bPvfLFFRBkU") },
    ],
    also: "hamburger hamburgers burger burgers patty ground beef",
  },
  {
    kind: "cut",
    id: "rib-roast",
    name: "Ribeye roast",
    said: "ribeye roast",
    dishes: [{ name: "Holiday rib roast", watch: episode("Jh8xR6nhNU4") }],
    also: "prime rib rib eye",
  },
  {
    kind: "cut",
    id: "ribeye",
    name: "Ribeye",
    said: "ribeye",
    dishes: [{ name: "Teppanyaki", watch: episode("qBeaEvcKcXk") }],
    also: "steak rib eye tappanyaki japanese",
  },
  {
    kind: "cut",
    id: "strip",
    name: "Strip loin",
    said: "strip loin",
    dishes: [{ name: "Strip loin, kalbi style", watch: episode("EeUD04PYsnE") }],
    also: "new york strip steak ny striploin korean",
  },
  {
    kind: "cut",
    id: "tri-tip",
    name: "Tri-tip",
    said: "tri-tip",
    dishes: [{ name: "Tri-tip kalbi", watch: episode("U9Ot6Wy_HPA") }],
    also: "korean tritip",
  },
  {
    kind: "cut",
    id: "t-bone",
    name: "T-bone",
    said: "T-bone",
    dishes: [{ name: "T-bone over live fire", watch: episode("GWgjsQkIELY") }],
    also: "steak tbone",
  },
  {
    kind: "cut",
    id: "short-rib",
    name: "Short rib",
    said: "short rib",
    dishes: [{ name: "Short rib bourguignon", watch: episode("MTu0ozeAbdM") }],
    also: "short ribs braise",
    choice: "Bone-in or boneless?",
  },
];

/** The thirteen names in the parent company's own list, in its order. */
export const BRANDS: Brand[] = [
  { kind: "brand", id: "cab", name: CAB, also: "beef steak" },
  { kind: "brand", id: "simplot", name: "Simplot", also: "potato potatoes fries french fry" },
  { kind: "brand", id: "hereford", name: "Hereford", also: "beef" },
  { kind: "brand", id: "pauls", name: "Pauls", also: "paul's milk dairy" },
  { kind: "brand", id: "california-sunshine", name: "California Sunshine Milk", also: "dairy" },
  { kind: "brand", id: "tyson", name: "Tyson", also: "chicken poultry wings nuggets" },
  { kind: "brand", id: "dreyers", name: "Dreyer’s", also: "dreyers ice cream dessert" },
  { kind: "brand", id: "kraft", name: "Kraft", also: "cheese mayo mayonnaise dressing" },
  { kind: "brand", id: "hormel", name: "Hormel Foods", also: "spam bacon ham pepperoni pork" },
  { kind: "brand", id: "hawaii-water", name: "Hawaii Water", also: "bottled drinking" },
  { kind: "brand", id: "pampangas", name: "Pampanga’s Best", also: "pampangas tocino longganisa longanisa filipino pork" },
  { kind: "brand", id: "saags", name: "Saag’s", also: "saags sausage deli" },
  { kind: "brand", id: "nathans", name: "Nathan’s famous hotdogs", also: "nathans hot dog dogs hotdog frank franks wiener" },
];

export const ITEMS: Item[] = [...CUTS, ...BRANDS];
export const cutById = (id: string) => CUTS.find((c) => c.id === id) as Cut;

/** The words that are really on the page for an item. CAB counts: it's how a kitchen says Certified Angus Beef. */
export const shownText = (item: Item) => (item.kind === "cut" ? [item.name, CAB, "CAB", ...item.dishes.map((d) => d.name)].join(" ") : item.id === "cab" ? `${CAB} CAB` : item.name);
export const searchText = (item: Item) => `${shownText(item)} ${item.also}${item.kind === "cut" ? " meat" : ""}`;
