/** Loads the site's own search and inquiry code, so the tests run what the page runs. */
import { createServer } from "vite";
const root = new URL("../../../../", import.meta.url).pathname;
const server = await createServer({ root, configFile: false, appType: "custom", logLevel: "error", server: { middlewareMode: true, watch: null, hmr: false }, optimizeDeps: { noDiscovery: true, include: [] } });
const { CANT_TELL, UNSORTED, leavesOut, reading, searchProducts, firstOf, placesIn, sideFor } = await server.ssrLoadModule("/src/sites/foremost/find.ts");
const { onceTyped, whileTyping } = await server.ssrLoadModule("/src/sites/foremost/typing.ts");
const { messageOf, sheetFor } = await server.ssrLoadModule("/src/sites/foremost/sheet.ts");
const { GROUPS, isCoke, PRODUCTS } = await server.ssrLoadModule("/src/sites/foremost/data.ts");
const { contactsFor, islandFor, listed, WHO } = await server.ssrLoadModule("/src/sites/foremost/places.ts");
const { plain, slips } = await server.ssrLoadModule("/src/sites/foremost/words.ts");
export { CANT_TELL, UNSORTED, contactsFor, firstOf, GROUPS, isCoke, islandFor, leavesOut, listed, messageOf, onceTyped, placesIn, plain, PRODUCTS, reading, searchProducts, sheetFor, sideFor, slips, whileTyping, WHO };
export const done = async (failed) => {
  await server.close();
  process.exit(failed > 0 ? 1 : 0);
};

/** What the page says, its first row, and the message a tap on that row (or on "Ask about") starts. */
export function answer(search) {
  const f = searchProducts(search);
  const first = firstOf(f)?.id ?? null;
  const what = first ?? (f.kind === "place" && f.places.length === 1 ? `island:${f.places[0].id}` : `find:${search}`);
  const sheet = sheetFor(what, search);
  return {
    search, kind: f.kind, count: f.items.length, close: f.close.length, first, sister: f.sister ?? null, say: f.say ?? null,
    places: f.places.map((p) => p.id).join(" "), title: sheet.title, question: sheet.question,
    to: contactsFor(sheet.places, sheet.side).map((c) => c.label).join(" + ") || WHO[sheet.side], also: f.missing.join(", ") || null,
  };
}
