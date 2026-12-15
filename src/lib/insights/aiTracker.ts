import 'server-only'
import { unstable_cache } from 'next/cache'
import { sheetTabs } from './google'
import { getInsightsConfig } from './config'
import { BRAND_GROUP, COMPETITORS, POSITIONING_TERMS, isBuyerQuestion } from './aiQuestions'

// AI Visibility tab, step 2: what AI assistants answer to our buyers' questions.
// A Google Apps Script (kept outside this repo, in the "AI Visibility Tracker" sheet) asks Gemini every question in
// the sheet's "questions" tab once a week and writes one row per answer to "answers": whether Moving Walls is
// mentioned, the sentences describing us, the old "Malaysia-based" label, which parts of our homepage positioning
// appear, competitors and other DOOH companies named, and sites cited (only when Google Search is on, which the free
// tier doesn't allow). A "runs" row is added when a weekly run finishes. Sheet ID: `aiVisibilitySheetId` (config.ts).


export interface TrackerAnswer {
  id: string
  group: string
  question: string
  model: string
  mentioned: boolean
  snippet: string
  malaysia: boolean
  positioning: string[]
  competitors: string[]
  others: string[]
  cited: string[]
  answer: string
  error: string
}

export interface TrackerRun {
  date: string
  /** Buyer questions (not about Moving Walls) answered without error, and how many mention us */
  asked: number
  mentioned: number
  competitors: Record<string, number>
}

export interface TrackerGroup { group: string; asked: number; mentioned: number; competitors: Record<string, number> }

export interface AiTrackerData {
  generatedAt: string
  /** No sheet set up or not readable */
  status: 'ok' | 'not-set-up' | 'error' | 'empty'
  message?: string
  engine: string
  models: string[]
  latestDate: string | null
  /** The latest run is still being written */
  inProgress: boolean
  /** A newer run that hasn't finished yet, while the numbers show the last full run */
  running: { date: string; answered: number } | null
  activeQuestions: number
  answers: TrackerAnswer[]
  /** Totals for the latest run and the one before it (buyer questions only) */
  latest: TrackerRun | null
  previous: TrackerRun | null
  /** Every run, oldest first, for the trend */
  history: TrackerRun[]
  groups: TrackerGroup[]
  /** How Moving Walls is described in the answers that mention us */
  malaysiaCount: number
  positioning: Record<string, number>
  mentionAnswers: number
  othersNamed: { name: string; count: number }[]
  searchOn: boolean
}

// The first week of the full question set (141 questions in 6 languages). Earlier test runs asked far fewer
// questions, so they aren't comparable: they're left out of the comparisons and the week-by-week table.
const FIRST_WEEK = '2026-12-05'

const yes = (v: string | undefined) => String(v || '').trim().toUpperCase() === 'TRUE'
const list = (v: string | undefined) => String(v || '').split(',').map((s) => s.trim()).filter(Boolean)

function records(rows: string[][] | undefined) {
  if (!rows || rows.length < 2) return []
  const [header, ...body] = rows
  return body.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ''])) as Record<string, string>)
}

function summarise(date: string, rows: TrackerAnswer[]): TrackerRun {
  const buyer = rows.filter((a) => isBuyerQuestion(a.group, a.question) && !a.error)
  return {
    date,
    asked: buyer.length,
    mentioned: buyer.filter((a) => a.mentioned).length,
    competitors: Object.fromEntries(COMPETITORS.map((c) => [c, buyer.filter((a) => a.competitors.includes(c)).length])),
  }
}

