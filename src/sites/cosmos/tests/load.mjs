import { build } from "esbuild";
import { fileURLToPath } from "node:url";

/** The site's own search and messages, bundled for node. */
const { outputFiles } = await build({
  stdin: {
    contents: 'export * from "../find"; export * from "../found"; export * from "../ask"; export { BRANDS, fullName } from "../names"; export { OLDER } from "../older"; export { makerOf, makerOfOlder } from "../makers"; export { drawingOf, SIGN } from "../sizes"; export { LABELS } from "../labels"; export { OTHERS, TALK } from "../words"; export { fold } from "../../../kit/search";',
    resolveDir: fileURLToPath(new URL(".", import.meta.url)),
    loader: "ts",
  },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
  banner: { js: 'import { createRequire } from "node:module"; const require = createRequire("file:///");' },
});
export const site = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString("base64")}`);

export function answer(typed) {
  const found = site.find(typed);
  const { button, question } = site.mainAsk(found);
  const packs = found.kind === "all" ? "everything" : found.brands.map(({ id, name }) => name + (found.asked.has(id) ? ` [${found.posted.get(id).slice(0, found.asked.get(id)).map((item) => item.name + (item.size ? ` ${item.size}` : "")).join("; ")}]` : "")).join(", ");
  const older = found.older.length > 3 ? `${found.older.length} older` : found.older.join(", ");
  return [typed, found.kind + (found.read ? " (read)" : "") + (found.missed ? " (part missed)" : found.left ? " (more said)" : ""), packs, older + (found.offer ? `offer: ${found.offer.say}` : "") + (found.also.length > 0 ? `also: ${found.also.join(", ")}` : ""), question.about.map(([, value]) => value).join("; "), button].join(" | ");
}
