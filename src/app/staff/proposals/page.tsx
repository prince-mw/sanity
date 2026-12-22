import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { readStaff } from '@/lib/staff/auth'
import { listAllProposals } from '@/lib/proposal/store'
import { ensureMarkets } from '@/lib/proposal/marketsData'
import { MARKETS, citiesLabel } from '@/lib/proposal/markets'
import { marketLeads, marketOfCountry, OWNER } from '@/lib/staff/people'
import { StaffHeader } from '@/components/staff/StaffHeader'
import { dealUrl } from '@/lib/staff/deals'
import { ReplyButton } from '@/components/staff/ReplyButton'
import { StatusPicker } from '@/components/staff/StatusPicker'
import { overdue, showSamples, listSubmissions } from '@/lib/staff/leadsStore'
import { SampleButtons } from '@/components/staff/SampleButtons'
import { newCounts } from '@/lib/staff/counts'

// The proposals dashboard for the team (Rif, 11 Nov 2026): how many were
// generated, from which country, assigned to whom (the market lead for the
// country), with status and whether a creative/mock-up was added. Market
// leads land on their own proposals; anyone can widen the filter.
export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Proposals | Moving Walls team', robots: { index: false, follow: false } }

const STATUS: Record<string, { label: string; cls: string }> = {
  draft: { label: 'Draft', cls: 'bg-gray-100 text-gray-700' }, sent: { label: 'For review', cls: 'bg-mw-blue-50 text-[#2563eb]' },
  approved: { label: 'Approved', cls: 'bg-emerald-50 text-emerald-700' }, 'changes-requested': { label: 'Changes requested', cls: 'bg-amber-50 text-amber-700' },
}
const fmt = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const monthKey = (iso: string) => iso.slice(0, 7)

