export type PublicationSource = 'zenn' | 'blog'

export interface Publication {
  title: string
  url: string
  source: PublicationSource
  /** Publication date as YYYY-MM-DD (UTC). */
  date: string
}

export interface PublicationsData {
  featured: Publication[]
  latest: Publication[]
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" }

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, ref: string) => {
    if (ref[0] !== '#') return ENTITIES[ref.toLowerCase()] ?? match
    const code = ref[1] === 'x' || ref[1] === 'X' ? Number.parseInt(ref.slice(2), 16) : Number(ref.slice(1))
    return String.fromCodePoint(code)
  })
}

function tag(item: string, name: string): string | undefined {
  const match = new RegExp(`<${name}>(?:<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>|([\\s\\S]*?))</${name}>`).exec(item)
  if (!match) return undefined
  return match[1] ?? decodeEntities(match[2])
}

/**
 * Extract items from an RSS 2.0 document. Items missing a title, an absolute http(s) link, or a valid
 * pubDate are skipped, so every returned URL is safe to parse and to render as an href.
 */
export function parseFeed(xml: string, source: PublicationSource): Publication[] {
  return xml
    .split('<item>')
    .slice(1)
    .flatMap(item => {
      const title = tag(item, 'title')?.trim()
      const url = tag(item, 'link')?.trim()
      const pubDate = tag(item, 'pubDate')
      if (!title || !url || !pubDate || !/^https?:\/\//.test(url) || !URL.canParse(url)) return []
      const parsed = new Date(pubDate)
      if (Number.isNaN(parsed.getTime())) return []
      return [{ title, url, source, date: parsed.toISOString().slice(0, 10) }]
    })
}

interface SelectOptions {
  /** Everything parsed from the feeds. */
  items: Publication[]
  /** Hand-picked articles; title and date are refreshed from the feed when the URL is still listed there. */
  featured: Publication[]
  /** URLs already shown elsewhere on the page; never repeated here. */
  exclude: Iterable<string>
  sources: PublicationSource[]
  perSource: number
}

/**
 * Featured articles plus the newest posts per source. An article is never shown twice: matches on
 * URL, title, or slug, since a cross-post keeps its slug (zenn.dev/…/articles/<slug> ↔ blog/posts/<slug>/)
 * even when its title is reworded.
 */
export function selectPublications({ items, featured, exclude, sources, perSource }: SelectOptions): PublicationsData {
  const seen = new Set<string>()
  const keys = (url: string, title?: string) => {
    const slug = new URL(url).pathname.split('/').filter(Boolean).at(-1)
    return [url, `slug:${slug}`, ...(title === undefined ? [] : [`title:${title}`])]
  }
  const isSeen = (entry: Publication) => keys(entry.url, entry.title).some(key => seen.has(key))
  const markSeen = (url: string, title?: string) => {
    for (const key of keys(url, title)) seen.add(key)
  }

  for (const url of exclude) markSeen(url)
  const byUrl = new Map(items.map(item => [item.url, item]))
  const picked = featured.filter(entry => !isSeen(entry)).map(entry => byUrl.get(entry.url) ?? entry)
  for (const entry of picked) markSeen(entry.url, entry.title)

  const latest = sources
    .flatMap(source => {
      const out: Publication[] = []
      for (const item of items.filter(i => i.source === source).sort((a, b) => b.date.localeCompare(a.date))) {
        if (out.length >= perSource) break
        if (isSeen(item)) continue
        markSeen(item.url, item.title)
        out.push(item)
      }
      return out
    })
    .sort((a, b) => b.date.localeCompare(a.date))

  return { featured: picked, latest }
}
