import 'server-only'

// Where the dashboard's settings come from, in order:
// 1. Environment variables (INSIGHTS_PASSWORD, GOOGLE_SA_KEY_B64, GA4_PROPERTY_ID, GSC_SITE_URL, ZOHO_ANALYTICS_*,
//    INSIGHTS_GOOGLE_CLIENT_ID / _SECRET, ZOHO_CRM_REFRESH_TOKEN, INSIGHTS_PIPELINE_VIEWERS = comma-separated emails, GOOGLE_ADS_SHEET_ID, INFO_LEADS_SHEET_ID)
// 2. The private Sanity document `secrets.internalInsights`. Documents whose _id contains a dot
//    are not readable by the public API; the server reads it with its existing Sanity token.

export interface InsightsConfig {
  password: string | null
  ga4PropertyId: string
  gscSiteUrl: string
  serviceAccount: { client_email: string; private_key: string } | null
  /** Zoho Analytics Self Client (read-only scopes); see zoho.ts */
  zohoAnalytics: ZohoAnalyticsConfig | null
  /** "Sign in with Google" (Google Cloud project mw-website-insights); replaces the password when set */
  googleOAuth: GoogleOAuthConfig | null
  /** Google accounts that may open the Pipeline & Targets tab (revenue targets are sensitive); Sanity only */
  pipelineViewers: string[]
  /** Google Sheet filled daily by a Google Ads Script (Ads tab), shared read-only with the service account */
  googleAdsSheetId: string | null
  /** The marketing team's "Info Moving walls Lead" sheet (info@ email leads, one tab per month, each row with a CRM link) */
  infoLeadsSheetId: string | null
  /** "AI Visibility Tracker" sheet: weekly Gemini answers to buyer questions, written by a Google Apps Script (AI Visibility tab) */
  aiVisibilitySheetId: string | null
  /** Zoho CRM org path (e.g. "org123…") for links to CRM lead records (Leads & Deals tab); Sanity only */
  zohoCrmOrg: string | null
  /** Read-only Zoho CRM refresh token (leads/deals/emails/coql/users READ), same Self Client as zohoAnalytics; CRM emails for the Sales follow-up SLA */
  zohoCrmRefreshToken: string | null
}

export interface GoogleOAuthConfig { clientId: string; clientSecret: string; allowedDomain: string }

export interface ZohoAnalyticsConfig { clientId: string; clientSecret: string; refreshToken: string; orgId: string; workspaceId: string }

let cached: { value: InsightsConfig; at: number } | null = null
const TTL = 10 * 60 * 1000

