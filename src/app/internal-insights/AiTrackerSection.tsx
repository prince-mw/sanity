'use client'

// AI Visibility tab: what AI assistants (Gemini so far) answer to our buyers' questions, from the weekly tracker sheet.
import type { AiTrackerData, TrackerAnswer } from '@/lib/insights/aiTracker'
import { BRAND_GROUP, COMPETITORS, POSITIONING_TERMS } from '@/lib/insights/aiQuestions'
import { Delta, Kpi, TH, THR, fmtDate, pct } from './ui'

const ratio = (a: number, b: number) => (b ? a / b : 0)
const Tick = ({ on }: { on: boolean }) => (
  <span className={`inline-flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${on ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-400'}`} aria-label={on ? 'Mentions Moving Walls' : 'Does not mention Moving Walls'}>
    {on ? '✓' : '–'}
  </span>
)
/** Gemini answers are Markdown: show them as plain readable text */
const cleanSnippet = (s: string) => s.replace(/#{1,6}\s*/g, '').replace(/-{3,}/g, '').replace(/\*/g, '').replace(/\s{2,}/g, ' ').trim()
const plain = (s: string) => s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/^#{1,6}\s*/gm, '').replace(/^\s*\*\s+/gm, '• ').replace(/\n{3,}/g, '\n\n').trim()

export default function AiTrackerSection({ data }: { data: AiTrackerData }) {
  const l = data.latest
  const p = data.previous
  if (!l || !data.latestDate) return null
  const groupsByName = new Map<string, TrackerAnswer[]>()
  for (const a of data.answers) (groupsByName.get(a.group) || groupsByName.set(a.group, []).get(a.group)!).push(a)
  const brand = data.answers.filter((a) => a.group === BRAND_GROUP && a.snippet).slice(0, 4)
  const voice = [{ name: 'Moving Walls', n: l.mentioned, prev: p?.mentioned }, ...COMPETITORS.map((c) => ({ name: c, n: l.competitors[c] || 0, prev: p?.competitors[c] }))]
  const maxVoice = Math.max(1, ...voice.map((v) => v.n))
  const errors = data.answers.filter((a) => a.error).length

  return (
    <section className="mb-10" aria-labelledby="ai-answers">
      <h2 id="ai-answers" className="text-2xl font-bold text-gray-900 mb-1">What AI assistants say about us</h2>
      <p className="mb-4 text-sm text-gray-500">
        {data.engine}&apos;s answers to {data.activeQuestions} questions · asked {fmtDate(data.latestDate)}{data.models.length ? ` · model ${data.models.join(', ')}` : ''} · asked again every Monday
      </p>
      {data.running && (
        <p className="mb-4 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm text-sky-900">
          This week&apos;s questions (started {fmtDate(data.running.date)}) are still being asked: {data.running.answered} of {data.activeQuestions} answered so far. The numbers below are from the last full run, {fmtDate(data.latestDate)}, until this week&apos;s finishes.
        </p>
      )}
      {data.inProgress && (
        <p className="mb-4 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-sm text-sky-900">
          This week&apos;s questions are still being asked: {data.answers.length} of {data.activeQuestions} answered so far. The numbers below cover those answered so far.
        </p>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <Kpi label="Mentioned in buyer questions" value={`${l.mentioned} of ${l.asked}`} cur={ratio(l.mentioned, l.asked)} prev={p ? ratio(p.mentioned, p.asked) : 0} points hideDelta={!p}
          note={`${pct(ratio(l.mentioned, l.asked), 0)} of answers${p ? ' · vs last week' : ''}`}
          info={`How many of the buyer questions (questions that don't name Moving Walls; the "${BRAND_GROUP}" group and questions like "Does Moving Walls run campaigns in Europe?" are left out) got an answer that names Moving Walls or an MW product.`} />
        <Kpi label="Top competitor" value={voice.slice(1).sort((a, b) => b.n - a.n)[0]?.name || '–'} cur={0} prev={0} hideDelta
          note={`named in ${Math.max(...voice.slice(1).map((v) => v.n))} of ${l.asked} answers`}
          info="The tracked competitor (Vistar Media, Broadsign, Perion/Hivestack) named in the most buyer-question answers." />
        <Kpi label='Called "Malaysia-based"' value={`${data.malaysiaCount}`} cur={0} prev={0} hideDelta
          note={`of ${data.mentionAnswers} answers that mention us`}
          info='Answers that describe Moving Walls as Malaysia-based (or based / headquartered in Kuala Lumpur or Malaysia), the description we want to move away from.' />
        <Kpi label="Uses our positioning" value={`${data.mentionAnswers ? Math.max(...Object.values(data.positioning)) : 0}`} cur={0} prev={0} hideDelta
          note={`answers using "${Object.entries(data.positioning).sort((a, b) => b[1] - a[1])[0]?.[0] || '–'}", the term used most`}
          info="Our homepage positioning: the Global Operating System for OOH Advertising — unified OOH software to find your audience, book global inventory and get transparent performance reports. Counts answers that mention us using each idea." />
      </div>

      <div className="grid lg:grid-cols-2 gap-4 mb-6 items-start">
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <h3 className="text-lg font-bold text-[#062068] mb-1">Share of voice</h3>
          <p className="text-sm text-gray-500 mb-3">How many of the {l.asked} buyer-question answers name us and each competitor.</p>
          <ul className="space-y-2.5">
            {voice.map((v) => (
              <li key={v.name} className="text-sm">
                <div className="flex items-baseline justify-between gap-3">
                  <span className={v.name === 'Moving Walls' ? 'font-bold text-gray-900' : 'text-gray-700'}>{v.name}</span>
                  <span className="whitespace-nowrap"><b className="text-gray-900">{v.n}</b>{v.prev !== undefined && <> <Delta cur={v.n} prev={v.prev} /></>}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-gray-100" aria-hidden="true"><div className={`h-2 rounded-full ${v.name === 'Moving Walls' ? 'bg-[#062068]' : 'bg-gray-400'}`} style={{ width: `${(v.n / maxVoice) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
          {data.othersNamed.length > 0 && (
            <p className="mt-4 text-xs text-gray-500">
              <b className="text-gray-700">Others named most:</b> {data.othersNamed.map((o) => `${o.name} (${o.count})`).join(', ')}
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <h3 className="text-lg font-bold text-[#062068] mb-1">How we&apos;re described</h3>
          <p className="text-sm text-gray-500 mb-3">From the answers to the questions about Moving Walls.</p>
          <ul className="space-y-2 mb-4">
            {brand.map((a) => (
              <li key={a.id} className="rounded-lg bg-gray-50 px-3 py-2 text-sm">
                <span className="block text-xs font-semibold text-gray-500">{a.question}</span>
                <span className="text-gray-800">&ldquo;{cleanSnippet(a.snippet)}&rdquo;</span>
                {a.malaysia && <span className="ml-1.5 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">Malaysia-based</span>}
              </li>
            ))}
          </ul>
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">Our positioning in answers that mention us ({data.mentionAnswers})</p>
          <ul className="flex flex-wrap gap-1.5">
            {POSITIONING_TERMS.map((t) => (
              <li key={t} className={`rounded-full px-2.5 py-1 text-xs font-semibold ${data.positioning[t] ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'}`}>
                {t} · {data.positioning[t] || 0}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mb-6 overflow-x-auto rounded-2xl border border-gray-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
            <tr>
              <th scope="col" className={TH}>Buyer group</th>
              <th scope="col" className={THR}>Mentions us</th>
              {COMPETITORS.map((c) => <th key={c} scope="col" className={THR}>{c}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {data.groups.map((g) => (
              <tr key={g.group}>
                <td className="px-3 py-2.5 font-medium text-gray-900">{g.group}</td>
                <td className={`px-3 py-2.5 text-right font-semibold ${g.group !== BRAND_GROUP && g.mentioned === 0 ? 'text-red-700' : 'text-gray-900'}`}>{g.mentioned} of {g.asked}</td>
                {COMPETITORS.map((c) => <td key={c} className="px-3 py-2.5 text-right text-gray-600">{g.competitors[c] || '–'}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {data.history.length > 1 && (
        <div className="mb-6 rounded-2xl border border-gray-200 bg-white p-5">
          <h3 className="text-lg font-bold text-[#062068] mb-3">Week by week</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs uppercase tracking-wider text-gray-500">
                <tr><th scope="col" className={TH}>Asked on</th><th scope="col" className={THR}>Mentions us</th>{COMPETITORS.map((c) => <th key={c} scope="col" className={THR}>{c}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {[...data.history].reverse().map((h) => (
                  <tr key={h.date}>
                    <td className="px-3 py-2 text-gray-700">{fmtDate(h.date)}</td>
                    <td className="px-3 py-2 text-right font-semibold">{h.mentioned} of {h.asked} <span className="font-normal text-gray-400">({pct(ratio(h.mentioned, h.asked), 0)})</span></td>
                    {COMPETITORS.map((c) => <td key={c} className="px-3 py-2 text-right text-gray-600">{h.competitors[c] || 0}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-gray-200 bg-white p-5">
        <h3 className="text-lg font-bold text-[#062068] mb-1">Every question and answer</h3>
        <p className="text-sm text-gray-500 mb-4">
          <Tick on /> mentions Moving Walls. Click a group to see its questions, and a question to read the whole answer.{errors > 0 && ` ${errors} couldn't be answered this time and will be asked again next week.`}
        </p>
        <div className="space-y-2">
          {[...groupsByName.entries()].map(([group, rows]) => (
            <details key={group} className="group/g">
              <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-1 py-1.5 text-sm hover:bg-gray-50">
                <span aria-hidden="true" className="text-gray-400 transition-transform group-open/g:rotate-90">›</span>
                <span className="font-bold text-gray-900">{group}</span>
                <span className="text-gray-500">· mentions us in {rows.filter((r) => r.mentioned).length} of {rows.length}</span>
              </summary>
              <ul className="mt-1.5 divide-y divide-gray-100 rounded-xl border border-gray-200">
                {rows.map((a) => (
                  <li key={a.id}>
                    <details className="group">
                      <summary className="flex cursor-pointer list-none items-start gap-2.5 px-3 py-2.5 text-sm hover:bg-gray-50">
                        <Tick on={a.mentioned} />
                        <span className="flex-1">
                          <span className="text-gray-900">{a.question}</span>
                          {(a.competitors.length > 0 || a.malaysia || a.error) && (
                            <span className="mt-1 flex flex-wrap gap-1">
                              {a.competitors.map((c) => <span key={c} className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] text-gray-600">{c}</span>)}
                              {a.malaysia && <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">Malaysia-based</span>}
                              {a.error && <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">Not answered</span>}
                            </span>
                          )}
                        </span>
                        <span aria-hidden="true" className="mt-0.5 text-gray-400 transition-transform group-open:rotate-90">›</span>
                      </summary>
                      <div className="border-t border-gray-100 bg-gray-50 px-4 py-3 text-sm text-gray-700">
                        {a.error ? <p className="text-red-700">{a.error}</p> : (
                          <>
                            {a.snippet && <p className="mb-2 rounded-lg bg-white px-3 py-2"><b>About us:</b> &ldquo;{cleanSnippet(a.snippet)}&rdquo;</p>}
                            <p className="whitespace-pre-line leading-relaxed max-h-96 overflow-y-auto">{plain(a.answer)}</p>
                            {a.others.length > 0 && <p className="mt-2 text-xs text-gray-500">Other companies named: {a.others.join(', ')}</p>}
                            {a.cited.length > 0 && <p className="mt-1 text-xs text-gray-500">Sites cited: {a.cited.join(', ')}</p>}
                          </>
                        )}
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      </div>

      {!data.searchOn && (
        <p className="mt-3 text-xs text-gray-500">
          Gemini answers from what it already knows (Google Search isn&apos;t available on the free tier), so the answers show what the model has learned about us, and no cited sites.
        </p>
      )}
    </section>
  )
}
