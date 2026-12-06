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
    build: {
      outDir: "dist",
    },
    test: {
      environment: "node",
    },
  };
});
