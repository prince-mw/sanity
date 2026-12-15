import 'server-only'
import { createSign } from 'node:crypto'
import { getInsightsConfig } from './config'

// Read-only access to GA4, Search Console and shared Google Sheets through the "website-insights" service account.
// Credentials come from getInsightsConfig() (env or the private Sanity doc) and never leave the server.

const SCOPES = [
  'https://www.googleapis.com/auth/analytics.readonly',
  'https://www.googleapis.com/auth/webmasters.readonly',
  'https://www.googleapis.com/auth/spreadsheets.readonly',
].join(' ')

let cachedToken: { token: string; expires: number } | null = null

async function serviceAccount(): Promise<{ client_email: string; private_key: string }> {
  const sa = (await getInsightsConfig()).serviceAccount
  if (!sa) throw new Error('Google service account is not configured')
  return sa
}

async function accessToken(): Promise<string> {
  if (cachedToken && cachedToken.expires > Date.now() + 60_000) return cachedToken.token
  const sa = await serviceAccount()
  const b64u = (o: unknown) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url')
  const now = Math.floor(Date.now() / 1000)
  const unsigned = `${b64u({ alg: 'RS256', typ: 'JWT' })}.${b64u({
    iss: sa.client_email,
    scope: SCOPES,
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  })}`
  const signature = createSign('RSA-SHA256').update(unsigned).sign(sa.private_key).toString('base64url')
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${unsigned}.${signature}`,
    cache: 'no-store',
  })
  const json = await res.json()
  if (!json.access_token) throw new Error(`Google auth failed: ${JSON.stringify(json)}`)
  cachedToken = { token: json.access_token, expires: Date.now() + json.expires_in * 1000 }
  return cachedToken.token
}

export type DateRange = { startDate: string; endDate: string }

/** GA4 runReport → rows as { dims: string[], mets: number[] } */
export async function ga4Report(body: Record<string, unknown>): Promise<{ dims: string[]; mets: number[] }[]> {
  const property = (await getInsightsConfig()).ga4PropertyId
  const res = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${property}:runReport`, {
    method: 'POST',
    headers: { authorization: `Bearer ${await accessToken()}`, 'content-type': 'application/json' },
    body: JSON.stringify({ limit: 10000, ...body }),
    cache: 'no-store',
  })
  const json = await res.json()
  if (json.error) throw new Error(`GA4: ${json.error.message}`)
  return (json.rows || []).map((r: { dimensionValues?: { value: string }[]; metricValues: { value: string }[] }) => ({
    dims: (r.dimensionValues || []).map((d) => d.value),
    mets: r.metricValues.map((m) => Number(m.value)),
  }))
}

export type GscRow = { keys: string[]; clicks: number; impressions: number; ctr: number; position: number }

export async function gscQuery(body: Record<string, unknown>): Promise<GscRow[]> {
  const site = encodeURIComponent((await getInsightsConfig()).gscSiteUrl)
  const res = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${site}/searchAnalytics/query`, {
    method: 'POST',
    headers: { authorization: `Bearer ${await accessToken()}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
    cache: 'no-store',
  })
  const json = await res.json()
  if (json.error) throw new Error(`Search Console: ${json.error.message}`)
  return json.rows || []
}

/** Search Console URL Inspection for one page path (~7 s per call; 2,000 calls a day per site) */
export async function inspectUrl(path: string): Promise<{ verdict: string; coverage: string; lastCrawl: string | null }> {
  const site = (await getInsightsConfig()).gscSiteUrl
  const res = await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {
    method: 'POST',
    headers: { authorization: `Bearer ${await accessToken()}`, 'content-type': 'application/json' },
    body: JSON.stringify({ inspectionUrl: new URL(path, site).toString(), siteUrl: site }),
    cache: 'no-store',
  })
  const json = await res.json()
  if (json.error) throw new Error(`URL Inspection: ${json.error.message}`)
  const s = json.inspectionResult?.indexStatusResult || {}
  return { verdict: s.verdict || 'UNKNOWN', coverage: s.coverageState || '', lastCrawl: s.lastCrawlTime || null }
}

/** Reads tabs of a Google Sheet shared with the service account → { tabName: rows (first row = header) }, as displayed
 *  (dates stay "YYYY-MM-DD" rather than becoming serial numbers) */
export async function sheetTabs(sheetId: string, tabs: string[]): Promise<Record<string, string[][]>> {
  const ranges = tabs.map((t) => `ranges=${encodeURIComponent(t)}`).join('&')
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}/values:batchGet?${ranges}`, {
    headers: { authorization: `Bearer ${await accessToken()}` },
    cache: 'no-store',
  })
  const json = await res.json()
  if (json.error) throw new Error(`Google Sheets: ${json.error.message}`)
  const out: Record<string, string[][]> = {}
  ;(json.valueRanges || []).forEach((v: { values?: unknown[][] }, i: number) => {
    out[tabs[i]] = (v.values || []).map((row) => row.map((c) => String(c ?? '')))
  })
  return out
}

/** Every tab of a Google Sheet shared with the service account (for sheets that add a tab per month) */
export async function allSheetTabs(sheetId: string): Promise<Record<string, string[][]>> {
  const res = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(sheetId)}?fields=sheets.properties.title`, {
    headers: { authorization: `Bearer ${await accessToken()}` },
    cache: 'no-store',
  })
  const json = await res.json()
  if (json.error) throw new Error(`Google Sheets: ${json.error.message}`)
  const tabs: string[] = (json.sheets || []).map((s: { properties: { title: string } }) => s.properties.title)
  // Quoted so names with spaces ("Nov 2026") are read as whole tabs
  const quoted = await sheetTabs(sheetId, tabs.map((t) => `'${t.replace(/'/g, "''")}'`))
  return Object.fromEntries(tabs.map((t) => [t, quoted[`'${t.replace(/'/g, "''")}'`] || []]))
}

export const isInsightsConfigured = async () => !!(await getInsightsConfig()).serviceAccount
