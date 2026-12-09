import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, ".") } },
  // vmForks: the default pools crash before any test runs on Windows + Node 24.
  test: { include: ["**/*.test.ts"], exclude: ["node_modules", ".next"], pool: "vmForks" },
});
