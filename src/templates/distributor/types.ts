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
  /** Desk fax line, when the business publishes one. */
  fax?: string;
  /** A named contact the business itself publishes (e.g. "Accounts receivable: Monica"). */
  contactNote?: string;
  /** A link the live site would carry (a payment portal), shown as a labeled demo instead. */
  demoLink?: { label: string; note: string };
  /** A page on this site that serves the desk (a sign-up form), as a path under the site. */
  pageLink?: { label: string; path: string };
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
  /** A tight detail of this zone's real cases (search-dock counter index). */
  photo?: SitePhoto;
}

export interface SitePhoto {
  /** Image name in assets-private/<slug>/images.json. */
  image: string;
  alt: string;
  /** CSS object-position, e.g. "50% 40%". */
  position?: string;
  caption?: string;
  /** A different crop for phones (below 700px), so the subject fills a tall screen. */
  mobileImage?: string;
  mobilePosition?: string;
  /**
   * A small crop: show it framed at no more than its own pixel width, on a split ground,
   * instead of stretched full bleed.
   */
  frame?: boolean;
  /**
   * Only shown where this media query matches (e.g. "(min-width: 1024px)"). Elsewhere it is
   * never fetched, and a hero preloads only there.
   */
  media?: string;
  /** `sizes` for the preload when this is the hero, e.g. "380px" (default 100vw). */
  sizes?: string;
}

