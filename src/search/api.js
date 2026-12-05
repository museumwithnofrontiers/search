import { attributesOf, filterOf } from './contract.js'

// The one request this site makes: a search through the public edge
// (search.metanull.eu), which adds the key itself and answers nothing else.

/**
 * Each package language's search locale, as the package gives it in the
 * manifest's language_details (`locale`, from search-data 1.2.0), the same
 * one the search service indexes it with; a 1.1.0 package gives only the
 * ISO 639-3 id.
 *
 * @param {{ code: string, id: string, locale?: string }[]} [details] manifest.language_details
 * @returns {Record<string, string>}
 */
export function localesOf(details = []) {
  const out = {}
  for (const d of Array.isArray(details) ? details : []) {
    const locale = typeof d?.locale === 'string' ? d.locale : d?.id
    if (typeof d?.code === 'string' && typeof locale === 'string') out[d.code] = locale
  }
  return out
}

export const PAGE_SIZE = 20

/**
 * One page of results.
 *
 * @param {string} api the edge's address, no trailing slash
 * @param {{ q: string, in: string, since: string, until: string, searchlang: string, site: string, type: string }} search checked values (contract.js)
 * @param {number} offset
 * @param {{ fetch?: typeof fetch, signal?: AbortSignal, languages?: string[], locales?: Record<string, string> }} [options] languages: the package's; locales: localesOf
 * @returns {Promise<{ hits: object[], total: number }>}
 */
export async function searchItems(api, search, offset = 0, { fetch: fetchImpl = fetch, signal, languages = [], locales = {} } = {}) {
  const attributes = attributesOf(search.in, languages)
  const body = {
    q: search.q,
    offset,
    limit: PAGE_SIZE,
    // Every word must match: with the default, Arabic's article alone matches every record.
    matchingStrategy: 'all',
    filter: filterOf(search),
    ...(attributes ? { attributesToSearchOn: attributes } : {}),
    ...(search.searchlang && locales[search.searchlang] ? { locales: [locales[search.searchlang]] } : {}),
  }
  const response = await fetchImpl(`${api}/indexes/items/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
  if (!response.ok) throw new Error(`search answered ${response.status}`)
  const result = await response.json()
  return { hits: Array.isArray(result.hits) ? result.hits : [], total: Number(result.estimatedTotalHits ?? 0) }
}

/**
 * What a result shows in the display language: the language the package
 * chose for it (display_language: that one, else English, else the first
 * with a name); for a package without that choice, the same rule here.
 */
export function inLanguage(hit, language) {
  const texts = hit?.texts ?? {}
  const chosen = hit?.display_language?.[language]
  const pick = typeof chosen === 'string' && texts[chosen]?.name ? chosen
    : texts[language]?.name ? language : texts.en?.name ? 'en' : (hit.languages ?? []).find((l) => texts[l]?.name)
  const t = pick ? texts[pick] : null
  return {
    language: pick ?? language,
    name: t?.name ?? '',
    partner: t?.partner?.[0] ?? '',
    dates: t?.dates?.[0] ?? '',
    country: t?.country ?? '',
  }
}
