import { describe, expect, it } from 'vitest'
import { type Publication, parseFeed, selectPublications } from '@/lib/publications'

const rss = (items: string) => `<?xml version="1.0"?><rss><channel><title>Feed</title>${items}</channel></rss>`

describe('parseFeed', () => {
  it('reads CDATA and plain titles, decoding entities only outside CDATA', () => {
    const xml = rss(`
      <item><title><![CDATA[A &amp; B <raw>]]></title><link>https://zenn.dev/a</link><pubDate>Tue, 01 Dec 2026 05:48:12 GMT</pubDate></item>
      <item><title>Q&amp;A &#x1F3D4; &#39;quoted&#39; &unknown;</title><link> https://blog.example/b/ </link><pubDate>Sun, 15 Nov 2026 00:00:00 GMT</pubDate></item>`)

    expect(parseFeed(xml, 'zenn')).toEqual([
      { title: 'A &amp; B <raw>', url: 'https://zenn.dev/a', source: 'zenn', date: '2026-12-01' },
      { title: "Q&A 🏔 'quoted' &unknown;", url: 'https://blog.example/b/', source: 'zenn', date: '2026-11-15' },
    ])
  })

  it('skips items without a title, a usable link, or a parseable date and ignores the channel title', () => {
    const xml = rss(`
      <item><link>https://x/1</link><pubDate>Tue, 01 Dec 2026 00:00:00 GMT</pubDate></item>
      <item><title>No link</title><pubDate>Tue, 01 Dec 2026 00:00:00 GMT</pubDate></item>
      <item><title>Bad date</title><link>https://x/3</link><pubDate>someday</pubDate></item>
      <item><title>No date</title><link>https://x/4</link></item>
      <item><title>Relative link</title><link>/posts/5</link><pubDate>Tue, 01 Dec 2026 00:00:00 GMT</pubDate></item>
      <item><title>Script link</title><link>javascript:alert(1)</link><pubDate>Tue, 01 Dec 2026 00:00:00 GMT</pubDate></item>
      <item><title>Malformed host</title><link>https://exa mple.com/7</link><pubDate>Tue, 01 Dec 2026 00:00:00 GMT</pubDate></item>`)

    expect(parseFeed(xml, 'blog')).toEqual([])
  })
})

const post = (url: string, date: string, source: Publication['source'] = 'zenn', title = url): Publication => ({
  title,
  url,
  source,
  date,
})

describe('selectPublications', () => {
  it('refreshes featured entries from the feed and keeps the hardcoded copy when the feed dropped them', () => {
    const items = [post('https://z/f1', '2026-03-01', 'zenn', 'Renamed in feed')]
    const featured = [post('https://z/f1', '2026-02-01', 'zenn', 'Old title'), post('https://z/gone', '2025-01-01')]

    const { featured: out } = selectPublications({ items, featured, exclude: [], sources: ['zenn'], perSource: 4 })

    expect(out).toEqual([items[0], featured[1]])
  })

  it('never repeats excluded, featured, or cross-posted articles in latest', () => {
    const items = [
      post('https://z/articles/curated', '2026-12-01'),
      post('https://z/articles/featured', '2026-11-30'),
      post('https://z/articles/2026-11-29-spam', '2026-11-29', 'zenn', 'Zenn wording'),
      // Same slug as the Zenn article, reworded title: a cross-post.
      post('https://b/posts/2026-11-29-spam/', '2026-11-28', 'blog', 'Blog wording'),
      // Different slug, identical title: also a cross-post.
      post('https://b/posts/featured-copy/', '2026-11-27', 'blog', 'https://z/articles/featured'),
      // Curated elsewhere on the page under its blog URL.
      post('https://b/posts/curated/', '2026-11-26', 'blog'),
      post('https://b/posts/other/', '2026-11-25', 'blog'),
    ]

    const { featured, latest } = selectPublications({
      items,
      featured: [post('https://z/articles/featured', '2026-11-30'), post('https://z/articles/curated', '2026-12-01')],
      exclude: ['https://z/articles/curated'],
      sources: ['zenn', 'blog'],
      perSource: 4,
    })

    expect(featured.map(p => p.url)).toEqual(['https://z/articles/featured'])
    expect(latest.map(p => p.url)).toEqual(['https://z/articles/2026-11-29-spam', 'https://b/posts/other/'])
  })

  it('takes the newest posts per source and orders the merged list newest first', () => {
    const items = [
      post('https://z/z1', '2026-01-01'),
      post('https://z/z3', '2026-03-01'),
      post('https://z/z2', '2026-02-01'),
      post('https://b/b1', '2026-02-15', 'blog'),
      post('https://b/b2', '2026-01-15', 'blog'),
    ]

    const { latest } = selectPublications({ items, featured: [], exclude: [], sources: ['zenn', 'blog'], perSource: 2 })

    expect(latest.map(p => p.url)).toEqual(['https://z/z3', 'https://b/b1', 'https://z/z2', 'https://b/b2'])
  })
})
