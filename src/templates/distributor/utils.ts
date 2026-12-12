import type { CatalogItem, ContactDesk, DistributorSiteConfig, HoursGroup, HoursRow } from "./types";

const numberFormatter = new Intl.NumberFormat("en-US");

export function formatCount(n: number): string {
  return numberFormatter.format(n);
}

export function pluralize(count: number, singular: string, plural?: string): string {
  const word = count === 1 ? singular : (plural ?? `${singular}s`);
  return `${formatCount(count)} ${word}`;
}

/**
 * How an item is named in messages: its item number when the catalog has one,
 * otherwise its brand and description.
 */
export function itemRef(item: Pick<CatalogItem, "itemNumber" | "description" | "brand">): string {
  if (item.itemNumber.trim()) return `#${item.itemNumber}`;
  return [item.brand.trim(), item.description.trim()].filter(Boolean).join(" ");
}

/** Normalize phone digits for tel: links */
export function toTelHref(phone: string): string {
  const cleaned = phone.replace(/[^\d+]/g, "");
  return cleaned ? `tel:${cleaned}` : "";
}

/** Normalize phone digits for https://wa.me/<digits> links */
export function toWhatsAppHref(whatsapp: string, prefillText?: string): string {
  const digits = whatsapp.replace(/\D/g, "");
  if (!digits) return "";
  const base = `https://wa.me/${digits}`;
  if (!prefillText) return base;
  return `${base}?text=${encodeURIComponent(prefillText)}`;
}

export function toMailtoHref(email: string, subject?: string, body?: string): string {
  const trimmed = email.trim();
  if (!trimmed) return "";
  const params = new URLSearchParams();
  if (subject) params.set("subject", subject);
  if (body) params.set("body", body);
  const query = params.toString();
  return query ? `mailto:${trimmed}?${query}` : `mailto:${trimmed}`;
}

export function toGoogleMapsUrl(mapQuery: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;
}

/**
 * Resolve which contact desk handles a given catalog item or category.
 * Falls back cleanly to the first desk if no explicit match is found.
 */
export function resolveDeskForItem(
  item: Pick<CatalogItem, "category" | "description">,
  desks: ContactDesk[],
): ContactDesk | undefined {
  if (desks.length === 0) return undefined;

  const descLower = item.description.toLowerCase();
  const catLower = item.category.toLowerCase();

  // Check if a produce desk matches produce/chilled keywords
  const produceDesk = desks.find(
    (d) =>
      d.id === "produce" ||
      d.categories.some((c) => c.toLowerCase().includes("produce")),
  );
  if (
    produceDesk &&
    (catLower.includes("produce") ||
      catLower.includes("chilled") ||
      /\b(fresh\s+produce|lettuce|ice\s+cream)\b/i.test(descLower))
  ) {
    return produceDesk;
  }

  const exactMatch = desks.find((desk) =>
    desk.categories.some((c) => c.toLowerCase() === catLower),
  );
  if (exactMatch) return exactMatch;

  return desks[0];
}

/**
 * Fast multi-token case-insensitive search across itemNumber, description, brand, and packSize.
 */
export function matchesCatalogQuery(item: CatalogItem, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const tokens = q.split(/\s+/).filter(Boolean);
  const haystack = `${item.itemNumber} ${item.description} ${item.brand} ${item.packSize} ${item.category}`.toLowerCase();
  return tokens.every((token) => haystack.includes(token));
}

export function formatPackSummary(packSize: string, uom: string): string {
  const p = packSize.trim();
  const u = uom.trim();
  if (p && u) return `${p} · ${u}`;
  return p || u || "Standard pack";
}

