import Link from 'next/link'
import { Mail, Phone, AlertTriangle, ExternalLink } from 'lucide-react'
import { StaffHeader, type StaffTab } from './StaffHeader'
import { StatusPicker } from './StatusPicker'
import { SampleButtons } from './SampleButtons'
import { type Submission, TEAM_STATUS, ownerOf, overdue, isTest } from '@/lib/staff/leadsStore'
import { dealUrl } from '@/lib/staff/deals'
import { marketLeads, OWNER, type Person } from '@/lib/staff/people'

// The Mock-ups and Enquiries tabs of the staff dashboard (Rif, 18 Dec 2026):
// every website form submission of that kind, the market lead's own first,
// with the full form details, a status the team sets, and a 1-working-day flag.
// One card per submission so it reads the same on a phone.

type Filters = { owner?: string; status?: string; country?: string; item?: string }
const fmt = (iso: string) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kuala_Lumpur' })
const monthKey = (iso: string) => iso.slice(0, 7)

// Deals made by the website stay New until someone replies, so the reminder still works; the Deal filter shows both.
const inStatus = (s: Submission, k: string) => s.teamStatus === k || (k === 'deal' && !!s.dealId)

export function LeadsBoard({ tab, staff, me, all, sp, counts, samples = null, readError = false }: { tab: Extract<StaffTab, 'mockups' | 'enquiries'>; staff: { name: string }; me: Person | null; all: Submission[]; sp: Filters; counts: Partial<Record<StaffTab, number>>; samples?: number | null; readError?: boolean }) {
  const base = `/staff/${tab}`
  const isMock = tab === 'mockups'
  // a market lead opens on their own; anyone can widen to everyone (?owner=all)
  const owner = sp.owner ?? (me ? me.email : 'all')
  const now = Date.now()
  const match = (s: Submission) =>
    (owner === 'all' || ownerOf(s).email === owner) &&
    (!sp.country || s.country === sp.country) &&
    (!sp.status || (sp.status === 'overdue' ? overdue(s, now) : inStatus(s, sp.status)))
  const rank = (s: Submission) => overdue(s, now) ? 0 : s.teamStatus === 'new' ? 1 : 2
  const rows = all.filter(s => s._id === sp.item || match(s)).sort((a, b) => rank(a) - rank(b) || (rank(a) === 0 ? a.submittedAt.localeCompare(b.submittedAt) : b.submittedAt.localeCompare(a.submittedAt)))
  const link = (q: Filters) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ owner, status: sp.status, country: sp.country, ...q })) if (v && !(k === 'owner' && v === (me ? me.email : 'all') && !q.owner)) u.set(k, v); const s = u.toString(); return `${base}${s ? `?${s}` : ''}` }
  const chip = (on: boolean) => `mw-tap inline-flex min-h-[40px] flex-shrink-0 whitespace-nowrap items-center rounded-full border px-3 text-xs font-semibold ${on ? 'border-[#2563eb] bg-[#2563eb] text-white' : 'border-gray-300 bg-white text-gray-700 hover:border-[#2563eb]'}`
  const mine = all.filter(s => owner === 'all' || ownerOf(s).email === owner)
  const ownerCount = (email: string) => all.filter(s => ownerOf(s).email === email).length
  const countries = Array.from(new Set(mine.map(s => s.country).filter(Boolean) as string[])).sort()
  const statusChips: [string | undefined, string, number][] = [
    [undefined, 'All', mine.length],
    ['overdue', 'Over 1 working day', mine.filter(s => overdue(s, now)).length],
    ...(['new', 'replied', 'deal', 'not-lead'] as const).map(k => [k, TEAM_STATUS[k].label, mine.filter(s => inStatus(s, k)).length] as [string, string, number]),
  ]

  return (
    <div className="bg-white text-gray-900">
      <StaffHeader tab={tab} name={staff.name} counts={counts}
        title={isMock ? 'Mock-ups' : 'Enquiries'}
        intro={isMock ? 'Every ad mock-up made on the website, with who made it and for which site. Reply, then set the status so the reminder stops.' : 'Every enquiry sent through the website form. Reply, then set the status so the reminder stops.'}
        stats={[['All time', mine.length], ['This month', mine.filter(s => monthKey(s.submittedAt) === monthKey(new Date().toISOString())).length], ['New', mine.filter(s => s.teamStatus === 'new').length], ['Over 1 working day', mine.filter(s => overdue(s, now)).length]]} statsFor={owner === 'all' ? 'Everyone' : (marketLeads().find(p => p.email === owner)?.name ?? OWNER.name)} />

      <section className="bg-gray-50 mw-section-sm">
        <div className="mw-container space-y-3">
          {readError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">This site could not read the submissions from Sanity, so the list below is empty for now. The site's Sanity key needs fixing; nothing has been lost.</p>}
          {samples !== null && <SampleButtons count={samples} />}
          <p className="text-sm font-semibold text-gray-700 sm:hidden">Market lead</p>
          <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
            <span className="mr-1 hidden text-sm font-semibold text-gray-700 sm:inline">Market lead</span>
            <Link href={link({ owner: 'all' })} className={chip(owner === 'all')}>Everyone <span className="ml-1.5 opacity-80">{all.length}</span></Link>
            {marketLeads().map(p => <Link key={p.email} href={link({ owner: p.email })} className={chip(owner === p.email)}>{p.name} · {p.title} <span className="ml-1.5 opacity-80">{ownerCount(p.email)}</span></Link>)}
            <Link href={link({ owner: OWNER.email })} className={chip(owner === OWNER.email)}>{OWNER.name} (no lead) <span className="ml-1.5 opacity-80">{ownerCount(OWNER.email)}</span></Link>
          </div>
          <p className="text-sm font-semibold text-gray-700 sm:hidden">Status</p>
          <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
            <span className="mr-1 hidden text-sm font-semibold text-gray-700 sm:inline">Status</span>
            {statusChips.map(([k, l, n]) => <Link key={l} href={link({ status: k })} className={chip((sp.status ?? undefined) === k)}>{l} <span className="ml-1.5 opacity-80">{n}</span></Link>)}
          </div>
          {countries.length > 1 && (<>
            <p className="text-sm font-semibold text-gray-700 sm:hidden">Country</p>
            <div className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
              <span className="mr-1 hidden text-sm font-semibold text-gray-700 sm:inline">Country</span>
              <Link href={link({ country: undefined })} className={chip(!sp.country)}>All</Link>
              {countries.map(c => <Link key={c} href={link({ country: c })} className={chip(sp.country === c)}>{c}</Link>)}
            </div>
          </>)}
        </div>
      </section>

      <section className="bg-white mw-section">
        <div className="mw-container">
          {rows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 p-8 text-center">
              <p className="font-semibold text-gray-900">{all.length === 0 ? `No ${isMock ? 'mock-ups' : 'enquiries'} yet.` : 'Nothing matches these filters.'}</p>
              <p className="mt-1 text-sm text-gray-600">{all.length === 0 ? `They appear here the moment someone ${isMock ? 'makes a mock-up' : 'sends the form'} on the website.` : <Link href={`${base}?owner=all`} className="font-semibold text-[#2563eb] hover:underline">Show everyone&apos;s</Link>}</p>
            </div>
          ) : (
            <ul className="space-y-4">
              {rows.map(s => {
                const o = ownerOf(s), late = overdue(s, now), test = isTest(s), focus = s._id === sp.item
                const subject = encodeURIComponent(isMock ? `Your Moving Walls ad mock-up${s.siteName ? `: ${s.siteName}` : ''}` : 'Your enquiry to Moving Walls')
                return (
                  <li key={s._id} id={s._id} className={`scroll-mt-24 rounded-2xl border bg-white p-5 ${focus ? 'border-[#2563eb] ring-2 ring-[#2563eb]/30' : late ? 'border-amber-300' : 'border-gray-200'}`}>
                    <div className="grid gap-5 md:grid-cols-12">
                      <div className="md:col-span-4">
                        <p className="text-base font-bold text-gray-900">{s.name || 'No name'}{(test || s.sample) && <span className="ml-2 rounded bg-gray-100 px-1.5 py-0.5 align-middle text-[11px] font-bold uppercase text-gray-600">{s.sample ? 'Sample' : 'Test'}</span>}</p>
                        <p className="text-sm text-gray-700">{s.company || '—'}{s.businessType ? ` · ${s.businessType}` : ''}</p>
                        <div className="mt-2 space-y-1 text-sm">
                          {s.email && <a href={`mailto:${s.email}`} className="flex min-h-[40px] items-center gap-2 break-all text-[#2563eb] hover:underline sm:min-h-0"><Mail className="h-4 w-4 flex-shrink-0" aria-hidden="true" />{s.email}</a>}
                          {s.phone && <a href={`tel:${s.phone.replace(/[^+\d]/g, '')}`} className="flex min-h-[40px] items-center gap-2 text-[#2563eb] hover:underline sm:min-h-0"><Phone className="h-4 w-4 flex-shrink-0" aria-hidden="true" />{s.phone}</a>}
                        </div>
                      </div>
                      <div className="md:col-span-5">
                        {isMock ? (
                          <div className="flex gap-4">
                            {s.mockupUrl ? <a href={s.mockupUrl} target="_blank" rel="noreferrer" className="flex-shrink-0"><img src={`${s.mockupUrl}?w=240&h=160&fit=crop`} alt={`Mock-up on ${s.siteName ?? 'the site'}`} width={120} height={80} className="h-20 w-[120px] rounded-lg object-cover ring-1 ring-gray-200" /></a> : null}
                            <div className="min-w-0 text-sm">
                              <p className="font-semibold text-gray-900">{s.siteName || 'Site not recorded'}</p>
                              {s.pageUrl && <a href={s.pageUrl} target="_blank" rel="noreferrer" className="text-[#2563eb] hover:underline">Open the site page</a>}
                              {s.interest && <p className="mt-1 text-gray-600">Interested in: {s.interest}</p>}
                            </div>
                          </div>
                        ) : (
                          <div className="text-sm">
                            {s.interest && <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">{s.interest}</p>}
                            <p className="mt-1 whitespace-pre-line text-gray-800">{s.message || <span className="text-gray-500">No message</span>}</p>
                            {s.pageUrl && <p className="mt-2 text-xs text-gray-500">Sent from <a href={s.pageUrl} target="_blank" rel="noreferrer" className="text-[#2563eb] hover:underline">{s.pageUrl.replace(/^https?:\/\/[^/]+/, '') || '/'}</a></p>}
                          </div>
                        )}
                        {s.utm?.source && <p className="mt-2 text-xs text-gray-500">Came from {s.utm.source}{s.utm.medium ? ` / ${s.utm.medium}` : ''}{s.utm.campaign ? ` · ${s.utm.campaign}` : ''}</p>}
                      </div>
                      <div className="space-y-2 md:col-span-3">
                        <p className="text-sm text-gray-700"><span className="font-semibold">{s.country || 'Country not given'}</span> · {o.name}{o.fallback ? <span className="block text-xs text-amber-700">no market lead for this country</span> : null}</p>
                        <p className={`flex items-center gap-1.5 text-xs ${late ? 'font-semibold text-amber-800' : 'text-gray-500'}`}>{late && <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />}{fmt(s.submittedAt)}{late ? ' · over 1 working day' : ''}</p>
                        <StatusPicker kind="lead" id={s._id} status={s.teamStatus ?? 'new'} by={s.statusBy} at={s.statusAt} label={s.name ?? s.email ?? 'this item'} />
                        {s.email && <a href={`mailto:${s.email}?subject=${subject}`} className={`mw-tap inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold ${s.teamStatus === 'new' ? 'bg-[#2563eb] text-white hover:bg-[#1d4ed8]' : 'border border-gray-300 bg-white text-[#2563eb] hover:border-[#2563eb]'}`}><Mail className="h-4 w-4" aria-hidden="true" />Reply by email</a>}
                        <p className="text-xs text-gray-500">{s.dealId ? <a href={dealUrl(s.dealId)} target="_blank" rel="noreferrer" className="mw-tap inline-flex min-h-[40px] items-center gap-1.5 font-semibold text-emerald-700 hover:underline sm:min-h-0">Deal in Zoho CRM<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /></a> : s.crmId ? (s.dealError ? <span className="text-amber-700">In Zoho CRM. The deal is not made yet; the site tries again every hour.</span> : 'Lead in Zoho CRM') : s.crmError ? <span className="text-amber-700">Not in CRM yet</span> : test ? 'Test: not sent to CRM' : 'Not in CRM'}</p>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
          <p className="mt-6 text-xs text-gray-500">Oldest unanswered first. The market lead comes from the team list by country (Rif when a country has none). Anything still New one working day after it arrived (Mon–Fri, Malaysia time) is flagged here and posted once in Cliq.</p>
        </div>
      </section>
    </div>
  )
}
