import 'server-only'
import { unstable_cache } from 'next/cache'
import { zohoTableRows } from './zoho'
import { allSheetTabs } from './google'
import { getInsightsConfig } from './config'
import { periods, type RangeKey } from './ranges'

// Leads & Deals tab: CRM leads and the deals they turned into, from the marketing team's Zoho Analytics
// workspace (tables CRM_Direct_Leads and CRM_Direct_Deals, the sources of the "06. Lead to Pipeline" tab
// in "Marketing Command Center - MW"). Same rules as that report, checked against it on 2026-10-30 (its
// inbound deal card can show one or two fewer deals, as it skips deals with no amount; its outbound card counts them):
// - Inbound / Outbound by lead source; deals take the type of the lead they were converted from.
// - Everything is dated by the LEAD's created date: a period's deals are the deals from that period's leads.
// - Every deal converted from a lead counts, with or without an amount.
// - Sales also mark deals as marketing's by name ("… (Marketing)" or "Marketing lead - …"), e.g. a second deal with a
//   company that first came in as a marketing lead, typed in directly rather than converted. These count as inbound
//   too, dated by the deal's created date, with the form and market of an earlier marketing deal for the same account.
// "Website / Webform" also holds event and list uploads and other leads the team files there, so only some
// inbound leads are website form fills. A lead counts as a website form lead when its first CRM tag names a
// website form (set by the Zoho Forms → CRM integration).
// Leads from info@movingwalls.com emails are also filed as "Website / Webform" with no tag. The marketing team lists
// them in a Google Sheet (one tab per month, each row with the CRM lead link); a lead whose id is in that sheet
// counts as an info@ email lead.

/** Cache tag for the CRM data (Leads & Deals and Pipeline tabs): the "Refresh now" button clears it */
export const CRM_TAG = 'internal-insights-crm'

export const LEADS_TABLE = '2553974000069802824'
const DEALS_TABLE = '2553974000069802853'

export const INBOUND_SOURCES = ['Website / Webform', 'Social Media', 'Content Download', 'Web Download']
export const OUTBOUND_SOURCES = ['Prospecting Tools', 'Cold Call']

export type Channel = 'Inbound' | 'Outbound' | 'Other'
/** Deal names sales use to credit a deal to marketing */
export const MARKETING_TAG = /\(\s*marketing\s*\)|^\s*marketing lead\b/i
const channelOf = (source: string): Channel => (INBOUND_SOURCES.includes(source) ? 'Inbound' : OUTBOUND_SOURCES.includes(source) ? 'Outbound' : 'Other')

export interface Deal {
  id: string
  /** The CRM lead it was converted from ('' for a deal only marked as marketing's by name) */
  leadId: string
  /** Counted as a marketing deal because of its name */
  tagged: boolean
  name: string
  stage: string
  created: string
  closing: string
  amount: number
  owner: string
  account: string
  channel: Channel
  /** Inbound only: the website form (first CRM tag) and market of the lead */
  form: string
  /** The lead is in the info@ email sheet */
  info: boolean
  market: string
  leadDate: string
  /** Closed Lost deals: the CRM's Reason For Loss (plus its 'other' detail) */
  lossReason: string
}

interface Base {
  /** Leads created per day: [inbound, outbound, other] */
  daily: Record<string, [number, number, number]>
  inbound: { date: string; form: string; market: string; info: boolean }[]
  deals: Deal[]
  infoSheet: InfoSheetStatus
}

export interface InfoSheetStatus {
  /** 'off' = no sheet set up; 'error' = the sheet couldn't be read */
  status: 'ok' | 'off' | 'error'
  /** CRM lead links in the sheet, and how many of them were found in the CRM data */
  listed: number
  matched: number
}

export const INFO_LABEL = 'info@ email'

/** Lead ids from the CRM links in every tab of the info@ email sheet */
export async function infoLeadIds(): Promise<{ ids: Set<string>; status: InfoSheetStatus['status'] }> {
  const sheetId = (await getInsightsConfig()).infoLeadsSheetId
  if (!sheetId) return { ids: new Set(), status: 'off' }
  try {
    const tabs = await allSheetTabs(sheetId)
    const ids = new Set<string>()
    for (const rows of Object.values(tabs)) for (const row of rows) for (const cell of row) for (const m of cell.matchAll(/\/tab\/Leads\/(\d{10,})/g)) ids.add(m[1])
    return { ids, status: 'ok' }
  } catch (e) {
    console.error('[insights] info@ leads sheet:', e)
    return { ids: new Set(), status: 'error' }
  }
}