export interface DistributorImagery {
  hero: SitePhoto;
  delivery?: SitePhoto;
  people?: SitePhoto;
  /** Catalog page header on large screens, beside the line count (sites without `catalogCopy`). */
  catalog?: SitePhoto;
  /** Locations page header: the building or its sign. */
  office?: SitePhoto;
  /** A detail crop for the home page's story band. */
  story?: SitePhoto;
  /**
   * A different detail for the story band on phones (below 700px), for when the phone
   * hero already shows the story crop's subject. Each figure loads only where it shows.
   */
  storyMobile?: SitePhoto;
  /** Horizontal logo lockup, for light grounds. */
  wordmark?: string;
  /** Horizontal logo lockup in white, for dark grounds (a dark header, the footer). */
  wordmarkOnDark?: string;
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

/** One of the business's own published lists (a weekly price sheet, a menu), by code. */
export interface SystemSheet {
  /** Short code printed on tags, e.g. "PRD". */
  code: string;
  name: string;
  /** A lane id from `system.lanes`, only when the business confirms it. */
  lane?: string;
  /** Last updated, ISO date. */
  updated: string;
  /** Tag color, and the text color that reads on it. */
  color: string;
  onColor: string;
}

export interface SystemLane {
  id: string;
  label: string;
  /** Short code for the board column, e.g. "SEA". */
  code: string;
  heading: string;
  body: string;
  color: string;
  /** Color for the lane code on the dark sheet board; muted white when unset. */
  boardColor?: string;
  photo?: SitePhoto;
}

export interface SystemIsland {
  code: string;
  name: string;
}

/**
 * The business's own system, beyond catalog zones: the lists it publishes, the lanes
 * goods arrive by, the islands it serves.
 */
export interface SiteSystem {
  sheets?: SystemSheet[];
  lanes?: SystemLane[];
  /** Lanes band heading, e.g. their own words for how goods arrive. */
  lanesHeading?: string;
  lanesEyebrow?: string;
  islands?: SystemIsland[];
  /** The business's own sentence about where it serves. */
  islandsSentence?: string;
  /** Desk id that handles sheet requests. */
  sheetDeskId?: string;
}

/** Signature moment: a departures-style board of the business's dated lists. */
export interface SheetBoardConfig {
  type: "sheetBoard";
  eyebrow: string;
  heading: string;
  lede: string;
  /** The dates are fixtures checked on this day (ISO). */
  asOf: string;
  /** Sheets updated on or after this ISO date get the stamp. */
  stampSince: string;
  stampLabel: string;
}

export type SignatureMomentConfig = SheetBoardConfig;

/** A dated notice: a closure, a half day, a pre-order window. */
export interface SiteUpdate {
  id: string;
  /** ISO date, or "" for an undated notice. */
  date: string;
  title: string;
  status: "closed" | "open" | "half" | "notice" | "preorder";
  note?: string;
}

/** Replaces the specials page with a dated updates feed (holiday closures, pre-orders). */
export interface UpdatesPageConfig {
  navLabel: string;
  path: string;
  eyebrow: string;
  heading: string;
  lede: string;
  updates: SiteUpdate[];
  /** Admin placeholder for a new update's title. */
  placeholder: string;
}

export interface HoursGroup {
  id: string;
  label: string;
  rows: HoursRow[];
}

export type HomeSectionId =
  | "hero"
  | "signature"
  | "story"
  | "lanes"
  | "lookup"
  | "desks"
  | "visit"
  | "counter"
  | "zones"
  | "doors"
  | "route"
  | "team"
  | "brands";

/**
 * The site's frame: its navigation and page architecture (DESIGN-STANDARD line 11). Each
 * name maps to a frame in templates/distributor/frames; no two sites share one.
 *   - top-bar-stack: sticky top bar, hero, stacked sections (the legacy house skeleton)
 *   - search-dock: no top bar; a dock with search, desks and the quote list on every width
 *   - board-split: no top bar; the dated sheet board is the navigation, pinned as the left half
 *     on desktop and the first screen on phones, with in-page tabs and an edge tab back to it
 */
export type SiteStructure = "top-bar-stack" | "search-dock" | "board-split";

/** board-split home on phones: the sections after the intro, grouped as tabs. Desktop stacks them. */
export interface HomeTab {
  id: string;
  label: string;
  sections: HomeSectionId[];
}

/** A page row on the board: its code tag, its label, and whether it shows the catalog count. */
export interface BoardPage {
  code: string;
  /** Path under the site, e.g. "catalog". */
  page: string;
  label: string;
  count?: "catalog";
}

/** board-split: the board's own copy and page rows. */
export interface BoardConfig {
  /** Leads the masthead date ("Sheets as of"). */
  mastheadLabel: string;
  pages: BoardPage[];
  /** The one action on the phone board ("Call sales"). */
  callLabel: string;
}

export interface StoryCopy {
  eyebrow: string;
  heading: string;
  body: string[];
  facts: { label: string; value: string }[];
}

/** search-dock home: the counter, set over `imagery.hero` as the first screen. */
export interface CounterCopy {
  eyebrow: string;
  heading: string;
  /** Last words of the heading, set in the accent color. */
  accent: string;
  lede: string;
}

/** One buyer's way in: a full photo link that opens something useful for them. */
export interface AudienceDoor {
  id: string;
  /** Who it's for, e.g. "Restaurants & hotels". */
  audience: string;
  headline: string;
  body: string;
  /** Path under the site the door opens, e.g. "catalog?category=Frozen". */
  to: string;
  linkLabel: string;
  photo: SitePhoto;
  /** A catalog category whose line count the door prints. */
  category?: string;
}

export interface DoorsCopy {
  eyebrow: string;
  heading: string;
  doors: AudienceDoor[];
}

export interface HeroActions {
  primaryLabel: string;
  /** Path under the site, e.g. "catalog". */
  primaryTo: string;
  secondaryLabel: string;
  secondaryHref: string;
}

export interface CatalogCopy {
  eyebrow: string;
  heading: string;
  lede: string;
  /** Unit label when an item has no unit of measure, e.g. "CS". */
  unit: string;
  /** "Lines", "Items". */
  countLabel: string;
  /** Row layout: case labels with item numbers, or ruled pick-list rows by brand. */
  rowStyle: "caseLabel" | "pickList";
  /** Heading for the published lists shown above the searchable catalog. */
  sheetsHeading?: string;
  /** Heading over the searchable list itself. */
  listHeading?: string;
  /** Items per page (24 by default). */
  pageSize?: number;
  /** A photo beside the catalog heading on large screens only. */
  photo?: SitePhoto;
}

export interface AccountFormConfig {
  heading: string;
  lede: string;
  /** Null hides the business-type field (the business's own form doesn't ask). */
  businessTypes: string[] | null;
  askAddress: boolean;
  /** Label for the categories question, in the business's words. */
  categoriesLabel: string;
  /** Desk that receives the form. */
  deskId?: string;
  /** Label for the business name field, in the business's words ("Company"). */
  businessLabel?: string;
  /** What happens after the form is sent. */
  nextSteps?: string[];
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
  /** Admin: the note on a posted update. */
  updateNote?: string;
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
  /** Section headings for sites that set `homeSections`. */
  lookupHeading?: string;
  desksHeading?: string;
  visitHeading?: string;
  /** Contact page label over the address ("Main office and walk-in counter"). */
  officeHeading?: string;
  /** The masthead line of frames without a top bar ("Tamuning · Harmon · Saipan · since 1972"). */
  masthead?: string;
}

export interface DistributorSiteConfig {
  slug: string;
  structure: SiteStructure;
  /**
   * Font files the first screen sets text in, by Fontsource file stem
   * (e.g. "big-shoulders-display-latin-800-normal"). The build preloads them on the site's routes.
   */
  preloadFonts?: string[];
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
  signatureMoment?: SignatureMomentConfig;
  system?: SiteSystem;
  /** Home page sections in order. Without it, the original distributor home renders. */
  homeSections?: HomeSectionId[];
  /** board-split: sections after `homeSections`, as tabs on phones. */
  homeTabs?: HomeTab[];
  board?: BoardConfig;
  heroActions?: HeroActions;
  counter?: CounterCopy;
  doors?: DoorsCopy;
  story?: StoryCopy;
  updatesPage?: UpdatesPageConfig;
  /** Separate hour sets (office, pick-up). The first is the editable main hours. */
  hoursGroups?: HoursGroup[];
  catalogCopy?: CatalogCopy;
  account?: AccountFormConfig;
  /** "dark" puts the header on the dark brand ground with the white lockup. */
  chrome?: { header: "light" | "dark" };
  /** Short desk table on home and contact instead of editorial desk rows. */
  deskLayout?: "rows" | "table";
  /** The second line a desk lists besides phone and email, as staff edit it. Default whatsapp. */
  deskChannel?: "whatsapp" | "fax";
  /** Locations page headline in place of the "N locations." count. */
  locationsHeadline?: { headline: string; accent: string; lede: string; photoHeading?: string; photoNote?: string };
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
  /** Updates posted from the admin preview (sites with an updates page). */
  updates: SiteUpdate[];
}

export interface QuoteListItem {
  item: CatalogItem;
  quantity: number;
  deskId: string;
  note: string;
}

export type BreakUiMode = "live" | "worst" | "empty" | "one";
