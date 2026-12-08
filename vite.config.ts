import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const { VITE_API_TARGET } = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react()],
    server: VITE_API_TARGET
      ? {
          proxy: {
            "/api": {
              target: VITE_API_TARGET,
              changeOrigin: true,
            },
          },
        }
      : undefined,
  };
});
