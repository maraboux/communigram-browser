import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  server: {
    proxy: {
      "/communigram": {
        target: "http://localhost:9080",
        changeOrigin: true,
      },
    },
  },
});
