export const SLUG = "triple-j-five-star";
export const BASE = `/${SLUG}`;
export const CAB = "Certified Angus Beef®";
export const SERIES = "https://www.youtube.com/@TripleJFiveStarWholesale/videos";
export const DIVISIONS = "https://www.triplej.net/about-us/divisions";
export const HEAD_OFFICE = "https://www.triplej.net/contact-us";

const episode = (id: string) => `https://www.youtube.com/watch?v=${id}`;

export interface Dish {
  name: string;
  /** Beside the cut's own name, where saying it again only takes room. */
  short?: string;
  watch: string;
}

export interface Cut {
  kind: "cut";
  id: string;
  name: string;
  /** How it reads mid-sentence. */
  said: string;
  dishes: Dish[];
}

export interface Brand {
  kind: "brand";
  id: string;
  /** Written the way the parent company's page writes it. */
  name: string;
  /** The name people use for it. */
  short: string;
  /** What to ask for when only the name was given. Without it, the question is which products there are. */
  itself?: string;
}

/** A dish with a video of its own where nothing published names a cut we list. Search finds it. */
export interface Episode {
  kind: "episode";
  id: string;
  name: string;
  said: string;
  watch: string;
  /** The beef cut up in the video. Rule that out and the video goes too. */
  shows: string[];
}

export type Item = Cut | Brand | Episode;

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
  },
  {
    kind: "cut",
    id: "brisket",
    name: "Brisket",
    said: "brisket",
    dishes: [
      { name: "Smoked brisket", short: "Smoked", watch: episode("bcZ0pU7svd8") },
      { name: "Brisket on focaccia", short: "On focaccia", watch: episode("AYnybjVMlIA") },
      { name: "Tinala’ katne", watch: episode("5R5kn0T_4IQ") },
      { name: "Muffuletta", watch: episode("0UYvU-ErVkU") },
    ],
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
  },
  { kind: "cut", id: "patties", name: "Beef patties", said: "beef patties", dishes: [{ name: "Loco moco", watch: episode("bPvfLFFRBkU") }] },
  { kind: "cut", id: "ribeye", name: "Ribeye", said: "ribeye", dishes: [{ name: "Teppanyaki", watch: episode("qBeaEvcKcXk") }] },
  { kind: "cut", id: "rib-roast", name: "Ribeye roast", said: "ribeye roast", dishes: [{ name: "Holiday rib roast", watch: episode("Jh8xR6nhNU4") }] },
  { kind: "cut", id: "strip", name: "Strip loin", said: "strip loin", dishes: [{ name: "Strip loin, kalbi style", watch: episode("EeUD04PYsnE") }] },
  { kind: "cut", id: "tri-tip", name: "Tri-tip", said: "tri-tip", dishes: [{ name: "Tri-tip kalbi", watch: episode("U9Ot6Wy_HPA") }] },
  { kind: "cut", id: "t-bone", name: "T-bone", said: "T-bone", dishes: [{ name: "T-bone over live fire", watch: episode("GWgjsQkIELY") }] },
  { kind: "cut", id: "short-rib", name: "Short rib", said: "short rib", dishes: [{ name: "Short rib bourguignon", watch: episode("MTu0ozeAbdM") }] },
];

/** The thirteen names in the parent company's own list, in its order. */
export const BRANDS: Brand[] = [
  { kind: "brand", id: "cab", name: CAB, short: CAB },
  { kind: "brand", id: "simplot", name: "Simplot", short: "Simplot" },
  { kind: "brand", id: "hereford", name: "Hereford", short: "Hereford" },
  { kind: "brand", id: "pauls", name: "Pauls", short: "Pauls" },
  { kind: "brand", id: "california-sunshine", name: "California Sunshine Milk", short: "California Sunshine", itself: "California Sunshine Milk" },
  { kind: "brand", id: "tyson", name: "Tyson", short: "Tyson" },
  { kind: "brand", id: "dreyers", name: "Dreyer’s", short: "Dreyer’s" },
  { kind: "brand", id: "kraft", name: "Kraft", short: "Kraft" },
  { kind: "brand", id: "hormel", name: "Hormel Foods", short: "Hormel" },
  { kind: "brand", id: "hawaii-water", name: "Hawaii Water", short: "Hawaii Water", itself: "Hawaii Water" },
  { kind: "brand", id: "pampangas", name: "Pampanga’s Best", short: "Pampanga’s Best" },
  { kind: "brand", id: "saags", name: "Saag’s", short: "Saag’s" },
  { kind: "brand", id: "nathans", name: "Nathan’s Famous hotdogs", short: "Nathan’s", itself: "Nathan’s Famous hotdogs" },
];

export const EPISODES: Episode[] = [
  { kind: "episode", id: "carpaccio", name: "Carpaccio", said: "carpaccio", watch: episode("fchkXxvickQ"), shows: ["tenderloin", "cab"] },
  { kind: "episode", id: "lasagna", name: "Lasagna", said: "lasagna", watch: episode("EAD2m5gEICM"), shows: ["patties", "cab"] },
];

export const ITEMS: Item[] = [...CUTS, ...BRANDS, ...EPISODES];
export const itemById = (id: string) => ITEMS.find((i) => i.id === id) as Item;
/** The episodes a cut is listed with, less any they've turned down. */
export const dishesFor = (cut: Cut, undish?: Set<string>, alone = false) => (alone ? [] : cut.dishes.filter((d) => !undish?.has(d.name)));
export const cutById = (id: string) => CUTS.find((c) => c.id === id) as Cut;

/** The photo beside a cut is of its first dish. Someone who asks for another one ("muffuletta", "two-bone tomahawk") sees the cut without it. */
export function anotherDish(cut: Cut, pieces: { is: { is: string; ids?: string[] }; words: string[] }[] = []): boolean {
  const wordsIn = (text = "") => text.toLowerCase().split(/[^\p{L}]+/u).filter(Boolean);
  const first = wordsIn(cut.dishes[0]?.name);
  return pieces.some(({ is, words }) => is.is === "dish" && is.ids?.includes(cut.id) && wordsIn(words.join(" ")).some((word) => !first.includes(word)));
}
