import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

// Keep the original URLs available for older installs. New installs and updates
// use the same content-derived filenames in both manifests and the page.
const legacyManifest = JSON.parse(readFileSync("public/manifest.json", "utf8"));
const icons = [192, 512].map((size) => {
  const source = readFileSync(`public/icon-${size}.png`);
  const hash = createHash("sha256").update(source).digest("hex").slice(0, 12);
  const fileName = `icon-${size}-${hash}.png`;
  return { source, fileName, sizes: `${size}x${size}` };
});
const manifestIcons = icons.map(({ fileName, sizes }) => ({
  src: "/" + fileName,
  sizes,
  type: "image/png",
  purpose: "any maskable" as const,
}));

export default defineConfig({
  base: "/",
  plugins: [
    react(),
    {
      name: "version-app-icons",
      apply: "build",
      buildStart() {
        for (const { fileName, source } of icons) {
          this.emitFile({ type: "asset", fileName, source });
        }
        this.emitFile({
          type: "asset",
          fileName: "manifest.json",
          source: JSON.stringify({ ...legacyManifest, icons: manifestIcons }),
        });
      },
      transformIndexHtml(html) {
        return html.replaceAll("/icon-192.png", manifestIcons[0].src);
      },
    },
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "inline",
      includeManifestIcons: false, // Workbox already picks up the generated PNGs.
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff,woff2,ttf,eot}"],
        globIgnores: ["**/favicon.svg", "icon-192.png", "icon-512.png"],
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
      manifest: {
        name: "Game Summary",
        short_name: "Summary",
        id: "/",
        description: "Design tabletop session forms and generate Discord or plain text recaps.",
        theme_color: "#181818",
        background_color: "#181818",
        display: "standalone",
        orientation: "portrait",
        start_url: "/",
        scope: "/",
        icons: manifestIcons,
      },
    }),
  ],
});
