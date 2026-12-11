#!/usr/bin/env node
// Checks the search files committed under data/ (inventory-app ADR 008 §3):
// the export on the inventory server opens a pull request with them, and this
// is the check that pull request has to pass before the site publishes them.
// Node only, no dependency: `node scripts/check-data.mjs [folder]`.
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'

// mwnf.search/3 adds a card text to the documents (inventory-app ADR 008 §4);
// the files here keep their shape in both.
const SCHEMAS = ['mwnf.search/2', 'mwnf.search/3']
const EXPORT_ID = /^\d{8}T\d{4}Z$/
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
const LANGUAGE = /^[a-z]{2}$/
const TAG_FILE = /^tags-([a-z]{2})-([a-z]+)\.json$/

const dir = resolve(process.argv[2] ?? 'data')
const errors = []
// One export writes every file: they all carry the same schema.
const schemas = new Set()
const fail = (file, message) => errors.push(`${file}: ${message}`)

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const isText = (v) => typeof v === 'string' && v.trim() !== ''
const isCount = (v) => Number.isInteger(v) && v >= 0

function read(file) {
  const path = join(dir, file)
  if (!existsSync(path)) {
    fail(file, 'missing')
    return null
  }
  try {
    const value = JSON.parse(readFileSync(path, 'utf8'))
    if (!isObject(value)) {
      fail(file, 'is not a JSON object')
      return null
    }
    if (!SCHEMAS.includes(value.schema)) fail(file, `schema is ${JSON.stringify(value.schema)}, expected one of ${SCHEMAS.join(', ')}`)
    else schemas.add(value.schema)
    return value
  } catch (error) {
    fail(file, `does not parse: ${error.message}`)
    return null
  }
}

function checkList(file, name, list, checkEntry) {
  if (!Array.isArray(list)) return fail(file, `${name} is not an array`)
  list.forEach((entry, i) => {
    if (!isObject(entry)) return fail(file, `${name}[${i}] is not an object`)
    checkEntry(entry, `${name}[${i}]`)
  })
}

// manifest.json: the languages the search offers results in.
const manifest = read('manifest.json')
if (manifest) {
  if (!Array.isArray(manifest.languages) || manifest.languages.length === 0) fail('manifest.json', 'languages is not a non-empty array')
  else manifest.languages.forEach((code, i) => LANGUAGE.test(code) || fail('manifest.json', `languages[${i}] ${JSON.stringify(code)} is not a two-letter code`))
  if (manifest.export_id !== undefined && !(typeof manifest.export_id === 'string' && EXPORT_ID.test(manifest.export_id))) {
    fail('manifest.json', `export_id ${JSON.stringify(manifest.export_id)} does not match ${EXPORT_ID}`)
  }
}

// sites.json: every site the results link to, by slug and origin.
const sites = read('sites.json')
if (sites) {
  const slugs = new Set()
  checkList('sites.json', 'sites', sites.sites, (site, at) => {
    if (typeof site.slug !== 'string' || !SLUG.test(site.slug)) fail('sites.json', `${at}.slug ${JSON.stringify(site.slug)} does not match ${SLUG}`)
    else if (slugs.has(site.slug)) fail('sites.json', `${at}.slug "${site.slug}" appears twice`)
    else slugs.add(site.slug)
    if (!isText(site.name)) fail('sites.json', `${at}.name is empty`)
    if (!isText(site.kind)) fail('sites.json', `${at}.kind is empty`)
    let origin = null
    try {
      origin = new URL(site.origin)
    } catch {
      // reported below
    }
    if (!origin || origin.protocol !== 'https:' || site.origin.endsWith('/') || origin.search || origin.hash) {
      fail('sites.json', `${at}.origin ${JSON.stringify(site.origin)} is not an https address without a trailing slash, query or fragment`)
    }
    if (typeof site.item_path !== 'string' || !site.item_path.startsWith('/')) fail('sites.json', `${at}.item_path ${JSON.stringify(site.item_path)} does not start with /`)
  })
  if (Array.isArray(sites.sites)) {
    sites.sites.forEach((site, i) => {
      if (isObject(site) && site.parent !== null && !slugs.has(site.parent)) fail('sites.json', `sites[${i}].parent ${JSON.stringify(site.parent)} is not a site`)
    })
  }
  if (sites.filter_sites !== undefined) {
    if (!Array.isArray(sites.filter_sites)) fail('sites.json', 'filter_sites is not an array')
    else sites.filter_sites.forEach((slug, i) => slugs.has(slug) || fail('sites.json', `filter_sites[${i}] ${JSON.stringify(slug)} is not a site`))
  }
}

// filters/: the entity filters and one tag list per language and category.
const filtersDir = join(dir, 'filters')
const filterFiles = existsSync(filtersDir) ? readdirSync(filtersDir).filter((f) => f.endsWith('.json')).sort() : []
if (!filterFiles.includes('entities.json')) fail('filters/entities.json', 'missing')
for (const name of filterFiles) {
  const file = `filters/${name}`
  const filter = read(file)
  if (!filter) continue
  if (name === 'entities.json') {
    for (const key of ['countries', 'partners', 'dynasties']) {
      checkList(file, key, filter[key], (entry, at) => {
        if (!isText(entry.id)) fail(file, `${at}.id is empty`)
        if (!isCount(entry.count)) fail(file, `${at}.count is not a count`)
        if (!isObject(entry.labels) || Object.values(entry.labels).some((l) => typeof l !== 'string')) fail(file, `${at}.labels is not a map of texts`)
      })
    }
    continue
  }
  const match = TAG_FILE.exec(name)
  if (!match) {
    fail(file, 'is neither entities.json nor tags-<language>-<category>.json')
    continue
  }
  if (filter.language !== match[1]) fail(file, `language ${JSON.stringify(filter.language)} does not match the file name`)
  if (filter.category !== match[2]) fail(file, `category ${JSON.stringify(filter.category)} does not match the file name`)
  checkList(file, 'tags', filter.tags, (tag, at) => {
    if (!isText(tag.id)) fail(file, `${at}.id is empty`)
    if (typeof tag.label !== 'string') fail(file, `${at}.label is not a text`)
    if (!isCount(tag.count)) fail(file, `${at}.count is not a count`)
  })
}

if (schemas.size > 1) fail('data/', `the files mix schemas ${[...schemas].sort().join(' and ')}: they come from one export`)

if (errors.length) {
  console.error(`${errors.length} problem(s) in ${dir}:`)
  for (const error of errors) console.error(`- ${error}`)
  process.exit(1)
}
console.log(`data/ is well formed (${[...schemas][0]}): manifest.json, sites.json (${sites.sites.length} sites), ${filterFiles.length} filter files.`)
