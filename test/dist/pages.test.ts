import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const dist = path.join(root, 'dist')

// Every route the site is expected to publish, as a clean URL path.
// Tutorials are English-only; the home page exists in both locales.
const EXPECTED_ROUTES = [
  '/',
  '/ja/',
  '/ht/',
  '/rails/',
  '/rails/win/',
  '/rails/mac/',
  '/rails/mac/10_8/',
  '/rails/mac/10_9/',
  '/rails/mac/10_9/aptana/',
  '/rails/mac/10_9/aptana_check/',
  '/rails/mac/10_9/command_line_tools/',
  '/rails/mac/10_9/homebrew/',
  '/rails/mac/10_9/java/',
  '/rails/mac/10_9/rbenv/',
  '/rails/mac/10_9/ror/',
  '/rails/mac/10_9/ruby/',
  '/sfc/',
  '/sfc/documents/time_table_2001_9/',
  '/sfc/documents/time_table_2002_4/',
  '/sfc/documents/time_table_2002_9/',
  '/sfc/documents/time_table_2003_4/',
  '/sfc/documents/time_table_2003_9/',
  '/sfc/documents/time_table_2004_4/',
]

beforeAll(() => {
  if (!existsSync(dist)) {
    throw new Error('dist/ not found — run `bun run build` before the tests (or use `bun run test`).')
  }
})

/** Resolve a site-absolute URL path to the file that should serve it in dist/. */
function resolveToFile(urlPath: string): string | null {
  const clean = urlPath.split(/[?#]/)[0]
  const rel = clean.replace(/^\//, '')
  if (clean.endsWith('/') || clean === '') {
    return path.join(dist, rel, 'index.html')
  }
  const last = rel.split('/').pop() ?? ''
  if (last.includes('.')) {
    return path.join(dist, rel) // a file with an extension
  }
  // extension-less, no trailing slash: could be a directory index or a .html file
  const asDir = path.join(dist, rel, 'index.html')
  const asHtml = path.join(dist, `${rel}.html`)
  return existsSync(asDir) ? asDir : asHtml
}

function walkHtml(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry)
    const st = statSync(full)
    if (st.isDirectory()) walkHtml(full, acc)
    else if (entry.endsWith('.html')) acc.push(full)
  }
  return acc
}

describe('expected pages exist in the build', () => {
  it.each(EXPECTED_ROUTES)('%s is published', route => {
    const file = path.join(dist, route.replace(/^\//, ''), 'index.html')
    expect(existsSync(file), `missing built page for ${route} (expected ${path.relative(root, file)})`).toBe(true)
  })
})

describe('translations resolve on the built home pages', () => {
  // useTranslations() returns the key itself when a lookup misses, so a typo in
  // a component would ship as literal "academic.writing.foo.title" text.
  const SECTION_ROOTS = [
    'hero',
    'about',
    'personality',
    'academic',
    'experience',
    'skills',
    'projects',
    'hobbies',
    'archive',
    'contact',
    'footer',
  ]
  const leakPattern = new RegExp(`>\\s*((?:${SECTION_ROOTS.join('|')})\\.[\\w.]+)\\s*<`, 'g')

  it.each(['index.html', 'ja/index.html'])('%s has no unresolved translation keys', page => {
    const html = readFileSync(path.join(dist, page), 'utf8')
    const leaks = [...html.matchAll(leakPattern)].map(m => m[1])
    expect(leaks, 'keys rendered literally instead of translated').toEqual([])
  })
})

describe('WebMCP tool data is published for every page language', () => {
  // The tools fetch /webmcp/<html lang>.json at call time, which the href/src link check cannot see.
  it.each(EXPECTED_ROUTES)('%s has site data for its language', route => {
    const html = readFileSync(path.join(dist, route.replace(/^\//, ''), 'index.html'), 'utf8')
    const lang = /<html lang="([^"]+)"/.exec(html)?.[1]
    const data = JSON.parse(readFileSync(path.join(dist, 'webmcp', `${lang}.json`), 'utf8'))
    expect(data.profile.name).toBeTruthy()
    expect(data.projects.length).toBeGreaterThan(0)
    expect(data.articles.length).toBeGreaterThan(0)
  })
})

describe('security credentials are published on both home pages', () => {
  it.each(['index.html', 'ja/index.html'])('%s mentions ISMS and PCI DSS and links the DMZ article once', page => {
    const html = readFileSync(path.join(dist, page), 'utf8')
    const items = [...html.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/g)].map(m => m[1])
    expect(items.some(i => i.includes('ISO/IEC 27001'))).toBe(true)
    expect(items.some(i => i.includes('PCI DSS'))).toBe(true)
    expect(html.split('href="https://zenn.dev/matsubokkuri/articles/2026-10-18-home-dmz-k3s"')).toHaveLength(2)
  })
})

describe('internal links and assets resolve to a built file', () => {
  const htmlFiles = existsSync(dist) ? walkHtml(dist) : []

  // Collect every internal href/src reference across the built HTML.
  const refs = new Map<string, string>() // target -> first source file that uses it
  for (const file of htmlFiles) {
    const html = readFileSync(file, 'utf8')
    for (const m of html.matchAll(/(?:href|src)="(\/[^"]*)"/g)) {
      const target = m[1]
      if (target.startsWith('//')) continue // protocol-relative external URL, not internal
      if (!refs.has(target)) refs.set(target, path.relative(dist, file))
    }
  }

  const targets = [...refs.keys()].sort()

  it('found a non-trivial number of internal references', () => {
    expect(targets.length).toBeGreaterThan(20)
  })

  it.each(targets)('%s resolves', target => {
    const file = resolveToFile(target)
    expect(file && existsSync(file), `broken internal link ${target} (referenced by ${refs.get(target)})`).toBe(true)
  })
})

describe('every page footer shows the last-updated date', () => {
  it.each(EXPECTED_ROUTES)('%s has a <time datetime> in the footer', route => {
    const html = readFileSync(path.join(dist, route.replace(/^\//, ''), 'index.html'), 'utf8')
    // Some archive pages carry their own <footer>; the shared site footer is the last one.
    const footer = html.slice(html.lastIndexOf('<footer'), html.lastIndexOf('</footer>'))
    expect(footer).toMatch(/<time datetime="\d{4}-\d{2}-\d{2}">\d{4}-\d{2}-\d{2}<\/time>/)
  })
})
