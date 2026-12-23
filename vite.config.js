import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const nodeShims = fileURLToPath(new URL("./src/lib/nodeShims.js", import.meta.url));

const src = fileURLToPath(new URL('./src', import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    // snack-sdk uses two Node features that browsers don't have.
    alias: { '@': src, assert: nodeShims, module: nodeShims },
  },
});
