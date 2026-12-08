import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";

/* Two apps, one build:
   index.html        → storefront  (http://localhost:5173/)
   admin/index.html  → admin panel (http://localhost:5173/admin/)
   In development the API is proxied to the Node backend on port 5000. */
const BACKEND = process.env.BACKEND_URL || "http://localhost:5000";

export default defineConfig({
  plugins: [
    react(),
    {
      // dev only: /admin (no slash) → /admin/ so the admin entry loads
      name: "banca-admin-slash",
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url === "/admin") { res.statusCode = 301; res.setHeader("Location", "/admin/"); return res.end(); }
          next();
        });
      },
    },
  ],
  server: {
    port: 5173,
    proxy: {
      "/api": { target: BACKEND, changeOrigin: false },
      "/uploads": { target: BACKEND, changeOrigin: false },
      "/sitemap.xml": { target: BACKEND, changeOrigin: false },
      "/robots.txt": { target: BACKEND, changeOrigin: false },
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: resolve(__dirname, "index.html"),
        admin: resolve(__dirname, "admin/index.html"),
      },
    },
  },
});
