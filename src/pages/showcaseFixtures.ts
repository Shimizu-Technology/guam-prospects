/**
 * Dev-only `break-ui` fixtures for the concept gallery on `/` (`?data=worst` and friends).
 * Never rendered in production builds (gated by `import.meta.env.DEV` in ShimizuLanding).
 * Thumbnails reuse whatever live entries have, so a clone without studio data still
 * exercises the missing-thumbnail layouts.
 */
export interface ShowcaseEntry {
  id: string;
  name: string;
  kind: string;
  href: string;
  external: boolean;
  phone: boolean;
  desktop: boolean;
}

export const BREAK_UI_MODES = ["live", "worst", "ten", "missing", "one", "empty"] as const;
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
  // Borrow a live entry's thumbnails by index (cycling), or none when there is no live data.
  const borrow = (i: number) => {
    const from = live.length ? live[i % live.length] : undefined;
    return { id: from?.id ?? `fixture-${i}`, phone: from?.phone ?? false, desktop: from?.desktop ?? false };
  };
  switch (mode) {
    case "live":
      return live;
    case "empty":
      return [];
    case "one":
      return [{ ...WORST[1]!, ...borrow(0) }];
    case "missing":
      // Every thumbnail combination: both, desktop only, phone only, neither.
      return WORST.slice(0, 4).map((e, i) => {
        const b = borrow(i);
        return { ...e, ...b, phone: b.phone && (i === 0 || i === 2), desktop: b.desktop && i < 2 };
      });
    case "worst":
      return WORST.slice(0, 6).map((e, i) => ({ ...e, ...borrow(i), ...(i === 3 ? { phone: false } : {}) }));
    case "ten":
      return WORST.map((e, i) => ({ ...e, ...borrow(i), ...(i % 4 === 3 ? { desktop: false } : {}) }));
  }
}
