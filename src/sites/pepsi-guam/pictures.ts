import { getPrivateImage } from "../../lib/privateAssets";
import type { WarmPhoto } from "../../kit/warmPhotos";
import { DRINKS, type Drink, type Product } from "./data";

export const SLUG = "pepsi-guam";
/** False in a build without the private pictures. Names in type stand in for the packages, and drawn glasses for the pour. */
export const PICTURES = getPrivateImage(SLUG, "valve") !== null;

/** What a picture shows, and how tall the real one stands in millimeters, so a can beside a bottle is the right size. */
export interface Shot {
  name: string;
  form: "bottle" | "can" | "glass" | "thing" | "logo";
  tall: number;
}
const bottle = (name: string, tall = 219): Shot => ({ name, form: "bottle", tall });
const can = (name: string): Shot => ({ name: `${name}-can`, form: "can", tall: 122 });
const glass = (name: string, tall = 150): Shot => ({ name, form: "glass", tall });

export const GATORADE = ["cool-blue", "fruit-punch", "lemon-lime", "orange", "glacier-freeze", "glacier-cherry"].map((flavor) => bottle(`gatorade-${flavor}`, 205));

/** The brand's own logo, for a syrup: a glass of the drink isn't the box it comes in. */
const logo = (brand: string): Shot => ({ name: `lens-${brand}`, form: "logo", tall: 0 });

/**
 * The real package for exactly the drink and size a row names. A row that isn't here has no good picture, so it stays in type.
 * pictures.test.mjs says what each picture shows and holds every row to it.
 */
export const SHOTS: Record<string, Shot[]> = {
  "pepsi-20oz": [bottle("pepsi-20oz")],
  "pepsi-cans": [can("pepsi")],
  "dr-pepper-20oz": [bottle("dr-pepper-20oz")],
  "dr-pepper-cans": [can("dr-pepper")],
  "aw-root-beer-20oz": [bottle("aw-20oz")],
  "aw-root-beer-cans": [can("aw")],
  "dew-cans": [can("dew")],
  "diet-dr-pepper-cans": [can("diet-dr-pepper")],
  "7up-cans": [can("seven-up")],
  "orange-crush-cans": [can("orange-crush")],
  "strawberry-crush-cans": [can("strawberry-crush")],
  "hawaiian-punch-cans": [can("hawaiian-punch")],
  "brisk-lemon-cans": [can("brisk-lemon")],
  "brisk-raspberry": [can("brisk-raspberry")],
  "baja-blast": [bottle("baja-blast-20oz")],
  gatorade: GATORADE,
  "gatorade-cool-blue": [GATORADE[0]!],
  "gatorade-fruit-punch": [GATORADE[1]!],
  "gatorade-lemon-lime": [GATORADE[2]!],
  "gatorade-orange": [GATORADE[3]!],
  "gatorade-frost-glacier-freeze": [GATORADE[4]!],
  "gatorade-frost-glacier-cherry": [GATORADE[5]!],
  "gatorade-fierce-blue-cherry": [bottle("gatorade-blue-cherry", 205)],
  "tropicana-punch": [glass("glass-tropicana")],
  "chamorro-punch": [glass("punch", 96)],
  "chamorro-cha": [glass("tea")],
  "sealed-tea": [glass("tea")],
  "sealed-water": [glass("water", 126)],
  "drinking-water": [glass("water", 126)],
  "hanom-water": [glass("water", 126)],
  ice: [{ name: "ice", form: "thing", tall: 100 }],
  "pepsi-bib": [logo("pepsi")],
  "dr-pepper-bib": [logo("dr-pepper")],
  "mug-bib": [logo("mug")],
  "dew-bib": [logo("dew")],
  "sugar-free-cola-base": [glass("glass-diet")],
  "lemon-lime-base": [glass("glass-lemonlime")],
  "lemonade-base": [glass("glass-lemonade")],
  "orange-lemon-lime-base": [glass("glass-orange")],
  co2: [{ name: "tank", form: "thing", tall: 219 }],
};
export const shotsOf = (item: Product): Shot[] => (PICTURES ? (SHOTS[item.id] ?? []) : []);

/** Where the drink starts and stops in a glass's picture, how wide it is at each, and what falls into it. Parts of the picture's own height and width. */
export interface Pour {
  full: string;
  empty: string;
  /** The logo on the front of the glass, which the drink rises behind. */
  printed?: string;
  /** The logo on the nozzle. A drink with no brand has its name there in type. */
  lens?: string;
  kind: "cola" | "dew" | "clear" | "lemonade";
  top: number;
  foot: number;
  /** Width of the drink at the top and at the foot, against the head's own picture. */
  wide: [top: number, foot: number];
}
const branded = (id: string, kind: Pour["kind"], top: number, foot: number, wide: Pour["wide"]): Pour => ({ full: `glass-${id}`, empty: `empty-${id}`, printed: `printed-${id}`, lens: `lens-${id}`, kind, top, foot, wide });
const plain = (id: string, kind: Pour["kind"]): Pour => ({ full: `glass-${id}`, empty: "empty-plain", kind, top: 0.102, foot: 0.915, wide: [0.98, 0.69] });
const POURS: Record<string, Pour> = {
  pepsi: branded("pepsi", "cola", 0.082, 0.927, [1, 0.69]),
  "dr-pepper": branded("dr-pepper", "cola", 0.03, 0.945, [1.13, 0.77]),
  mug: branded("mug", "cola", 0.068, 0.928, [0.98, 0.68]),
  "sugar-free-cola": plain("diet", "cola"),
  "lemon-lime": plain("lemonlime", "clear"),
  lemonade: plain("lemonade", "lemonade"),
  dew: branded("dew", "dew", 0.125, 0.945, [1, 0.71]),
};
export const pourOf = (drink: Drink): Pour => POURS[drink.id]!;

export const STREAM_SIZES = "80px";
export const LENS_SIZES = "120px";
/** How wide a glass is drawn on the counter, so the browser fetches the right one. */
export const GLASS_SIZES = "(min-width: 1024px) 300px, (min-width: 600px) 220px, 150px";

/** Every other drink's glass, fetched once the page has opened, so any of them pours the moment it's tapped. */
export const ALL_POURS: WarmPhoto[] = DRINKS.flatMap((drink) => {
  const { full, empty, printed, lens, kind } = pourOf(drink);
  return [
    ...[full, empty, printed].flatMap((name) => (name ? [{ name, sizes: GLASS_SIZES }] : [])),
    { name: `foam-${kind}`, sizes: GLASS_SIZES },
    { name: `stream-${kind}`, sizes: STREAM_SIZES },
    ...(lens ? [{ name: lens, sizes: LENS_SIZES }] : []),
  ];
});

/** How wide a package is drawn in a list. The shelves ask for the same files. */
export const PACK_SIZES = "80px";

/** What each page opens on, fetched once the first one has, so no page in the menu opens on empty shelves. */
export const OPENINGS: WarmPhoto[] = [
  { name: "splash" },
  { name: "hood", mobileName: "hood-phone" },
  { name: "tray", mobileName: "tray-phone" },
  { name: "valve", sizes: "(min-width: 1024px) 270px, 200px" },
  { name: "back-wide", mobileName: "back", sizes: "58vw" },
  ...ALL_POURS.filter(({ name }) => /^lens-|-pepsi$|-cola$/.test(name)),
  ...["pepsi-20oz", "pepsi-can", "dr-pepper-20oz", "dr-pepper-can", "aw-20oz", "aw-can", "dew-can", "seven-up-can"].map((name) => ({ name, sizes: PACK_SIZES })),
];
