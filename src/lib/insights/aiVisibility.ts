import 'server-only'
import { unstable_cache } from 'next/cache'
import { ga4Report } from './google'
import { periods, type RangeKey } from './ranges'

// AI visibility tab, step 1: visitors that AI assistants (ChatGPT, Gemini, Perplexity, Claude, Copilot…) send to
// movingwalls.com, from Google Analytics. Matched by session source rather than GA4's "AI Assistant" channel:
// that channel only exists from mid-2026 and misses some (e.g. chatgpt.com tagged as organic or referral).
// Step 2 (planned, not built): a weekly tracker of what AI assistants answer to buyer questions.

const SOURCE_REGEX = '.*(chatgpt|openai|perplexity|gemini|copilot|claude\\.ai|anthropic|bard\\.google|deepseek|doubao|grok\\.com|meta\\.ai|chat\\.mistral|kimi\\.|you\\.com|phind\\.com).*'
// Our own team opening the dashboard from an AI chat isn't a visitor: leave out the internal pages
const sourceFilter = {
  andGroup: {
    expressions: [
      { filter: { fieldName: 'sessionSource', stringFilter: { matchType: 'FULL_REGEXP', value: SOURCE_REGEX, caseSensitive: false } } },
      { notExpression: { filter: { fieldName: 'landingPage', stringFilter: { matchType: 'BEGINS_WITH', value: '/internal-insights' } } } },
    ],
  },
}
const leadFilter = { filter: { fieldName: 'eventName', stringFilter: { matchType: 'BEGINS_WITH', value: 'generate_lead' } } }

const ASSISTANTS: [RegExp, string][] = [
  [/chatgpt|openai/i, 'ChatGPT'],
  [/gemini|bard/i, 'Gemini'],
  [/perplexity/i, 'Perplexity'],
  [/claude|anthropic/i, 'Claude'],
  [/copilot/i, 'Microsoft Copilot'],
  [/deepseek/i, 'DeepSeek'],
  [/doubao/i, 'Doubao'],
  [/grok/i, 'Grok'],
  [/meta\.ai/i, 'Meta AI'],
]
export const assistantOf = (source: string) => ASSISTANTS.find(([re]) => re.test(source))?.[1] || 'Other AI'

export interface AiTotals { sessions: number; users: number; engaged: number; leads: number }
export interface AiAssistantRow extends AiTotals { name: string; prev: AiTotals }
export interface AiPageRow { page: string; label: string; sessions: number; engaged: number; leads: number; assistants: string[] }
export interface AiCountryRow { country: string; sessions: number }
export interface AiLead { date: string; assistant: string; form: string; page: string; count: number }
export interface AiMonth { month: string; byAssistant: Record<string, number>; total: number }

export interface AiVisibilityDashboard {
  generatedAt: string
  range: RangeKey
  current: AiTotals
  previous: AiTotals
  /** All website visits, for the AI share */
  siteSessions: { cur: number; prev: number }
  siteEngagedRate: number
  siteLeads: number
  assistants: AiAssistantRow[]
  pages: AiPageRow[]
  countries: AiCountryRow[]
  leads: AiLead[]
  /** Last 12 whole months plus the current one, whatever range is picked */
  months: AiMonth[]
}

const empty = (): AiTotals => ({ sessions: 0, users: 0, engaged: 0, leads: 0 })

const FORM_NAMES: Record<string, string> = { MWContactUs: 'Contact Us form', BookDemo: 'Book a demo form' }
/** Readable page label: Zoho form pages (visitors linked straight to the form) and GA's "(not set)" */
export function pageLabel(path: string): string {
  if (path === '(not set)' || !path) return 'Page not recorded (mostly very short visits)'
  const form = path.match(/\/form\/([^/]+)/)
  if (form) return `${FORM_NAMES[form[1]] || `${form[1].replace(/([a-z])([A-Z])/g, '$1 $2')} form`} (opened directly)`
  if (path === '/') return 'Homepage'
  return path
}

const FORM_EVENTS: Record<string, string> = { generate_lead_contact: 'Contact Us form', generate_lead_demo: 'Book a demo form', generate_lead_f1: 'F1 page form', generate_lead: 'Form (no market)' }
const formOf = (event: string) => FORM_EVENTS[event] || `${event.replace(/^generate_lead_/, '').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())} form`

const ymd = (d: Date) => d.toISOString().slice(0, 10)

