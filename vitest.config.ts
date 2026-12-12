import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config";

// Birim ve bileşen testleri: npm test (tek sefer) · npm run test:watch
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: "jsdom",
      globals: true,
      setupFiles: ["./src/test/setup.ts"],
      include: ["src/**/*.test.{ts,tsx}"],
      css: false,
      env: {
        // Supabase istemcisi testte ağa çıkmaz; servis testleri istemciyi taklit eder
        VITE_SUPABASE_URL: "http://localhost:54321",
        VITE_SUPABASE_ANON_KEY: "test-anon-key",
      },
    },
  })
);
