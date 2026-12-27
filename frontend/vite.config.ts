import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import { visualizer } from "rollup-plugin-visualizer";

export default defineConfig({
  plugins: [
    visualizer({
  filename: "../reports/frontend-bundle.html",
  gzipSize: true,
  brotliSize: true,
  open: false,
    }),
    
    react(),
    tailwindcss(),

    VitePWA({
      strategies: "injectManifest",

      srcDir: "src",
      filename: "sw.ts",

      registerType: "prompt",
      injectRegister: null,

      includeAssets: [
        "icons/apple-touch-icon.png",
      ],

      manifest: {
        id: "/",

        name: "Krikbuzz Live - Cricket Match Centre",
        short_name: "Krikbuzz",

        description:
          "Live cricket scores, predictions, fan chat and AI match assistant.",

        theme_color: "#0b111b",
        background_color: "#0b111b",

        display: "standalone",
        orientation: "any",

        start_url: "/",
        scope: "/",

        lang: "en",

        categories: [
          "sports",
          "entertainment",
        ],

        icons: [
          {
            src: "/icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/icons/maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },

      injectManifest: {
        globPatterns: [
          "**/*.{js,css,html,png,svg,ico,woff2}",
        ],
      },

      devOptions: {
        enabled: false,
      },
    }),
  ],

  server: {
    port: 5173,
    strictPort: true,

    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },

      "/ws": {
        target: "ws://localhost:5000",
        ws: true,
      },
    },
  },

  preview: {
    port: 4173,
    strictPort: true,

    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },

      "/ws": {
        target: "ws://localhost:5000",
        ws: true,
      },
    },
  },
});