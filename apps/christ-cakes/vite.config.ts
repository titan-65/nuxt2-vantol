import { defineConfig } from "vite-plus";
import solid from "@solidjs/vite-plugin";

export default defineConfig({
  plugins: [solid()],
  resolve: {
    tsconfigPaths: true,
  },
  server: {
    port: 3004,
  },
  build: {
    target: "es2022",
  },
});
