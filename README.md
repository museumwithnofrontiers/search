# search

The global search of the Museum With No Frontiers websites (inventory-app milestone M15, ADR 005): one search over every item a site shows, in every language, each result opening in the sites that show it.

- **What it searches:** `https://search.metanull.eu`, the public edge of the inventory's Meilisearch, which answers only the search route. The index is loaded on the inventory server by inventory-app's `scripts/search` (ADR 008).
- **The page:** viewer-layout's shared database search (`StandaloneGlobalDatabaseSearch`, 3.97.0), the same form the family sites' Database pages use, with no site scope: it adds the Type and Site filters, each result's type and picture, and the way back to `from`.
- **What it reads from `data/`:** `sites.json` (the sites by slug: name, origin, item route; `filter_sites`, the sites to narrow a search to) and `manifest.json` (the languages, with `language_details`: each one's ISO 639-3 id, its search `locale` and its name in itself). Never the documents.
- **Interface languages:** ISO 639-1 codes, as viewer-i18n keys them (Swedish is `sv`). viewer-core reads an old link's legacy `lang=se` as `sv`.
- **What it takes from each result:** the texts in the display language, else English, else the first language that has the record (chosen here at runtime; the index chooses nothing), each link's `name` and `url` (taken only when it is the `sites.json` origin plus the route), and `date_to` for the years.
- **Texts:** `@museumwnf/viewer-i18n/search` (`core`, `layout`, `catalogue`, `search`), plus `locales/` for its own entries (`globalsearch.*`).

## The link contract

```
https://museumwithnofrontiers.github.io/search/#/?q=<text>&in=<field>&q2=…&in2=…&op2=AND|OR&q3=…&in3=…&op3=…&since=<year>&until=<year>&searchlang=<code>&country=<iso3>&partner=<uuid>&dynasty=<uuid>&tags=<uuid,…>&site=<slug>&type=<type>&from=<slug>
```

- `site` and `from` are accepted only when the slug is in `sites.json`; anything else, an address included, is dropped and never echoed.
- `in` (and `in2`, `in3`) limits a row's words to one field, after legacy's database search form: `keyword` (every field, the default), `name`, `location` (with the country), `provenance`, `dynasty`, `patron`, `artist` (architect, artist, master), `material` or `other`. A field it doesn't know (an old link's `in=place`) searches every field.
- `since` and `until` are whole years, negative before Christ. An item counts when its dates meet the range, as on legacy: its `date_to` (the end date, else the start date) is not before `since`, and its start date is not after `until`.
- `searchlang` must be one of the languages of `data/manifest.json`, and `type` one of `object`, `monument`, `detail`.
- `lang` is the display language, as on every site (viewer-core keeps it in the address). It never filters the results.
- Every link the page writes is a `sites.json` origin plus a route (viewer-layout's `resultLinks`, tested there with `parseDatabaseQuery`).

A site sends its visitors here with viewer-core's `globalSearch` setting and viewer-layout's search box, which put its own slug in `from`; with `globalSearch: { site: true }` (viewer-core 2.35.0) also in `site`, so the search starts on that site's items.

## Development

```bash
docker compose up
```

In development the page searches `http://localhost:8091`: start inventory-app's compose profile `search` and load an export into it (inventory-app `scripts/search/README.md`).

```bash
npm test
```

```bash
npm run build
```

## Licence

See [LICENSE.md](LICENSE.md).

## The data files

`data/` holds `sites.json`, `manifest.json` and `filters/`, committed in this repository (inventory-app ADR 008, point 3). They are not edited by hand.

- **Where they come from:** the inventory's search export. inventory-app's workflow "Deploy search to OVH" (`.github/workflows/deploy-search-ovh.yml`) exports the search on the inventory server and loads it into the index. After the load, its job `data-prs` opens a pull request here on the branch `chore/search-data-<export id>` with the export's `sites.json`, `manifest.json` and `filters/` under `data/`, and turns on auto-merge.
- **How they are updated:** each run of that workflow that loads an export. The pull request merges when its checks pass, and the merge deploys the site. An export whose files are the same as `data/` opens no pull request.

- **Checked in CI:** `node scripts/check-data.mjs` (Node only, no dependency) checks that every file parses and that all of them carry the same schema, `mwnf.search/2` or `mwnf.search/3`, that `manifest.json`'s `export_id`, when present, matches `^\d{8}T\d{4}Z$`, that each `filters/` file is well formed and named after its language and category, and that every slug in `sites.json` matches `^[a-z0-9]+(-[a-z0-9]+)*$`, appears once and has an https `origin`.
- **Read by the site:** viewer-core's `defineViewerConfig({ dataDir: 'data' })` points its data alias at the folder, and `src/dataset.config.js` imports `data/manifest.json` for the languages.
- **Published for the other sites:** the build copies the files byte for byte under `data/` of the site (`vite.config.js`; `.gitattributes` keeps git from changing their line endings). The shared database search on Islamic Art, Baroque Art and Sharing History (viewer-layout `StandaloneGlobalDatabaseSearch`) reads its filter labels and site list from there, so no site reads another product's files (inventory-app ADR 005, point 12).
