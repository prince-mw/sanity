import { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { currentUser, googleSignIn } from '@/lib/insights/auth'
import { getDashboard } from '@/lib/insights/data'
import { getActionStatuses } from '@/lib/insights/actions'
import { calendarPeriods, parseRange, periods, type RangeKey } from '@/lib/insights/ranges'
import { DEFAULT_TAB, RESTRICTED_TABS, TABS, type TabKey } from '@/lib/insights/tabs'
import { getInsightsConfig } from '@/lib/insights/config'
import { TARGETS_WARNING, TARGET_YEAR, getPipelineDashboard, withWebsite } from '@/lib/insights/pipeline'
import PipelineTab from './PipelineTab'
import { getAdsDashboard } from '@/lib/insights/ads'
import AdsTab from './AdsTab'
import { isInsightsConfigured } from '@/lib/insights/google'
import InsightsLogin from './InsightsLogin'
import InsightsShell from './InsightsShell'
import InsightsDashboard from './InsightsDashboard'
import CampaignsTab from './CampaignsTab'
import { getCampaignDashboard } from '@/lib/insights/campaigns'
import { isZohoConfigured } from '@/lib/insights/zoho'
import { getProjectsDashboard } from '@/lib/insights/projects'
import ProjectsTab from './ProjectsTab'
import { getContentDashboard } from '@/lib/insights/content'
import ContentTab from './ContentTab'
import { getBlogAudit } from '@/lib/insights/blogAudit'
import BlogTab from './BlogTab'
import { getLeadsDashboard } from '@/lib/insights/leads'
import { getFollowupDashboard } from '@/lib/insights/followup'
import { getEmailSla } from '@/lib/insights/crmEmails'
import LeadsTab from './LeadsTab'
import OverviewTab from './OverviewTab'
import { getAiVisibilityDashboard } from '@/lib/insights/aiVisibility'
import { getAiTrackerData } from '@/lib/insights/aiTracker'
import AiVisibilityTab from './AiVisibilityTab'

// Internal, password-protected performance dashboard. Not in the sitemap, not linked anywhere,
// and noindex (meta tag here + X-Robots-Tag header in next.config.ts). Deliberately NOT listed
// in robots.txt, which would advertise the URL.

export const metadata: Metadata = {
  title: 'Internal Insights | Moving Walls',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
}

export const dynamic = 'force-dynamic'

const Message = ({ title, detail }: { title: string; detail?: string }) => (
  <div className="max-w-xl mx-auto py-16 px-4 text-center">
    <p className="font-semibold text-gray-900 mb-2">{title}</p>
    {detail && <p className="text-sm text-gray-500">{detail}</p>}
  </div>
)

async function LocationsTab({ range }: { range: RangeKey }) {
  if (!(await isInsightsConfigured())) return <Message title="Data connection is not configured." detail="Google settings are missing." />
  try {
    // Statuses are read fresh on every visit (not cached) so everyone sees the latest
    const [data, statuses] = await Promise.all([getDashboard(range), getActionStatuses()])
    return <InsightsDashboard data={data} statuses={statuses} />
  } catch (err) {
    return <Message title="Could not load data from Google." detail={err instanceof Error ? err.message : String(err)} />
  }
}

async function CampaignsSection({ range }: { range: RangeKey }) {
  if (!(await isZohoConfigured())) return <Message title="Waiting for the Zoho Analytics connection." detail="Email campaign results will appear here once read-only Zoho Analytics access is set up." />
  try {
    const [data, statuses] = await Promise.all([getCampaignDashboard(range), getActionStatuses()])
    return <CampaignsTab data={data} statuses={statuses} />
  } catch (err) {
    return <Message title="Could not load data from Zoho Analytics." detail={err instanceof Error ? err.message : String(err)} />
  }
}

async function ProjectsSection({ range }: { range: RangeKey }) {
  if (!(await isZohoConfigured())) return <Message title="Waiting for the Zoho Analytics connection." detail="Roadmap and execution data will appear here once read-only Zoho Analytics access is set up." />
  try {
    const [data, statuses] = await Promise.all([getProjectsDashboard(range), getActionStatuses()])
    return <ProjectsTab data={data} statuses={statuses} />
  } catch (err) {
    return <Message title="Could not load data from Zoho Analytics." detail={err instanceof Error ? err.message : String(err)} />
  }
}

async function ContentSection({ range }: { range: RangeKey }) {
  if (!(await isZohoConfigured())) return <Message title="Waiting for the Zoho Analytics connection." detail="Content and social data will appear here once read-only Zoho Analytics access is set up." />
  try {
    const [data, statuses] = await Promise.all([getContentDashboard(range), getActionStatuses()])
    return <ContentTab data={data} statuses={statuses} />
  } catch (err) {
    return <Message title="Could not load content data." detail={err instanceof Error ? err.message : String(err)} />
  }
}

async function LeadsSection({ range }: { range: RangeKey }) {
  if (!(await isZohoConfigured())) return <Message title="Waiting for the Zoho Analytics connection." detail="Lead and deal data will appear here once read-only Zoho Analytics access is set up." />
  try {
    // Website leads by page come from the Location pages data (GA4); the tab still loads without them
    // The follow-up section reuses the deals loaded for the tab, so it runs after it (Zoho rate-limits bursts);
    // the tab still loads without it
    const data = await getLeadsDashboard(range)
    const [followup, site, emails] = await Promise.all([
      getFollowupDashboard(range).catch((e) => { console.error('[insights] follow-up:', e); return null }),
      getDashboard(range).catch(() => null),
      getEmailSla(range).catch((e) => { console.error('[insights] CRM emails:', e); return null }),
    ])
    return <LeadsTab data={data} followup={followup} emails={emails} websiteLeads={site?.leadSources ?? null} />
  } catch (err) {
    return <Message title="Could not load lead and deal data from Zoho Analytics." detail={err instanceof Error ? err.message : String(err)} />
  }
}

async function AdsSection({ range }: { range: RangeKey }) {
  if (!(await isInsightsConfigured())) return <Message title="Data connection is not configured." detail="Google settings are missing." />
  try {
    // Leads by market and city come from the Location pages data; the tab still loads without them
    const [data, site] = await Promise.all([getAdsDashboard(range), getDashboard(range).catch(() => null)])
    return <AdsTab data={data} websiteLeads={site?.leadSources ?? null} />
  } catch (err) {
    return <Message title="Could not load Google Ads data from Google Analytics." detail={err instanceof Error ? err.message : String(err)} />
  }
}

async function AiSection({ range }: { range: RangeKey }) {
  if (!(await isInsightsConfigured())) return <Message title="Data connection is not configured." detail="Google settings are missing." />
  try {
    // The weekly AI answers (tracker sheet) don't depend on the dates; the tab still loads without them
    const [data, tracker] = await Promise.all([getAiVisibilityDashboard(range), getAiTrackerData().catch(() => null)])
    return <AiVisibilityTab data={data} tracker={tracker} />
  } catch (err) {
    return <Message title="Could not load AI assistant data from Google Analytics." detail={err instanceof Error ? err.message : String(err)} />
  }
}

async function PipelineSection() {
  if (!(await isZohoConfigured())) return <Message title="Waiting for the Zoho Analytics connection." detail="Pipeline and target data will appear here once read-only Zoho Analytics access is set up." />
  try {
    // Website activity per region for the same year comes from the Location pages data (Google Analytics)
    const [data, site] = await Promise.all([getPipelineDashboard(), (await isInsightsConfigured()) ? getDashboard('this-year').catch(() => null) : null])
    return <PipelineTab data={withWebsite(data, site)} warning={TARGETS_WARNING} />
  } catch (err) {
    return <Message title="Could not load pipeline data from Zoho Analytics." detail={err instanceof Error ? err.message : String(err)} />
  }
}

// Blog findings: the bottom section of the Content tab. A fixed snapshot, so the date buttons don't change it
const BlogShell = ({ children }: { children: React.ReactNode }) => (
  <section id="blog-findings" className="mt-12 scroll-mt-4 border-t-2 border-gray-200 pt-8">
    <h2 className="text-2xl font-bold text-gray-900 mb-1">Blog findings</h2>
    <p className="mb-5 text-sm text-gray-500">Blog content audit · snapshot 30 Oct 2026 · data 29 Oct 2025 – 29 Oct 2026 · doesn&apos;t change with the dates above</p>
    {children}
  </section>
)

async function BlogSection() {
  try {
    const [data, statuses] = await Promise.all([getBlogAudit(), getActionStatuses()])
    if (!data) return <BlogShell><Message title="The blog audit isn't available." detail="The audit data could not be read from the CMS." /></BlogShell>
    return <BlogShell><BlogTab data={data} statuses={statuses} /></BlogShell>
  } catch (err) {
    return <BlogShell><Message title="Could not load the blog audit." detail={err instanceof Error ? err.message : String(err)} /></BlogShell>
  }
}

export default async function InternalInsightsPage({ searchParams }: { searchParams: Promise<{ range?: string; tab?: string; signin?: string }> }) {
  const params = await searchParams
  const user = await currentUser()
  if (user === null) return <InsightsLogin google={!!(await googleSignIn())} signinError={params.signin} />

  const range: RangeKey = parseRange(params.range)
  // Blog findings moved to the bottom of the Content tab
  if (params.tab === 'blog') redirect(`/internal-insights?tab=content&range=${range}#blog-findings`)
  // Restricted tabs (revenue targets) only for the Google accounts listed in the private settings
  const viewers = (await getInsightsConfig()).pipelineViewers
  const hiddenTabs = user && viewers.includes(user) ? [] : RESTRICTED_TABS
  const requested = TABS.some((t) => t.key === params.tab) ? (params.tab as TabKey) : DEFAULT_TAB
  const tab: TabKey = hiddenTabs.includes(requested) ? DEFAULT_TAB : requested
  const snapshot =
    tab === 'pipeline' ? `${TARGET_YEAR} targets · deals closing in ${TARGET_YEAR} · Zoho CRM, refreshed every 6 hours`
    : undefined

  return (
    <InsightsShell user={user} tab={tab} range={range} period={tab === 'projects' ? calendarPeriods(range) : periods(range)} snapshot={snapshot} hiddenTabs={hiddenTabs}>
      {/* The Overview loads its data from the browser, one source at a time (OverviewTab), so it never waits here */}
      {tab === 'overview' ? <OverviewTab range={range} withPipeline={!hiddenTabs.includes('pipeline')} /> : tab === 'campaigns' ? <CampaignsSection range={range} /> : tab === 'ads' ? <AdsSection range={range} /> : tab === 'leads' ? <LeadsSection range={range} /> : tab === 'pipeline' ? <PipelineSection /> : tab === 'content' ? <><ContentSection range={range} /><BlogSection /></> : tab === 'ai' ? <AiSection range={range} /> : tab === 'projects' ? <ProjectsSection range={range} /> : <LocationsTab range={range} />}
    </InsightsShell>
  )
}
