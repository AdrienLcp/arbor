import { type ChildProcess, spawn, spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { chromium } from '@playwright/test'
import lighthouse, { type Config, type Flags } from 'lighthouse'
import desktopConfig from 'lighthouse/core/config/desktop-config.js'

import { exitOnHelp } from './operations/shell.ts'

exitOnHelp(`pnpm lighthouse — audits the landing, the demo family's tree, one of its sheets
and the legal page, on a phone and a desktop, light and dark, and fails unless
each scores 100 in accessibility, best practices and SEO. Run it after
pnpm build, before shipping a change a visitor sees.

Usage: pnpm lighthouse [--quick] [<path> ...]

  --quick                    desktop and light only, the full matrix stays in CI
  <path>                     audit only these pages (/, /legal, ...)
  LIGHTHOUSE_BASE_URL        audit that deployment instead of the built app
  LIGHTHOUSE_DEBUGGING_PORT  pin the browser's debugging port
  -h, --help                 this help

Needs pnpm build first (the worker serves apps/web/dist under vite preview)
and Chromium for Playwright. Writes its reports to lighthouse-reports/.
Exits 0 when every page scores 100, 1 otherwise.`)

/**
 * The landing, the demo family's tree and one of its sheets, on a phone and on
 * a desktop, in daylight and at night, score 100 in accessibility, best
 * practices and SEO, or the run fails. No performance score and no budget:
 * simulated throttling swings them between two runs of one build, and a
 * feature had to raise a budget by hand about once a week. A part that loads
 * shows a loader instead. The three categories left score the same on every
 * run, so each page is measured once.
 *
 * Lighthouse drives a Chromium launched here, through its debugging port:
 * `chrome-launcher` would make a profile it fails to delete on Windows. The
 * night pass is a flag on that browser, because Lighthouse opens its own tab
 * and no page-level emulation reaches it.
 *
 * `LIGHTHOUSE_BASE_URL` audits a deployment; otherwise the built web app is
 * served by the worker under `vite preview`, the way the end-to-end journeys
 * run it, with a state directory of its own so the demo family is built fresh.
 *
 * `LIGHTHOUSE_DEBUGGING_PORT` pins the browser's debugging port; otherwise the
 * system hands out a free one, so two projects' runs never meet on it.
 */

const ROOT = join(import.meta.dirname, '..')
const REPORT_DIR = join(ROOT, 'lighthouse-reports')

/** A port nothing listens on, as the system hands it out. */
const freePort = (): Promise<number> =>
  new Promise((resolvePort, reject) => {
    const server = createServer()
    server.once('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const address = server.address()
      server.close(() =>
        typeof address === 'object' && address !== null
          ? resolvePort(address.port)
          : reject(new Error('The system handed out no port'))
      )
    })
  })

const PLAYWRIGHT_CHROMIUM_DEBUGGING_PORT =
  Number(process.env.LIGHTHOUSE_DEBUGGING_PORT) || (await freePort())

const SITE_ORIGIN = 'https://arbor.adrienlcp.com'
const DEMO_FAMILY_ID = 'dem0fam1ym0re100'
const DEMO_FAMILY_KEY = '0pen0dem0key0f0r0the0m0re1'
const DEMO_FAMILY_PATH = `/f/${DEMO_FAMILY_ID}`
const HOME_PATH = '/'
const AUDITED_PATHS = [
  HOME_PATH,
  `${DEMO_FAMILY_PATH}/tree`,
  `${DEMO_FAMILY_PATH}/tree/auguste-morel`,
  '/legal'
]

const CATEGORIES = ['accessibility', 'best-practices', 'seo']
const MIN_SCORE = 100

/**
 * The quick pass: one screen, one theme. The full matrix stays in CI, since
 * contrast changes with the theme and the layout with the screen.
 */
const QUICK_FLAG = '--quick'

type FormFactor = 'desktop' | 'mobile'
type Scheme = 'dark' | 'light'

const BLINK_PREFERRED_COLOR_SCHEME: Record<Scheme, number> = {
  dark: 0,
  light: 1
}

const configFor: Record<FormFactor, Config | undefined> = {
  desktop: desktopConfig,
  mobile: undefined
}

/**
 * A fresh state directory has no demo yet: the first request to it builds the
 * family, photos included. Built under a Lighthouse trace, that first visit
 * leaves Chrome tracing, and the next audit fails with TRACING_ALREADY_STARTED
 * or never returns.
 */
const openDemoFamily = async (origin: string): Promise<void> => {
  const response = await fetch(`${origin}/api/families/${DEMO_FAMILY_ID}`, {
    headers: { Authorization: `Bearer ${DEMO_FAMILY_KEY}` }
  })

  if (!response.ok) {
    throw new Error(`The demo family answered ${response.status}`)
  }
}

const startLocalWorker = async (): Promise<{
  origin: string
  server: ChildProcess
}> => {
  const workerPort = await freePort()
  const origin = `http://127.0.0.1:${workerPort}`
  const state = await mkdtemp(join(tmpdir(), 'arbor-lighthouse-'))
  const server = spawn(
    `pnpm --filter @arbor/worker exec vite preview --host 127.0.0.1 --port ${workerPort} --strictPort`,
    {
      cwd: ROOT,
      detached: process.platform !== 'win32',
      env: { ...process.env, WORKER_STATE: state },
      shell: true,
      stdio: 'ignore'
    }
  )

  for (let attempt = 0; attempt < 120; attempt++) {
    try {
      await fetch(origin)
      await openDemoFamily(origin)
      return { origin, server }
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 1000))
    }
  }

  throw new Error(`The worker never answered on ${origin}`)
}

