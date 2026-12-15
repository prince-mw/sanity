// Tabs on /internal-insights (shared by server and client code). To add a tab: add it here,
// then render its content in src/app/internal-insights/page.tsx.
export type TabKey = 'overview' | 'locations' | 'campaigns' | 'ads' | 'leads' | 'pipeline' | 'content' | 'blog' | 'ai' | 'projects'

// 'blog' (Blog findings) is no longer its own tab: it's the bottom section of Content. Old ?tab=blog links still work.
export const TABS: { key: TabKey; label: string; title: string }[] = [
  { key: 'overview', label: 'Overview', title: 'Marketing Overview' },
  { key: 'locations', label: 'Hyperlocal', title: 'Hyperlocal Pages Performance' },
  { key: 'campaigns', label: 'Newsletters', title: 'Newsletter & Email Campaign Performance' },
  { key: 'ads', label: 'Ads', title: 'Google Ads' },
  { key: 'leads', label: 'Leads & Deals', title: 'Leads & Deals' },
  { key: 'pipeline', label: 'Pipeline & Targets', title: 'Pipeline & Targets' },
  { key: 'content', label: 'Content', title: 'Content Effectiveness' },
  { key: 'ai', label: 'AI Visibility', title: 'AI Search Visibility' },
  { key: 'projects', label: 'Execution', title: 'Roadmap & Execution' },
]

/** Link to a tab ('blog' opens the Blog findings section at the bottom of Content) */
export const tabUrl = (tab: TabKey, range: string) =>
  tab === 'blog' ? `/internal-insights?tab=content&range=${range}#blog-findings` : `/internal-insights?tab=${tab}&range=${range}`

/** Tabs only the people in the private `pipelineViewers` list may open (page.tsx). Empty: every tab is open to all MW sign-ins */
export const RESTRICTED_TABS: TabKey[] = []

export const DEFAULT_TAB: TabKey = 'overview'
