#!/usr/bin/env bun
/**
 * Refreshes src/data/publications.json from the Zenn and blog RSS feeds.
 * Runs before `astro build`. Never fails the build: when a feed cannot be
 * fetched the committed JSON stays as it is. The file is only rewritten when
 * its content changes, so local builds do not dirty the worktree for nothing.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { writing } from '../src/data/writing'
import { type Publication, type PublicationSource, parseFeed, selectPublications } from '../src/lib/publications'

const FEEDS: { source: PublicationSource; url: string }[] = [
  { source: 'zenn', url: 'https://zenn.dev/matsubokkuri/feed' },
  { source: 'blog', url: 'https://blog.teraren.com/rss.xml' },
]

// Hand-picked notable articles. Title and date are refreshed from the feed
// while the article is still listed there; otherwise these values are used.
const FEATURED: Publication[] = [
  {
    title: '🏔️ 17万9千座の山頂データをサブ10msで検索できるPWAをClaude Codeだけで作った話',
    url: 'https://zenn.dev/matsubokkuri/articles/sota-peak-finder',
    source: 'zenn',
    date: '2026-02-26',
  },
  {
    title: 'Claude Opus 4.6 + ブラウザ自動操作で2025年確定申告：CSV解析・仕訳生成・MoneyForward入力・e-Tax送信',
    url: 'https://blog.teraren.com/posts/tax-return-with-ai-agent-2025/',
    source: 'blog',
    date: '2026-03-17',
  },
]

const OUTPUT = new URL('../src/data/publications.json', import.meta.url)

async function fetchFeed({ source, url }: (typeof FEEDS)[number]): Promise<Publication[]> {
  const response = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(15_000) })
  if (!response.ok) throw new Error(`${url} responded ${response.status}`)
  const items = parseFeed(await response.text(), source)
  // A 200 with nothing parseable (bot challenge page, feed format change) must not wipe that source's posts.
  if (items.length === 0) throw new Error(`${url} returned no parseable items`)
  return items
}

let items: Publication[]
try {
  items = (await Promise.all(FEEDS.map(fetchFeed))).flat()
} catch (error) {
  console.warn(`WARN: publications feed fetch failed, keeping the committed publications.json (${String(error)})`)
  process.exit(0)
}

const data = selectPublications({
  items,
  featured: FEATURED,
  exclude: writing.map(entry => entry.href),
  sources: FEEDS.map(feed => feed.source),
  perSource: 4,
})
const json = `${JSON.stringify(data, null, 2)}\n`
const current = await readFile(OUTPUT, 'utf8').catch(() => '')
if (json !== current) await writeFile(OUTPUT, json)
console.warn(
  `publications.json ${json === current ? 'unchanged' : 'updated'}: ${data.featured.length} featured, ${data.latest.length} latest`,
)
