/**
 * Hand-curated articles shown in Academic › Writing (copy lives in the locale
 * dictionaries under `academic.writing.<key>`). The publications feed fetch
 * skips these URLs so the same article never appears twice on the page.
 */
export const writing = [
  { key: 'pointSystem', href: 'https://zenn.dev/matsubokkuri/articles/point-system-with-expiration' },
  { key: 'bunshin', href: 'https://zenn.dev/minedia/articles/2026-05-25-ai-consumer-panel-digital-twin' },
  { key: 'realtimeInterviewer', href: 'https://zenn.dev/minedia/articles/realtime-model-ai-moderator' },
  { key: 'homeDmz', href: 'https://zenn.dev/matsubokkuri/articles/2026-10-18-home-dmz-k3s' },
  { key: 'coolify', href: 'https://zenn.dev/matsubokkuri/articles/2026-03-13-coolify-why-self-hosted-paas' },
  { key: 'wpToAstro', href: 'https://blog.teraren.com/posts/wordpress-to-astro-migration/' },
] as const
