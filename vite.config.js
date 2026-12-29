import { VitePWA } from "vite-plugin-pwa";
export default {
  base: "./",
  plugins: [
    VitePWA({
      manifest: {
        name: "Woord · Dutch & Spanish",
        short_name: "Woord",
        start_url: "./",
        display: "standalone",
        background_color: "#fcfbf7",
        theme_color: "#fcfbf7",
        icons: [192, 512].map((n) => ({
          src: n + ".png",
          sizes: n + "x" + n,
          type: "image/png",
        })),
      },
      workbox: {
        globPatterns: ["**/*.{html,js,css,svg,png,bin,woff2,webmanifest}"],
      },
    }),
  ],
};
