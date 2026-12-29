import { VitePWA } from "vite-plugin-pwa";
export default {
  base: "./",
  plugins: [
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
          .map((n) => ({
            src: n + ".png",
            sizes: n + "x" + n,
            type: "image/png",
          }))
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
        globPatterns: ["**/*.{html,js,css,svg,png,bin,woff2,txt,webmanifest}"],
      },
    }),
  ],
};
