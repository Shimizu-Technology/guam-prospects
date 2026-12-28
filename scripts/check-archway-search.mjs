// Runs src/sites/archway/find.test.ts against the real search code. No server, no browser.
import { createServer } from "vite";

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true }, appType: "custom", logLevel: "error" });
try {
  const { check } = await vite.ssrLoadModule("/src/sites/archway/find.test.ts");
  const { cases, messages, lost, refused, wrong } = check();
  for (const line of wrong) console.error(line);
  console.log(`archway search: ${cases} searches, ${messages} messages, ${lost} with a lost word, ${refused} ways to leave something out, ${wrong.length} wrong`);
  process.exitCode = wrong.length > 0 ? 1 : 0;
} finally {
  await vite.close();
}
