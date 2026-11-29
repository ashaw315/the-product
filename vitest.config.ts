import { configDefaults, defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
  esbuild: {
    jsx: "automatic",
  },
  css: {
    modules: {
      generateScopedName: "[local]",
    },
  },
  test: {
    // The planning job in org/ has its own tests, run with node:test.
    exclude: [...configDefaults.exclude, "org/**"],
  },
});
