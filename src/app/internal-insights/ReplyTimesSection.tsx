'use client'

// Leads & Deals tab, Sales follow-up: reply times from the CRM emails of each marketing enquiry (23-hour rule).
// While enquiries are still unread (or the emails were last read a while ago) the browser asks the server to read
// more in rounds of ~20 s, then reloads the figures.
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { EmailLead, EmailSla, SlaRow } from '@/lib/insights/crmEmails'
import { SLA_ORDER, type SlaStatus } from '@/lib/insights/followupShared'
import { Details, Kpi, LocalTime, TH, THR, nf, pct } from './ui'

const STATUS_STYLE: Record<SlaStatus, string> = {
  'Replied within 23h': 'bg-emerald-50 text-emerald-800',
  'Replied late': 'bg-amber-50 text-amber-800',
  'No reply after 23h': 'bg-red-50 text-red-800',
  'Waiting, under 23h': 'bg-sky-50 text-sky-800',
  'Junk (not counted)': 'bg-gray-100 text-gray-600',
  'Not checked yet': 'bg-gray-100 text-gray-500',
}

const ratio = (a: number, b: number) => (b ? a / b : 0)
/** Share replied within 23h, of the enquiries whose 23 hours are up (still-waiting ones left out) */
const metShare = (t: { met: number; late: number; missed: number }) => ratio(t.met, t.met + t.late + t.missed)
const hrs = (h: number | null) => (h === null ? '–' : h < 1 ? 'under 1 h' : h < 72 ? `${Math.round(h)} h` : `${Math.round(h / 24)} days`)
const monthLabel = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' })
const iso = (ms: number) => new Date(ms).toISOString()
const STALE_MS = 30 * 60 * 1000