/** Zoho dates come as "dd/MM/yyyy[ hh:mm AM]" */
export const isoDate = (s: string) => {
  const m = (s || '').match(/(\d{2})\/(\d{2})\/(\d{4})/)
  return m ? `${m[3]}-${m[2]}-${m[1]}` : ''
}
const lossOf = (r: Record<string, string>) => [r['Reason For Loss'], r['Other Reason for Loss']].filter((x) => x && x !== 'Other').join(': ') || r['Reason For Loss'] || ''
const money = (s: string) => Number(String(s || '').replace(/[^0-9.-]/g, '')) || 0
/** The website form from the lead's first CRM tag, or '' when it didn't come through one (uploads, MW Science, events) */
export const formOf = (tag: string) => {
  const first = (tag || '').split(',')[0].trim()
  return /contact|demo|form|download|ebook|formula 1/i.test(first) && !/^test$/i.test(first) ? first : ''
}

/** One set of Zoho calls per refresh, shared by every date range (Zoho rate-limits bursts); calls run one after another */
const getBase = unstable_cache(
  async (): Promise<Base> => {
    const leads = await zohoTableRows(LEADS_TABLE, { columns: ['Id', 'Lead Source', 'Created Time'] })
    const inboundRows = await zohoTableRows(LEADS_TABLE, {
      criteria: `"Lead Source" in (${INBOUND_SOURCES.map((s) => `'${s}'`).join(',')})`,
      columns: ['Id', 'Created Time', 'Tag', 'Operating Country', 'Country'],
    })
    const dealRows = await zohoTableRows(DEALS_TABLE, {
      columns: ['Id', 'Deal Name', 'Stage', 'Created Time', 'Closing Date', 'Amount', 'Deal Owner Name', 'Account Name', 'Converted from Lead', 'Reason For Loss', 'Other Reason for Loss'],
    })
    const info = await infoLeadIds()

    const daily: Base['daily'] = {}
    const leadChannel = new Map<string, { channel: Channel; date: string }>()
    for (const r of leads) {
      const date = isoDate(r['Created Time'])
      const channel = channelOf(r['Lead Source'])
      leadChannel.set(r.Id, { channel, date })
      if (!date) continue
      const d = (daily[date] ??= [0, 0, 0])
      d[channel === 'Inbound' ? 0 : channel === 'Outbound' ? 1 : 2]++
    }
    const inboundById = new Map(inboundRows.map((r) => {
      const form = formOf(r.Tag)
      return [r.Id, { date: isoDate(r['Created Time']), form, market: r['Operating Country'] || r.Country || 'Unknown', info: !form && info.ids.has(r.Id) }]
    }))

    // Deals converted from a lead, as in the Zoho report, plus deals sales marked as marketing's by name
    const deals: Deal[] = []
    const tagged: Record<string, string>[] = []
    for (const r of dealRows) {
      const lead = leadChannel.get(r['Converted from Lead'])
      const marked = MARKETING_TAG.test(r['Deal Name'] || '')
      if (!lead) {
        if (marked) tagged.push(r)
        continue
      }
      const inbound = inboundById.get(r['Converted from Lead'])
      deals.push({
        id: r.Id, leadId: r['Converted from Lead'], tagged: marked && lead.channel !== 'Inbound', name: r['Deal Name'], stage: r.Stage, created: isoDate(r['Created Time']), closing: isoDate(r['Closing Date']),
        amount: money(r.Amount), owner: r['Deal Owner Name'] || '', account: r['Account Name'] || '', channel: marked ? 'Inbound' : lead.channel,
        form: inbound?.form || '', info: !!inbound?.info, market: inbound?.market || '', leadDate: lead.date, lossReason: lossOf(r),
      })
    }
    // A marked deal borrows the form and market of the account's earliest marketing deal
    const byAccount = new Map<string, Deal>()
    for (const d of [...deals].sort((a, b) => a.leadDate.localeCompare(b.leadDate))) if (d.channel === 'Inbound' && d.account && !byAccount.has(d.account)) byAccount.set(d.account, d)
    for (const r of tagged) {
      const created = isoDate(r['Created Time'])
      const first = byAccount.get(r['Account Name'] || '')
      deals.push({
        id: r.Id, leadId: '', tagged: true, name: r['Deal Name'], stage: r.Stage, created, closing: isoDate(r['Closing Date']),
        amount: money(r.Amount), owner: r['Deal Owner Name'] || '', account: r['Account Name'] || '', channel: 'Inbound',
        form: first?.form || '', info: !!first?.info, market: first?.market || '', leadDate: created, lossReason: lossOf(r),
      })
    }
    const matched = [...info.ids].filter((id) => leadChannel.has(id)).length
    return { daily, inbound: [...inboundById.values()], deals, infoSheet: { status: info.status, listed: info.ids.size, matched } }
  },
  ['internal-insights-zoho-crm', 'b6'],
  { revalidate: 6 * 60 * 60, tags: ['internal-insights', CRM_TAG] },
)