export default async function StaffProposalsPage({ searchParams }: { searchParams: Promise<{ owner?: string; country?: string; status?: string; item?: string }> }) {
  const staff = await readStaff()
  if (!staff) redirect('/staff/login?back=/staff/proposals')
  await ensureMarkets()
  const sp = await searchParams
  let readError = false
  const all = await listAllProposals().catch(e => { console.error('[staff] read failed', e); readError = true; return [] as Awaited<ReturnType<typeof listAllProposals>> })
  const me = marketLeads().find(p => p.email === staff.email)
  // a market lead opens on their own proposals; 'all' widens
  const owner = sp.owner ?? (me ? me.email : 'all')
  const rows = all.filter(p => p.shareId === sp.item || ((owner === 'all' || p.owner?.email === owner) && (!sp.country || p.brief.countrySlug === sp.country) && (!sp.status || (sp.status === 'overdue' ? overdue({ createdAt: p.createdAt, teamStatus: p.teamStatus }) : p.status === sp.status))))
  const mine = all.filter(p => owner === 'all' || (p.owner?.email ?? OWNER.email) === owner)
  const statsFor = owner === 'all' ? 'Everyone' : (marketLeads().find(p => p.email === owner)?.name ?? OWNER.name)
  const samples = await showSamples() && !readError ? all.filter(p => p.sample).length + (await listSubmissions(['mockup', 'enquiry']).catch(() => [])).filter(s => s.sample).length : null
  const countryName = (slug: string) => MARKETS.find(m => m.countrySlug === slug)?.countryName ?? slug
  const count = <K extends string>(items: typeof all, key: (p: typeof all[number]) => K) => { const m = new Map<K, number>(); for (const p of items) m.set(key(p), (m.get(key(p)) ?? 0) + 1); return [...m.entries()].sort((a, b) => b[1] - a[1]) }
  const byCountry = count(all, p => p.brief.countrySlug)
  // owner counts live on the owner chips (Rif, 12 Nov 2026: the names were shown twice)
  const ownerCount = (email: string) => all.filter(p => (p.owner?.email ?? OWNER.email) === email).length
  const byStatus = count(all, p => p.status)
  const link = (q: Record<string, string | undefined>) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ owner, country: sp.country, status: sp.status, ...q })) if (v && v !== 'all') u.set(k, v); const s = u.toString(); return `/staff/proposals${s ? `?${s}` : ''}` }
  const chip = (on: boolean) => `mw-tap inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${on ? 'border-[#2563eb] bg-[#2563eb] text-white' : 'border-gray-300 bg-white text-gray-700 hover:border-[#2563eb]'}`

  // what the team should act on: client asked for changes, plans waiting 3+ days, approved plans with no creative yet
  const DAY = 86_400_000, now = Date.now()
  const needs = [
    ['No reply after 1 working day', all.filter(p => overdue({ createdAt: p.createdAt, teamStatus: p.teamStatus })).length, link({ status: 'overdue' })],
    ['Changes requested', all.filter(p => p.status === 'changes-requested').length, link({ status: 'changes-requested' })],
    ['For review over 3 days', all.filter(p => p.status === 'sent' && now - new Date(p.updatedAt).getTime() > 3 * DAY).length, link({ status: 'sent' })],
    ['Approved, no creative yet', all.filter(p => p.status === 'approved' && !p.creative).length, link({ status: 'approved' })],
  ] as const
  const counts = await newCounts(me?.email ?? null)
  return (
    <div className="bg-white text-gray-900">
      <StaffHeader tab="proposals" name={staff.name} counts={counts} title="Proposals"
        intro="Every instant proposal built on the website, assigned to the market lead for its country. Set the follow-up status once you have been in touch."
        statsFor={statsFor}
        stats={[['All time', mine.length], ['This month', mine.filter(p => monthKey(p.createdAt) === monthKey(new Date().toISOString())).length], ['Approved', mine.filter(p => p.status === 'approved').length], ['Over 1 working day', mine.filter(p => overdue({ createdAt: p.createdAt, teamStatus: p.teamStatus })).length]]} />

      <section className="bg-gray-50 mw-section-sm">
        {readError && <div className="mw-container mb-6"><p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">This site could not read the proposals from Sanity, so the lists are empty for now. The site's Sanity key needs fixing; nothing has been lost.</p></div>}
        {samples !== null && <div className="mw-container mb-6"><SampleButtons count={samples} /></div>}
        <div className="mw-container grid gap-6 lg:grid-cols-3">
          {[['By country', byCountry.map(([k, n]) => [countryName(k), n, link({ country: k })] as const)], ['Needs a reply', needs], ['By status', byStatus.map(([k, n]) => [STATUS[k]?.label ?? k, n, link({ status: k })] as const)]].map(([title, items]) => (
            <div key={String(title)} className="rounded-2xl border border-gray-200 bg-white p-5">
              <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500">{title}</h2>
              <ul className="mt-3 space-y-1.5">
                {(items as readonly (readonly [string, number, string])[]).length === 0 && <li className="text-sm text-gray-500">None yet</li>}
                {(items as readonly (readonly [string, number, string])[]).map(([k, n, href]) => <li key={k} className="flex items-center justify-between text-sm"><Link href={href} className="flex min-h-11 flex-1 items-center font-semibold text-gray-800 hover:text-[#2563eb] xl:min-h-0">{k}</Link><span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-bold text-gray-700">{n}</span></li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white mw-section">
        <div className="mw-container">
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm font-semibold text-gray-700">Owner</span>
            <Link href={link({ owner: 'all' })} className={chip(owner === 'all')}>Everyone <span className="ml-1.5 opacity-80">{all.length}</span></Link>
            {marketLeads().map(p => <Link key={p.email} href={link({ owner: p.email })} className={chip(owner === p.email)}>{p.name} · {p.title} <span className="ml-1.5 opacity-80">{ownerCount(p.email)}</span></Link>)}
            <Link href={link({ owner: OWNER.email })} className={chip(owner === OWNER.email)}>{OWNER.name} (fallback) <span className="ml-1.5 opacity-80">{ownerCount(OWNER.email)}</span></Link>
            {(sp.country || sp.status) && <Link href={link({ country: undefined, status: undefined })} className="ml-2 text-xs font-semibold text-[#2563eb] hover:underline">Clear country/status</Link>}
          </div>
          {rows.length === 0 ? <p className="text-gray-600">No proposals match.</p> : (
            <div className="overflow-x-auto rounded-2xl border border-gray-200">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-gray-200 bg-gray-50 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                  <th className="px-4 py-3">Proposal</th><th className="px-3 py-3">Country · cities</th><th className="px-3 py-3">Client</th><th className="px-3 py-3">Owner</th><th className="px-3 py-3">Client status</th><th className="px-3 py-3 min-w-[150px]">Follow-up</th><th className="px-3 py-3">Creative</th><th className="px-3 py-3">Created</th><th className="px-3 py-3"></th>
                </tr></thead>
                <tbody>
                  {rows.map(p => (
                    <tr key={p.shareId} id={p.shareId} className={`border-b border-gray-100 last:border-0 ${p.shareId === sp.item ? 'bg-mw-blue-50' : ''}`}>
                      <td className="px-4 py-3"><span className="font-semibold text-gray-900">{p.titleLine}</span>{p.sample && <span className="ml-2 rounded bg-gray-100 px-1.5 py-0.5 align-middle text-[11px] font-bold uppercase text-gray-600">Sample</span>}<span className="block text-xs text-gray-500">v{p.currentVersion}{p.participants?.length ? ` · ${p.participants.length} client ${p.participants.length === 1 ? 'action' : 'actions'}` : ''}</span></td>
                      <td className="px-3 py-3 text-gray-700">{countryName(p.brief.countrySlug)}<span className="block text-xs text-gray-500">{citiesLabel(p.brief.countrySlug, p.brief.cities ?? [p.brief.citySlug], p.brief.countryWide)}{marketOfCountry(p.brief.countrySlug) ? ` · ${marketOfCountry(p.brief.countrySlug)!.label}` : ''}</span></td>
                      <td className="px-3 py-3 text-gray-700">{p.creator.company || '—'}<span className="block text-xs text-gray-500">{p.creator.name}{p.creator.email ? ` · ${p.creator.email}` : ''}</span></td>
                      <td className="px-3 py-3 text-gray-700">{p.owner?.name ?? OWNER.name}{p.owner?.fallback ? <span className="block text-xs text-amber-700">no lead for this market</span> : null}</td>
                      <td className="px-3 py-3"><span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUS[p.status]?.cls ?? ''}`}>{STATUS[p.status]?.label ?? p.status}</span></td>
                      <td className="px-3 py-3"><StatusPicker kind="proposal" id={p.shareId} status={p.teamStatus ?? 'new'} by={p.statusBy} at={p.statusAt} label={p.titleLine} caption={false} />{p.creator?.email && <ReplyButton kind="proposal" id={p.shareId} who={p.creator.name || p.creator.email} primary={false} compact />}{overdue({ createdAt: p.createdAt, teamStatus: p.teamStatus }) && <span className="block text-xs font-semibold text-amber-800">Over 1 working day</span>}{p.dealId ? <a href={dealUrl(p.dealId)} target="_blank" rel="noreferrer" className="flex min-h-11 items-center text-xs font-semibold text-emerald-700 hover:underline xl:min-h-0">Deal in Zoho CRM</a> : p.dealError ? <span className="mt-1 block text-xs text-amber-700">Deal not made yet; the site tries again every hour</span> : null}</td>
                      <td className="px-3 py-3 text-xs text-gray-600">{p.creative ? `${p.creative.mode === 'own' ? (p.creative.own?.kind === 'video' ? 'Video' : 'Image') : 'Logo + tagline'} · ${p.creative.by}` : '—'}</td>
                      <td className="px-3 py-3 text-xs text-gray-600">{fmt(p.createdAt)}</td>
                      <td className="px-3 py-3 whitespace-nowrap"><Link href={`/proposals/${p.shareId}`} className="inline-flex min-h-11 min-w-11 items-center justify-center font-semibold text-[#2563eb] hover:underline xl:min-h-0 xl:min-w-0">Open</Link> · <Link href={`/proposals/${p.shareId}/edit`} className="inline-flex min-h-11 min-w-11 items-center justify-center font-semibold text-[#2563eb] hover:underline xl:min-h-0 xl:min-w-0">Edit</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-4 max-w-xl text-xs text-gray-500">Owner = the market lead for the proposal&apos;s country (from the team list); Rif when a market has no lead. The CRM lead follows the same rule once the assignment rule is set up.</p>
        </div>
      </section>
    </div>
  )
}
