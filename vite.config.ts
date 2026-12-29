import { readFileSync } from "node:fs";
import { transformWithOxc, type Plugin } from "vite";
import { VitePWA } from "vite-plugin-pwa";
export default ({ mode }: { mode: string }) => ({
  build: { outDir: mode === "native" ? "dist-native" : "dist" },
  base: "./",
  plugins: [
    // The theme must run synchronously before styles paint, even offline.
    {
      name: "woord-early-theme",
      async generateBundle() {
        if (mode === "native") return;
        const { code } = await transformWithOxc(
          readFileSync("src/update-relay.ts", "utf8"),
          "update-relay.ts",
          { lang: "ts" },
        );
        this.emitFile({
          type: "asset",
          fileName: "update-relay.js",
          source: code,
        });
      },
      async transformIndexHtml(html: string) {
        const { code } = await transformWithOxc(
          readFileSync("src/theme.ts", "utf8"),
          "theme.ts",
          { lang: "ts" },
        );
        return html.replace(
          "<!-- early-theme -->",
          () => "<script>" + code + "</script>",
        );
      },
    } satisfies Plugin,
    mode !== "native" &&
      VitePWA({
        manifest: {
          name: "Woord · Learn Dutch",
          short_name: "Woord",
          description:
            "Learn 2,000 Dutch word forms with offline practice and spaced reviews.",
          scope: "./",
          lang: "en",
          start_url: "./",
          display: "standalone",
          background_color: "#fffbf6",
          theme_color: "#fffbf6",
          icons: [192, 512]
            .map(
              (
                n,
              ): {
                src: string;
                sizes: string;
                type: string;
                purpose?: string;
              } => ({
                src: n + ".png",
                sizes: n + "x" + n,
                type: "image/png",
              }),
            )
            .concat([
              {
                src: "512.png",
                sizes: "512x512",
                type: "image/png",
                purpose: "maskable",
              },
            ]),
        },
        workbox: {
          importScripts: ["./update-relay.js"],
          globPatterns: [
            "**/*.{html,js,css,svg,png,bin,woff2,txt,webmanifest}",
          ],
        },
      }),
  ],
});
