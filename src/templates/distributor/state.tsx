import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useSearchParams } from "react-router";
import { WORST_CASE_CATALOG_ITEMS, WORST_CASE_DESKS, WORST_CASE_SHEETS } from "./breakUiFixtures";
import { DistributorContext, type DistributorContextValue } from "./context";
import type {
  AdminOverrides,
  BreakUiMode,
  CatalogData,
  CatalogItem,
  CatalogMeta,
  DistributorSiteConfig,
  QuoteListItem,
} from "./types";
import { itemRef, resolveDeskForItem } from "./utils";

const DEFAULT_OVERRIDES: AdminOverrides = {
  announcement: "",
  hours: null,
  desks: null,
  specials: [],
  updates: [],
};

function storageKey(slug: string, suffix: string): string {
  return `guam-prospects:${slug}:${suffix}`;
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<T>;
    if (typeof fallback === "object" && fallback !== null && !Array.isArray(fallback)) {
      return { ...fallback, ...parsed };
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function safeRemoveKey(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
}

export function DistributorProvider({
  site,
  basePath,
  catalogMeta,
  loadCatalog,
  children,
}: {
  site: DistributorSiteConfig;
  basePath: string;
  catalogMeta: CatalogMeta;
  loadCatalog: () => Promise<CatalogData>;
  children: ReactNode;
}) {
  const adminKey = storageKey(site.slug, "admin-v1");
  const quoteKey = storageKey(site.slug, "quote-v1");

  const [catalog, setCatalog] = useState<CatalogData | null>(null);
  const [catalogStatus, setCatalogStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const catalogRequestedRef = useRef(false);
  const [overrides, setOverrides] = useState<AdminOverrides>(() =>
    safeReadJson<AdminOverrides>(adminKey, DEFAULT_OVERRIDES),
  );
  // Latest overrides, so an admin write can report its storage result synchronously.
  const overridesRef = useRef(overrides);
  overridesRef.current = overrides;
  const [quoteItems, setQuoteItems] = useState<QuoteListItem[]>(() =>
    safeReadJson<QuoteListItem[]>(quoteKey, []),
  );
  const [activePriceItem, setActivePriceItem] = useState<CatalogItem | null>(null);
  const [quoteSheetOpen, setQuoteSheetOpen] = useState(false);
  const [activeSheetCode, setActiveSheetCode] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [searchParams, setSearchParams] = useSearchParams();
  const breakUiMode: BreakUiMode = useMemo(() => {
    if (!import.meta.env.DEV) return "live";
    const param = searchParams.get("data");
    if (param === "worst" || param === "empty" || param === "one") return param;
    return "live";
  }, [searchParams]);

  const setBreakUiMode = useCallback(
    (mode: BreakUiMode) => {
      if (!import.meta.env.DEV) return;
      const next = new URLSearchParams(searchParams);
      if (mode === "live") {
        next.delete("data");
      } else {
        next.set("data", mode);
      }
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams],
  );

  // Load the catalog only when a page needs it, so the home page's first paint
  // never waits on (or competes with) the full product list.
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const requestCatalog = useCallback(() => {
    if (catalogRequestedRef.current) return;
    catalogRequestedRef.current = true;
    setCatalogStatus("loading");
    loadCatalog()
      .then((data) => {
        if (!mountedRef.current) return;
        setCatalog(data);
        setCatalogStatus("ready");
      })
      .catch(() => {
        if (!mountedRef.current) return;
        catalogRequestedRef.current = false;
        setCatalogStatus("error");
      });
  }, [loadCatalog]);

  const zoneFor = useCallback(
    (category: string) => site.zones.find((z) => z.category === category),
    [site.zones],
  );

  // Sync admin preview overrides across tabs on the same device
  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key === adminKey) {
        setOverrides(safeReadJson<AdminOverrides>(adminKey, DEFAULT_OVERRIDES));
      }
      if (event.key === quoteKey) {
        setQuoteItems(safeReadJson<QuoteListItem[]>(quoteKey, []));
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [adminKey, quoteKey]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2800);
  }, []);

  const updateOverrides = useCallback(
    (updater: (prev: AdminOverrides) => AdminOverrides) => {
      const next = updater(overridesRef.current);
      overridesRef.current = next;
      setOverrides(next);
      return safeWriteJson(adminKey, next);
    },
    [adminKey],
  );

  const resetOverrides = useCallback(() => {
    safeRemoveKey(adminKey);
    setOverrides(DEFAULT_OVERRIDES);
  }, [adminKey]);

  const effectiveDesks = useMemo(() => {
    if (import.meta.env.DEV && breakUiMode === "worst") return WORST_CASE_DESKS;
    if (import.meta.env.DEV && breakUiMode === "one") {
      const base = overrides.desks ?? site.desks;
      return base.slice(0, 1);
    }
    if (import.meta.env.DEV && breakUiMode === "empty") return [];
    return overrides.desks && overrides.desks.length > 0 ? overrides.desks : site.desks;
  }, [breakUiMode, overrides.desks, site.desks]);

  const effectiveHours = useMemo(() => {
    return overrides.hours && overrides.hours.length > 0 ? overrides.hours : site.hours;
  }, [overrides.hours, site.hours]);

  const effectiveCatalogItems = useMemo(() => {
    if (import.meta.env.DEV && breakUiMode === "worst") return WORST_CASE_CATALOG_ITEMS;
    if (import.meta.env.DEV && breakUiMode === "empty") return [];
    if (import.meta.env.DEV && breakUiMode === "one") {
      const first = catalog?.items[0];
      return first ? [first] : [];
    }
    return catalog?.items ?? [];
  }, [breakUiMode, catalog]);

  const hasAdminOverrides = useMemo(() => {
    return Boolean(
      overrides.announcement.trim() ||
        overrides.hours !== null ||
        overrides.desks !== null ||
        overrides.specials.length > 0 ||
        overrides.updates.length > 0,
    );
  }, [overrides]);

  const addToQuote = useCallback(
    (item: CatalogItem, quantity = 1, deskId?: string, note = "") => {
      const resolvedDeskId =
        deskId ?? resolveDeskForItem(item, effectiveDesks)?.id ?? site.desks[0]?.id ?? "sales";
      setQuoteItems((prev) => {
        const existing = prev.find((q) => q.item.id === item.id);
        let next: QuoteListItem[];
        if (existing) {
          next = prev.map((q) =>
            q.item.id === item.id
              ? {
                  ...q,
                  quantity: Math.max(1, q.quantity + quantity),
                  note: note.trim() ? note.trim() : q.note,
                }
              : q,
          );
        } else {
          next = [
            ...prev,
            {
              item,
              quantity: Math.max(1, quantity),
              deskId: resolvedDeskId,
              note: note.trim(),
            },
          ];
        }
        safeWriteJson(quoteKey, next);
        return next;
      });
      showToast(`Added ${itemRef(item)} to quote list`);
    },
    [effectiveDesks, quoteKey, showToast, site.desks],
  );

  const updateQuoteItem = useCallback(
    (itemId: string, quantity: number, note?: string) => {
      setQuoteItems((prev) => {
        const next = prev
          .map((q) =>
            q.item.id === itemId
              ? {
                  ...q,
                  quantity: Math.max(1, quantity),
                  note: note !== undefined ? note : q.note,
                }
              : q,
          )
          .filter((q) => q.quantity > 0);
        safeWriteJson(quoteKey, next);
        return next;
      });
    },
    [quoteKey],
  );

  const removeFromQuote = useCallback(
    (itemId: string) => {
      setQuoteItems((prev) => {
        const next = prev.filter((q) => q.item.id !== itemId);
        safeWriteJson(quoteKey, next);
        return next;
      });
    },
    [quoteKey],
  );

  const clearQuote = useCallback(() => {
    safeRemoveKey(quoteKey);
    setQuoteItems([]);
  }, [quoteKey]);

  const updates = useMemo(
    () => [...overrides.updates, ...(site.updatesPage?.updates ?? [])],
    [overrides.updates, site.updatesPage],
  );

  const effectiveSheets = useMemo(() => {
    const base = site.system?.sheets ?? [];
    if (import.meta.env.DEV && base.length > 0) {
      if (breakUiMode === "worst") return WORST_CASE_SHEETS;
      if (breakUiMode === "one") return base.slice(0, 1);
      if (breakUiMode === "empty") return [];
    }
    return base;
  }, [breakUiMode, site.system]);

  const activeSheet = useMemo(
    () => effectiveSheets.find((sheet) => sheet.code === activeSheetCode) ?? null,
    [activeSheetCode, effectiveSheets],
  );
  const openSheetRequest = useCallback((code: string) => setActiveSheetCode(code), []);
  const closeSheetRequest = useCallback(() => setActiveSheetCode(null), []);

  const openPriceRequest = useCallback((item: CatalogItem) => {
    setActivePriceItem(item);
  }, []);

  const closePriceRequest = useCallback(() => {
    setActivePriceItem(null);
  }, []);

  const value = useMemo<DistributorContextValue>(
    () => ({
      site,
      basePath,
      catalog,
      catalogStatus,
      catalogItems: effectiveCatalogItems,
      catalogMeta,
      requestCatalog,
      zoneFor,
      desks: effectiveDesks,
      hours: effectiveHours,
      sheets: effectiveSheets,
      announcement: overrides.announcement,
      specials: overrides.specials,
      updates,
      hasAdminOverrides,
      overrides,
      updateOverrides,
      resetOverrides,
      quoteItems,
      addToQuote,
      updateQuoteItem,
      removeFromQuote,
      clearQuote,
      activePriceItem,
      openPriceRequest,
      closePriceRequest,
      activeSheet,
      openSheetRequest,
      closeSheetRequest,
      quoteSheetOpen,
      setQuoteSheetOpen,
      toastMessage,
      showToast,
      breakUiMode,
      setBreakUiMode,
    }),
    [
      activePriceItem,
      activeSheet,
      addToQuote,
      basePath,
      breakUiMode,
      catalog,
      catalogMeta,
      catalogStatus,
      clearQuote,
      closePriceRequest,
      closeSheetRequest,
      effectiveCatalogItems,
      effectiveDesks,
      effectiveHours,
      effectiveSheets,
      hasAdminOverrides,
      openPriceRequest,
      openSheetRequest,
      overrides,
      updates,
      quoteItems,
      quoteSheetOpen,
      removeFromQuote,
      requestCatalog,
      resetOverrides,
      setBreakUiMode,
      showToast,
      site,
      toastMessage,
      updateOverrides,
      updateQuoteItem,
      zoneFor,
    ],
  );

  return <DistributorContext.Provider value={value}>{children}</DistributorContext.Provider>;
}
