import { type FamilyId, familyIdSchema } from '@arbor/protocol/access'
import { PAGE_ROUTES } from '@arbor/protocol/page-routes'
import { SITE_ORIGIN } from '@arbor/protocol/site'

export type AssetFetcher = Pick<Fetcher, 'fetch'>

export type ReadFamilyName = (familyId: FamilyId) => Promise<string | null>

const PAGE_PATTERNS = Object.values(PAGE_ROUTES).map(
  (pathname) => new URLPattern({ pathname })
)

const FAMILY_PAGE_PATTERN = new URLPattern({
  pathname: `${PAGE_ROUTES.family}{/*}?`
})

const withoutTrailingSlash = (pathname: string): string =>
  pathname.length > 1 && pathname.endsWith('/')
    ? pathname.slice(0, -1)
    : pathname

const isPagePath = (pathname: string): boolean =>
  PAGE_PATTERNS.some((page) =>
    page.test({ pathname: withoutTrailingSlash(pathname) })
  )

const familyIdOfPath = (pathname: string): FamilyId | null => {
  const match = FAMILY_PAGE_PATTERN.exec({
    pathname: withoutTrailingSlash(pathname)
  })
  const parsed = familyIdSchema.safeParse(match?.pathname.groups.familyId)
  return parsed.success ? parsed.data : null
}

const escapeHtml = (value: string): string =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')

const withFamilyShareMeta = ({
  familyName,
  html,
  pageUrl
}: {
  familyName: string
  html: string
  pageUrl: string
}): string => {
  const title = escapeHtml(`${familyName} — Arbor`)
  const url = escapeHtml(pageUrl)

  return html
    .replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`)
    .replace(
      /<meta\b[^>]*property="og:title"[^>]*>/,
      () => `<meta content="${title}" property="og:title" />`
    )
    .replace(
      /<meta\b[^>]*property="og:url"[^>]*>/,
      () => `<meta content="${url}" property="og:url" />`
    )
}

/**
 * The page path in lower case, for an address a QR code wrote in capitals:
 * `null` when the path is already a page's, or names none in any case.
 */
const lowerCasePagePath = (pathname: string): string | null => {
  const lowerCase = pathname.toLowerCase()

  return !isPagePath(pathname) && isPagePath(lowerCase) ? lowerCase : null
}

/**
 * Only the landing page on the published host belongs in search results: a
 * family's pages never leave the family, and any other host mirrors the site.
 */
const isIndexable = (url: URL): boolean =>
  url.origin === SITE_ORIGIN && url.pathname === PAGE_ROUTES.home

const appDocument = async (
  url: URL,
  request: Request,
  assets: AssetFetcher
): Promise<Response> => {
  if (isPagePath(url.pathname)) {
    return assets.fetch(request)
  }

  const app = await assets.fetch(new URL(PAGE_ROUTES.home, url))

  return new Response(app.body, { headers: app.headers, status: 404 })
}

/**
 * Any address gets the web app so it can render its own not-found page,
 * but one that names no page answers 404 for crawlers and link checkers.
 * Family pages keep `noindex`, and carry the tree's name alone for link previews.
 */
export const serveWebApp = async (
  request: Request,
  assets: AssetFetcher,
  readFamilyName?: ReadFamilyName
): Promise<Response> => {
  const url = new URL(request.url)
  const lowerCasePath = lowerCasePagePath(url.pathname)

  if (lowerCasePath !== null) {
    // The browser carries the fragment, and the family key in it, over to the new address.
    return Response.redirect(
      new URL(`${lowerCasePath}${url.search}`, url).href,
      301
    )
  }

  const app = await appDocument(url, request, assets)

  if (isIndexable(url)) {
    return app
  }

  const isHtmlMethod = request.method === 'GET' || request.method === 'HEAD'
  const familyId =
    app.status === 200 && isHtmlMethod && readFamilyName !== undefined
      ? familyIdOfPath(url.pathname)
      : null
  const familyName =
    familyId !== null && readFamilyName !== undefined
      ? await readFamilyName(familyId)
      : null

  const headers = new Headers(app.headers)
  headers.set('X-Robots-Tag', 'noindex')

  if (familyName === null || familyName.length === 0) {
    return new Response(app.body, {
      headers,
      status: app.status,
      statusText: app.statusText
    })
  }

  const html = withFamilyShareMeta({
    familyName,
    html: await app.text(),
    pageUrl: `${url.origin}${withoutTrailingSlash(url.pathname)}`
  })
  headers.set('Cache-Control', 'private, no-cache')
  headers.delete('Content-Length')
  headers.delete('ETag')

  return new Response(request.method === 'HEAD' ? null : html, {
    headers,
    status: app.status,
    statusText: app.statusText
  })
}
