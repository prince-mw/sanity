'use client'

// AI visibility tab, step 1: visitors sent by AI assistants (ChatGPT, Gemini, Perplexity, Claude…), from Google Analytics.
import type { AiVisibilityDashboard } from '@/lib/insights/aiVisibility'
import { AI_QUESTIONS } from '@/lib/insights/aiQuestions'
import type { AiTrackerData } from '@/lib/insights/aiTracker'
import AiTrackerSection from './AiTrackerSection'
import { Delta, Kpi, TH, THR, fmtDate, nf, pct } from './ui'

const questionCount = AI_QUESTIONS.reduce((n, g) => n + g.questions.length, 0)
const pendingCount = AI_QUESTIONS.reduce((n, g) => n + g.questions.filter((x) => x.pending).length, 0)

const ratio = (a: number, b: number) => (b ? a / b : 0)
const COLOURS: Record<string, string> = {
  ChatGPT: 'bg-emerald-500', Gemini: 'bg-sky-500', Perplexity: 'bg-teal-400', Claude: 'bg-orange-400',
  'Microsoft Copilot': 'bg-indigo-400', DeepSeek: 'bg-blue-700', Doubao: 'bg-rose-400', Grok: 'bg-gray-700', 'Meta AI': 'bg-violet-400',
}
const colour = (name: string) => COLOURS[name] || 'bg-gray-400'
const monthLabel = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'short', year: '2-digit', timeZone: 'UTC' })

