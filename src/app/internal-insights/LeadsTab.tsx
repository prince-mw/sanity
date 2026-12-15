'use client'

// Leads & Deals tab: CRM leads and the deals they became, from the marketing team's Zoho Analytics report.
import type { BreakdownRow, Channel, LeadsDashboard } from '@/lib/insights/leads'
import type { LeadSource } from '@/lib/insights/data'
import { Delta, Details, Kpi, TH, THR, fmtDate, nf, pct, usd, LocalTime, RefreshButton } from './ui'
import LeadCards from './LeadCards'
import FollowupSection from './FollowupSection'
import type { FollowupDashboard } from '@/lib/insights/followup'
import ReplyTimesSection from './ReplyTimesSection'
import type { EmailSla } from '@/lib/insights/crmEmails'

const STAGE_STYLE: Record<string, string> = {
  'Closed Won': 'bg-emerald-100 text-emerald-800',
  'Closed Lost': 'bg-gray-100 text-gray-600',
  Stalled: 'bg-amber-100 text-amber-800',
}
const stagePill = (s: string) => <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${STAGE_STYLE[s] || 'bg-sky-100 text-sky-800'}`}>{s}</span>

const CHANNEL_INFO: Record<Exclude<Channel, 'Other'>, { title: string; sub: string }> = {
  Inbound: { title: 'Inbound (marketing)', sub: 'CRM leads with source Website / Webform, Social Media or downloads. Only some are website form fills; the rest are event and list uploads, info@movingwalls.com enquiries and other leads filed under Website.' },
  Outbound: { title: 'Outbound (sales prospecting)', sub: 'Leads from prospecting tools and cold calls' },
}

function ChannelCards({ data, channel }: { data: LeadsDashboard; channel: Exclude<Channel, 'Other'> }) {
  const c = data.current[channel]
  const p = data.previous[channel]
  const open = data.openPipeline[channel]
  return (
    <section className="mb-8" aria-label={CHANNEL_INFO[channel].title}>
      <h2 className="text-lg font-bold text-[#062068]">{CHANNEL_INFO[channel].title}</h2>
      <p className="text-sm text-gray-500 mb-3">{CHANNEL_INFO[channel].sub}</p>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
        <Kpi label="Leads" value={nf(c.leads)} cur={c.leads} prev={p.leads} note={channel === 'Inbound' ? `${nf(c.fromForms)} from website forms${data.infoSheet.status === 'ok' ? ` · ${nf(c.fromInfo)} from info@ emails` : ''} · spam, junk & job applications excluded` : undefined} info="New leads created in the CRM in this period. All the other numbers here are about these leads." />
        <Kpi label="Deals created" value={nf(c.deals)} cur={c.deals} prev={p.deals} info="Deals created from this period's leads (whenever the deal was created), as in the Zoho Lead to Pipeline report." />
        <Kpi label="Lead → deal rate" value={pct(c.convRate)} cur={c.convRate} prev={p.convRate} points info="Share of this period's leads that became a deal (deals ÷ leads)." />
        <Kpi label="Deal value" value={usd(c.dealValue)} cur={c.dealValue} prev={p.dealValue} info="Total amount of the deals from this period's leads: the pipeline these leads created." />
        <Kpi label="Closed won" value={usd(c.wonValue)} cur={c.wonValue} prev={p.wonValue} note={`${nf(c.won)} deal${c.won === 1 ? '' : 's'}`} info="Amount of the deals from this period's leads that are now Closed Won." />
        <Kpi label="Open pipeline now" value={usd(open.value)} cur={0} prev={0} hideDelta note={`${nf(open.deals)} open deals`} info="All deals from these leads that are not yet closed (won or lost), whatever the date. Doesn't change with the date buttons." />
      </div>
    </section>
  )
}

/** Top rows, with the rest added up in one "N more" row */
function BreakdownTable({ rows: all, label, top = 12 }: { rows: BreakdownRow[]; label: string; top?: number }) {
  if (!all.length) return <p className="text-sm text-gray-500">No inbound leads or deals in this period.</p>
  const rest = all.slice(top)
  const rows = rest.length < 2 ? all : [
    ...all.slice(0, top),
    rest.reduce((t, r) => ({ ...t, leads: t.leads + r.leads, deals: t.deals + r.deals, dealValue: t.dealValue + r.dealValue, won: t.won + r.won, wonValue: t.wonValue + r.wonValue }), { name: `${rest.length} more`, leads: 0, deals: 0, dealValue: 0, won: 0, wonValue: 0 }),
  ]
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
          <tr><th scope="col" className={TH}>{label}</th><th scope="col" className={THR}>Leads</th><th scope="col" className={THR}>Deals</th><th scope="col" className={THR}>Lead → deal</th><th scope="col" className={THR}>Deal value</th><th scope="col" className={THR}>Closed won</th></tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {rows.map((r) => (
            <tr key={r.name} className="hover:bg-gray-50">
              <td className="px-3 py-2 font-semibold text-gray-900">{r.name}</td>
              <td className="px-3 py-2 text-right">{nf(r.leads)}</td>
              <td className="px-3 py-2 text-right">{r.deals || '–'}</td>
              <td className="px-3 py-2 text-right">{r.leads && r.deals ? pct(r.deals / r.leads) : '–'}</td>
              <td className="px-3 py-2 text-right font-semibold">{r.dealValue ? usd(r.dealValue) : '–'}</td>
              <td className="px-3 py-2 text-right">{r.wonValue ? `${usd(r.wonValue)} (${r.won})` : '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** The tab has two parts: the team-wide leads and deals view, then the sales follow-up view */
const PartHeader = ({ id, n, title, sub }: { id: string; n: number; title: string; sub: string }) => (
  <header id={id} className="mb-6 scroll-mt-4 rounded-2xl bg-[#062068] px-5 py-4 text-white">
    <p className="text-xs font-semibold uppercase tracking-wider text-sky-200">Part {n} of 2</p>
    <h2 className="text-xl sm:text-2xl font-bold">{title}</h2>
    <p className="mt-1 text-sm text-sky-100">{sub}</p>
  </header>
)

export default function LeadsTab({ data, followup, emails, websiteLeads }: { data: LeadsDashboard; followup: FollowupDashboard | null; emails: EmailSla | null; websiteLeads: LeadSource[] | null }) {
  const { current: c, previous: p } = data
  const other = c.Other
  const monthLabel = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' })

  return (
    <>
      <nav aria-label="Parts of this tab" className="mb-6 flex flex-wrap gap-2 text-sm">
        <a href="#part-leads" className="rounded-full border border-gray-200 bg-white px-3 py-1.5 font-semibold text-[#062068] hover:bg-gray-50">1 · Leads &amp; deals <span className="font-normal text-gray-500">(whole team)</span></a>
        <a href="#part-followup" className="rounded-full border border-gray-200 bg-white px-3 py-1.5 font-semibold text-[#062068] hover:bg-gray-50">2 · Sales follow-up <span className="font-normal text-gray-500">(marketing &amp; sales leads)</span></a>
      </nav>
      <div className="-mt-3 mb-6"><RefreshButton generatedAt={data.generatedAt} /></div>

      <PartHeader id="part-leads" n={1} title="Leads & deals" sub="For the whole team: how many leads marketing and sales brought in, the deals they became, and where they came from." />
      <ChannelCards data={data} channel="Inbound" />
      <ChannelCards data={data} channel="Outbound" />
      {(other.leads > 0 || other.deals > 0) && (
        <p className="-mt-4 mb-8 text-sm text-gray-500">
          Plus <b className="text-gray-700">{nf(other.leads)}</b> leads from other sources (events, referrals, NRF, no source set) <Delta cur={other.leads} prev={p.Other.leads} />
          {other.deals > 0 && <> · {nf(other.deals)} deals worth {usd(other.dealValue)}</>}. These are in neither group, as in the Zoho report.
        </p>
      )}

      {/* Deals by stage */}
      <section className="mb-8">
        <h2 className="text-lg font-bold text-[#062068] mb-1">Where this period&apos;s deals are now</h2>
        <p className="text-sm text-gray-500 mb-3">Deals from this period&apos;s leads, by their current stage.</p>
        {data.stages.length === 0 ? (
          <p className="rounded-2xl border border-gray-200 bg-white p-5 text-sm text-gray-500">No deals created in this period.</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
                <tr><th scope="col" className={TH}>Stage</th><th scope="col" className={THR}>Inbound deals</th><th scope="col" className={THR}>Inbound value</th><th scope="col" className={THR}>Outbound deals</th><th scope="col" className={THR}>Outbound value</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.stages.map((s) => (
                  <tr key={s.stage}>
                    <td className="px-3 py-2">{stagePill(s.stage)}</td>
                    <td className="px-3 py-2 text-right">{s.inbound || '–'}</td>
                    <td className="px-3 py-2 text-right font-semibold">{s.inboundValue ? usd(s.inboundValue) : '–'}</td>
                    <td className="px-3 py-2 text-right">{s.outbound || '–'}</td>
                    <td className="px-3 py-2 text-right font-semibold">{s.outboundValue ? usd(s.outboundValue) : '–'}</td>
                  </tr>
                ))}
                <tr className="bg-gray-50 font-semibold">
                  <td className="px-3 py-2">Total</td>
                  <td className="px-3 py-2 text-right">{nf(c.Inbound.deals)}</td>
                  <td className="px-3 py-2 text-right">{usd(c.Inbound.dealValue)}</td>
                  <td className="px-3 py-2 text-right">{nf(c.Outbound.deals)}</td>
                  <td className="px-3 py-2 text-right">{usd(c.Outbound.dealValue)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Website leads by page, from GA4 (the CRM doesn't have the page) */}
      {websiteLeads && (
        <section className="mb-8">
          <h2 className="text-lg font-bold text-[#062068] mb-1">Website leads by market and city</h2>
          <p className="text-sm text-gray-500 mb-3">Every website form fill in this period, credited to the page it was sent from (the page name on the form, &ldquo;referrername&rdquo;), from Google Analytics. &ldquo;Paid&rdquo; = the visit came from Google Ads. Leads only: deals can&apos;t be split by city page until the page name is saved on the CRM lead.</p>
          <LeadCards sources={websiteLeads} />
        </section>
      )}

      {/* Inbound breakdowns */}
      <section className="grid lg:grid-cols-2 gap-4 mb-8">
        <div>
          <h2 className="text-lg font-bold text-[#062068] mb-1">Inbound by website form and info@ email</h2>
          <p className="text-sm text-gray-500 mb-3">CRM leads that came through a website form, by form, and from info@movingwalls.com emails, with their deals. City pages use their country&apos;s form, so cities are in the cards above.</p>
          <div className="rounded-2xl border border-gray-200 bg-white p-3"><BreakdownTable rows={data.byForm} label="Form" top={Infinity} /></div>
        </div>
        <div>
          <h2 className="text-lg font-bold text-[#062068] mb-1">Inbound by market</h2>
          <p className="text-sm text-gray-500 mb-3">The lead&apos;s operating country in the CRM.</p>
          <div className="rounded-2xl border border-gray-200 bg-white p-3"><BreakdownTable rows={data.byMarket} label="Market" /></div>
        </div>
      </section>

      <h2 className="text-lg font-bold text-[#062068] mb-3">Details</h2>
      <Details title="Deals in this period" summary={`${data.deals.length} deals from this period's leads, largest first`}>
        {data.deals.length === 0 ? (
          <p className="text-sm text-gray-500">No deals in this period.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gray-200 max-h-[70vh]">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500 sticky top-0">
                <tr><th scope="col" className={TH}>Deal</th><th scope="col" className={TH}>Type</th><th scope="col" className={TH}>Stage</th><th scope="col" className={THR}>Amount</th><th scope="col" className={TH}>Lead date</th><th scope="col" className={TH}>Owner</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100 align-top">
                {data.deals.map((d) => (
                  <tr key={d.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2 min-w-[220px]">
                      <span className="font-semibold text-gray-900">{d.name}</span>
                      {d.account && d.account !== d.name && <div className="text-xs text-gray-400">{d.account}</div>}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {d.channel}
                      {(d.form || d.info) && <div className="text-xs text-gray-400">{d.form || 'info@ email'}{d.market ? ` · ${d.market}` : ''}</div>}
                      {d.tagged && <div className="text-xs text-sky-700">Marked &ldquo;(Marketing)&rdquo; by sales</div>}
                    </td>
                    <td className="px-3 py-2">{stagePill(d.stage)}</td>
                    <td className="px-3 py-2 text-right font-semibold whitespace-nowrap">{d.amount ? usd(d.amount) : '–'}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-gray-600">{d.leadDate ? fmtDate(d.leadDate) : '–'}</td>
                    <td className="px-3 py-2 whitespace-nowrap text-gray-600">{d.owner}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Details>
      <Details title="Last 12 months" summary="Leads per month and the deals and deal value from them, inbound vs outbound">
        <div className="overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
              <tr>
                <th scope="col" className={TH}>Month</th>
                <th scope="col" className={THR}>Inbound leads</th><th scope="col" className={THR}>Inbound deals</th><th scope="col" className={THR}>Inbound value</th>
                <th scope="col" className={THR}>Outbound leads</th><th scope="col" className={THR}>Outbound deals</th><th scope="col" className={THR}>Outbound value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {data.months.map((m) => (
                <tr key={m.month}>
                  <td className="px-3 py-2 whitespace-nowrap font-semibold text-gray-900">{monthLabel(m.month)}</td>
                  <td className="px-3 py-2 text-right">{nf(m.inLeads)}</td>
                  <td className="px-3 py-2 text-right">{m.inDeals || '–'}</td>
                  <td className="px-3 py-2 text-right font-semibold">{m.inValue ? usd(m.inValue) : '–'}</td>
                  <td className="px-3 py-2 text-right">{nf(m.outLeads)}</td>
                  <td className="px-3 py-2 text-right">{m.outDeals || '–'}</td>
                  <td className="px-3 py-2 text-right font-semibold">{m.outValue ? usd(m.outValue) : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Details>

      <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-gray-900 mb-2">How the numbers work</h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-gray-600">
          <li><strong>Source:</strong> the Zoho CRM leads and deals synced into the marketing team&apos;s Zoho Analytics workspace, the same data as the &ldquo;06. Lead to Pipeline&rdquo; tab of &ldquo;Marketing Command Center - MW&rdquo;.</li>
          <li><strong>Inbound</strong> = lead source Website / Webform, Social Media, Content Download or Web Download. <strong>Outbound</strong> = Prospecting Tools or Cold Call. Other sources (events, referrals, no source) are shown separately, as in the Zoho report.</li>
          <li><strong>Everything is dated by the lead&apos;s created date</strong>, as in the Zoho &ldquo;06. Lead to Pipeline&rdquo; tab: a period&apos;s deals, deal value and closed won are the deals that came from that period&apos;s leads, whenever the deal was created or closed. So recent periods grow as their leads turn into deals.</li>
          <li><strong>Deals</strong> are all deals converted from a lead, each with its lead&apos;s type; amounts are in US dollars. A deal with no amount still counts as a deal (the Zoho report&apos;s inbound card skips these, so it can show one or two fewer).</li>
          <li><strong>Deals marked &ldquo;(Marketing)&rdquo;</strong>: sales can credit a deal to marketing by putting &ldquo;(Marketing)&rdquo; in its name (or starting it &ldquo;Marketing lead -&rdquo;), for example a second deal with a company that first came in as a marketing lead. These count as inbound even when they weren&apos;t converted from a lead; with no lead they&apos;re dated by the deal&apos;s created date and take the form and market of the company&apos;s earlier marketing deal. So the Zoho &ldquo;06. Lead to Pipeline&rdquo; report can show fewer inbound deals than this tab.</li>
          <li><strong>Inbound leads</strong> include more than website forms: the team also files event and list uploads, info@movingwalls.com enquiries and other leads under &ldquo;Website / Webform&rdquo;. &ldquo;From website forms&rdquo; counts only the leads whose CRM tag names a website form.</li>
          <li><strong>info@ email leads</strong> are the CRM leads listed in the marketing team&apos;s &ldquo;Info Moving walls Lead&rdquo; Google Sheet (one tab per month; each row&apos;s CRM link identifies the lead). Everything else about them (date, market, deals) comes from the CRM. {data.infoSheet.status === 'ok' ? `${data.infoSheet.matched} of the ${data.infoSheet.listed} leads linked in the sheet were found in the CRM data; a lead without a CRM link in the sheet can't be counted.` : data.infoSheet.status === 'error' ? 'The sheet could not be read at the last refresh.' : 'The sheet is not connected.'}</li>
          <li><strong>Leads by city page</strong> come from Google Analytics: each form carries the name of the page it was sent from. The CRM has the form but not the page, so deals and deal value can&apos;t be split by city yet. GA4 and the CRM can differ by a few leads (spam, tests, blocked tracking).</li>
          <li>Zoho Analytics syncs from Zoho CRM on its own schedule; this tab refreshes every 6 hours · last refreshed <LocalTime iso={data.generatedAt} />.</li>
        </ul>
      </section>

      <div className="mt-14">
        <PartHeader id="part-followup" n={2} title="Sales follow-up" sub="For marketing and sales leads: what happened to each website and info@ enquiry after it reached the CRM — reply times, owner, status, deals, and the ones that need attention." />
        {emails && <ReplyTimesSection data={emails} crmLeadUrl={followup?.crmLeadUrl ?? null} />}
        {followup ? <FollowupSection data={followup} /> : <p className="mb-8 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">The Sales follow-up section could not be loaded at the last refresh.</p>}
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="font-semibold text-gray-900 mb-2">How the follow-up numbers work</h2>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-gray-600">
          <li><strong>Enquiries</strong> = website form and info@ email enquiries (not event or list uploads). <strong>Owner updated</strong> = the lead&apos;s owner is someone other than the user that created it (the website-form integration, or the marketer who added an info@ lead). Sales often reply without changing the owner, so this measures CRM upkeep, not follow-up. Zoho Analytics only has each lead&apos;s current owner and status; who replied and when comes from the CRM&apos;s emails (see the reply-time notes below). Many leads keep the status &ldquo;Pre-Qualified&rdquo; even after a reply, so &ldquo;no status update&rdquo; means the CRM wasn&apos;t updated, not that nobody replied.</li>
            <li><strong>Reply times</strong> come from the emails on each lead in the CRM (read-only; only the time, sender and whether we sent or received it, never the content). 23 hours are counted Monday to Friday in India time, so Saturday and Sunday don&apos;t count. Any Moving Walls person&apos;s email counts as the reply, Sales or Marketing. Emails sent up to 3 days before the lead was added count too (info@ enquiries are often answered before they go into the CRM); anything in the first minute is treated as an automatic acknowledgement. When the customer writes back, our next email is due within 23 working hours too. Junk leads are left out.</li>
            <li>Only emails from mailboxes connected to the CRM show up, so a reply sent from a mailbox that isn&apos;t connected (or by phone or WhatsApp) shows as &ldquo;no reply&rdquo;. Once a lead becomes a deal, later emails usually sit on the contact or deal, so a converted lead&apos;s email trail may stop early. Enquiries from 1 May 2026 are checked; new ones appear after the daily Zoho Analytics sync (3 am India time).</li>
            <li>&ldquo;Closed (junk / lost)&rdquo; counts leads marked Junk Lead, Not Qualified or Lost Lead in the CRM, not won deals. &ldquo;Deals&rdquo; counts deals at any stage.</li>
          </ul>
        </section>
      </div>
    </>
  )
}
