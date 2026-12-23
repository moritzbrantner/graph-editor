import path from "node:path";
import { fileURLToPath } from "node:url";

import { defineConfig, devices } from "@playwright/test";

import { readPlaywrightServer, readWorkerCount } from "./scripts/test-environment";

delete process.env.FORCE_COLOR;
delete process.env.NO_COLOR;

const rootDir = fileURLToPath(new URL("./", import.meta.url));
const server = readPlaywrightServer(process.env);
const workerCount = readWorkerCount(
  process.env,
  "GRAPH_EDITOR_PLAYWRIGHT_WORKERS",
  "GRAPH_EDITOR_TEST_WORKERS",
  "GRAPH_EDITOR_WORKERS",
);
const isCi = Boolean(process.env.CI);

export default defineConfig({
  testDir: "src",
  testMatch: "**/*.e2e.spec.ts",
  fullyParallel: true,
  retries: isCi ? 2 : 0,
  workers: workerCount,
  reporter: [["list"]],
  use: {
    baseURL: server.url,
    trace: "on-first-retry",
  },
  webServer: {
    command: `bunx vite --host ${server.host} --port ${server.port} --strictPort --config examples/workbench/vite.config.ts`,
    cwd: rootDir,
    url: server.url,
    // A server that already runs on the port may serve another checkout, so never test against it.
    reuseExistingServer: false,
    timeout: 120_000,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "mobile-chrome",
      use: { ...devices["Pixel 5"] },
    },
  ],
  resolveSnapshotPath: (testInfo, snapshotPath) =>
    path.join(testInfo.snapshotDir, path.basename(snapshotPath)),
});
