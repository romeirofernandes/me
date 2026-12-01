import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from "@tailwindcss/vite"
import { fileURLToPath } from 'node:url'

// https://vite.dev/config/
export default defineConfig({
   plugins: [react(), tailwindcss()],
  build: { rollupOptions: { input: { main: "index.html", field: "field/index.html", slipstream: "slipstream/index.html" } } },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
})
