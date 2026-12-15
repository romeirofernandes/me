import { chartTerrain } from './field/chart-terrain.mjs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from "@tailwindcss/vite"
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'
import { dirname } from 'node:path'

const resolvePackage = createRequire(import.meta.url).resolve

// https://vite.dev/config/
export default defineConfig({
   plugins: [react(), tailwindcss(), chartTerrain()],
  server: {
    // Worktrees can share installed packages. Vite serves their font assets by real path.
    fs: { allow: [
      fileURLToPath(new URL('.', import.meta.url)),
      ...['geist', 'geist-mono', 'schibsted-grotesk'].map(name => dirname(resolvePackage('@fontsource-variable/' + name + '/package.json'))),
    ] },
    proxy: { '/ws/globe': { target: 'http://127.0.0.1:8791', ws: true }, '/ws/maverick': { target: 'http://127.0.0.1:8791', ws: true }, '/api/visitors': { target: 'http://127.0.0.1:8791' } } },
  build: { rollupOptions: { input: { main: "index.html", jumanji: "jumanji/index.html", legacyGlobe: "globe/index.html", legacyField: "field/index.html", maverick: "maverick/index.html", legacyFlight: "slipstream/index.html" } } },
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
})
