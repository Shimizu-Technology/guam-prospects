/**
 * Dev-only `break-ui` fixtures for the concept gallery on `/` (`?data=worst` and friends).
 * Never rendered in production builds (gated by `import.meta.env.DEV` in ShimizuLanding).
 * The numbers show that many entries. A clone without studio data gets invented ones with no drawing.
 */
export interface ShowcaseEntry {
  id: string;
  name: string;
  kind: string;
  href: string;
  external: boolean;
  phone: boolean;
  desktop: boolean;
  /** Fixtures only: whose drawing to borrow. */
  card?: string;
}

export const BREAK_UI_MODES = ["live", "worst", "6", "13", "17", "21", "30", "missing", "one", "empty"] as const;
export type BreakUiMode = (typeof BREAK_UI_MODES)[number];

const WORST: Omit<ShowcaseEntry, "id" | "phone" | "desktop">[] = [
  {
    name: "Pacific Islands Wholesale Food & Beverage Distribution Cooperative of Micronesia",
    kind: "Wholesale food, beverage and general merchandise distributor concept",
    href: "/pacific-islands-wholesale/",
    external: false,
  },
  { name: "J&R", kind: "Hardware concept", href: "https://jr.shimizu-technology.com/", external: true },
  {
    name: "Hafa Adai Kustomer Kare & Kommunity Kollaborative Konsultants",
    kind: "Concept",
    href: "/hafa-adai/",
    external: false,
  },
  { name: "Tåsi Paddle — Island Supply Co.", kind: "Surf shop", href: "https://example.com/", external: true },
  { name: "株式会社グアム食品流通センター", kind: "Distributor concept", href: "/guam-shokuhin/", external: false },
  { name: "Ünïcödé Bäkery & Café 🥐", kind: "Bakery concept", href: "/bakery/", external: false },
  { name: "Inarajan-Merizo-Umatac-Talofofo Community Health Partnership", kind: "Nonprofit concept", href: "/health/", external: false },
  { name: "X", kind: "", href: "/x/", external: false },
  { name: "Guam Pest Control and Termite Treatment Specialists LLC", kind: "Service business concept", href: "/pest/", external: false },
  { name: "Manåmko’ Day Center", kind: "Nonprofit concept", href: "https://example.org/", external: true },
];

export function showcaseFixture(mode: BreakUiMode, live: ShowcaseEntry[]): ShowcaseEntry[] {
  const invented = (i: number): ShowcaseEntry => ({ ...WORST[i % WORST.length]!, id: `fixture-${i}`, phone: false, desktop: false });
  switch (mode) {
    case "live":
      return live;
    case "empty":
      return [];
    case "one":
      return [live[0] ?? invented(1)];
    case "missing":
      // One with only its screenshot, one with neither, among the rest.
      return live.map((e, i) => (i === 1 ? { ...e, card: "none", phone: true } : i === 2 ? { ...e, card: "none", phone: false } : e));
    case "worst":
      return WORST.map((_, i) => ({ ...invented(i), ...(i % 3 === 0 && live[i] ? { card: live[i].id } : {}) }));
    default: {
      // Any number: the live ones, then the live drawings again under other names.
      const n = Number(mode);
      return Array.from({ length: n }, (_, i) => live[i] ?? { ...invented(i), ...(live.length && i % 5 ? { card: live[i % live.length]!.id } : {}) });
    }
  }
}
