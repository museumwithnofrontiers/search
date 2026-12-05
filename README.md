# search

The global search of the Museum With No Frontiers websites (inventory-app milestone M15, ADR 005): one search over every item a site shows, in every language, each result opening in the sites that show it.

- **What it searches:** `https://search.metanull.eu`, the public edge of the inventory's Meilisearch, which answers only the search route. The index is loaded from the pinned `@museumwnf/search-data` by inventory-app's `scripts/search`.
- **What it reads from its package:** `sites.json` (the sites by slug: name, origin, item route; `filter_sites`, the sites to narrow a search to) and `manifest.json` (the languages, with `language_details`: each one's ISO 639-3 id, its search `locale` and its name in itself). Never the documents.
- **Interface languages:** ISO 639-1 codes, as viewer-i18n keys them (Swedish is `sv`). viewer-core reads an old link's legacy `lang=se` as `sv`.
- **What it takes from each result:** the texts in the display language, else English, else the first language that has the record (chosen here at runtime; the package chooses nothing), each link's `name` and `url` (taken only when it is the `sites.json` origin plus the route), and `date_to` for the years.
- **Texts:** `@museumwnf/viewer-i18n/search` (`core`, `layout`, `catalogue`, `search`), plus `locales/` for its own entries (`globalsearch.*`).

## The link contract

```
https://museumwithnofrontiers.github.io/search/#/?q=<text>&in=<field>&since=<year>&until=<year>&searchlang=<code>&site=<slug>&type=<type>&from=<slug>
```

- `site` and `from` are accepted only when the slug is in `sites.json`; anything else, an address included, is dropped and never echoed.
- `in` limits the words to one field, after legacy's database search form: `name`, `keyword`, `location` (with the country), `provenance`, `dynasty`, `artist` (architect, artist, master), `patron` or `material` (search-data 2.0.0). An old link's `in=place` is dropped: every field is searched. Without it, every field is searched.
- `since` and `until` are whole years, negative before Christ. An item counts when its dates meet the range, as on legacy: its `date_to` (the end date, else the start date) is not before `since`, and its start date is not after `until`.
- `searchlang` must be one of the package's languages, and `type` one of `object`, `monument`, `detail`.
- `lang` is the display language, as on every site (viewer-core keeps it in the address). It never filters the results.
- Every link the page writes is a `sites.json` origin plus a route (`src/search/contract.js`, tested in `tests/contract.test.js`).

A site sends its visitors here with viewer-core's `globalSearch` setting and viewer-layout's search box, which put its own slug in `from`.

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

## Files for the other sites

The build publishes the package's `sites.json`, `manifest.json` and `filters/` under `data/` (`vite.config.js`). The shared database search on Islamic Art, Baroque Art and Sharing History (viewer-layout `StandaloneGlobalDatabaseSearch`) reads its filter labels and site list from there, so no site reads another product's package (inventory-app ADR 005, point 12).
