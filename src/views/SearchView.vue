<script setup>
import { useSiteConfig } from '@museumwnf/viewer-core'
import { StandaloneGlobalDatabaseSearch } from '@museumwnf/viewer-layout/standalone'

// The global search (inventory-app M15, ADR 005): every item a site shows,
// searched through the public edge, each result opening in the sites that
// show it. The form is viewer-layout's shared database search, the one the
// family sites' Database pages use (search pass 8, S10): legacy's three rows
// of a text and a field, the years, the search language, the country,
// partner, dynasty and tag filters, and, with no site scope, the type and
// site filters and the way back to the site a visitor came from (`source`).
// The address holds the search, so a result list can be shared.
//
// The filter labels, sites.json and the languages are this site's own copy of
// its package, published under data/ (vite.config.js); in development, where
// data/ is not built, the published copy.
const config = useSiteConfig()
const dataUrl = import.meta.env.DEV ? undefined : `${import.meta.env.BASE_URL}data/`
</script>

<template>
  <div class="search-page">
    <StandaloneGlobalDatabaseSearch :scope="{}" :api="config.search.api" :data-url="dataUrl" pictures />
  </div>
</template>