export default function AiVisibilityTab({ data, tracker }: { data: AiVisibilityDashboard; tracker: AiTrackerData | null }) {
  const tracked = tracker?.status === 'ok'
  const c = data.current
  const p = data.previous
  const share = ratio(c.sessions, data.siteSessions.cur)
  const prevShare = ratio(p.sessions, data.siteSessions.prev)
  const engaged = ratio(c.engaged, c.sessions)
  const top = data.assistants[0]
  const maxMonth = Math.max(1, ...data.months.map((m) => m.total))
  const names = [...new Set(data.months.flatMap((m) => Object.keys(m.byAssistant)))].sort((a, b) =>
    data.months.reduce((n, m) => n + (m.byAssistant[b] || 0), 0) - data.months.reduce((n, m) => n + (m.byAssistant[a] || 0), 0))

  return (
    <>
      {tracked && <AiTrackerSection data={tracker} />}
      {tracker?.status === 'error' && <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900">⚠ The AI answers sheet couldn&apos;t be read ({tracker.message}).</p>}

      {tracked && <h2 className="text-2xl font-bold text-gray-900 mb-1">Visitors from AI assistants</h2>}
      <p className="mb-4 text-sm text-gray-500">
        Visits to movingwalls.com from people who clicked a link in an AI assistant&apos;s answer · numbers from <b className="text-gray-700">Google Analytics</b> for the dates picked above
      </p>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8" aria-label="AI assistant headline numbers">
        <Kpi label="Visits from AI assistants" value={nf(c.sessions)} cur={c.sessions} prev={p.sessions} note={`${nf(c.users)} people`}
          info="Website visits that started from a link in ChatGPT, Gemini, Perplexity, Claude, Copilot and other AI assistants." />
        <Kpi label="Share of all visits" value={pct(share, 1)} cur={share} prev={prevShare} points note={`of ${nf(data.siteSessions.cur)} visits`}
          info="AI assistant visits ÷ all website visits (including bots, so the real share is a little higher)." />
        <Kpi label="Engaged visits" value={pct(engaged, 0)} cur={engaged} prev={ratio(p.engaged, p.sessions)} points note={`site average ${pct(data.siteEngagedRate, 0)}`}
          info="Share of AI assistant visits that lasted 10+ seconds, viewed 2+ pages or filled a form, compared with all visits." />
        <Kpi label="Enquiries from AI visits" value={nf(c.leads)} cur={c.leads} prev={p.leads}
          note={c.leads ? `${pct(ratio(c.leads, c.sessions), 1)} of AI visits · ${pct(ratio(c.leads, data.siteLeads), 0)} of all form fills` : undefined}
          info="Website form fills (contact, demo and market forms) in visits that came from an AI assistant." />
      </section>

      {c.sessions === 0 && p.sessions === 0 ? (
        <p className="mb-8 rounded-2xl border border-gray-200 bg-white p-5 text-sm text-gray-500">No visits from AI assistants in this period.</p>
      ) : (
        <>
          <section className="grid lg:grid-cols-5 gap-4 mb-8 items-start">
            <div className="lg:col-span-3 rounded-2xl border border-gray-200 bg-white p-5">
              <h2 className="text-lg font-bold text-[#062068] mb-1">By AI assistant</h2>
              <p className="text-sm text-gray-500 mb-3">
                Which assistants send people to us{top && top.sessions ? <>: <b className="text-gray-700">{top.name}</b> brings {pct(ratio(top.sessions, c.sessions), 0)} of AI visits</> : null}.
              </p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-xs uppercase tracking-wider text-gray-500">
                    <tr><th scope="col" className={TH}>Assistant</th><th scope="col" className={THR}>Visits</th><th scope="col" className={THR}>Engaged</th><th scope="col" className={THR}>Enquiries</th></tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data.assistants.map((a) => (
                      <tr key={a.name}>
                        <td className="px-3 py-2">
                          <span className="font-medium text-gray-900">{a.name}</span>
                          <div className="mt-1 h-1.5 rounded-full bg-gray-100" aria-hidden="true"><div className={`h-1.5 rounded-full ${colour(a.name)}`} style={{ width: `${ratio(a.sessions, c.sessions) * 100}%` }} /></div>
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">{nf(a.sessions)}<div><Delta cur={a.sessions} prev={a.prev.sessions} /></div></td>
                        <td className="px-3 py-2 text-right">{a.sessions ? pct(ratio(a.engaged, a.sessions), 0) : '–'}</td>
                        <td className="px-3 py-2 text-right font-semibold">{a.leads || '–'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="lg:col-span-2 rounded-2xl border border-gray-200 bg-white p-5">
              <h2 className="text-lg font-bold text-[#062068] mb-1">Where the visitors are</h2>
              <p className="text-sm text-gray-500 mb-3">Top countries for AI assistant visits.</p>
              {data.countries.length === 0 ? <p className="text-sm text-gray-500">No visits in this period.</p> : (
                <ul className="divide-y divide-gray-100">
                  {data.countries.map((x) => (
                    <li key={x.country} className="flex items-baseline justify-between gap-3 py-1.5 text-sm">
                      <span className="text-gray-700">{x.country}</span><b className="text-gray-900">{nf(x.sessions)}</b>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          <section className="mb-8">
            <h2 className="text-lg font-bold text-[#062068] mb-1">Pages AI assistants link to</h2>
            <p className="text-sm text-gray-500 mb-3">The first page people opened after clicking a link in an AI answer. These are the pages AI assistants cite for us.</p>
            {data.pages.length === 0 ? <p className="rounded-2xl border border-gray-200 bg-white p-5 text-sm text-gray-500">No visits in this period.</p> : (
              <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
                    <tr><th scope="col" className={TH}>Page</th><th scope="col" className={TH}>From</th><th scope="col" className={THR}>Visits</th><th scope="col" className={THR}>Engaged</th><th scope="col" className={THR}>Enquiries</th></tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {data.pages.map((x) => (
                      <tr key={x.page} className="hover:bg-gray-50">
                        <td className="px-3 py-2.5 max-w-[420px] break-words">
                          {x.label.startsWith('/') ? <a href={x.label} target="_blank" rel="noreferrer" className="font-medium text-[#0b3bb5] hover:underline">{x.label}</a> : <span className="font-medium text-gray-900">{x.label}</span>}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-gray-500">{x.assistants.join(', ')}</td>
                        <td className="px-3 py-2.5 text-right">{nf(x.sessions)}</td>
                        <td className="px-3 py-2.5 text-right">{pct(ratio(x.engaged, x.sessions), 0)}</td>
                        <td className="px-3 py-2.5 text-right font-semibold">{x.leads || '–'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {data.leads.length > 0 && (
            <section className="mb-8 rounded-2xl border border-gray-200 bg-white p-5">
              <h2 className="text-lg font-bold text-[#062068] mb-1">Enquiries from AI visits</h2>
              <p className="text-sm text-gray-500 mb-3">Each form fill in a visit that came from an AI assistant, newest first.</p>
              <ul className="divide-y divide-gray-100">
                {data.leads.map((l, i) => (
                  <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-2 text-sm">
                    <span><b className="text-gray-900">{l.form}</b>{l.count > 1 ? ` ×${l.count}` : ''} <span className="text-gray-500">via {l.assistant} · landed on {l.page}</span></span>
                    <span className="text-xs text-gray-400 whitespace-nowrap">{fmtDate(l.date)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {data.months.length > 0 && (
        <section className="mb-8 rounded-2xl border border-gray-200 bg-white p-5">
          <h2 className="text-lg font-bold text-[#062068] mb-1">Month by month</h2>
          <p className="text-sm text-gray-500 mb-3">AI assistant visits over the last 12 months (whatever dates are picked above). The current month is still in progress.</p>
          <div className="flex items-end gap-1.5 sm:gap-2 h-44" role="img" aria-label="Monthly AI assistant visits">
            {data.months.map((m) => (
              <div key={m.month} className="flex-1 min-w-0 flex flex-col items-center justify-end h-full">
                <span className="text-[11px] font-semibold text-gray-700 mb-1">{nf(m.total)}</span>
                <div className="w-full flex flex-col-reverse rounded-t overflow-hidden" style={{ height: `${(m.total / maxMonth) * 100}%` }} title={names.filter((n) => m.byAssistant[n]).map((n) => `${n}: ${m.byAssistant[n]}`).join(', ')}>
                  {names.map((n) => (m.byAssistant[n] ? <div key={n} className={colour(n)} style={{ height: `${(m.byAssistant[n] / m.total) * 100}%` }} /> : null))}
                </div>
                <span className="mt-1 text-[10px] sm:text-[11px] text-gray-500 whitespace-nowrap">{monthLabel(m.month)}</span>
              </div>
            ))}
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
            {names.map((n) => <li key={n} className="flex items-center gap-1.5"><span className={`h-2.5 w-2.5 rounded-sm ${colour(n)}`} aria-hidden="true" />{n}</li>)}
          </ul>
        </section>
      )}

      {!tracked && <section className="mb-8 rounded-2xl border border-gray-200 bg-white p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
          <h2 className="text-lg font-bold text-[#062068]">Questions we&apos;ll track</h2>
          <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">Tracking not started yet</span>
        </div>
        <p className="text-sm text-gray-500 mb-4">
          The {nf(questionCount)} questions our buyers might ask an AI assistant. Next we&apos;ll ask ChatGPT, Gemini and others these questions every week and show here whether Moving Walls is mentioned, how we&apos;re described, which competitors are named and which sites are cited.
          {pendingCount > 0 && <> {pendingCount} questions are waiting for the 3 competitor names to track.</>}
        </p>
        <div className="grid md:grid-cols-2 gap-3">
          {AI_QUESTIONS.map((g) => (
            <details key={g.group} className="group rounded-xl border border-gray-200 bg-gray-50 open:bg-white">
              <summary className="flex cursor-pointer list-none items-baseline justify-between gap-3 px-4 py-3">
                <span>
                  <span className="font-semibold text-gray-900">{g.group}</span>
                  {g.who && <span className="block text-xs text-gray-500">{g.who}</span>}
                </span>
                <span className="whitespace-nowrap text-xs font-semibold text-gray-500">{g.questions.length} <span aria-hidden="true" className="inline-block transition-transform group-open:rotate-90">›</span></span>
              </summary>
              <ol className="list-decimal space-y-1.5 px-4 pb-4 pl-9 text-sm text-gray-700">
                {g.questions.map((x) => (
                  <li key={x.q}>
                    {x.q}
                    {x.pending && <span className="ml-1.5 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">{x.pending}</span>}
                  </li>
                ))}
              </ol>
            </details>
          ))}
        </div>
      </section>}

      <section className="rounded-2xl border border-gray-200 bg-white p-5">
        <h2 className="font-semibold text-gray-900 mb-2">How the numbers work</h2>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-gray-600">
          {tracked && <li><strong>What AI assistants say</strong> comes from a weekly check: every Monday a Google script asks Gemini each question in the private &ldquo;AI Visibility Tracker&rdquo; sheet (edit the questions there) and records whether Moving Walls is mentioned, how we&apos;re described and which competitors are named. Buyer-question numbers leave out the questions about Moving Walls itself. API answers are close to, but not the same as, what people see in the Gemini app, so watch the trend more than any single answer.</li>}
          <li><strong>AI assistant visits</strong> are visits whose source is an AI assistant&apos;s website (chatgpt.com, gemini.google.com, perplexity.ai, claude.ai, copilot, deepseek and others), however Google Analytics grouped them.</li>
          <li><strong>Only clicks are counted.</strong> Most people read an AI answer without clicking, so these numbers show the visible part of our AI presence, not how often we&apos;re mentioned. Some apps don&apos;t pass their name on, so those visits show as direct.</li>
          <li><strong>&ldquo;Opened directly&rdquo;</strong> means the AI answer linked straight to our Zoho contact or demo form rather than to a page on our site.</li>
          <li><strong>Enquiries</strong> are website form fills counted by Google Analytics, so they include occasional spam or job enquiries.</li>
          <li>Refreshes every 6 hours · last refreshed {new Date(data.generatedAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}.</li>
        </ul>
      </section>
    </>
  )
}