async function build(range: RangeKey): Promise<AiVisibilityDashboard> {
  const p = periods(range)
  const dateRanges = [
    { startDate: p.start, endDate: p.end, name: 'cur' },
    { startDate: p.prevStart, endDate: p.prevEnd, name: 'prev' },
  ]
  const cur = [dateRanges[0]]
  const now = new Date()
  const trendStart = ymd(new Date(Date.UTC(now.getUTCFullYear() - 1, now.getUTCMonth(), 1)))

  const [bySource, siteRows, siteLeadRows, leadRows, pageRows, pageLeadRows, countryRows, trendRows, leadList] = await Promise.all([
    ga4Report({ dateRanges, dimensions: [{ name: 'sessionSource' }], metrics: [{ name: 'sessions' }, { name: 'totalUsers' }, { name: 'engagedSessions' }], dimensionFilter: sourceFilter }),
    ga4Report({ dateRanges, metrics: [{ name: 'sessions' }, { name: 'engagedSessions' }] }),
    ga4Report({ dateRanges: cur, metrics: [{ name: 'eventCount' }], dimensionFilter: leadFilter }),
    ga4Report({ dateRanges, dimensions: [{ name: 'sessionSource' }], metrics: [{ name: 'eventCount' }], dimensionFilter: { andGroup: { expressions: [...sourceFilter.andGroup.expressions, leadFilter] } } }),
    ga4Report({ dateRanges: cur, dimensions: [{ name: 'landingPage' }, { name: 'sessionSource' }], metrics: [{ name: 'sessions' }, { name: 'engagedSessions' }], dimensionFilter: sourceFilter }),
    ga4Report({ dateRanges: cur, dimensions: [{ name: 'landingPage' }], metrics: [{ name: 'eventCount' }], dimensionFilter: { andGroup: { expressions: [...sourceFilter.andGroup.expressions, leadFilter] } } }),
    ga4Report({ dateRanges: cur, dimensions: [{ name: 'country' }], metrics: [{ name: 'sessions' }], dimensionFilter: sourceFilter }),
    ga4Report({ dateRanges: [{ startDate: trendStart, endDate: 'today' }], dimensions: [{ name: 'yearMonth' }, { name: 'sessionSource' }], metrics: [{ name: 'sessions' }], dimensionFilter: sourceFilter }),
    ga4Report({ dateRanges: cur, dimensions: [{ name: 'date' }, { name: 'sessionSource' }, { name: 'eventName' }, { name: 'landingPage' }], metrics: [{ name: 'eventCount' }], dimensionFilter: { andGroup: { expressions: [...sourceFilter.andGroup.expressions, leadFilter] } } }),
  ])
  // With two date ranges, GA4 appends the range name as the last dimension
  const isPrev = (dims: string[]) => dims[dims.length - 1] === 'prev'

  const current = empty()
  const previous = empty()
  const assistants = new Map<string, AiAssistantRow>()
  const assistant = (name: string) => assistants.get(name) || assistants.set(name, { name, ...empty(), prev: empty() }).get(name)!
  for (const { dims, mets } of bySource) {
    const a = assistant(assistantOf(dims[0]))
    const [t, total] = isPrev(dims) ? [a.prev, previous] : [a, current]
    for (const x of [t, total]) { x.sessions += mets[0]; x.users += mets[1]; x.engaged += mets[2] }
  }
  for (const { dims, mets } of leadRows) {
    const a = assistant(assistantOf(dims[0]))
    const [t, total] = isPrev(dims) ? [a.prev, previous] : [a, current]
    t.leads += mets[0]
    total.leads += mets[0]
  }

  const site = { cur: 0, prev: 0, curEngaged: 0 }
  for (const { dims, mets } of siteRows) {
    if (isPrev(dims)) site.prev += mets[0]
    else { site.cur += mets[0]; site.curEngaged += mets[1] }
  }

  const pages = new Map<string, AiPageRow>()
  for (const { dims, mets } of pageRows) {
    const page = dims[0].split('?')[0]
    const row = pages.get(page) || pages.set(page, { page, label: pageLabel(page), sessions: 0, engaged: 0, leads: 0, assistants: [] }).get(page)!
    row.sessions += mets[0]
    row.engaged += mets[1]
    const name = assistantOf(dims[1])
    if (!row.assistants.includes(name)) row.assistants.push(name)
  }
  for (const { dims, mets } of pageLeadRows) {
    const row = pages.get(dims[0].split('?')[0])
    if (row) row.leads += mets[0]
  }

  const months = new Map<string, AiMonth>()
  for (const { dims, mets } of trendRows) {
    const m = months.get(dims[0]) || months.set(dims[0], { month: `${dims[0].slice(0, 4)}-${dims[0].slice(4)}`, byAssistant: {}, total: 0 }).get(dims[0])!
    const name = assistantOf(dims[1])
    m.byAssistant[name] = (m.byAssistant[name] || 0) + mets[0]
    m.total += mets[0]
  }

  return {
    generatedAt: new Date().toISOString(),
    range,
    current,
    previous,
    siteSessions: { cur: site.cur, prev: site.prev },
    siteEngagedRate: site.cur ? site.curEngaged / site.cur : 0,
    siteLeads: siteLeadRows[0]?.mets[0] || 0,
    assistants: [...assistants.values()].filter((a) => a.sessions || a.prev.sessions).sort((a, b) => b.sessions - a.sessions || b.prev.sessions - a.prev.sessions),
    pages: [...pages.values()].sort((a, b) => b.sessions - a.sessions || b.leads - a.leads).slice(0, 20),
    countries: countryRows.map(({ dims, mets }) => ({ country: dims[0] === '(not set)' ? 'Unknown' : dims[0], sessions: mets[0] })).sort((a, b) => b.sessions - a.sessions).slice(0, 10),
    leads: leadList
      .map(({ dims, mets }) => ({ date: `${dims[0].slice(0, 4)}-${dims[0].slice(4, 6)}-${dims[0].slice(6)}`, assistant: assistantOf(dims[1]), form: formOf(dims[2]), page: pageLabel(dims[3].split('?')[0]), count: mets[0] }))
      .sort((a, b) => b.date.localeCompare(a.date)),
    months: [...months.values()].sort((a, b) => a.month.localeCompare(b.month)),
  }
}

// Bump when the calculation changes so cached results are rebuilt
const CACHE_VERSION = 'ai2'

export const getAiVisibilityDashboard = (range: RangeKey) =>
  unstable_cache(() => build(range), ['internal-insights-ai', CACHE_VERSION, range], { revalidate: 6 * 60 * 60, tags: ['internal-insights'] })()
