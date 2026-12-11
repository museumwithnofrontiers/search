import { readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { defineViewerConfig } from '@museumwnf/viewer-core/vite'

// The search files committed in this repository (inventory-app ADR 008 §3):
// the export on the inventory server opens a pull request with them, and
// scripts/check-data.mjs checks them before merge.
const DATA_DIR = 'data'

// The shape every website's vite.config.js needs — the data alias, the
// optimizeDeps split that keeps a single copy of Vue in dev, and the Vitest
// environment — from viewer-core's own `./vite` entry. `dataDir` points the
// data alias at the committed folder instead of an installed package.
const viewerConfig = defineViewerConfig({
  dataDir: DATA_DIR,
  plugins: [vue(), searchData()],
})

// The search product's files the other sites' database search reads (ADR 005
// point 12): sites.json, manifest.json and filters/, published with this
// site's pages under data/, so a site never reads another's files.
function searchData() {
  const root = resolve(DATA_DIR)
  return {
    name: 'search-data-files',
    apply: 'build',
    generateBundle() {
      const files = ['sites.json', 'manifest.json', ...readdirSync(join(root, 'filters')).filter((f) => f.endsWith('.json')).map((f) => `filters/${f}`)]
      for (const file of files) this.emitFile({ type: 'asset', fileName: `data/${file}`, source: readFileSync(join(root, file)) })
    },
  }
}

export default defineConfig({
  // GitHub Pages serves the site under /<repo>/; the deploy workflow sets
  // BASE_PATH accordingly. Local dev and root deployments use /.
  base: process.env.BASE_PATH ?? '/',
  ...viewerConfig,
})
