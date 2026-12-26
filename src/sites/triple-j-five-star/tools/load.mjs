import path from "node:path";
import { createServer } from "vite";

/** Loads the site's own search and question code, with no page or browser around it. */
export async function load() {
  const root = path.resolve(import.meta.dirname, "../../../..");
  const vite = await createServer({ root, configFile: false, appType: "custom", logLevel: "error", server: { middlewareMode: true, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  const site = "/src/sites/triple-j-five-star";
  const { find } = await vite.ssrLoadModule(`${site}/find.ts`);
  const { askAbout, askFor } = await vite.ssrLoadModule(`${site}/ask.ts`);
  const { CUTS, BRANDS } = await vite.ssrLoadModule(`${site}/data.ts`);
  /** One search in full: the rows it shows, and what each row's Ask would open with. */
  function answer(query) {
    const { typed, named, closest, unsure, see } = find(query);
    const rows = [...named, ...closest].map((item) => ({ id: item.id, ...askAbout(item, typed) }));
    const own = askFor(typed);
    return { query, named: named.map((i) => i.id), closest: closest.map((i) => i.id), unsure, see, island: typed.island, rows, own, text: (rows[0] ?? own).text };
  }
  return { answer, CUTS, BRANDS, done: () => vite.close() };
}
