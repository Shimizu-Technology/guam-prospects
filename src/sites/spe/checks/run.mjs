// Searches and messages for the S.P.E. concept, checked against cases.ts. Exits 1 if any is wrong.
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

// The whole check takes over an hour. CHECK_PART=0/3, 1/3 and 2/3 are the same check in three runs.
globalThis.CHECK_PART = process.env.CHECK_PART ?? "0/1";
const server = await createServer({ configFile: false, logLevel: "error", appType: "custom", server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
try {
  await server.ssrLoadModule(fileURLToPath(new URL("./check.ts", import.meta.url)));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await server.close();
}
