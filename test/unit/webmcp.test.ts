import { describe, expect, it, vi } from 'vitest'
import { locales } from '@/i18n/utils'
import { buildSiteData } from '@/lib/site-data'
import { createSiteTools, projectCategories, registerTools } from '@/lib/webmcp'

const data = buildSiteData('en')

function setup(checked = true) {
  const themeToggle = {
    checked,
    click: vi.fn(() => {
      themeToggle.checked = !themeToggle.checked
    }),
  }
  const tools = createSiteTools({ loadData: async () => data, themeToggle })
  const run = (name: string, input: Record<string, unknown> = {}) => {
    const tool = tools.find(t => t.name === name)
    if (!tool) throw new Error(`no tool named ${name}`)
    return tool.execute(input)
  }
  return { tools, themeToggle, run }
}

describe('buildSiteData', () => {
  it.each(locales)('%s: every entry has copy and absolute URLs', lang => {
    const { profile, projects, articles } = buildSiteData(lang)
    // useTranslations() returns the dotted key when a lookup misses.
    const unresolved = /"(?:hero|about|experience|projects|academic)\.[\w.]+"/
    expect(JSON.stringify({ profile, projects, articles })).not.toMatch(unresolved)
    expect(projects.filter(p => !p.title || !p.description)).toEqual([])
    const urls = [...profile.links.map(l => l.url), ...projects.flatMap(p => p.urls), ...articles.map(a => a.url)]
    expect(urls.filter(url => !/^https:\/\//.test(url))).toEqual([])
  })
})

describe('tools', () => {
  it('get_profile returns the profile', async () => {
    expect(await setup().run('get_profile')).toEqual(data.profile)
  })

  it('list_projects returns everything without a category', async () => {
    expect(await setup().run('list_projects')).toEqual({ projects: data.projects })
  })

  it.each(projectCategories)('list_projects filters by %s', async category => {
    const { projects } = (await setup().run('list_projects', { category })) as { projects: { category: string }[] }
    expect(projects.length).toBeGreaterThan(0)
    expect(projects.every(p => p.category === category)).toBe(true)
  })

  it.each(['zenn', 'blog'])('list_articles filters by %s', async source => {
    const { articles } = (await setup().run('list_articles', { source })) as { articles: { url: string }[] }
    expect(articles.length).toBeGreaterThan(0)
    expect(articles.every(a => a.url.startsWith('https://zenn.dev/') === (source === 'zenn'))).toBe(true)
  })

  it.each([
    ['list_projects', { category: 'games' }],
    ['list_articles', { source: null }],
    ['set_theme', { theme: 'blue' }],
    ['set_theme', {}],
  ])('%s rejects %j and names the valid choices', async (name, input) => {
    const { run, themeToggle } = setup()
    await expect(run(name, input)).rejects.toThrow(/must be one of/)
    expect(themeToggle.click).not.toHaveBeenCalled()
  })

  it('set_theme toggles only when the theme differs', async () => {
    const { run, themeToggle } = setup(true)
    await run('set_theme', { theme: 'dark' })
    expect(themeToggle.click).not.toHaveBeenCalled()
    await run('set_theme', { theme: 'light' })
    expect(themeToggle.checked).toBe(false)
  })

  it('omits set_theme when the page has no toggle', () => {
    const tools = createSiteTools({ loadData: async () => data, themeToggle: null })
    expect(tools.map(t => t.name)).not.toContain('set_theme')
  })
})

describe('registerTools', () => {
  it('uses the flat shape on document.modelContext', async () => {
    const registerTool = vi.fn()
    const { tools } = setup()
    await registerTools({ document: { modelContext: { registerTool } } }, tools)
    expect(registerTool).toHaveBeenCalledTimes(tools.length)
    expect(registerTool).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'set_theme',
        description: expect.any(String),
        inputSchema: expect.any(Object),
        annotations: { readOnlyHint: false },
      }),
    )
  })

  it('prefers window.toolManager and nests naturalLanguageProperties', async () => {
    const current = vi.fn()
    const legacy = vi.fn()
    const { tools } = setup()
    await registerTools(
      { toolManager: { registerTool: current }, document: { modelContext: { registerTool: legacy } } },
      tools,
    )
    expect(legacy).not.toHaveBeenCalled()
    expect(current).toHaveBeenCalledWith({
      name: 'get_profile',
      execute: expect.any(Function),
      naturalLanguageProperties: expect.objectContaining({
        description: expect.any(String),
        inputSchema: expect.any(Object),
        outputSchema: expect.any(Object),
        annotations: { effectHint: 'none', outputTrustHint: 'trusted', audienceHint: 'user' },
      }),
    })
  })

  it('does nothing in browsers without WebMCP', async () => {
    await expect(registerTools({ document: {} }, setup().tools)).resolves.toBeUndefined()
  })
})