async function build(): Promise<AiTrackerData> {
  const base: AiTrackerData = {
    generatedAt: new Date().toISOString(), status: 'ok', engine: 'Gemini', models: [], latestDate: null, inProgress: false, running: null, activeQuestions: 0,
    answers: [], latest: null, previous: null, history: [], groups: [], malaysiaCount: 0, positioning: {}, mentionAnswers: 0, othersNamed: [], searchOn: false,
  }
  const sheetId = (await getInsightsConfig()).aiVisibilitySheetId
  if (!sheetId) return { ...base, status: 'not-set-up' }
  let tabs: Record<string, string[][]>
  try {
    tabs = await sheetTabs(sheetId, ['questions', 'answers', 'runs'])
  } catch (err) {
    return { ...base, status: 'error', message: err instanceof Error ? err.message : String(err) }
  }

  const questions = records(tabs.questions).filter((q) => q.question_id && q.question && String(q.active).toUpperCase() !== 'FALSE')
  const order = new Map(questions.map((q, i) => [q.question_id, i]))
  const all = records(tabs.answers).filter((r) => r.run_date && r.question_id)
  const byDate = new Map<string, TrackerAnswer[]>()
  for (const r of all) {
    const a: TrackerAnswer = {
      id: r.question_id, group: r.group, question: r.question, model: r.model,
      mentioned: yes(r.mentioned), snippet: r.mw_snippet, malaysia: yes(r.malaysia_based),
      positioning: list(r.positioning_terms), competitors: list(r.competitors), others: list(r.other_companies), cited: list(r.cited_sites),
      answer: r.answer, error: r.error,
    }
    const date = r.run_date.slice(0, 10)
    // A question asked twice on the same date (a re-run): keep the last answer
    const rows = byDate.get(date) || byDate.set(date, []).get(date)!
    const i = rows.findIndex((x) => x.id === a.id)
    if (i >= 0) rows[i] = a
    else rows.push(a)
  }
  const dates = [...byDate.keys()].filter((d) => d >= FIRST_WEEK).sort()
  if (!dates.length) return { ...base, status: 'empty', activeQuestions: questions.length }

  const finished = new Set(records(tabs.runs).map((r) => String(r.run_date).slice(0, 10)))
  const newest = dates[dates.length - 1]
  const newestRunning = !finished.has(newest) && byDate.get(newest)!.length < questions.length
  // While this week's questions are still being asked, keep showing the last full run (a part-run reads as 1 of 1 = 100%)
  const lastFull = [...dates].reverse().find((d) => d < newest && finished.has(d))
  const latestDate = newestRunning && lastFull ? lastFull : newest
  const running = newestRunning && latestDate !== newest ? { date: newest, answered: byDate.get(newest)!.length } : null
  const shown = dates.filter((d) => d <= latestDate)
  const answers = byDate.get(latestDate)!.sort((a, b) => (order.get(a.id) ?? 999) - (order.get(b.id) ?? 999))
  const history = shown.map((d) => summarise(d, byDate.get(d)!))
  // Compare with the last run before this one
  const prevDate = [...shown].reverse().find((d) => d < latestDate)

  const groups = new Map<string, TrackerGroup>()
  for (const a of answers) {
    if (a.error) continue
    const g = groups.get(a.group) || groups.set(a.group, { group: a.group, asked: 0, mentioned: 0, competitors: Object.fromEntries(COMPETITORS.map((c) => [c, 0])) }).get(a.group)!
    g.asked++
    if (a.mentioned) g.mentioned++
    for (const c of a.competitors) if (c in g.competitors) g.competitors[c]++
  }

  const ok = answers.filter((a) => !a.error)
  const mentioning = ok.filter((a) => a.mentioned)
  const others = new Map<string, number>()
  for (const a of ok.filter((x) => isBuyerQuestion(x.group, x.question))) for (const o of a.others) others.set(o, (others.get(o) || 0) + 1)

  return {
    ...base,
    models: [...new Set(answers.map((a) => a.model).filter(Boolean))],
    latestDate,
    inProgress: !running && newestRunning,
    running,
    activeQuestions: questions.length,
    answers,
    latest: history[history.length - 1],
    previous: prevDate ? history[shown.indexOf(prevDate)] : null,
    history,
    groups: [...groups.values()].sort((a, b) => (a.group === BRAND_GROUP ? -1 : b.group === BRAND_GROUP ? 1 : 0)),
    malaysiaCount: mentioning.filter((a) => a.malaysia).length,
    positioning: Object.fromEntries(POSITIONING_TERMS.map((t) => [t, mentioning.filter((a) => a.positioning.includes(t)).length])),
    mentionAnswers: mentioning.length,
    othersNamed: [...others.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, 12),
    searchOn: ok.some((a) => a.cited.length > 0),
  }
}

// Bump when the calculation changes so cached results are rebuilt. Refreshes every 10 minutes (one quick sheet read), so a finished weekly run shows soon after.
const CACHE_VERSION = 't5'

export const getAiTrackerData = () =>
  unstable_cache(build, ['internal-insights-ai-tracker', CACHE_VERSION], { revalidate: 10 * 60, tags: ['internal-insights'] })()
