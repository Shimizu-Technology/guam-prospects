// Searches and messages for the S.P.E. concept, checked against cases.ts. Exits 1 if any is wrong.
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const server = await createServer({ configFile: false, logLevel: "error", appType: "custom", server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
try {
  await server.ssrLoadModule(fileURLToPath(new URL("./check.ts", import.meta.url)));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await server.close();
}
