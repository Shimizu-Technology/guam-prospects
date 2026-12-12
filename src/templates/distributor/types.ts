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

/** Semantic color roles. Each site maps its own palette onto these. */
export interface DistributorTheme {
  /** Page ground (paper, kraft, concrete...). */
  paper: string;
  /** Alternate ground for section rhythm. */
  paper2: string;
  /** Cold, bright surface for inputs, labels and logo walls. */
  ice: string;
  ink: string;
  inkMuted: string;
  /** Primary brand color: links, nav, focus. */
  brand: string;
  /** Dark brand ground for dark sections and the footer. */
  brandDeep: string;
  /** Accent for large display type and marks (not small text). */
  accent: string;
  /** Accent darkened for buttons and small text (AA on paper and with white text). */
  accentInk: string;
  /** Secondary industrial accent (rules, signal marks). */
  signal: string;
  /** Warm neutral for rules and captions. */
  kraft: string;
  kraftInk: string;
  line: string;
  lineStrong: string;
  /** Browser UI color (meta theme-color). */
  themeColor: string;
}

/** A temperature or storage zone, used for catalog filters, labels and specials. */
export interface CatalogZone {
  /** Matches CatalogItem.category exactly. */
  category: string;
  label: string;
  /** Short case-label code, e.g. "FRZ". */
  code: string;
  /** Handling mark printed on the label, e.g. "Keep frozen". */
  handling: string;
  color: string;
  /** Text-safe (AA on paper) version of the zone color. */
  ink: string;
  tint: string;
}

export interface SitePhoto {
  /** Image name in assets-private/<slug>/images.json. */
  image: string;
  alt: string;
  /** CSS object-position, e.g. "50% 40%". */
  position?: string;
  caption?: string;
}

export interface DistributorImagery {
  hero: SitePhoto;
  delivery?: SitePhoto;
  people?: SitePhoto;
  /** Locations page header: the building or its sign. */
  office?: SitePhoto;
  /** Horizontal logo lockup, for light grounds. */
  wordmark?: string;
  /** Square brand mark. */
  mark?: string;
  /** Anniversary or heritage badge. */
  badge?: string;
}

export interface BrandWallEntry {
  name: string;
  image: string;
  /** Catalog search that finds this brand's lines. Null when the catalog lists none. */
  query: string | null;
}

export interface SiteStat {
  value: string;
  label: string;
}

export interface Milestone {
  year: string;
  title: string;
  body: string;
  /** Optional image name (e.g. the anniversary badge). */
  image?: string;
  imageAlt?: string;
}

export interface RouteStop {
  id: string;
  /** A key in the island geography (see templates/distributor/geo). */
  place: string;
  label: string;
  detail: string;
}

/** The signature moment: a delivery route drawn across the island as the visitor scrolls. */
export interface DeliveryRouteConfig {
  eyebrow: string;
  heading: string;
  lede: string;
  /** Island geography to draw (see templates/distributor/geo). */
  island: "guam";
  /** Small label over the map, e.g. "Guam · 13°28′N". */
  mapLabel?: string;
  /** Every place the route passes through, in driving order (geo keys). */
  waypoints: string[];
  /** Named stops listed beside the map; each `place` must be one of the waypoints. */
  stops: RouteStop[];
  /** Small note pointing off-map (e.g. a second island location). */
  offMapNote?: string;
}

export interface PhotoBandCopy {
  headline: string;
  /** Last words, set in the accent color. */
  accent: string;
  body: string;
}

/** Example text for form fields, written for the business's own buyers and region. */
export interface FieldPlaceholders {
  catalogSearch: string;
  lookup: string;
  adminPicker: string;
  specialTitle: string;
  phone: string;
  /** Phone or email, for the quote sheets. */
  contact: string;
  businessName: string;
  address: string;
  whatsapp: string;
}

/** Site-specific copy: home page headlines and the small strings templates print. */
export interface HomeCopy {
  heroEyebrow: string;
  /** Second line under the text wordmark, e.g. "Enterprises · Est. 1972". */
  wordmarkSub: string;
  placeholders: FieldPlaceholders;
  lookupLede: string;
  deliveryBand: PhotoBandCopy;
  peopleBand: PhotoBandCopy;
  historyHeading: string;
}

export interface DistributorSiteConfig {
  slug: string;
  businessName: string;
  shortName: string;
  monogram: string;
  foundedYear: number;
  tagline: string;
  heroHeadline: string;
  /** Last words of the headline, set in the accent color. */
  heroHeadlineAccent: string;
  heroSubheadline: string;
  copy: HomeCopy;
  regionServed: string;
  shortRegion?: string;
  facts: {
    staffSummary: string;
    catalogSummary: string;
    locationsSummary: string;
    deliveryNote: string;
    walkInNote: string;
    sourcingNote: string;
    foundingNote: string;
  };
  primaryPhone: string;
  primaryPhoneHref: string;
  primaryEmail: string;
  primaryAddress: string;
  timezoneLabel: string;
  hours: HoursRow[];
  services: ServiceItem[];
  /** Shown after the live catalog count. */
  stats: SiteStat[];
  brandWall: BrandWallEntry[];
  quickLooks: QuickLookPreset[];
  desks: ContactDesk[];
  locations: DistributorLocation[];
  accountCategories: string[];
  milestones: Milestone[];
  zones: CatalogZone[];
  imagery: DistributorImagery;
  deliveryRoute?: DeliveryRouteConfig;
  theme: DistributorTheme;
}

export interface CatalogMeta {
  importedAt: string;
  total: number;
  byCategory: Record<string, number>;
  brandCount: number;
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
