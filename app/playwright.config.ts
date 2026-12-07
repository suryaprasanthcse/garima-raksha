import { defineConfig } from "@playwright/test";

const origin = "http://127.0.0.1:8770";

export default defineConfig({
  testDir: "./e2e",
  reporter: "list",
  use: {
    baseURL: origin,
    channel: process.platform === "win32" ? "msedge" : undefined,
    viewport: { width: 390, height: 844 },
  },
  webServer: {
    command: "python -m http.server 8770 --bind 127.0.0.1 --directory out",
    url: origin,
    reuseExistingServer: false,
  },
});
