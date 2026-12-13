import {defineConfig} from "@playwright/test";

// The webServer must build first: `vite preview` only serves dist/, and CI
// runs e2e before its build step, so previewing without a build hangs until
// the webServer timeout. Building here makes e2e self-contained everywhere.
export default defineConfig({
  testDir: "e2e",
  use: {baseURL: "http://127.0.0.1:4173"},
  webServer: {
    command:
      "npm run build && npm run preview -- --port 4173 --host 127.0.0.1 --strictPort",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    stdout: "pipe",
    stderr: "pipe",
  },
});