async function fromSanity(): Promise<Partial<InsightsConfig>> {
  const token = process.env.SANITY_API_READ_TOKEN || process.env.SANITY_API_TOKEN
  if (!token) return {}
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'u10im6di'
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'
  const query = encodeURIComponent('*[_id == "secrets.internalInsights"][0]{password, ga4PropertyId, gscSiteUrl, googleServiceAccount, zohoAnalytics, googleOAuth, pipelineViewers, googleAdsSheetId, infoLeadsSheetId, aiVisibilitySheetId, zohoCrmOrg, zohoCrmRefreshToken}')
  try {
    const res = await fetch(`https://${projectId}.api.sanity.io/v2024-01-01/data/query/${dataset}?query=${query}`, {
      headers: { authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
    const doc = (await res.json())?.result
    if (!doc) return {}
    return {
      password: doc.password || null,
      ga4PropertyId: doc.ga4PropertyId,
      gscSiteUrl: doc.gscSiteUrl,
      serviceAccount: doc.googleServiceAccount ? JSON.parse(doc.googleServiceAccount) : null,
      zohoAnalytics: doc.zohoAnalytics || null,
      googleOAuth: doc.googleOAuth?.clientId && doc.googleOAuth?.clientSecret ? { allowedDomain: 'movingwalls.com', ...doc.googleOAuth } : null,
      pipelineViewers: Array.isArray(doc.pipelineViewers) ? doc.pipelineViewers.map((e: string) => String(e).toLowerCase().trim()) : [],
      googleAdsSheetId: doc.googleAdsSheetId || null,
      infoLeadsSheetId: doc.infoLeadsSheetId || null,
      aiVisibilitySheetId: doc.aiVisibilitySheetId || null,
      zohoCrmOrg: doc.zohoCrmOrg || null,
      zohoCrmRefreshToken: doc.zohoCrmRefreshToken || null,
    }
  } catch {
    return {}
  }
}

export async function getInsightsConfig(): Promise<InsightsConfig> {
  if (cached && Date.now() - cached.at < TTL) return cached.value
  const envSa = process.env.GOOGLE_SA_KEY_B64
  const env: Partial<InsightsConfig> = {
    password: process.env.INSIGHTS_PASSWORD || null,
    ga4PropertyId: process.env.GA4_PROPERTY_ID,
    gscSiteUrl: process.env.GSC_SITE_URL,
    serviceAccount: envSa ? JSON.parse(Buffer.from(envSa, 'base64').toString('utf8')) : null,
    zohoAnalytics: process.env.ZOHO_ANALYTICS_REFRESH_TOKEN
      ? {
          clientId: process.env.ZOHO_ANALYTICS_CLIENT_ID || '',
          clientSecret: process.env.ZOHO_ANALYTICS_CLIENT_SECRET || '',
          refreshToken: process.env.ZOHO_ANALYTICS_REFRESH_TOKEN,
          orgId: process.env.ZOHO_ANALYTICS_ORG_ID || '',
          workspaceId: process.env.ZOHO_ANALYTICS_WORKSPACE_ID || '',
        }
      : null,
    googleOAuth: process.env.INSIGHTS_GOOGLE_CLIENT_ID && process.env.INSIGHTS_GOOGLE_CLIENT_SECRET
      ? { clientId: process.env.INSIGHTS_GOOGLE_CLIENT_ID, clientSecret: process.env.INSIGHTS_GOOGLE_CLIENT_SECRET, allowedDomain: 'movingwalls.com' }
      : null,
  }
  // Always read: the viewer list only lives in Sanity
  const sanity = await fromSanity()
  const value: InsightsConfig = {
    password: env.password || sanity.password || null,
    ga4PropertyId: env.ga4PropertyId || sanity.ga4PropertyId || '342007847',
    gscSiteUrl: env.gscSiteUrl || sanity.gscSiteUrl || 'https://www.movingwalls.com/',
    serviceAccount: env.serviceAccount || sanity.serviceAccount || null,
    zohoAnalytics: env.zohoAnalytics || sanity.zohoAnalytics || null,
    googleOAuth: env.googleOAuth || sanity.googleOAuth || null,
    pipelineViewers: [
      ...(process.env.INSIGHTS_PIPELINE_VIEWERS || '').split(',').map((e) => e.toLowerCase().trim()).filter(Boolean),
      ...(sanity.pipelineViewers || []),
    ],
    googleAdsSheetId: process.env.GOOGLE_ADS_SHEET_ID || sanity.googleAdsSheetId || null,
    infoLeadsSheetId: process.env.INFO_LEADS_SHEET_ID || sanity.infoLeadsSheetId || null,
    aiVisibilitySheetId: process.env.AI_VISIBILITY_SHEET_ID || sanity.aiVisibilitySheetId || null,
    zohoCrmOrg: sanity.zohoCrmOrg || null,
    zohoCrmRefreshToken: process.env.ZOHO_CRM_REFRESH_TOKEN || sanity.zohoCrmRefreshToken || null,
  }
  cached = { value, at: Date.now() }
  return value
}

export interface SemrushSnapshot {
  snapshotDate: string
  rows: { page: string; keyword: string; database: string; position: number; volume: number; difficulty?: number }[]
}

/** Monthly Semrush snapshot, stored in the private Sanity doc `secrets.internalInsightsSemrush` */
export async function getSemrushSnapshot(): Promise<SemrushSnapshot | null> {
  const token = process.env.SANITY_API_READ_TOKEN || process.env.SANITY_API_TOKEN
  if (!token) return null
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'u10im6di'
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'
  const query = encodeURIComponent('*[_id == "secrets.internalInsightsSemrush"][0]{snapshotDate, rows[]{page, keyword, database, position, volume, difficulty}}')
  try {
    const res = await fetch(`https://${projectId}.api.sanity.io/v2024-01-01/data/query/${dataset}?query=${query}`, {
      headers: { authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
    return (await res.json())?.result || null
  } catch {
    return null
  }
}
