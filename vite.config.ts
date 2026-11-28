// Standard Vite config for a fully static TanStack Start build (SPA mode).
//
// `vite build` prerenders a single app shell into dist/client, which is the
// whole deployable site (GitHub Pages or any static host). Set BASE_PATH to
// serve it from a sub-path, e.g. BASE_PATH=/casecraft-practice-pathways/.
import { copyFile, rm } from "node:fs/promises";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

function normalizeBase(raw: string | undefined): string {
  const trimmed = (raw ?? "/").trim().replace(/^\/+|\/+$/g, "");
  return trimmed === "" ? "/" : `/${trimmed}/`;
}

const base = normalizeBase(process.env["BASE_PATH"]);
const clientOutDir = path.resolve(__dirname, "dist/client");
const serverOutDir = path.resolve(__dirname, "dist/server");

const pwa = VitePWA({
  strategies: "generateSW",
  filename: "sw.js",
  registerType: "autoUpdate",
  injectRegister: null,
  devOptions: { enabled: false },
  manifest: false,
  // TanStack Start writes the browser build to dist/client; keep the worker beside it.
  outDir: clientOutDir,
  workbox: {
    globPatterns: ["**/*.{js,css,jpg,png,svg,webmanifest,woff2,ico}", "index.html"],
    maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
    navigateFallback: null,
    runtimeCaching: [
      {
        // HTML stays network-first; the precached shell is only an offline fallback.
        urlPattern: ({ request, url }) =>
          request.mode === "navigate" && url.origin === self.location.origin,
        handler: "NetworkFirst",
        options: {
          cacheName: "flexylen-pages",
          networkTimeoutSeconds: 3,
          cacheableResponse: { statuses: [200] },
          precacheFallback: { fallbackURL: "index.html" },
        },
      },
      {
        urlPattern: ({ url }) =>
          url.origin === self.location.origin &&
          /\/[\w.-]+-[\w-]{8,}\.(js|css|jpg|png|woff2)$/.test(url.pathname),
        handler: "CacheFirst",
        options: { cacheName: "flexylen-assets", cacheableResponse: { statuses: [200] } },
      },
    ],
  },
});

type PwaApi = { generateSW(): Promise<void> };

// Runs after TanStack Start has prerendered the shell into dist/client/index.html.
// - Static hosts answer unknown paths with 404.html; serving the SPA shell there
//   lets deep links (e.g. /practicelab/hypertension/<case>) boot the client router.
// - The service worker is generated last so it can precache the shell. (The PWA
//   plugin's own closeBundle hook skips it, because the SSR environment used for
//   prerendering is the last config the plugin sees.)
// - The server bundle is only needed to prerender the shell, so it is removed.
function staticSiteOutput(): Plugin {
  return {
    name: "flexylen:static-site-output",
    apply: "build",
    enforce: "post",
    buildApp: {
      order: "post",
      async handler() {
        await copyFile(path.join(clientOutDir, "index.html"), path.join(clientOutDir, "404.html"));
        const api = (
          pwa.find((plugin) => plugin.name === "vite-plugin-pwa") as { api?: PwaApi } | undefined
        )?.api;
        if (!api) throw new Error("vite-plugin-pwa API not found");
        await api.generateSW();
        await rm(serverOutDir, { recursive: true, force: true });
      },
    },
  };
}

export default defineConfig({
  base,
  server: { port: 8080 },
  css: { transformer: "lightningcss" },
  resolve: {
    // Mirrors the "@/*" path in tsconfig.json.
    alias: { "@": path.resolve(__dirname, "src") },
    dedupe: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@tanstack/react-query",
      "@tanstack/query-core",
    ],
  },
  plugins: [
    tailwindcss(),
    tanstackStart({
      spa: {
        enabled: true,
        // Write the prerendered shell straight to index.html.
        prerender: { outputPath: "/index", crawlLinks: false },
      },
      importProtection: {
        behavior: "error",
        client: { files: ["**/server/**"], specifiers: ["server-only"] },
      },
    }),
    viteReact(),
    ...pwa,
    staticSiteOutput(),
  ],
});
