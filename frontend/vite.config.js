import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from "@tailwindcss/vite"
import { fileURLToPath } from 'node:url'

// https://vite.dev/config/
export default defineConfig({
   plugins: [react(), tailwindcss()],
  server: { proxy: { '/ws/maverick': { target: 'http://127.0.0.1:8791', ws: true } } },
  build: { rollupOptions: { input: { main: "index.html", field: "field/index.html", maverick: "maverick/index.html", legacyFlight: "slipstream/index.html" } } },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
})
