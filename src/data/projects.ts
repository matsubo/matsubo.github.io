/**
 * Projects shown in Projects.astro and returned by the WebMCP `list_projects` tool.
 * Copy lives in the locale dictionaries under `projects.<category>.<key>`.
 */
export const aiTools = [
  { key: 'moderator', href: 'https://ai-moderator.teraren.com/' },
  { key: 'triathlon', href: 'https://ai-triathlon-result.teraren.com/' },
  { key: 'meetingRecorder', href: 'https://zenn.dev/minedia/articles/meeting-recorder-esp32' },
] as const

export const pwaApps = [
  { key: 'sotaPeakFinder', href: 'https://matsubo.github.io/sota-peak-finder/' },
  { key: 'offlineQth', href: 'https://matsubo.github.io/offline-qth/' },
  { key: 'marathonPace', href: 'https://matsubo.github.io/marathon-pace/' },
] as const

export const apiServices = [
  { key: 'postcode', href: 'https://postcode.teraren.com/' },
  { key: 'bank', href: 'https://bank.teraren.com/' },
  { key: 'corporation', href: 'https://corporation.teraren.com/' },
  { key: 'train', href: 'https://train.teraren.com/' },
  { key: 'school', href: 'https://school.teraren.com/' },
  { key: 'dam', href: 'https://dam.teraren.com/' },
  { key: 'seireki', href: 'https://seireki.teraren.com/' },
  { key: 'inkan', href: 'https://inkan.teraren.com/' },
] as const

export const ossTools = [
  { key: 'voiceMemoStt', href: 'https://github.com/matsubo/voice-memo-stt' },
  { key: 'claudeCodeMaxUsage', href: 'https://github.com/matsubo/claude-code-max-usage' },
  { key: 'astroAffiliateCard', href: 'https://github.com/matsubo/astro-affiliate-card' },
  { key: 'roomAirMonitor', href: 'https://github.com/matsubo/room-air-monitor' },
] as const

/** `links` name dictionary entries: `links.<name>` is the URL, `links.<name>Label` its label. */
export const pastProjects = [
  { key: 'mineds', links: ['site'] },
  { key: 'gas', links: [] },
  { key: 'recall', links: [] },
  { key: 'spike', links: [] },
  { key: 'gree', links: ['blog', 'hatena'] },
  { key: 'cyta', links: [] },
  { key: 'teraren', links: [] },
  { key: 'emoji', links: ['github'] },
  { key: 'covid19', links: ['site', 'github'] },
  { key: 'sfcCns', links: ['site'] },
] as const
