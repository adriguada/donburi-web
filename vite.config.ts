import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

import { cloudflare } from "@cloudflare/vite-plugin";

// Directory of the local D1 state; set by the e2e suite to isolate it from `npm run dev`.
const persistDir = process.env.E2E_PERSIST_DIR;

export default defineConfig({
  plugins: [react(), cloudflare(persistDir ? { persistState: { path: persistDir } } : {})],
})
