'use client'

// Leads & Deals tab, "Sales follow-up" section: what happened to each marketing enquiry after it reached the CRM.
import { useState } from 'react'
import type { FollowupDashboard } from '@/lib/insights/followup'
import { REASON_ORDER, type AttentionReason } from '@/lib/insights/followupShared'
import { Delta, Details, Kpi, TH, THR, fmtDate, nf, pct, usd } from './ui'

const REASON_STYLE: Record<AttentionReason, string> = {
  'No status update after 7 days': 'bg-amber-50 text-amber-800',
  'Qualified or contacted, no deal after 30 days': 'bg-sky-50 text-sky-800',
  'Owner not updated in CRM': 'bg-gray-100 text-gray-700',
}

const ratio = (a: number, b: number) => (b ? a / b : 0)
const monthLabel = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' })

export default function FollowupSection({ data }: { data: FollowupDashboard }) {
  const { current: c, previous: p } = data
  const [reason, setReason] = useState<AttentionReason | 'all'>('all')
  const rows = reason === 'all' ? data.attention : data.attention.filter((a) => a.reason === reason)

  return (
    <section className="mb-10" aria-labelledby="followup">
      <h3 id="followup" className="text-lg font-bold text-[#062068] mb-1">What happened to marketing enquiries</h3>
      <p className="text-sm text-gray-500 mb-4">
        Website form and info@ email enquiries in this period (event and list uploads left out): who owns them in the CRM, their CRM status and whether they became a deal.
        Reply times (the 23-hour SLA) and handover times come next, once the CRM emails can be read.
      </p>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4 mb-6">
        <Kpi label="Enquiries" value={nf(c.enquiries)} cur={c.enquiries} prev={p.enquiries} info="Leads from a website form or an info@movingwalls.com email created in the CRM in this period." />
        <Kpi label="Owner updated in CRM" value={pct(ratio(c.handedOver, c.enquiries), 0)} cur={ratio(c.handedOver, c.enquiries)} prev={ratio(p.handedOver, p.enquiries)} points note={`${nf(c.enquiries - c.handedOver)} still owned by whoever created them`}
          info={`Website-form leads are created in the CRM by ${data.formUser} (the form integration) and info@ leads by the marketer who adds them. Sales often reply without changing the owner, so a lead still owned by that user may already have had a reply; it means the CRM owner wasn't updated.`} />
        <Kpi label="Status updated" value={pct(ratio(c.updated, c.enquiries), 0)} cur={ratio(c.updated, c.enquiries)} prev={ratio(p.updated, p.enquiries)} points note={`${nf(c.enquiries - c.updated)} still "Pre-Qualified" or "New Lead"`}
          info='Enquiries whose CRM Lead Status moved on from "Pre-Qualified" / "New Lead" (contacted, qualified, closed) or that became a deal. A status left unchanged may still have had a reply; it means the CRM was not updated.' />
        <Kpi label="Became a deal" value={nf(c.deals)} cur={c.deals} prev={p.deals} note={`${pct(ratio(c.deals, c.enquiries), 0)} of enquiries`} info="Enquiries converted into a CRM deal (whenever the deal was created)." />
        <Kpi label="Deal value" value={usd(c.dealValue)} cur={c.dealValue} prev={p.dealValue} info="Total amount of the deals these enquiries became." />
        <Kpi label="Need attention now" value={nf(data.attention.length)} cur={0} prev={0} hideDelta note="see the list below" info="Open enquiries that match one of the attention rules today, whatever the date buttons say." />
      </div>

      <div className="grid lg:grid-cols-5 gap-4 mb-6 items-start">
        <div className="lg:col-span-2 rounded-2xl border border-gray-200 bg-white p-5">
          <h3 className="text-lg font-bold text-[#062068] mb-1">Where enquiries are now</h3>
          <p className="text-sm text-gray-500 mb-3">This period&apos;s enquiries by their CRM status today, vs the previous period.</p>
          <ul className="space-y-2.5">
            {data.groups.map((g) => (
              <li key={g.group} className="text-sm">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-gray-700">{g.group}</span>
                  <span className="whitespace-nowrap"><b className="text-gray-900">{nf(g.current)}</b> <Delta cur={g.current} prev={g.previous} /></span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-gray-100" aria-hidden="true"><div className={`h-2 rounded-full ${g.group === 'Became a deal' ? 'bg-emerald-500' : g.group === 'No status update' ? 'bg-amber-400' : 'bg-[#062068]'}`} style={{ width: `${ratio(g.current, c.enquiries) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-3 rounded-2xl border border-gray-200 bg-white p-5">
          <h3 className="text-lg font-bold text-[#062068] mb-1">By owner</h3>
          <p className="text-sm text-gray-500 mb-3">This period&apos;s enquiries by their current owner in the CRM.</p>
          {data.owners.length === 0 ? <p className="text-sm text-gray-500">No enquiries in this period.</p> : (
            <div className="overflow-x-auto max-h-[420px]">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500 sticky top-0">
                  <tr><th scope="col" className={TH}>Owner</th><th scope="col" className={THR}>Enquiries</th><th scope="col" className={THR}>No status update</th><th scope="col" className={THR}>Contacted / qualified</th><th scope="col" className={THR}>Deals</th><th scope="col" className={THR}>Deal value</th><th scope="col" className={THR} title="Leads marked Junk, Not Qualified or Lost in the CRM (not won deals)">Closed (junk / lost)</th></tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.owners.map((o) => (
                    <tr key={o.owner} className="hover:bg-gray-50">
                      <td className="px-3 py-2 font-semibold text-gray-900 whitespace-nowrap">{o.owner}{o.owner === data.formUser && <span className="ml-1.5 text-xs font-normal text-gray-500">(form integration: owner not updated)</span>}</td>
                      <td className="px-3 py-2 text-right">{nf(o.enquiries)}</td>
                      <td className={`px-3 py-2 text-right ${o.noUpdate ? 'text-amber-800' : ''}`}>{o.noUpdate || '–'}</td>
                      <td className="px-3 py-2 text-right">{o.contacted + o.qualified || '–'}</td>
                      <td className="px-3 py-2 text-right">{o.deals || '–'}</td>
                      <td className="px-3 py-2 text-right font-semibold">{o.dealValue ? usd(o.dealValue) : '–'}</td>
                      <td className="px-3 py-2 text-right text-gray-500">{o.closed || '–'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-5">
        <h3 className="text-lg font-bold text-[#062068] mb-1">Needs attention now</h3>
        <p className="text-sm text-gray-500 mb-3">
          Open enquiries (not a deal, not closed) that match a rule today. Draft rules, to be confirmed: still &ldquo;Pre-Qualified&rdquo; / &ldquo;New Lead&rdquo; after 7 days; contacted or qualified but no deal after 30 days; owner still the user that created the lead after 1 day. Enquiries older than 60 days (180 for contacted/qualified) are left out. These show what the CRM records; whether Sales actually replied on time needs the CRM emails (next phase).
        </p>
        <div className="flex flex-wrap gap-2 mb-3" role="group" aria-label="Filter by reason">
          <button type="button" onClick={() => setReason('all')} aria-pressed={reason === 'all'} className={`rounded-full px-3 py-1 text-xs font-semibold border ${reason === 'all' ? 'bg-[#062068] text-white border-[#062068]' : 'bg-white text-gray-700 border-gray-300'}`}>All · {nf(data.attention.length)}</button>
          {REASON_ORDER.map((r) => (
            <button key={r} type="button" onClick={() => setReason(r)} aria-pressed={reason === r} className={`rounded-full px-3 py-1 text-xs font-semibold border ${reason === r ? 'bg-[#062068] text-white border-[#062068]' : 'bg-white text-gray-700 border-gray-300'}`}>{r} · {nf(data.attentionCounts[r])}</button>
          ))}
        </div>
        {rows.length === 0 ? <p className="text-sm text-gray-500">Nothing needs attention under these rules.</p> : (
          <div className="overflow-x-auto rounded-xl border border-gray-200 max-h-[60vh]">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500 sticky top-0">
                <tr><th scope="col" className={TH}>Lead</th><th scope="col" className={TH}>Why</th><th scope="col" className={TH}>Owner</th><th scope="col" className={TH}>Status</th><th scope="col" className={TH}>Came in</th><th scope="col" className={THR}>Days</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100 align-top">
                {rows.map((a) => (
                  <tr key={a.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2 min-w-[200px]">
                      {data.crmLeadUrl ? <a href={`${data.crmLeadUrl}${a.id}`} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#062068] hover:underline">{a.name || a.company || 'Lead'}</a> : <span className="font-semibold text-gray-900">{a.name || a.company || 'Lead'}</span>}
                      <div className="text-xs text-gray-400">{[a.company !== a.name ? a.company : '', a.source, a.market].filter(Boolean).join(' · ')}</div>
                    </td>
                    <td className="px-3 py-2"><span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${REASON_STYLE[a.reason]}`}>{a.reason}</span></td>
                    <td className="px-3 py-2 whitespace-nowrap text-gray-700">{a.owner}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-gray-600">{a.status}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-gray-600">{fmtDate(a.date)}</td>
                    <td className="px-3 py-2 text-right font-semibold">{a.ageDays}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Details title="Enquiries month by month" summary="Last 12 months: enquiries, owner updated, status updated, deals">
        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
              <tr><th scope="col" className={TH}>Month</th><th scope="col" className={THR}>Enquiries</th><th scope="col" className={THR}>Owner updated</th><th scope="col" className={THR}>Status updated</th><th scope="col" className={THR}>Deals</th><th scope="col" className={THR}>Deal value</th></tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.months.map((m) => (
                <tr key={m.month}>
                  <td className="px-3 py-2 whitespace-nowrap font-semibold text-gray-900">{monthLabel(m.month)}</td>
                  <td className="px-3 py-2 text-right">{nf(m.enquiries)}</td>
                  <td className="px-3 py-2 text-right">{m.enquiries ? `${pct(ratio(m.handedOver, m.enquiries), 0)} (${m.handedOver})` : '–'}</td>
                  <td className="px-3 py-2 text-right">{m.enquiries ? `${pct(ratio(m.updated, m.enquiries), 0)} (${m.updated})` : '–'}</td>
                  <td className="px-3 py-2 text-right">{m.deals || '–'}</td>
                  <td className="px-3 py-2 text-right font-semibold">{m.dealValue ? usd(m.dealValue) : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Details>

      <Details title="Outbound leads by owner" summary={`${nf(data.outboundTotal.leads)} prospecting and cold-call leads in this period, by owner and CRM status`}>
        {data.outboundOwners.length === 0 ? <p className="text-sm text-gray-500">No outbound leads in this period.</p> : (
          <div className="overflow-x-auto rounded-xl border border-gray-200">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
                <tr><th scope="col" className={TH}>Owner</th><th scope="col" className={THR}>Leads</th><th scope="col" className={THR}>Contacted</th><th scope="col" className={THR}>Qualified</th><th scope="col" className={THR}>Became a deal</th><th scope="col" className={THR} title="Leads marked Junk, Not Qualified or Lost in the CRM (not won deals)">Closed (junk / lost)</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {[...data.outboundOwners, data.outboundTotal].map((o) => (
                  <tr key={o.owner} className={o === data.outboundTotal ? 'bg-gray-50 font-semibold' : 'hover:bg-gray-50'}>
                    <td className="px-3 py-2 whitespace-nowrap text-gray-900">{o.owner}</td>
                    <td className="px-3 py-2 text-right">{nf(o.leads)}</td>
                    <td className="px-3 py-2 text-right">{o.contacted ? nf(o.contacted) : '–'}</td>
                    <td className="px-3 py-2 text-right">{o.qualified ? nf(o.qualified) : '–'}</td>
                    <td className="px-3 py-2 text-right">{o.deals ? nf(o.deals) : '–'}</td>
                    <td className="px-3 py-2 text-right text-gray-500">{o.closed ? nf(o.closed) : '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-2 text-xs text-gray-500">For outbound, the follow-up clock starts when a prospect replies; replies need the CRM emails, so that part comes next.</p>
      </Details>
    </section>
  )
}
