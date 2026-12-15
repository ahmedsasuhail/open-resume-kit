import { defineConfig } from "vite";

// Local-only editor. Root is app/, so the app files stay apart from the CLI code in src/.
export default defineConfig({
  // BASE is "/" locally and "/open-resume-kit/" on GitHub Pages (set in .github/workflows/deploy.yml).
  base: process.env.BASE ?? "/",
  root: "app",
  // Brand files are served from the site root (/favicon.svg, /logo-mark.svg) and copied into the build.
  publicDir: "../assets/brand",
  server: { host: "127.0.0.1", port: 5173, fs: { allow: [".."] } },
  build: { outDir: "../dist-app", emptyOutDir: true },
});