function SyncStatus({ data }: { data: EmailSla }) {
  const router = useRouter()
  const [state, setState] = useState<{ busy: boolean; checked: number; pending: number; error: string | null }>({ busy: false, checked: data.checked, pending: data.total - data.checked, error: null })
  const started = useRef(false)

  const run = async () => {
    setState((s) => ({ ...s, busy: true, error: null }))
    let any = false
    for (let round = 0; round < 60; round++) {
      try {
        const res = await fetch('/api/internal-insights/crm-emails', { method: 'POST' })
        const json = await res.json()
        if (!json.ok) throw new Error(json.error || `Error ${res.status}`)
        if (json.checked) any = true
        setState({ busy: true, checked: json.total - json.pending, pending: json.pending, error: null })
        if (!json.pending || !json.checked) break
      } catch (e) {
        setState((s) => ({ ...s, busy: false, error: e instanceof Error ? e.message : String(e) }))
        return
      }
    }
    setState((s) => ({ ...s, busy: false }))
    if (any) router.refresh()
  }

  useEffect(() => {
    if (started.current) return
    started.current = true
    const old = !data.storeAt || Date.now() - Date.parse(data.storeAt) > STALE_MS
    if (data.checked < data.total || old) void run()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <p className="mb-4 text-xs text-gray-500" aria-live="polite">
      Emails read for {nf(state.checked)} of {nf(data.total)} enquiries since 1 May 2026
      {data.storeAt && <> · last checked <LocalTime iso={data.storeAt} /></>}
      {state.busy && <> · <span className="font-semibold text-[#062068]">checking the CRM for new emails…{state.pending ? ` ${nf(state.pending)} enquiries to go` : ''}</span></>}
      {state.error && <> · <span className="text-red-700">could not check the CRM ({state.error})</span></>}
      {!state.busy && <> · <button type="button" onClick={() => void run()} className="font-semibold text-[#062068] hover:underline">check now</button></>}
    </p>
  )
}

function LeadName({ l, crmLeadUrl }: { l: EmailLead; crmLeadUrl: string | null }) {
  const label = l.name || l.company || 'Lead'
  return (
    <>
      {crmLeadUrl ? <a href={`${crmLeadUrl}${l.id}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#062068] hover:underline">{label}</a> : <span className="font-semibold text-gray-900">{label}</span>}
      <div className="text-xs text-gray-400">{[l.company !== l.name ? l.company : '', l.source, l.market].filter(Boolean).join(' · ')}</div>
    </>
  )
}

function SlaTable({ rows, first }: { rows: SlaRow[]; first: string }) {
  if (!rows.length) return <p className="text-sm text-gray-500">Nothing to show for this period.</p>
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 max-h-[420px]">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500 sticky top-0">
          <tr><th scope="col" className={TH}>{first}</th><th scope="col" className={THR}>Enquiries</th><th scope="col" className={THR}>Within 23h</th><th scope="col" className={THR}>Late</th><th scope="col" className={THR}>No reply</th><th scope="col" className={THR}>Median first reply</th><th scope="col" className={THR} title="Times a customer wrote back and our next email took more than 23 working hours">Late follow-ups</th></tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {rows.map((r) => (
            <tr key={r.name} className="hover:bg-gray-50">
              <td className="px-3 py-2 font-semibold text-gray-900 whitespace-nowrap">{r.name}</td>
              <td className="px-3 py-2 text-right">{nf(r.measured)}</td>
              <td className="px-3 py-2 text-right">{r.met ? `${pct(metShare(r), 0)} (${r.met})` : '–'}</td>
              <td className={`px-3 py-2 text-right ${r.late ? 'text-amber-800' : ''}`}>{r.late || '–'}</td>
              <td className={`px-3 py-2 text-right ${r.missed ? 'text-red-700' : ''}`}>{r.missed || '–'}</td>
              <td className="px-3 py-2 text-right">{hrs(r.medianHours)}</td>
              <td className="px-3 py-2 text-right">{r.lateFollowups || '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function ReplyTimesSection({ data, crmLeadUrl }: { data: EmailSla; crmLeadUrl: string | null }) {
  const { current: c, previous: p } = data
  const [filter, setFilter] = useState<SlaStatus | 'all'>('all')
  const counts = Object.fromEntries(SLA_ORDER.map((s) => [s, data.leads.filter((l) => l.status === s).length])) as Record<SlaStatus, number>
  const rows = filter === 'all' ? data.leads : data.leads.filter((l) => l.status === filter)
  const replied = c.met + c.late

  return (
    <section className="mb-10" aria-labelledby="reply-times">
      <h3 id="reply-times" className="text-lg font-bold text-[#062068] mb-1">Reply times: the 23-hour rule</h3>
      <p className="text-sm text-gray-500 mb-1">
        How fast we first replied to each website and info@ enquiry in this period, from the emails on the lead in the CRM. 23 hours are counted Monday to Friday (India time); a reply from anyone at Moving Walls counts. Junk leads are left out.
      </p>
      <SyncStatus data={data} />

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4 mb-6">
        <Kpi label="Replied within 23h" value={pct(metShare(c), 0)} cur={metShare(c)} prev={metShare(p)} points note={`${nf(c.met)} of ${nf(c.met + c.late + c.missed)} enquiries${c.waiting ? `, ${nf(c.waiting)} still within 23h` : ''}`} info="Enquiries whose first email from Moving Walls came within 23 working hours of the lead being created (weekends don't count). Enquiries whose 23 hours aren't up yet are left out until they are." />
        <Kpi label="Median first reply" value={hrs(c.medianHours)} cur={c.medianHours ?? 0} prev={p.medianHours ?? 0} lowerIsBetter note={`working hours, ${nf(replied)} replied`} info="Half of the enquiries we replied to got their first reply faster than this (working hours, weekends skipped)." />
        <Kpi label="Replied late" value={nf(c.late)} cur={c.late} prev={p.late} lowerIsBetter note="after 23 hours" info="We replied, but more than 23 working hours after the enquiry came in." />
        <Kpi label="No reply found" value={nf(c.missed)} cur={c.missed} prev={p.missed} lowerIsBetter note="after 23 hours" info="No email from Moving Walls on the lead in the CRM after 23 working hours. A reply from a mailbox not connected to the CRM, or by phone/WhatsApp, also shows here." />
        <Kpi label="Customer wrote back" value={nf(c.customerReplied)} cur={c.customerReplied} prev={p.customerReplied} note={`${nf(c.lateFollowups)} of our answers late`} info="Enquiries where the customer emailed us after the first contact. Late = our next email came more than 23 working hours after theirs." />
        <Kpi label="Need attention now" value={nf(data.attention.length)} cur={0} prev={0} hideDelta note="see the list below" info="Open enquiries from the last 60 days with no reply after 23 working hours, or where the customer's last email has waited more than 23 working hours. Whatever the date buttons say." />
      </div>

      <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-5">
        <h3 className="text-lg font-bold text-[#062068] mb-1">Waiting on us now</h3>
        <p className="text-sm text-gray-500 mb-3">Open enquiries (not a deal, not closed) from the last 60 days: no reply after 23 working hours, or the customer wrote back and has waited more than 23 working hours.</p>
        {data.attention.length === 0 ? <p className="text-sm text-gray-500">Nothing is waiting on us.</p> : (
          <div className="overflow-x-auto rounded-xl border border-gray-200 max-h-[60vh]">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500 sticky top-0">
                <tr><th scope="col" className={TH}>Lead</th><th scope="col" className={TH}>Why</th><th scope="col" className={TH}>Owner</th><th scope="col" className={TH}>Came in</th><th scope="col" className={THR}>Waiting</th><th scope="col" className={TH}>Last email</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100 align-top">
                {data.attention.map((l) => (
                  <tr key={l.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2 min-w-[200px]"><LeadName l={l} crmLeadUrl={crmLeadUrl} /></td>
                    <td className="px-3 py-2"><span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${l.attention === 'No reply after 23 hours' ? 'bg-red-50 text-red-800' : 'bg-amber-50 text-amber-800'}`}>{l.attention}</span></td>
                    <td className="px-3 py-2 whitespace-nowrap text-gray-700">{l.owner}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-gray-600"><LocalTime iso={iso(l.createdAt)} /></td>
                    <td className="px-3 py-2 text-right font-semibold whitespace-nowrap">{hrs(l.attention === 'No reply after 23 hours' ? l.hours : l.waitingOnUs)}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-gray-600">{l.lastEmailAt ? <>{l.lastFromUs ? 'from us' : 'from customer'} · <LocalTime iso={iso(l.lastEmailAt)} /></> : 'none'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-5">
        <h3 className="text-lg font-bold text-[#062068] mb-1">Every enquiry in this period</h3>
        <p className="text-sm text-gray-500 mb-3">First reply, who sent it, the email trail and where the enquiry ended up. Times are in your time zone.</p>
        <div className="flex flex-wrap gap-2 mb-3" role="group" aria-label="Filter by reply result">
          <button type="button" onClick={() => setFilter('all')} aria-pressed={filter === 'all'} className={`rounded-full px-3 py-1 text-xs font-semibold border ${filter === 'all' ? 'bg-[#062068] text-white border-[#062068]' : 'bg-white text-gray-700 border-gray-300'}`}>All · {nf(data.leads.length)}</button>
          {SLA_ORDER.filter((s) => counts[s]).map((s) => (
            <button key={s} type="button" onClick={() => setFilter(s)} aria-pressed={filter === s} className={`rounded-full px-3 py-1 text-xs font-semibold border ${filter === s ? 'bg-[#062068] text-white border-[#062068]' : 'bg-white text-gray-700 border-gray-300'}`}>{s} · {nf(counts[s])}</button>
          ))}
        </div>
        {rows.length === 0 ? <p className="text-sm text-gray-500">No enquiries in this period.</p> : (
          <div className="overflow-x-auto rounded-xl border border-gray-200 max-h-[70vh]">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500 sticky top-0">
                <tr><th scope="col" className={TH}>Lead</th><th scope="col" className={TH}>Came in</th><th scope="col" className={TH}>Reply</th><th scope="col" className={THR}>Took</th><th scope="col" className={TH}>Replied by</th><th scope="col" className={THR} title="Emails we sent / emails the customer sent">Emails out / in</th><th scope="col" className={TH}>Last email</th><th scope="col" className={TH}>Where it ended up</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100 align-top">
                {rows.map((l) => (
                  <tr key={l.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2 min-w-[200px]"><LeadName l={l} crmLeadUrl={crmLeadUrl} /><div className="text-xs text-gray-400">Owner: {l.owner}</div></td>
                    <td className="px-3 py-2 whitespace-nowrap text-gray-600"><LocalTime iso={iso(l.createdAt)} /></td>
                    <td className="px-3 py-2"><span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[l.status]}`}>{l.status}</span>{l.lateFollowups > 0 && <div className="mt-1 text-xs text-amber-800">{l.lateFollowups} late follow-up{l.lateFollowups > 1 ? 's' : ''}</div>}</td>
                    <td className="px-3 py-2 text-right whitespace-nowrap">{l.firstReplyAt ? hrs(l.hours) : '–'}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-gray-700">{l.repliedBy || '–'}</td>
                    <td className="px-3 py-2 text-right whitespace-nowrap">{l.sent || l.received ? `${l.sent} / ${l.received}` : '–'}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-gray-600">{l.lastEmailAt ? <>{l.lastFromUs ? 'us' : 'customer'} · <LocalTime iso={iso(l.lastEmailAt)} /></> : '–'}</td>
                    <td className="px-3 py-2 text-gray-700 min-w-[160px]">{l.outcome}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Details title="Reply times by who replied first" summary="This period: enquiries each person answered first, and how fast">
        <SlaTable rows={data.byReplier} first="Replied first" />
      </Details>
      <Details title="Reply times by lead owner" summary="This period: by the lead's current owner in the CRM (including unanswered enquiries)">
        <SlaTable rows={data.byOwner} first="Owner" />
      </Details>
      <Details title="Reply times by market" summary="This period: by the lead's market">
        <SlaTable rows={data.byMarket} first="Market" />
      </Details>
      <Details title="Reply times month by month" summary="Since May 2026: within 23 hours, late, no reply, median">
        <SlaTable rows={data.months.map((m) => ({ ...m, name: monthLabel(m.month) }))} first="Month" />
      </Details>
    </section>
  )
}
