import { createContext, useContext } from "react";
import type {
  AdminOverrides,
  BreakUiMode,
  CatalogData,
  CatalogItem,
  CatalogMeta,
  CatalogZone,
  ContactDesk,
  DistributorSiteConfig,
  HoursRow,
  MonthlySpecial,
  QuoteListItem,
  SiteUpdate,
  SystemSheet,
} from "./types";

export interface DistributorContextValue {
  site: DistributorSiteConfig;
  basePath: string;
  catalog: CatalogData | null;
  /** "idle" until a page asks for the catalog (keeps the full list off the home page's first load). */
  catalogStatus: "idle" | "loading" | "ready" | "error";
  catalogItems: CatalogItem[];
  /** Counts summarized at build time, available before the catalog loads. */
  catalogMeta: CatalogMeta;
  requestCatalog: () => void;
  zoneFor: (category: string) => CatalogZone | undefined;
  desks: ContactDesk[];
  hours: HoursRow[];
  /** The business's published sheets (`system.sheets`), or the break-ui fixtures in dev. */
  sheets: SystemSheet[];
  announcement: string;
  specials: MonthlySpecial[];
  /** Dated updates: posted in the admin preview first, then the site's own, newest first. */
  updates: SiteUpdate[];
  hasAdminOverrides: boolean;
  overrides: AdminOverrides;
  updateOverrides: (updater: (prev: AdminOverrides) => AdminOverrides) => boolean;
  resetOverrides: () => void;
  quoteItems: QuoteListItem[];
  addToQuote: (item: CatalogItem, quantity?: number, deskId?: string, note?: string) => void;
  updateQuoteItem: (itemId: string, quantity: number, note?: string) => void;
  removeFromQuote: (itemId: string) => void;
  clearQuote: () => void;
  activePriceItem: CatalogItem | null;
  openPriceRequest: (item: CatalogItem) => void;
  closePriceRequest: () => void;
  /** A published sheet the visitor asked for (sites with `system.sheets`). */
  activeSheet: SystemSheet | null;
  openSheetRequest: (code: string) => void;
  closeSheetRequest: () => void;
  quoteSheetOpen: boolean;
  setQuoteSheetOpen: (open: boolean) => void;
  toastMessage: string | null;
  showToast: (message: string) => void;
  breakUiMode: BreakUiMode;
  setBreakUiMode: (mode: BreakUiMode) => void;
}

export const DistributorContext = createContext<DistributorContextValue | null>(null);

export function useDistributor(): DistributorContextValue {
  const ctx = useContext(DistributorContext);
  if (!ctx) {
    throw new Error("useDistributor must be used within a DistributorProvider");
  }
  return ctx;
}
