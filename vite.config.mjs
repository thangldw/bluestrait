import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Production pages are static (GitHub Pages cannot send headers), so the policy ships as a meta tag.
// It is added at build time only: the dev server injects inline scripts for React Fast Refresh.
export const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "media-src 'self' blob: data:",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const cspMeta = {
  name: "content-security-policy-meta",
  apply: "build",
  transformIndexHtml: {
    order: "post",
    handler: (html) =>
      html.replace(
        /<meta charset="[^"]*"\s*\/?>/i,
        (charset) => `${charset}\n    <meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy}">`,
      ),
  },
};

// Lists the built files in the offline worker and names its cache after their contents. The .woff copies are left out:
// every browser that runs the game takes .woff2.
const offlineWorker = {
  name: "offline-worker",
  apply: "build",
  writeBundle({ dir }) {
    const files = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile())
      .map((f) => join(f.parentPath, f.name).slice(dir.length + 1).replaceAll("\\", "/"))
      .filter((f) => !["sw.js", "index.html", "share.jpg"].includes(f) && !f.endsWith(".woff")).sort();
    const hash = createHash("sha256");
    for (const f of ["index.html", "sw.js", ...files]) hash.update(f).update(readFileSync(join(dir, f)));
    const sw = readFileSync(join(dir, "sw.js"), "utf8"), marker = 'const BUILD = "dev", FILES = [];';
    if (!sw.includes(marker)) throw new Error("sw.js: build marker not found");
    writeFileSync(join(dir, "sw.js"), sw.replace(marker, `const BUILD = "${hash.digest("hex").slice(0, 12)}", FILES = ${JSON.stringify(files.map((f) => `./${f}`))};`));
  },
};

export default defineConfig({
  base: "./",
  build: {
    outDir: "dist/client",
    rollupOptions: {
      output: {
        // Libraries change less often than the game, so keep them in their own long-cached files.
        manualChunks(id) {
          if (id.includes("/node_modules/three/")) return "three";
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id)) return "react";
          return undefined;
        },
      },
    },
  },
  optimizeDeps: {
    include: ["react", "react-dom/client"],
  },
  server: {
    host: "0.0.0.0",
    allowedHosts: ["terminal.local"],
    warmup: {
      clientFiles: ["./src/main.jsx"],
    },
  },
  plugins: [react(), cspMeta, offlineWorker],
});
