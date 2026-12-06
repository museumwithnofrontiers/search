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
})
