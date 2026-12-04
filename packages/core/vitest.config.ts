import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    browser: {
      enabled: true,
      provider: playwright({
        contextOptions: {
          colorScheme: null,
        },
      }),
      instances: [{ browser: "chromium", headless: true }],
    },
  },
});
