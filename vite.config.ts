import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import fs from "fs";
import { componentTagger } from "lovable-tagger";

// Vite's default publicDir copy skips dotfile-prefixed entries (e.g. .well-known),
// so we copy them explicitly after the bundle is written.
const copyWellKnown = (): Plugin => ({
  name: "copy-well-known",
  apply: "build",
  closeBundle() {
    const src = path.resolve(__dirname, "public/.well-known");
    const dest = path.resolve(__dirname, "dist/.well-known");
    if (!fs.existsSync(src)) return;
    fs.mkdirSync(dest, { recursive: true });
    for (const name of fs.readdirSync(src)) {
      fs.copyFileSync(path.join(src, name), path.join(dest, name));
    }
  },
});

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    copyWellKnown(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom", "react/jsx-runtime", "react/jsx-dev-runtime"],
  },
}));
