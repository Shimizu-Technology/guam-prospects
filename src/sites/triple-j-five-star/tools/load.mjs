import path from "node:path";
import { createServer } from "vite";

/** Loads the site's own search and question code, with no page or browser around it. */
export async function load() {
  const root = path.resolve(import.meta.dirname, "../../../..");
  const vite = await createServer({ root, configFile: false, appType: "custom", logLevel: "error", server: { middlewareMode: true, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
  const site = "/src/sites/triple-j-five-star";
  const { find } = await vite.ssrLoadModule(`${site}/find.ts`);
  const { askAbout, askFor, questionFor } = await vite.ssrLoadModule(`${site}/ask.ts`);
  /** One search in full: what shows, then the message the first choice would send. */
  function answer(query) {
    const f = find(query);
    const top = f.named[0] ?? f.related[0];
    const list = (items) => items.map((i) => i.id).join(" ");
    const ask = top ? askAbout(top, f.typed) : askFor(f.typed);
    return {
      query,
      match: list(f.named),
      ask: list(f.related),
      cook: list(f.cook),
      close: list(f.close),
      why: top ? "" : f.why,
      about: ask.item,
      message: ask.question,
      theirs: askFor(f.typed).question,
      island: ask.island ?? "",
      diet: f.diet,
      exact: f.exact,
      pick: (id) => askAbout([...f.named, ...f.related, ...f.cook, ...f.close].find((i) => i.id === id), f.typed),
    };
  }
  return { answer, questionFor, done: () => vite.close() };
}
