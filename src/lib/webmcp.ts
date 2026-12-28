/**
 * WebMCP tools (https://webmachinelearning.github.io/webmcp/). This module ships to the browser:
 * import only types from modules that pull in the locale dictionaries.
 */
import type { PublicationSource } from './publications'

export const projectCategories = ['aiTools', 'pwaApps', 'apiServices', 'ossTools', 'pastProjects'] as const
export type ProjectCategory = (typeof projectCategories)[number]

const articleSources = ['zenn', 'blog'] as const satisfies readonly PublicationSource[]
const themes = ['dark', 'light'] as const

export interface Project {
  category: ProjectCategory
  title: string
  description: string
  urls: string[]
}

export interface Article {
  title: string
  url: string
  source: PublicationSource
  date?: string
  description?: string
}

export interface SiteData {
  profile: {
    name: string
    summary: string
    experience: { role: string; company: string; period: string; highlights: string[] }[]
    links: { label: string; url: string }[]
  }
  projects: Project[]
  articles: Article[]
}

type JsonSchema = Record<string, unknown>
type Execute = (input: Record<string, unknown>, options?: { signal?: AbortSignal }) => Promise<unknown>

export interface SiteTool {
  name: string
  title: string
  description: string
  inputSchema: JsonSchema
  outputSchema: JsonSchema
  readOnly: boolean
  execute: Execute
}

interface Registry {
  registerTool(tool: Record<string, unknown>): unknown
}

/** Browser globals WebMCP may add; `toolManager` replaced `modelContext` in the 2026-12 drafts. */
export interface WebMcpHost {
  toolManager?: Registry
  document: { modelContext?: Registry }
}

const string = { type: 'string' }
const array = (items: JsonSchema) => ({ type: 'array', items })
const object = (properties: Record<string, JsonSchema>, required = Object.keys(properties)) => ({
  type: 'object',
  properties,
  required,
})

/** Browsers do not validate tool input against inputSchema, so an agent can send anything. */
function parseChoice<T extends string>(name: string, value: unknown, choices: readonly T[]): T {
  const choice = choices.find(c => c === value)
  if (choice === undefined) throw new TypeError(`${name} must be one of: ${choices.join(', ')}`)
  return choice
}

interface ToolDeps {
  loadData(signal?: AbortSignal): Promise<SiteData>
  /** The footer's theme checkbox: checked means dark. */
  themeToggle: Pick<HTMLInputElement, 'checked' | 'click'> | null
}

export function createSiteTools({ loadData, themeToggle }: ToolDeps): SiteTool[] {
  const tools: SiteTool[] = [
    {
      name: 'get_profile',
      title: 'Get profile',
      description: 'Get the profile of Yuki Matsukura, the owner of this site: summary, work history and social links.',
      inputSchema: object({}),
      outputSchema: object({
        name: string,
        summary: string,
        experience: array(object({ role: string, company: string, period: string, highlights: array(string) })),
        links: array(object({ label: string, url: string })),
      }),
      readOnly: true,
      execute: async (_input, options) => (await loadData(options?.signal)).profile,
    },
    {
      name: 'list_projects',
      title: 'List projects',
      description:
        'List projects built by Yuki Matsukura, with descriptions and URLs. Optionally filter by category: ' +
        'aiTools (LLM-powered tools), pwaApps (offline web apps), apiServices (APIs for Japanese data), ' +
        'ossTools (open source), pastProjects (career history).',
      inputSchema: object({ category: { ...string, enum: projectCategories } }, []),
      outputSchema: object({
        projects: array(object({ category: string, title: string, description: string, urls: array(string) })),
      }),
      readOnly: true,
      execute: async (input, options) => {
        const category =
          input.category === undefined ? undefined : parseChoice('category', input.category, projectCategories)
        const { projects } = await loadData(options?.signal)
        return { projects: category ? projects.filter(p => p.category === category) : projects }
      },
    },
    {
      name: 'list_articles',
      title: 'List articles',
      description:
        'List featured, recent and selected articles by Yuki Matsukura, with URLs. Not a complete archive. ' +
        'Optionally filter by source: zenn (technical articles) or blog (personal blog).',
      inputSchema: object({ source: { ...string, enum: articleSources } }, []),
      outputSchema: object({
        articles: array(
          object({ title: string, url: string, source: string, date: string, description: string }, [
            'title',
            'url',
            'source',
          ]),
        ),
      }),
      readOnly: true,
      execute: async (input, options) => {
        const source = input.source === undefined ? undefined : parseChoice('source', input.source, articleSources)
        const { articles } = await loadData(options?.signal)
        return { articles: source ? articles.filter(a => a.source === source) : articles }
      },
    },
  ]

  if (themeToggle) {
    const theme = { ...string, enum: themes }
    tools.push({
      name: 'set_theme',
      title: 'Set color theme',
      description: 'Switch this site to the dark or light color theme. The choice is remembered in this browser.',
      inputSchema: object({ theme }),
      outputSchema: object({ theme }),
      readOnly: false,
      execute: async input => {
        const next = parseChoice('theme', input.theme, themes)
        // click() fires the toggle's own change handler, which applies and stores the theme.
        if (themeToggle.checked !== (next === 'dark')) themeToggle.click()
        return { theme: next }
      },
    })
  }

  return tools
}

/** Register tools with whichever WebMCP API the browser has; resolves without effect when it has none. */
export async function registerTools(host: WebMcpHost, tools: SiteTool[]): Promise<void> {
  const { toolManager } = host
  const { modelContext } = host.document

  await Promise.all(
    tools.map(async ({ name, execute, readOnly, ...properties }) => {
      if (toolManager) {
        await toolManager.registerTool({
          name,
          execute,
          naturalLanguageProperties: {
            ...properties,
            annotations: {
              effectHint: readOnly ? 'none' : 'modifies',
              outputTrustHint: 'trusted',
              audienceHint: 'user',
            },
          },
        })
      } else if (modelContext) {
        await modelContext.registerTool({ name, execute, ...properties, annotations: { readOnlyHint: readOnly } })
      }
    }),
  )
}
