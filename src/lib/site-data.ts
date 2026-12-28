import { jobs, socials } from '@/data/profile'
import { aiTools, apiServices, ossTools, pastProjects, pwaApps } from '@/data/projects'
import publications from '@/data/publications.json'
import { writing } from '@/data/writing'
import { type Locale, useTranslations } from '@/i18n/utils'
import type { PublicationsData } from '@/lib/publications'
import type { Article, Project, ProjectCategory, SiteData } from '@/lib/webmcp'

interface ProjectCopy {
  title: string
  description?: string
  features?: string[]
}

/** Build-time JSON behind the WebMCP tools; same sources as the rendered page. */
export function buildSiteData(lang: Locale): SiteData {
  const t = useTranslations(lang)

  const project = (category: ProjectCategory, key: string, urls: string[]): Project => {
    const copy = t.raw<ProjectCopy>(`projects.${category}.${key}`)
    return { category, title: copy.title, description: copy.description ?? copy.features?.join(', ') ?? '', urls }
  }

  const { featured, latest } = publications as PublicationsData
  const selected: Article[] = writing.map(({ key, href }) => ({
    title: t(`academic.writing.${key}.title`),
    url: href,
    source: new URL(href).host === 'zenn.dev' ? 'zenn' : 'blog',
    description: t(`academic.writing.${key}.description`),
  }))

  return {
    profile: {
      name: t('hero.name'),
      summary: `${t('about.paragraph1')}\n\n${t('about.paragraph2')}`,
      experience: jobs.map(job => ({
        role: t(`experience.${job}.role`),
        company: t(`experience.${job}.company`),
        period: t(`experience.${job}.period`),
        highlights: t.raw<string[]>(`experience.${job}.items`),
      })),
      links: socials.map(({ label, href }) => ({ label, url: href })),
    },
    projects: [
      ...aiTools.map(p => project('aiTools', p.key, [p.href])),
      ...pwaApps.map(p => project('pwaApps', p.key, [p.href])),
      ...apiServices.map(p => project('apiServices', p.key, [p.href])),
      ...ossTools.map(p => project('ossTools', p.key, [p.href])),
      ...pastProjects.map(p =>
        project(
          'pastProjects',
          p.key,
          p.links.map(link => t(`projects.pastProjects.${p.key}.links.${link}`)),
        ),
      ),
    ],
    articles: [...featured, ...latest, ...selected],
  }
}
