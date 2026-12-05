import { readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { defineViewerConfig } from '@museumwnf/viewer-core/vite'

// The shape every website's vite.config.js needs — the data-package alias,
// the optimizeDeps split that keeps a single copy of Vue in dev, and the
// Vitest environment — from viewer-core's own `./vite` entry.
const viewerConfig = defineViewerConfig({
  dataPackage: '@museumwnf/search-data',
  plugins: [vue(), searchData()],
})

// The search product's files the other sites' database search reads (ADR 005
// point 12): the package's sites.json, manifest.json and filters/, published
// with this site's pages under data/, so a site never reads another's package.
function searchData() {
  const root = dirname(createRequire(import.meta.url).resolve('@museumwnf/search-data/manifest.json'))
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
