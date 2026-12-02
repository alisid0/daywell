import { defineConfig } from "vite";

// A standalone experiment. It reads Pip's approved still picture from the app's public folder and nothing else.
export default defineConfig({
  base: "./",
  server: { fs: { allow: ["../../.."] } },
  build: { target: "es2022", chunkSizeWarningLimit: 800 },
});
