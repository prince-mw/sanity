import 'server-only'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { writeClient } from '@/sanity/lib/client'
import { ownerForCountry } from './people'

// Website form submissions (mock-ups, enquiries, proposal sign-ups) for the
// staff dashboard. Sanity `leadSubmission` documents in production; with
// PROPOSAL_STORE=file (local only) JSON files under .proposals-dev/leads, so
// the dashboard can be tried without a Sanity token. The team's own status
// (New / Replied / Deal / Not a lead) lives on the same document.
// Rif, 18 Dec 2026: the dashboard is where the team works until the CRM side
// is automated.

export type TeamStatus = 'new' | 'replied' | 'deal' | 'not-lead'
export const TEAM_STATUS: Record<TeamStatus, { label: string; cls: string }> = {
  new: { label: 'New', cls: 'bg-amber-50 text-amber-800 ring-amber-200' },
  replied: { label: 'Replied', cls: 'bg-mw-blue-50 text-[#2563eb] ring-blue-200' },
  deal: { label: 'Deal', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  'not-lead': { label: 'Not a lead', cls: 'bg-gray-100 text-gray-600 ring-gray-200' },
}
export const isTeamStatus = (s: unknown): s is TeamStatus => typeof s === 'string' && s in TEAM_STATUS

export type Submission = {
  _id: string
  submittedAt: string
  purpose: string
  name?: string; firstName?: string; lastName?: string
  email?: string; company?: string; phone?: string
  businessType?: string; interest?: string; country?: string; message?: string
  siteId?: string; siteName?: string; pageUrl?: string
  utm?: Record<string, string | undefined>
  mockupUrl?: string | null
  crmId?: string | null; crmError?: string | null
  intent?: 'advertise' | 'list' | 'none'; dealId?: string | null; dealError?: string | null   // deals.ts
  teamStatus?: TeamStatus; statusBy?: string; statusAt?: string
  remindedAt?: string
  sample?: boolean    // made-up test data: shown on staging and locally, never on movingwalls.com
}

const fileStore = () => process.env.PROPOSAL_STORE === 'file'
const DIR = path.join(process.cwd(), '.proposals-dev', 'leads')
const fileOf = (id: string) => path.join(DIR, `${id.replace(/[^a-zA-Z0-9.-]/g, '')}.json`)

/** "Viet Nam"/"Vietnam" -> "vietnam": the /locations slug the market lead list uses. */
// the CRM's country names where the /locations slug differs
const SLUG_ALIAS: Record<string, string> = { 'united-arab-emirates': 'uae', 'viet-nam': 'vietnam', 'macao': 'macau' }
export const countrySlugOf = (country?: string | null) => { const s = (country ?? '').trim().toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); return SLUG_ALIAS[s] ?? s }
export const ownerOf = (s: Pick<Submission, 'country'>) => ownerForCountry(countrySlugOf(s.country))
export const isTest = (s: Pick<Submission, 'email'>) => /@movingwalls\.com$/i.test(s.email ?? '')

/** Saves a submission; returns its id, or null when nothing could store it. */
export async function saveSubmission(input: Omit<Submission, '_id'> & { mockup?: unknown }): Promise<string | null> {
  const _id = `leadSubmission.${randomUUID()}` // the dot keeps it private (the dataset is readable without a token)
  if (fileStore()) {
    const { mockup: _m, ...rest } = input
    await fs.mkdir(DIR, { recursive: true })
    await fs.writeFile(fileOf(_id), JSON.stringify({ _id, ...rest }, null, 1))
    return _id
  }
  if (!process.env.SANITY_API_TOKEN) return null
  const doc = await writeClient.create({ _id, _type: 'leadSubmission', ...input })
  return doc._id
}

export async function patchSubmission(id: string, set: Partial<Submission>): Promise<void> {
  if (fileStore()) {
    const cur = JSON.parse(await fs.readFile(fileOf(id), 'utf8')) as Submission
    await fs.writeFile(fileOf(id), JSON.stringify({ ...cur, ...set }, null, 1))
    return
  }
  await writeClient.patch(id).set(set).commit()
}

/** Removes the sample submissions (sample: true only); returns how many. */
export async function removeSamples(): Promise<number> {
  if (fileStore()) {
    let n = 0
    for (const f of await fs.readdir(DIR).catch(() => [] as string[])) {
      const d = JSON.parse(await fs.readFile(path.join(DIR, f), 'utf8')) as Submission
      if (d.sample) { await fs.unlink(path.join(DIR, f)); n++ }
    }
    return n
  }
  const ids = await writeClient.fetch<string[]>(`*[_type == "leadSubmission" && sample == true]._id`)
  if (!ids.length) return 0
  const tx = writeClient.transaction(); ids.forEach(id => tx.delete(id)); await tx.commit()
  return ids.length
}

const FIELDS = `_id, submittedAt, purpose, name, firstName, lastName, email, company, phone, businessType, interest, country, message, siteId, siteName, pageUrl, utm, "mockupUrl": mockup.asset->url, crmId, crmError, intent, dealId, dealError, teamStatus, statusBy, statusAt, remindedAt, sample`

/** Sample data shows everywhere except on the live site's own address. */
export async function showSamples(): Promise<boolean> {
  try { const { headers } = await import('next/headers'); const h = (await headers()).get('host') ?? ''; return !/^(www\.)?movingwalls\.com(:\d+)?$/i.test(h) } catch { return false }
}

/** Submissions of these purposes, newest first (the last 1,000). */
export async function listSubmissions(purposes: string[]): Promise<Submission[]> {
  const samples = await showSamples()
  let docs: Submission[]
  if (fileStore()) {
    let names: string[] = []
    try { names = (await fs.readdir(DIR)).filter(n => n.endsWith('.json')) } catch { return [] }
    docs = (await Promise.all(names.map(async n => JSON.parse(await fs.readFile(path.join(DIR, n), 'utf8')) as Submission))).filter(d => purposes.includes(d.purpose))
  } else {
    docs = await writeClient.fetch<Submission[]>(`*[_type == "leadSubmission" && purpose in $purposes] | order(submittedAt desc)[0...1000]{ ${FIELDS} }`, { purposes })
  }
  return docs.filter(d => samples || !d.sample).map(d => ({ ...d, teamStatus: d.teamStatus ?? 'new' })).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
}

export async function getSubmission(id: string): Promise<Submission | null> {
  if (!/^leadSubmission\.[a-zA-Z0-9-]+$/.test(id)) return null
  if (fileStore()) { try { return JSON.parse(await fs.readFile(fileOf(id), 'utf8')) } catch { return null } }
  return writeClient.fetch<Submission | null>(`*[_id == $id][0]{ ${FIELDS} }`, { id })
}

/** Malaysia time, Mon-Fri: the moment one working day after `iso`. */
export function oneWorkingDayAfter(iso: string): number {
  const MYT = 8 * 3600_000, DAY = 86_400_000
  let t = new Date(iso).getTime() + MYT
  // a weekend arrival counts from Monday 09:00
  const dow = (x: number) => new Date(x).getUTCDay()
  if (dow(t) === 6 || dow(t) === 0) { while (dow(t) !== 1) t += DAY; t = Math.floor(t / DAY) * DAY + 9 * 3600_000 }
  t += DAY
  while (dow(t) === 6 || dow(t) === 0) t += DAY
  return t - MYT
}
export const overdue = (s: { submittedAt?: string; createdAt?: string; teamStatus?: TeamStatus }, now = Date.now()) =>
  (s.teamStatus ?? 'new') === 'new' && now > oneWorkingDayAfter((s.submittedAt ?? s.createdAt)!)
