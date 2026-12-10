import { describe, expect, it, vi } from 'vitest'
import { mergeMessages } from '@museumwnf/viewer-core'
import { mountSite } from '@museumwnf/viewer-core/testing'
import { catalogues as sharedTexts } from '@museumwnf/viewer-i18n/search'
import ownTexts from '../locales/en.json'
import config from '../src/dataset.config.js'

const messages = mergeMessages(sharedTexts, { en: ownTexts })

describe('the search site', () => {
  it('mounts its search page, with the texts of its bundle', async () => {
    vi.stubGlobal('fetch', vi.fn())
    const { app, host } = await mountSite(config, messages)
    expect(host.querySelector('.search-page')).not.toBeNull()
    // Legacy's portal chrome: the title on the banner, the portal's links in the header.
    expect(host.querySelector('.mwnf-standalone-banner__title').textContent.trim()).toBe('Search Overall MWNF Database')
    expect(host.textContent).toContain('MWNF Portal')
    // The shared database search: three rows and their fields.
    expect(host.querySelectorAll('.mwnf-gdb__q')).toHaveLength(3)
    // Nothing is searched before a text is typed: only the data files are read.
    expect(fetch.mock.calls.every(([url]) => String(url).includes('/data/'))).toBe(true)
    app.unmount()
    vi.unstubAllGlobals()
  }, 20000)

  // ADR 009: the address names the period `from`/`to` and the site the
  // visitor came from `source`; a 3.x link's `from=<slug>` is that site.
  it('reads an old link: from a site, since a year', async () => {
    vi.stubGlobal('fetch', vi.fn())
    const { app, router } = await mountSite(config, messages, '#/?q=bowl&from=islamicart&since=1200&until=1500')
    await vi.waitFor(() => expect(router.currentRoute.value.query.source).toBe('islamicart'))
    expect(router.currentRoute.value.query).toMatchObject({ q: 'bowl', source: 'islamicart', from: '1200', to: '1500' })
    app.unmount()
    vi.unstubAllGlobals()
  }, 20000)

  it("keeps a partner filter's full UUID, which the index filters on", async () => {
    vi.stubGlobal('fetch', vi.fn())
    const partner = '7712e497-33e4-5529-91c3-47abff00f87c'
    const { app, router } = await mountSite(config, messages, `#/?q=bowl&partner=${partner}`)
    await vi.waitFor(() => expect(router.currentRoute.value.query.q).toBe('bowl'))
    expect(router.currentRoute.value.query.partner).toBe(partner)
    app.unmount()
    vi.unstubAllGlobals()
  }, 20000)
})
