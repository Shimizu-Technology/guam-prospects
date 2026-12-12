import { useDistributor } from "../context";
import { useNavItems } from "./useNavItems";

export interface BoardRow {
  to: string;
  code: string;
  label: string;
  count?: number;
}

/** The page rows: `site.board.pages`, or the frame's pages with codes from their labels. */
export function useBoardPages(): BoardRow[] {
  const { site, basePath, catalogMeta } = useDistributor();
  const navItems = useNavItems();
  const pages = site.board?.pages;
  if (!pages) {
    return navItems.map((item) => ({ to: item.to, code: item.label.slice(0, 3).toUpperCase(), label: item.label, count: item.badge }));
  }
  return pages.map((p) => ({
    to: `${basePath}/${p.page}`,
    code: p.code,
    label: p.label,
    count: p.count === "catalog" ? catalogMeta.total : undefined,
  }));
}
