import type { APIRoute } from 'astro'
import { type Locale, locales } from '@/i18n/utils'
import { buildSiteData } from '@/lib/site-data'

export const getStaticPaths = () => locales.map(lang => ({ params: { lang } }))

export const GET: APIRoute = ({ params }) => Response.json(buildSiteData(params.lang as Locale))
