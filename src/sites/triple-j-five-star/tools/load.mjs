import path from "node:path";
import { createServer } from "vite";

/** Loads the site's own search and question code, with no page or browser around it. */
export async function load() {
  const root = path.resolve(import.meta.dirname, "../../../..");
  const vite = await createServer({ root, configFile: false, appType: "custom", logLevel: "error", server: { middlewareMode: true, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  const site = "/src/sites/triple-j-five-star";
  const { find } = await vite.ssrLoadModule(`${site}/find.ts`);
  const { askAbout, askFor } = await vite.ssrLoadModule(`${site}/ask.ts`);
  const { guess } = await vite.ssrLoadModule(`${site}/words.ts`);
  const { elsewhere } = await vite.ssrLoadModule(`${site}/island.ts`);
  const { CUTS, BRANDS } = await vite.ssrLoadModule(`${site}/data.ts`);
  /** One search in full: what it shows, and what every Ask on the screen would open with. */
  function answer(query) {
    const found = find(query);
    const { typed, named, closest } = found;
    const items = [...named, ...closest, ...(found.start ? CUTS : [])];
    const rows = items.map((item) => ({ id: item.id, ...askAbout(item, typed) }));
    return { ...found, query, named: named.map((i) => i.id), closest: closest.map((i) => i.id), island: typed.island, out: [...typed.out], rows, own: askFor(typed) };
  }
  return { answer, guess, standard: (item) => askAbout(item).text, elsewhere, CUTS, BRANDS, done: () => vite.close() };
}
