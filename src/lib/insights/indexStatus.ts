import 'server-only'
import { inspectUrl } from './google'

// Google index status of each live location page (Search Console URL Inspection), for the Location pages tab's
// "Not enough traffic" advice. One inspection takes ~7 s, too slow to run while the page loads, so pages are checked
// a few at a time in the background (/api/internal-insights/index-check, called by the Location pages tab) and the
// results are kept in the PRIVATE Sanity document secrets.internalInsightsIndex. Each page is rechecked weekly.

export interface IndexStatus {
  /** PASS = indexed; NEUTRAL / FAIL = not indexed */
  verdict: string
  /** Google's wording, e.g. "Submitted and indexed", "URL is unknown to Google", "Crawled - currently not indexed" */
  coverage: string
  lastCrawl: string | null
  checkedAt: string
}

const DOC_ID = 'secrets.internalInsightsIndex'
const RECHECK_MS = 7 * 24 * 60 * 60 * 1000
const projectId = () => process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'u10im6di'
const dataset = () => process.env.NEXT_PUBLIC_SANITY_DATASET || 'production'

export async function readIndexStatus(): Promise<Record<string, IndexStatus>> {
  const token = process.env.SANITY_API_READ_TOKEN || process.env.SANITY_API_TOKEN
  if (!token) return {}
  try {
    const q = encodeURIComponent(`*[_id == "${DOC_ID}"][0].json`)
    const res = await fetch(`https://${projectId()}.api.sanity.io/v2024-01-01/data/query/${dataset()}?query=${q}`, {
      headers: { authorization: `Bearer ${token}` },
      cache: 'no-store',
    })
    const json = (await res.json())?.result
    return json ? JSON.parse(json) : {}
  } catch {
    return {}
  }
}

async function writeIndexStatus(all: Record<string, IndexStatus>): Promise<void> {
  const token = process.env.SANITY_API_TOKEN
  if (!token) return
  await fetch(`https://${projectId()}.api.sanity.io/v2024-01-01/data/mutate/${dataset()}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ mutations: [{ createOrReplace: { _id: DOC_ID, _type: 'internalInsightsIndex', json: JSON.stringify(all) } }] }),
    cache: 'no-store',
  })
}

/** Checks up to `batch` pages that have never been checked or were checked over a week ago (never-checked first).
 *  Returns how many were checked and how many are still due. */
export async function checkDuePages(livePages: string[], batch = 6): Promise<{ checked: number; due: number }> {
  const all = await readIndexStatus()
  const now = Date.now()
  const due = livePages
    .filter((p) => !all[p] || now - Date.parse(all[p].checkedAt) > RECHECK_MS)
    .sort((a, b) => (all[a] ? Date.parse(all[a].checkedAt) : 0) - (all[b] ? Date.parse(all[b].checkedAt) : 0))
  const todo = due.slice(0, batch)
  const results = await Promise.all(todo.map(async (p) => [p, await inspectUrl(p).catch(() => null)] as const))
  let checked = 0
  // Re-read so checks running at the same time from another viewer aren't overwritten
  const latest = await readIndexStatus()
  for (const [p, r] of results) {
    if (!r) continue
    latest[p] = { ...r, checkedAt: new Date().toISOString() }
    checked++
  }
  // Forget pages that are no longer live
  for (const p of Object.keys(latest)) if (!livePages.includes(p)) delete latest[p]
  if (checked) await writeIndexStatus(latest)
  return { checked, due: due.length - checked }
}