/** Every deal converted from a lead (shared 6-hour cache); used by the Sales follow-up section */
export const getLeadDeals = async () => (await getBase()).deals

/** Ids of deals that came from an inbound (marketing) lead; used by the Pipeline & Targets tab */
export const getMarketingDealIds = async () => new Set((await getBase()).deals.filter((d) => d.channel === 'Inbound').map((d) => d.id))

export interface ChannelTotals { leads: number; /** Inbound only: leads that came through a website form */ fromForms: number; /** Inbound only: leads from info@ emails (the team's sheet) */ fromInfo: number; deals: number; dealValue: number; won: number; wonValue: number; convRate: number }
export interface BreakdownRow { name: string; leads: number; deals: number; dealValue: number; won: number; wonValue: number }
export interface StageRow { stage: string; inbound: number; inboundValue: number; outbound: number; outboundValue: number }
export interface MonthRow { month: string; inLeads: number; inDeals: number; inValue: number; outLeads: number; outDeals: number; outValue: number }

export interface LeadsDashboard {
  generatedAt: string
  current: Record<Channel, ChannelTotals>
  previous: Record<Channel, ChannelTotals>
  /** Open deals right now (not date-filtered) */
  openPipeline: Record<Channel, { deals: number; value: number }>
  stages: StageRow[]
  byForm: BreakdownRow[]
  byMarket: BreakdownRow[]
  months: MonthRow[]
  deals: Deal[]
  coverage: { firstLead: string; lastLead: string }
  infoSheet: InfoSheetStatus
}

const CLOSED = /closed/i
/** Every deal in base.deals counts (converted from a lead, or marked as marketing's); kept as one place to change the rule */
const counts = (_d: Deal) => true
const isWon = (d: Deal) => /closed won/i.test(d.stage)
const STAGE_ORDER = ['Discovery', 'Qualification', 'Proposal', 'Negotiation', 'Stalled', 'Closed Won', 'Closed Lost']

function totals(base: Base, start: string, end: string): Record<Channel, ChannelTotals> {
  const out = {} as Record<Channel, ChannelTotals>
  const inRange = (d: string) => d >= start && d <= end
  const leadCounts = [0, 0, 0]
  for (const [date, c] of Object.entries(base.daily)) if (inRange(date)) c.forEach((n, i) => (leadCounts[i] += n))
  ;(['Inbound', 'Outbound', 'Other'] as Channel[]).forEach((ch, i) => {
    const created = base.deals.filter((d) => d.channel === ch && counts(d) && inRange(d.leadDate))
    const won = created.filter(isWon)
    const leads = leadCounts[i]
    const fromForms = ch === 'Inbound' ? base.inbound.filter((l) => l.form && inRange(l.date)).length : 0
    const fromInfo = ch === 'Inbound' ? base.inbound.filter((l) => l.info && inRange(l.date)).length : 0
    out[ch] = {
      leads, fromForms, fromInfo, deals: created.length, dealValue: created.reduce((n, d) => n + d.amount, 0),
      won: won.length, wonValue: won.reduce((n, d) => n + d.amount, 0), convRate: leads ? created.length / leads : 0,
    }
  })
  return out
}

