export interface CatalogItem {
  id: string;
  itemNumber: string;
  description: string;
  brand: string;
  packSize: string;
  uom: string;
  category: string;
  subcategory: string;
}

export interface CatalogData {
  sourceUrl: string;
  importedAt: string;
  disclaimer: string;
  items: CatalogItem[];
}

export interface HoursRow {
  days: string;
  hours: string;
}

export interface ServiceItem {
  id: string;
  title: string;
  description: string;
}

export interface QuickLookPreset {
  id: string;
  label: string;
  query: string;
  category: string;
  deskId: string;
}

export interface ContactDesk {
  id: string;
  name: string;
  shortLabel: string;
  handles: string;
  categories: string[];
  email: string;
  phone: string;
  whatsapp: string;
  location: string;
  hours: string;
}

export interface DistributorLocation {
  id: string;
  name: string;
  role: string;
  island: string;
  address: string;
  mapQuery: string;
  phone: string;
  email: string;
  notes: string;
}

export interface DistributorTheme {
  brandNavy: string;
  brandNavyDark: string;
  brandPrimary: string;
  brandPrimaryHover: string;
  brandAccent: string;
  surfacePage: string;
  surfaceTint: string;
  surfaceCard: string;
  ink: string;
  inkMuted: string;
  border: string;
}

export interface DistributorSiteConfig {
  slug: string;
  businessName: string;
  shortName: string;
  monogram: string;
  foundedYear: number;
  tagline: string;
  heroHeadline: string;
  heroSubheadline: string;
  regionServed: string;
  shortRegion?: string;
  facts: {
    staffSummary: string;
    catalogSummary: string;
    locationsSummary: string;
    deliveryNote: string;
    walkInNote: string;
    sourcingNote: string;
  };
  primaryPhone: string;
  primaryPhoneHref: string;
  primaryEmail: string;
  primaryAddress: string;
  timezoneLabel: string;
  hours: HoursRow[];
  services: ServiceItem[];
  featuredBrands: string[];
  quickLooks: QuickLookPreset[];
  desks: ContactDesk[];
  locations: DistributorLocation[];
  accountCategories: string[];
  theme: DistributorTheme;
}

export interface MonthlySpecialItem {
  id: string;
  itemNumber: string;
  description: string;
  brand: string;
  packSize: string;
  uom: string;
  category: string;
  note?: string;
}

export interface MonthlySpecial {
  id: string;
  title: string;
  validUntil: string;
  summary: string;
  items: MonthlySpecialItem[];
  createdAt: string;
}

export interface AdminOverrides {
  announcement: string;
  hours: HoursRow[] | null;
  desks: ContactDesk[] | null;
  specials: MonthlySpecial[];
}

export interface QuoteListItem {
  item: CatalogItem;
  quantity: number;
  deskId: string;
  note: string;
}

export type BreakUiMode = "live" | "worst" | "empty" | "one";
