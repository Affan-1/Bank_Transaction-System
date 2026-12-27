import path from "path";
import { fileURLToPath } from "url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
      "/profile": {
        target: "http://localhost:3000",
        changeOrigin: true,
        bypass(req) {
          // Only proxy JSON/API fetches to the backend; let browser navigation
          // serve the SPA index.html for the /profile React Router route.
          const accept = req.headers.accept || "";
          const isBrowserNav =
            req.method === "GET" &&
            accept.includes("text/html") &&
            !req.headers["x-requested-with"];
          if (isBrowserNav) {
            return "/index.html";
          }
          return null;
        },
      },
    },
  },
});
