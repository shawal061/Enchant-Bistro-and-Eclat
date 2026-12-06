import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  return {
    plugins: [react()],
    server: {
      port: 3000,
      // Same-origin /api in development, so the session cookie just works
      proxy: {
        "/api": env.VITE_DEV_API_TARGET || "http://localhost:5000",
      },
    },
    css: {
      preprocessorOptions: {
        scss: {
          // Bootstrap 5.3 still uses @import and global functions; hide
          // Sass's deprecation notices for it (and for our @import of it).
          quietDeps: true,
          silenceDeprecations: ["import", "global-builtin", "color-functions", "if-function"],
        },
      },
    },
    build: {
      outDir: "dist",
    },
    test: {
      environment: "node",
    },
  };
});