const stopServerProcessTree = (server: ChildProcess): void => {
  if (server.pid === undefined) {
    return
  }

  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(server.pid), '/T', '/F'])
  } else {
    process.kill(-server.pid)
  }
}

type Measure = {
  report: string
  scores: Record<string, number>
}

/** Throws on a run that measured nothing: a page that never painted is no score of 0. */
const audit = async (
  url: string,
  formFactor: FormFactor,
  categories: string[],
  skipAudits: string[]
): Promise<Measure> => {
  const flags: Flags = {
    logLevel: 'error',
    onlyCategories: categories,
    output: 'html',
    port: PLAYWRIGHT_CHROMIUM_DEBUGGING_PORT,
    skipAudits
  }
  const result = await lighthouse(url, flags, configFor[formFactor])

  if (result === undefined) {
    throw new Error(`Lighthouse returned nothing for ${url} (${formFactor})`)
  }

  const { runtimeError } = result.lhr

  if (runtimeError !== undefined) {
    throw new Error(
      `${url} (${formFactor}): ${runtimeError.code} ${runtimeError.message}`
    )
  }

  const scores = Object.fromEntries(
    categories.map((id) => {
      const score = result.lhr.categories[id]?.score

      if (typeof score !== 'number') {
        throw new Error(
          `${url} (${formFactor}): Lighthouse could not score ${id}`
        )
      }

      return [id, Math.round(score * 100)]
    })
  )

  return { report: String(result.report), scores }
}

const failuresOf = ({ scores }: Measure): string[] =>
  Object.entries(scores)
    .filter(([, score]) => score < MIN_SCORE)
    .map(([id, score]) => `${id} ${score}`)

const reportNameFor = (path: string, formFactor: FormFactor, scheme: Scheme) =>
  `${path.slice(1).replaceAll('/', '-') || 'home'}.${formFactor}.${scheme}.html`

const baseUrl = process.env.LIGHTHOUSE_BASE_URL
const local = baseUrl === undefined ? await startLocalWorker() : undefined
const origin = baseUrl ?? local?.origin ?? ''
const failures: string[] = []
const quick = process.argv.includes(QUICK_FLAG)
const schemes: Scheme[] = quick ? ['light'] : ['light', 'dark']
const formFactors: FormFactor[] = quick ? ['desktop'] : ['mobile', 'desktop']

/**
 * A family's pages are `noindex` on purpose: SEO would rightly call them
 * uncrawlable, so they answer to the two other categories only. The landing
 * is indexed on the site's own origin alone, so anywhere else its crawlability
 * is not judged, but the rest of SEO is.
 */
const categoriesFor = (path: string): string[] =>
  path === HOME_PATH ? CATEGORIES : CATEGORIES.filter((id) => id !== 'seo')
const skippedAuditsFor = (path: string): string[] =>
  path === HOME_PATH && origin !== SITE_ORIGIN ? ['is-crawlable'] : []

try {
  const pathsNamedOnTheCommandLine = process.argv
    .slice(2)
    .filter((arg) => arg !== QUICK_FLAG)
  const paths = AUDITED_PATHS.filter(
    (path) =>
      pathsNamedOnTheCommandLine.length === 0 ||
      pathsNamedOnTheCommandLine.includes(path)
  )

  if (paths.length === 0) {
    throw new Error(
      `No page to audit: ${pathsNamedOnTheCommandLine.join(', ')} is not one of ${AUDITED_PATHS.join(', ')}`
    )
  }
  await mkdir(REPORT_DIR, { recursive: true })

  for (const scheme of schemes) {
    const browser = await chromium.launch({
      args: [
        '--mute-audio',
        `--remote-debugging-port=${PLAYWRIGHT_CHROMIUM_DEBUGGING_PORT}`,
        `--blink-settings=preferredColorScheme=${BLINK_PREFERRED_COLOR_SCHEME[scheme]}`
      ]
    })

    try {
      for (const formFactor of formFactors) {
        for (const path of paths) {
          const label = `${path} ${formFactor} ${scheme}`
          const reading = await audit(
            `${origin}${path}`,
            formFactor,
            categoriesFor(path),
            skippedAuditsFor(path)
          )
          const broken = failuresOf(reading)

          console.info(
            `${broken.length === 0 ? 'ok  ' : 'FAIL'} ${label}${broken.length === 0 ? '' : ` · ${broken.join(', ')}`}`
          )

          if (broken.length > 0) {
            failures.push(`${label}: ${broken.join(', ')}`)
          }
          await writeFile(
            join(REPORT_DIR, reportNameFor(path, formFactor, scheme)),
            reading.report
          )
        }
      }
    } finally {
      await browser.close()
    }
  }
  if (failures.length > 0) {
    console.error(
      `\n${failures.length} audit(s) under 100, reports in lighthouse-reports/:\n${failures.join('\n')}`
    )
    process.exitCode = 1
  } else {
    console.info(
      '\nEvery page scores 100 in accessibility, best practices and SEO, on both screens and in both themes.'
    )
  }
} catch (error) {
  console.error('\nThe Lighthouse gate could not measure:', error)
  process.exitCode = 1
} finally {
  if (local !== undefined) {
    stopServerProcessTree(local.server)
  }
}
