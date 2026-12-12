import type { CatalogItem, ContactDesk } from "./types";

const numberFormatter = new Intl.NumberFormat("en-US");

export function formatCount(n: number): string {
  return numberFormatter.format(n);
}

export function pluralize(count: number, singular: string, plural?: string): string {
  const word = count === 1 ? singular : (plural ?? `${singular}s`);
  return `${formatCount(count)} ${word}`;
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