export function formatDisplayDate(isoDate: string): string {
  if (!isoDate) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate;
  const [, y, m, d] = match;
  const date = new Date(Number(y), Number(m) - 1, Number(d));
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

/**
 * Runs `task` once the first screen painted after `since` (a `performance.now()` time) has
 * settled: 100ms after the last largest-contentful-paint entry from then on (text can paint a
 * frame before the photo), or after `fallbackMs` where the browser doesn't report one. Once that
 * has happened in this page load (Chrome stops reporting after the first input), later calls,
 * such as returning to the home page, run on the next task. Work that can wait for the first screen (fonts for
 * secondary text, sections further down) starts here, so it never holds that screen back.
 */
let firstScreenSettled = false;

export function afterFirstPaint(task: () => void, since: number, fallbackMs = 1200): () => void {
  if (typeof window === "undefined") return () => {};
  if (firstScreenSettled) {
    const next = window.setTimeout(task, 0);
    return () => window.clearTimeout(next);
  }
  let done = false;
  let settle = 0;
  let observer: PerformanceObserver | null = null;
  const run = () => {
    if (done) return;
    done = true;
    observer?.disconnect();
    window.clearTimeout(settle);
    window.clearTimeout(fallback);
    firstScreenSettled = true;
    task();
  };
  if (typeof PerformanceObserver !== "undefined" && PerformanceObserver.supportedEntryTypes?.includes("largest-contentful-paint")) {
    observer = new PerformanceObserver((list) => {
      if (!list.getEntries().some((entry) => entry.startTime >= since)) return;
      window.clearTimeout(settle);
      settle = window.setTimeout(run, 100);
    });
    observer.observe({ type: "largest-contentful-paint", buffered: true });
  }
  const fallback = window.setTimeout(run, observer ? fallbackMs : 120);
  return () => {
    done = true;
    observer?.disconnect();
    window.clearTimeout(settle);
    window.clearTimeout(fallback);
  };
}

/**
 * Runs `task` a little after the page has loaded, when the browser is idle, and returns a
 * cleanup that cancels it. Used to warm code that isn't needed for the first paint.
 */
export function whenIdle(task: () => void, delayAfterLoad = 2500): () => void {
  if (typeof window === "undefined") return () => {};
  let timer = 0;
  let idle = 0;
  const schedule = () => {
    timer = window.setTimeout(() => {
      if (typeof window.requestIdleCallback === "function") {
        idle = window.requestIdleCallback(task, { timeout: 4000 });
      } else {
        task();
      }
    }, delayAfterLoad);
  };
  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
  return () => {
    window.removeEventListener("load", schedule);
    window.clearTimeout(timer);
    if (idle && typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(idle);
  };
}

function parseIsoDate(isoDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const [, y, m, d] = match;
  const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)));
  return Number.isNaN(date.getTime()) ? null : date;
}

/** A calendar date in the parts a board or list prints: "THU", "DEC", "10", "Thursday, December 10, 2026". */
export function dateParts(isoDate: string) {
  const date = parseIsoDate(isoDate);
  if (!date) return null;
  const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...opts }).format(date);
  return {
    weekday: fmt({ weekday: "short" }),
    month: fmt({ month: "short" }),
    day: String(date.getUTCDate()).padStart(2, "0"),
    dayNumber: date.getUTCDate(),
    year: date.getUTCFullYear(),
    long: fmt({ weekday: "long", month: "long", day: "numeric", year: "numeric" }),
    short: fmt({ weekday: "short", month: "short", day: "numeric" }),
  };
}

/** ISO dates compare as strings. */
export function isOnOrAfter(isoDate: string, since: string): boolean {
  return Boolean(isoDate) && Boolean(since) && isoDate >= since;
}

/**
 * The hour sets a page prints. Sites with `hoursGroups` show each set; the first set's
 * rows are the editable main hours (so admin changes show there).
 */
export function hoursGroupsFor(site: DistributorSiteConfig, hours: HoursRow[]): HoursGroup[] {
  const groups = site.hoursGroups ?? [];
  if (groups.length === 0) return [{ id: "main", label: "Hours", rows: hours }];
  return groups.map((g, idx) => (idx === 0 ? { ...g, rows: hours } : g));
}

/** "Today" for dated fixtures: the day the site's dates were checked, else the real date. */
export function referenceDate(site: DistributorSiteConfig): string {
  return site.signatureMoment?.asOf ?? new Date().toISOString().slice(0, 10);
}

/** Whether a scroll-triggered entrance may play (motion allowed and IntersectionObserver present). */
export function motionAllowed(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  return typeof IntersectionObserver !== "undefined";
}

/** The zone's short name from a timezone label ("Guam time · ChST" → "ChST"). */
export function zoneShort(label: string): string {
  return label.split("·").pop()?.trim() || label;
}