/** Inbound leads and their deals grouped by market, or by website form (leads from a form or info@ email only) */
function breakdown(base: Base, start: string, end: string, key: 'form' | 'market'): BreakdownRow[] {
  const rows = new Map<string, BreakdownRow>()
  const row = (name: string) => rows.get(name) || rows.set(name, { name, leads: 0, deals: 0, dealValue: 0, won: 0, wonValue: 0 }).get(name)!
  const nameOf = (x: { form: string; info: boolean; market: string }) => (key === 'market' ? x.market || 'Unknown' : x.form || (x.info ? INFO_LABEL : ''))
  for (const l of base.inbound) if (l.date >= start && l.date <= end && nameOf(l)) row(nameOf(l)).leads++
  for (const d of base.deals) {
    if (d.channel !== 'Inbound' || !counts(d) || d.leadDate < start || d.leadDate > end) continue
    if (!nameOf(d)) continue
    const r = row(nameOf(d))
    r.deals++
    r.dealValue += d.amount
    if (isWon(d)) {
      r.won++
      r.wonValue += d.amount
    }
  }
  return [...rows.values()].sort((a, b) => b.dealValue - a.dealValue || b.leads - a.leads)
}

async function build(range: RangeKey): Promise<LeadsDashboard> {
  const p = periods(range)
  const base = await getBase()
  const inRange = (d: string) => d >= p.start && d <= p.end

  const open = { Inbound: { deals: 0, value: 0 }, Outbound: { deals: 0, value: 0 }, Other: { deals: 0, value: 0 } }
  for (const d of base.deals) if (counts(d) && !CLOSED.test(d.stage)) { open[d.channel].deals++; open[d.channel].value += d.amount }

  const stageMap = new Map<string, StageRow>()
  for (const d of base.deals) {
    if (!counts(d) || !inRange(d.leadDate) || d.channel === 'Other') continue
    const s = stageMap.get(d.stage) || stageMap.set(d.stage, { stage: d.stage, inbound: 0, inboundValue: 0, outbound: 0, outboundValue: 0 }).get(d.stage)!
    if (d.channel === 'Inbound') { s.inbound++; s.inboundValue += d.amount } else { s.outbound++; s.outboundValue += d.amount }
  }
  const stageRank = (s: string) => (STAGE_ORDER.indexOf(s) + 1 || 99)
  const stages = [...stageMap.values()].sort((a, b) => stageRank(a.stage) - stageRank(b.stage))

  // Last 12 calendar months, newest first
  const months: MonthRow[] = []
  const now = new Date()
  for (let i = 0; i < 12; i++) {
    const m = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)).toISOString().slice(0, 7)
    const row: MonthRow = { month: m, inLeads: 0, inDeals: 0, inValue: 0, outLeads: 0, outDeals: 0, outValue: 0 }
    for (const [date, c] of Object.entries(base.daily)) if (date.startsWith(m)) { row.inLeads += c[0]; row.outLeads += c[1] }
    for (const d of base.deals) {
      if (!counts(d) || !d.leadDate.startsWith(m)) continue
      if (d.channel === 'Inbound') { row.inDeals++; row.inValue += d.amount } else if (d.channel === 'Outbound') { row.outDeals++; row.outValue += d.amount }
    }
    months.push(row)
  }

  const leadDates = Object.keys(base.daily).sort()
  return {
    generatedAt: new Date().toISOString(),
    current: totals(base, p.start, p.end),
    previous: totals(base, p.prevStart, p.prevEnd),
    openPipeline: open,
    stages,
    byForm: breakdown(base, p.start, p.end, 'form'),
    byMarket: breakdown(base, p.start, p.end, 'market'),
    months,
    deals: base.deals.filter((d) => d.channel !== 'Other' && counts(d) && inRange(d.leadDate)).sort((a, b) => b.amount - a.amount),
    coverage: { firstLead: leadDates[0] || '', lastLead: leadDates[leadDates.length - 1] || '' },
    infoSheet: base.infoSheet,
  }
}

// Bump when the calculation changes so cached results are rebuilt
const CACHE_VERSION = 'l8'

export const getLeadsDashboard = (range: RangeKey) =>
  unstable_cache(() => build(range), ['internal-insights-leads', CACHE_VERSION, range], { revalidate: 6 * 60 * 60, tags: ['internal-insights', CRM_TAG] })()
