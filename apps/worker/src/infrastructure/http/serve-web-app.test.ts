import { describe, expect, it, vi } from 'vitest'

import { type ReadFamilyName, serveWebApp } from './serve-web-app'

const APP_DOCUMENT = [
  '<!doctype html>',
  '<head>',
  '<title>Arbor</title>',
  '<meta content="Arbor — L’arbre de votre famille" property="og:title" />',
  '<meta content="https://arbor.adrienlcp.com/" property="og:url" />',
  '</head>',
  '<div id="root"></div>'
].join('')

const assets = { fetch: async () => new Response(APP_DOCUMENT) }

const serve = (
  path: string,
  origin = 'https://arbor.adrienlcp.com',
  readFamilyName?: ReadFamilyName
) => serveWebApp(new Request(new URL(path, origin)), assets, readFamilyName)

describe('serveWebApp', () => {
  it('lets search engines index the landing page on the published host only', async () => {
    const published = await serve('/')
    const mirror = await serve('/', 'http://localhost:8790')

    expect(published.headers.get('X-Robots-Tag')).toBeNull()
    expect(mirror.headers.get('X-Robots-Tag')).toBe('noindex')
  })

  it('serves a family page, whatever the family, with a 200 kept out of search results', async () => {
    const response = await serve('/f/0123456789012345/share/')

    expect(response.status).toBe(200)
    expect(response.headers.get('X-Robots-Tag')).toBe('noindex')
  })

  it('names the tree in the share preview of a family page without exposing indexing', async () => {
    const readName = vi.fn<ReadFamilyName>(async () => 'Famille "A & B" <$1>')
    const response = await serve(
      '/f/0123456789012345/tree/',
      'https://arbor.adrienlcp.com',
      readName
    )
    const body = await response.text()

    expect(readName).toHaveBeenCalledWith('0123456789012345')
    expect(response.status).toBe(200)
    expect(response.headers.get('X-Robots-Tag')).toBe('noindex')
    expect(response.headers.get('Cache-Control')).toBe('private, no-cache')
    expect(body).toContain(
      '<title>Famille &quot;A &amp; B&quot; &lt;$1&gt; — Arbor</title>'
    )
    expect(body).toContain(
      '<meta content="Famille &quot;A &amp; B&quot; &lt;$1&gt; — Arbor" property="og:title" />'
    )
    expect(body).toContain(
      '<meta content="https://arbor.adrienlcp.com/f/0123456789012345/tree" property="og:url" />'
    )
  })

  it('leaves the default preview when no family exists behind the address', async () => {
    const readName = vi.fn<ReadFamilyName>(async () => null)
    const response = await serve(
      '/f/0123456789012345/tree',
      'https://arbor.adrienlcp.com',
      readName
    )

    expect(readName).toHaveBeenCalledWith('0123456789012345')
    expect(await response.text()).toBe(APP_DOCUMENT)
  })

  it('serves the web app with a 404 for an address that names no page', async () => {
    const readName = vi.fn<ReadFamilyName>(async () => 'Should not run')
    const response = await serve(
      '/nowhere',
      'https://arbor.adrienlcp.com',
      readName
    )

    expect(response.status).toBe(404)
    expect(response.headers.get('X-Robots-Tag')).toBe('noindex')
    expect(readName).not.toHaveBeenCalled()
    expect(await response.text()).toBe(APP_DOCUMENT)
  })

  it('does not look up a family name for an invalid family id', async () => {
    const readName = vi.fn<ReadFamilyName>(async () => 'Should not run')
    const response = await serve(
      '/f/not-an-id/tree',
      'https://arbor.adrienlcp.com',
      readName
    )

    expect(response.status).toBe(200)
    expect(readName).not.toHaveBeenCalled()
  })

  it('sends an address a QR code wrote in capitals to its page in lower case', async () => {
    const response = await serve('/F/01234567AB89CD45/TREE?FROM=X')

    expect(response.status).toBe(301)
    expect(response.headers.get('Location')).toBe(
      'https://arbor.adrienlcp.com/f/01234567ab89cd45/tree?FROM=X'
    )
  })
})
