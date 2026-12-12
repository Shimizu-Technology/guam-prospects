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
  announcement: string;
  specials: MonthlySpecial[];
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
