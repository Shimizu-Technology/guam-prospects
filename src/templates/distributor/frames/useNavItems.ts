import { useDistributor } from "../context";

export interface NavItem {
  to: string;
  label: string;
  end: boolean;
  badge?: number;
}

/** The site's pages after Home, in nav order. */
export function useNavItems(): NavItem[] {
  const { site, basePath, specials } = useDistributor();
  return [
    { to: `${basePath}/catalog`, label: "Catalog", end: false },
    { to: `${basePath}/contact`, label: "Who to contact", end: false },
    site.updatesPage
      ? { to: `${basePath}/${site.updatesPage.path}`, label: site.updatesPage.navLabel, end: false, badge: undefined }
      : {
          to: `${basePath}/specials`,
          label: "Specials",
          end: false,
          badge: specials.length > 0 ? specials.length : undefined,
        },
    { to: `${basePath}/locations`, label: site.locationsHeadline ? "Hours & visit" : "Locations", end: false },
    { to: `${basePath}/account`, label: "Open an account", end: false },
  ];
}
