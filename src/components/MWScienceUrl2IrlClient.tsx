'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { CTAButton } from '@/components/CTAButton'
import { ProductLogo } from '@/components/ProductLogo'
import { SectionNav } from '@/app/url-to-irl/_components/SectionNav'
import { T, BTN_PRIMARY, CARD_HOVER, SCIENCE_CSS, ArrowIcon } from '@/components/mw-science/shared'

// URL → IRL: Bridging the Gap Between the Feed and the Street — landing page under MW Science
// (/mw-science/url2irl), built from Product Marketing's Dec 2026 HTML design and restyled to
// match the MW Science pages. Linked from the MW Reindex section of /mw-science. The design's
// roundtable sign-up became "Book a Demo", which opens the site's demo form (Sanity zohoForm
// assigned to this path).

const BLUE = '#2554A2' // social / URL
const GREEN = '#1F6E43' // OOH / IRL
const CYAN = '#66C9F3'

const IMG = '/assets/images/mw-science/url2irl'

const NAV = [
  { id: 'overview', label: 'Overview' },
  { id: 'media-system', label: 'Media System' },
  { id: 'challenger', label: 'Challenger Lift' },
  { id: 'formats', label: 'OOH Formats' },
  { id: 'case-studies', label: 'Case Studies' },
  { id: 'key-takeaways', label: 'Key Takeaways' },
  { id: 'reindex', label: 'MW Reindex' },
]

// ─── ICONS ─────────────────────────────────────────────────────────────────────

const CheckCircleIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
  </svg>
)

const InfoIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="m11.25 11.25.04-.02a.75.75 0 0 1 1.06.85l-.7 2.84a.75.75 0 0 0 1.06.85l.04-.02M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.01v.01H12v-.01Z" />
  </svg>
)

const BulbIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 18v-5.25m0 0a6 6 0 0 0 1.5-.19m-1.5.19a6 6 0 0 1-1.5-.19m3.75 7.48a12.06 12.06 0 0 1-4.5 0m3.75 2.38a14.4 14.4 0 0 1-3 0M14.25 18v-.19c0-.98.66-1.82 1.51-2.32a7.5 7.5 0 1 0-7.52 0c.85.5 1.51 1.34 1.51 2.32V18" />
  </svg>
)

const ChartIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
    <path strokeLinecap="round" d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  </svg>
)

const TableIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
    <rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M3 15h18M9 10v10" />
  </svg>
)

const CloseIcon = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
    <path strokeLinecap="round" d="M6 6l12 12M18 6 6 18" />
  </svg>
)

const BoltIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
  </svg>
)

// ─── CONTENT ───────────────────────────────────────────────────────────────────

const OUTCOMES = [
  { label: 'Attention', social: 104.2, ooh: 83.9, lead: 'social', note: 'Social leads for initial awareness.' },
  { label: 'Discovery', social: 103.5, ooh: 97.9, lead: 'social', note: 'Social develops the initial product story.' },
  { label: 'Reason to Choose', social: 96.2, ooh: 107.2, lead: 'ooh', note: 'OOH carries the stronger decision argument.' },
  { label: 'Near Purchase', social: 92.4, ooh: 105.2, lead: 'ooh', note: 'OOH dominates decision proximity.' },
  { label: 'Compelling Claims', social: 98.6, ooh: 106.6, lead: 'ooh', note: 'A physical OOH setting makes claims feel concrete.' },
] as const

// Bar length for the diverging chart: indexes run ~80–110, so stretch the 80→110 range.
const barWidth = (v: number) => `${Math.max(12, Math.min(100, ((v - 80) / 30) * 100))}%`

const FORMATS = [
  {
    name: 'Static OOH', img: 'static-ooh.jpg', alt: 'Large-format static roadside billboard along an urban boulevard',
    score: '131.2', scoreLabel: 'Choice Index', fill: '96%', badge: 'bg-[#2554A2]',
    role: 'The Persuader', tactic: 'Giving shoppers a clear reason to pick you over competitors using bold, benefit-led comparisons.',
  },
  {
    name: 'Indoor DOOH', img: 'indoor-dooh.jpg', alt: 'Vertical digital OOH screen inside a modern shopping mall atrium',
    score: '113.1', scoreLabel: 'Context Index', fill: '78%', badge: 'bg-[#0B132B]',
    role: 'The Contextualizer', tactic: 'Making product claims feel concrete right where people shop, with place-aware cues near checkout and stores.',
  },
  {
    name: 'Road DOOH', img: 'road-dooh.jpg', alt: 'Roadside digital LED billboard along an urban Malaysian highway at golden hour',
    score: '116.3', scoreLabel: 'Presence Index', fill: '84%', badge: 'bg-[#1F6E43]',
    role: 'The Presence Builder', tactic: 'Making a brand look established, credible, and unmissable during daily commutes.',
  },
]

const CASES = [
  {
    n: '01', img: 'case-tiktok-jakarta.jpg', alt: 'Digital street screen in Jakarta displaying vertical short-form social video content',
    market: 'Indonesia · TikTok "Out-of-Phone"', stat: '+29 pts', statLabel: 'Brand Favorability Lift', color: GREEN,
    body: "Bringing popular TikTok videos onto digital outdoor screens multiplied brand love compared to a control group who didn't see the screens.",
    chips: ['+4 pts Awareness', '79% Peak Awareness'],
  },
  {
    n: '02', img: 'case-thailand-skincare.jpg', alt: 'Skincare campaign on a high-impact digital outdoor screen in Bangkok',
    market: 'Thailand · Skincare Brand', stat: '+13 pts', statLabel: 'Purchase Intent Lift', color: BLUE,
    body: 'Running the exact same creative online and on high-impact outdoor screens pushed shoppers all the way down the funnel to buying intent.',
    chips: ['+10 pts Awareness', '+16 pts Favorability'],
  },
  {
    n: '03', img: 'case-amazon-rail.jpg', alt: 'Commuter rail station platform with digital transit OOH advertising screens',
    market: 'Global · Amazon Science (2025)', stat: 'Causal Lift', statLabel: 'Verified Neighborhood Sales Lift', color: '#0369A1',
    body: 'Amazon Science ran a randomized rail-line experiment, placing OOH ads on select routes while leaving others blank, proving OOH drives real neighborhood sales.',
    quote: '"We believe we\'ve opened the door for causal measurement of OOH ad effectiveness." — Amazon Science',
  },
]

type Insight = {
  eyebrow: string; stat: string; statColor: string; statLabel: string; title: string; desc: string
  jump: string; jumpText: string; bars: { label: string; value: string; width: string; color: string }[]
}

const INSIGHTS: Record<'dual' | 'static' | 'challenger' | 'tiktok', Insight> = {
  dual: {
    eyebrow: 'Audience Overlap · Pilot Market Read', stat: '72.9%', statColor: BLUE, statLabel: 'Dual-Channel Audience (Social + OOH)',
    title: 'Digital and Physical Reach the Same People',
    desc: "In our 479-respondent Malaysian Pilot Market Read, 72.9% of consumers sit in the Dual (Social + OOH) segment—versus just 20.0% in Social-only. Rather than competing channels, online and outdoor touchpoints reinforce each other across the same person's day.",
    jump: 'case-studies', jumpText: 'Jump to Audience Overlap & Case Studies',
    bars: [
      { label: 'Dual (Social + OOH)', value: '72.9%', width: '72.9%', color: BLUE },
      { label: 'Social-Only Segment', value: '20.0%', width: '20%', color: CYAN },
      { label: 'Other / OOH-Only', value: '7.1%', width: '7.1%', color: '#475569' },
    ],
  },
  static: {
    eyebrow: 'Format Strength · Vertical Index (Baseline 100)', stat: '131.2', statColor: BLUE, statLabel: 'Static OOH Choice Index',
    title: 'Static OOH Leads on "Reason to Choose"',
    desc: 'Across 32 analyzed consumer outcomes, Static OOH scores a standout 131.2 index on giving shoppers a clear reason to choose a brand over competitors—far above the 103+ threshold for a distinct channel strength.',
    jump: 'formats', jumpText: 'Jump to OOH Format Breakdown',
    bars: [
      { label: 'Static OOH — Reason to Choose', value: '131.2', width: '96%', color: BLUE },
      { label: 'Road DOOH — Presence Index', value: '116.3', width: '84%', color: CYAN },
      { label: 'Indoor DOOH — Context Index', value: '113.1', width: '78%', color: '#F59222' },
      { label: 'Channel Baseline', value: '100.0', width: '65%', color: '#475569' },
    ],
  },
  challenger: {
    eyebrow: 'Brand Lift Studies · Challenger Headroom (r = −0.75)', stat: '+30.4pp', statColor: '#0369A1', statLabel: 'Average Awareness Lift Under 60% Start',
    title: 'Emerging Brands Gain the Biggest Real-World Leap',
    desc: 'Historical Brand Lift Studies show starting awareness and campaign lift move in opposite directions (r = −0.75). Brands starting below 60% awareness achieve +30.4pp average lift with OOH, while brands under 80% starting awareness outperform total BLS norms by +8.5pp awareness and +4.0pp consideration.',
    jump: 'challenger', jumpText: 'Jump to Challenger Brand Headroom',
    bars: [
      { label: 'Under 60% Start — Awareness Lift', value: '+30.4pp', width: '92%', color: BLUE },
      { label: 'Under 80% Start — Awareness Lift', value: '+8.5pp', width: '42%', color: CYAN },
      { label: 'Under 80% Start — Consideration Lift', value: '+4.0pp', width: '26%', color: GREEN },
    ],
  },
  tiktok: {
    eyebrow: 'Indonesia Case Study · TikTok "Out-of-Phone"', stat: '+29 pts', statColor: GREEN, statLabel: 'Brand Favorability Lift vs. Control',
    title: 'Social Video + DOOH Multiplies Brand Love',
    desc: 'When TikTok brought short-form social video onto digital outdoor screens in Indonesia, brand favorability jumped +29 pts compared to a control group who did not see the screens—alongside +4 pts awareness lift and 79% peak awareness.',
    jump: 'case-studies', jumpText: 'Jump to Real-World Case Studies',
    bars: [
      { label: 'Brand Favorability Lift (vs. Control)', value: '+29 pts', width: '88%', color: GREEN },
      { label: 'Peak Campaign Awareness', value: '79%', width: '79%', color: BLUE },
      { label: 'Incremental Awareness Lift', value: '+4 pts', width: '28%', color: CYAN },
    ],
  },
}

const REINDEX_STEPS = [
  { n: '1', title: 'Follow', body: 'Plan from the dashboards you already use, so screens go where demand already is.' },
  { n: '2', title: 'Prove', body: 'The pass mark is set before booking, and every result ships with its margin of error.' },
  { n: '3', title: 'Return', body: 'The people reached on the street come back to your digital audiences.' },
]

// ─── SHARED BITS ───────────────────────────────────────────────────────────────

function SectionHead({ eyebrow, title, children, center }: { eyebrow: string; title: string; children?: React.ReactNode; center?: boolean }) {
  return (
    <div className={`mb-8 flex flex-col gap-2 ${center ? 'text-center max-w-3xl mx-auto' : 'max-w-3xl'}`}>
      <span className={`${T.labelSm} uppercase text-[#0369A1]`}>{eyebrow}</span>
      <h2 className={`${T.headlineLg} text-[#1A2B5F] text-balance`}>{title}</h2>
      {children && <div className={`${T.bodyLg} text-[#475569] text-pretty`}>{children}</div>}
    </div>
  )
}

const BOOK_DEMO_BTN = `${BTN_PRIMARY} ${T.labelLg}`

// ─── SECTIONS ──────────────────────────────────────────────────────────────────

function MediaSystemProof() {
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const tab = (v: 'chart' | 'table', label: string, Icon: typeof ChartIcon) => (
    <button
      type="button"
      role="tab"
      aria-selected={view === v}
      onClick={() => setView(v)}
      className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full ${T.labelMd} transition-colors duration-150 ${
        view === v ? 'bg-[#1A2B5F] text-white' : 'text-[#475569] hover:text-[#1A2B5F]'
      }`}
    >
      <Icon className="w-4 h-4" />
      {label}
    </button>
  )

  return (
    <div className="bg-white rounded-3xl border border-[#E2E8F0] p-6 md:p-8 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-6 border-b border-[#E2E8F0]">
        <div>
          <h3 className={`${T.titleMd} md:text-[20px] text-[#1A2B5F]`}>Data Proof: Indexed Outcomes (Baseline 100)</h3>
          <p className={`${T.bodySm} text-[#475569] mt-1`}>Switch between the diverging index chart and the structured data table.</p>
        </div>
        <div role="tablist" aria-label="Data proof views" className="inline-flex bg-[#F1F5F9] p-1 rounded-full border border-[#E2E8F0] self-start sm:self-auto">
          {tab('chart', 'Infographic Chart', ChartIcon)}
          {tab('table', 'Data Table', TableIcon)}
        </div>
      </div>

      {view === 'chart' ? (
        <div className="mws-panel-enter">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6 px-2">
            <div className={`flex flex-wrap items-center gap-6 ${T.labelMd} text-[#0F172A]`}>
              <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm inline-block" style={{ background: BLUE }} />Social Media Index (URL)</span>
              <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-sm inline-block" style={{ background: GREEN }} />NETT OOH Index (IRL)</span>
            </div>
            <span className={`${T.labelMd} text-[#475569] tabular-nums`}>Center Line = Baseline 100</span>
          </div>
          <div className="divide-y divide-[#E2E8F0]">
            {OUTCOMES.map(o => (
              <div key={o.label} className="grid grid-cols-1 md:grid-cols-[170px_1fr_250px] gap-2 md:gap-4 items-center py-4 px-2 rounded-lg hover:bg-[#F8FAFC] transition-colors">
                <div className={`${T.titleMd} text-[#1A2B5F]`}>{o.label}</div>
                <div className="grid grid-cols-[1fr_2px_1fr] items-center h-9">
                  <div className="flex justify-end pr-2">
                    <div
                      className="h-7 rounded-md text-white text-[13px] font-semibold tabular-nums flex items-center px-2"
                      style={{ width: barWidth(o.social), background: o.lead === 'social' ? BLUE : '#64748B' }}
                    >
                      {o.social}
                    </div>
                  </div>
                  <div className="h-full bg-[#CBD5E1]" />
                  <div className="flex justify-start pl-2">
                    <div
                      className="h-7 rounded-md text-white text-[13px] font-semibold tabular-nums flex items-center px-2"
                      style={{ width: barWidth(o.ooh), background: o.lead === 'ooh' ? GREEN : '#64748B' }}
                    >
                      {o.ooh}
                    </div>
                  </div>
                </div>
                <div className={`${T.bodySm} text-[#475569]`}>{o.note}</div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="mws-panel-enter overflow-x-auto">
          <table className={`w-full text-left border-collapse ${T.bodyMd}`}>
            <thead>
              <tr className={`bg-[#F8FAFC] text-[#1A2B5F] ${T.labelMd} uppercase border-b-2 border-[#E2E8F0]`}>
                <th className="py-4 px-4">Outcome</th>
                <th className="py-4 px-4">Social Media Index</th>
                <th className="py-4 px-4">NETT OOH Index</th>
                <th className="py-4 px-4">Strategic Implication</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[#475569] tabular-nums">
              {OUTCOMES.map(o => (
                <tr key={o.label}>
                  <td className="py-4 px-4 font-semibold text-[#1A2B5F]">{o.label}</td>
                  <td className="py-4 px-4">
                    {o.lead === 'social' ? <span className="px-2 py-1 rounded-md bg-[#2554A2]/10 text-[#2554A2] font-bold">{o.social}</span> : o.social}
                  </td>
                  <td className="py-4 px-4">
                    {o.lead === 'ooh' ? <span className="px-2 py-1 rounded-md bg-[#2E8B57]/15 text-[#1F6E43] font-bold">{o.ooh}</span> : o.ooh}
                  </td>
                  <td className="py-4 px-4">{o.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function ChallengerSection() {
  const [cohort, setCohort] = useState<'all' | 'sub60' | 'sub80'>('all')
  const dim = (c: 'sub60' | 'sub80') => (cohort !== 'all' && cohort !== c ? 'opacity-35' : '')
  const filterBtn = (c: typeof cohort, label: string) => (
    <button
      type="button"
      onClick={() => setCohort(c)}
      aria-pressed={cohort === c}
      className={`px-4 py-1.5 rounded-full ${T.labelMd} transition-colors duration-150 ${cohort === c ? 'bg-[#1A2B5F] text-white' : 'text-[#475569] hover:text-[#1A2B5F]'}`}
    >
      {label}
    </button>
  )
  const bars = [
    { key: 'sub60' as const, value: '+30.4pp', h: 152, color: BLUE, text: BLUE, label: ['Under 60% Start', 'Awareness Lift'] },
    { key: 'sub80' as const, value: '+8.5pp', h: 72, color: CYAN, text: '#0369A1', label: ['Under 80% Start', 'Awareness Lift'] },
    { key: 'sub80' as const, value: '+4.0pp', h: 44, color: '#2E8B57', text: GREEN, label: ['Under 80% Start', 'Consideration Lift'] },
  ]

  return (
    <section id="challenger" className="scroll-mt-32 py-16 md:py-24 bg-white border-b border-[#E2E8F0]">
      <div className="max-w-[1200px] mx-auto px-4 md:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
          <div className="max-w-3xl flex flex-col gap-2">
            <span className={`${T.labelSm} uppercase text-[#0369A1]`}>02 · Brand Maturity &amp; Growth</span>
            <h2 className={`${T.headlineLg} text-[#1A2B5F] text-balance`}>The &ldquo;Challenger Brand&rdquo; Headroom Advantage</h2>
            <p className={`${T.bodyLg} text-[#475569] text-pretty`}>
              Historical Brand Lift Studies (BLS) measure how starting awareness shapes real-world campaign impact. Emerging brands with lower baseline awareness gain the biggest leaps when they show up in the real world.
            </p>
          </div>
          <div role="group" aria-label="Filter challenger cohort" className="inline-flex flex-wrap bg-[#F1F5F9] p-1 rounded-full border border-[#E2E8F0] self-start lg:self-end shrink-0">
            {filterBtn('all', 'All Brands')}
            {filterBtn('sub60', 'Under 60% Awareness')}
            {filterBtn('sub80', 'Under 80% Awareness')}
          </div>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-stretch mb-6">
          <div className="lg:col-span-6 flex flex-col gap-6">
            <article className={`flex-1 bg-[#F8FAFC] rounded-3xl p-6 border border-[#E2E8F0] flex flex-col justify-center transition-opacity duration-150 ${dim('sub60')}`}>
              <span className={`${T.labelSm} uppercase text-[#2554A2] mb-1`}>Brands Starting Under 60% Awareness</span>
              <h3 className={`${T.titleMd} md:text-[20px] text-[#1A2B5F] mb-1`}>The 60% Tipping Point</h3>
              <p className={`${T.bodyMd} text-[#475569]`}>
                Baseline awareness and campaign lift move in opposite directions (<strong className="text-[#0F172A] tabular-nums">r = −0.75</strong>). Brands starting with less than 60% awareness achieve massive average lifts of <strong className="text-[#2554A2] tabular-nums">+30.4pp</strong> when activating <strong className="text-[#0F172A]">OOH</strong>.
              </p>
            </article>
            <article className={`flex-1 bg-[#F8FAFC] rounded-3xl p-6 border border-[#E2E8F0] flex flex-col justify-center transition-opacity duration-150 ${dim('sub80')}`}>
              <span className={`${T.labelSm} uppercase text-[#0369A1] mb-1`}>Emerging Brands (Under 80% Awareness)</span>
              <h3 className={`${T.titleMd} md:text-[20px] text-[#1A2B5F] mb-1`}>The Emerging Brand Advantage</h3>
              <p className={`${T.bodyMd} text-[#475569]`}>
                Challenger brands starting below 80% baseline awareness (our proxy for emerging status) see an <strong className="text-[#0369A1] tabular-nums">+8.5pp</strong> higher awareness lift than the total BLS norm—plus <strong className="text-[#1F6E43] tabular-nums">+4.0pp</strong> higher top-box consideration.
              </p>
            </article>
          </div>

          <div className="lg:col-span-6 bg-[#F8FAFC] rounded-3xl p-6 border border-[#E2E8F0] flex flex-col justify-between">
            <div className="flex flex-wrap items-start justify-between gap-2 mb-6">
              <div>
                <h4 className={`${T.titleMd} md:text-[20px] text-[#1A2B5F]`}>Awareness &amp; Consideration Lift by Starting Awareness</h4>
                <p className={`${T.bodySm} text-[#475569] mt-1`}>Historical Brand Lift Study (BLS) Norms</p>
              </div>
              <span className={`${T.labelMd} px-2 py-1 rounded-full bg-[#2554A2]/10 text-[#2554A2] tabular-nums`}>r = −0.75</span>
            </div>
            <div className="flex items-end justify-around gap-3 border-b-2 border-[#CBD5E1] min-h-[240px] pt-8 pb-2">
              {bars.map(b => (
                <div key={b.value} className={`flex flex-col items-center w-24 sm:w-28 transition-opacity duration-150 ${dim(b.key)}`}>
                  <span className={`${T.titleMd} md:text-[20px] tabular-nums mb-2`} style={{ color: b.text }}>{b.value}</span>
                  <div className="w-14 sm:w-16 rounded-t-xl" style={{ height: b.h, background: b.color }} />
                </div>
              ))}
            </div>
            <div className="flex justify-around gap-3 pt-2">
              {bars.map(b => (
                <span key={b.value} className={`w-24 sm:w-28 ${T.bodySm} text-[#475569] text-center leading-tight`}>{b.label[0]}<br />{b.label[1]}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-[#2554A2]/10 border border-[#2554A2]/20 rounded-2xl p-6 flex items-start gap-4">
          <BulbIcon className="w-6 h-6 text-[#2554A2] shrink-0" />
          <p className={`${T.bodyMd} text-[#0F172A]`}>
            <strong>Executive Takeaway:</strong> Growing brands should use social media to get noticed quickly, and pair it with Out-of-Home to turn that early attention into real-world consideration that digital alone cannot close.
          </p>
        </div>
      </div>
    </section>
  )
}

function InsightModal({ insight, onClose }: { insight: Insight | null; onClose: () => void }) {
  useEffect(() => {
    if (!insight) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [insight, onClose])
  if (!insight) return null

  const jump = () => {
    onClose()
    document.getElementById(insight.jump)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#0B132B]/60 backdrop-blur-sm" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="insight-title"
        className="mws-panel-enter w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4 p-6 border-b border-[#E2E8F0]">
          <div>
            <span className={`${T.labelSm} uppercase text-[#0369A1]`}>{insight.eyebrow}</span>
            <h3 id="insight-title" className={`${T.titleMd} md:text-[20px] text-[#1A2B5F] mt-1`}>{insight.title}</h3>
          </div>
          <button type="button" onClick={onClose} aria-label="Close insight details" className="p-2 rounded-full text-[#475569] hover:bg-[#F1F5F9]">
            <CloseIcon className="w-5 h-5" />
          </button>
        </header>
        <div className="p-6 flex flex-col gap-4">
          <div className="flex items-baseline gap-3 flex-wrap">
            <span className="text-[32px] md:text-[40px] font-bold leading-none tabular-nums" style={{ color: insight.statColor }}>{insight.stat}</span>
            <span className={`${T.labelMd} text-[#475569]`}>{insight.statLabel}</span>
          </div>
          <p className={`${T.bodyMd} text-[#475569]`}>{insight.desc}</p>
          <div className="flex flex-col gap-3">
            {insight.bars.map(b => (
              <div key={b.label}>
                <div className={`flex justify-between ${T.labelMd} text-[#0F172A] mb-1`}>
                  <span>{b.label}</span><span className="tabular-nums">{b.value}</span>
                </div>
                <div className="h-2.5 rounded-full bg-[#F1F5F9] overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: b.width, background: b.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <footer className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 bg-[#F8FAFC] border-t border-[#E2E8F0]">
          <button type="button" onClick={jump} className={`inline-flex items-center gap-1 ${T.labelLg} text-[#0369A1] hover:underline`}>
            {insight.jumpText}
            <ArrowIcon className="w-4 h-4 rotate-90" />
          </button>
          <button type="button" onClick={onClose} className={`px-5 py-2 rounded-full border border-[#1A2B5F] text-[#1A2B5F] ${T.labelMd} hover:bg-[#1A2B5F] hover:text-white transition-colors`}>
            Close
          </button>
        </footer>
      </div>
    </div>
  )
}

// ─── PAGE ──────────────────────────────────────────────────────────────────────

export default function MWScienceUrl2IrlClient() {
  const [insight, setInsight] = useState<Insight | null>(null)

  const kpi = (key: keyof typeof INSIGHTS, body: React.ReactNode, top: React.ReactNode) => (
    <button
      type="button"
      onClick={() => setInsight(INSIGHTS[key])}
      className={`${CARD_HOVER} group text-left h-full bg-white rounded-3xl border border-[#E2E8F0] hover:border-[#0369A1]/60 p-6 flex flex-col justify-between gap-4 shadow-sm`}
    >
      <div className="flex flex-col gap-3">
        {top}
        <p className={`${T.bodySm} text-[#475569]`}>{body}</p>
      </div>
      <span className={`inline-flex items-center gap-1 ${T.labelMd} text-[#0369A1]`}>
        View breakdown
        <ArrowIcon className="w-4 h-4 transition-transform group-hover:translate-x-1" />
      </span>
    </button>
  )

  return (
    <div className="min-h-screen bg-white text-[#0F172A] overflow-x-hidden">
      <style>{SCIENCE_CSS}</style>

      {/* ── HERO ────────────────────────────────────────────────────────────── */}
      <section id="home" className="relative min-h-[560px] md:min-h-[640px] flex flex-col justify-end items-center text-center px-4 md:px-8 pt-28 pb-12 bg-[#0B132B] text-white overflow-hidden">
        <Image
          src={`${IMG}/hero.jpg`}
          alt="From URL to IRL: a person walks out of a phone screen onto a real-world road in Kuala Lumpur"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B132B]/90 via-[#0B132B]/35 to-[#0B132B]/10 pointer-events-none" />

        <div className="relative z-10 max-w-4xl mx-auto flex flex-col items-center gap-5">
          <div className="mws-enter-1" id="hero-badge">
            <ProductLogo product="science" priority className="h-9 sm:h-10 w-auto" />
          </div>
          <p
            aria-label="URL to IRL"
            className="mws-enter-2 inline-flex items-center gap-2 px-4 h-9 sm:h-10 rounded-full bg-[#0B132B]/55 backdrop-blur-sm border border-white/20 font-extrabold tracking-tight leading-none text-xl sm:text-2xl drop-shadow-lg"
          >
            <span className="text-[#66C9F3]">URL</span>
            <span aria-hidden="true" className="text-white/80 text-lg sm:text-xl">→</span>
            <span className="text-[#5EE29A]">IRL</span>
          </p>
          <h1 className={`mws-enter-3 ${T.display} text-balance drop-shadow-lg`}>Bridging the Gap Between the Feed and the Street</h1>
          <div className="mws-enter-4 flex flex-wrap justify-center gap-3 pt-2">
            <CTAButton href="/contact" className={BOOK_DEMO_BTN}>
              <span>Book a Demo</span>
            </CTAButton>
            <a
              href="#overview"
              className={`inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#0B132B]/70 backdrop-blur-sm border border-white/30 text-white ${T.labelLg} hover:bg-[#0B132B]/90 transition-colors`}
            >
              Explore the Findings
              <ArrowIcon className="w-4 h-4 rotate-90" />
            </a>
          </div>
        </div>
      </section>

      <SectionNav items={NAV} />

      {/* ── OVERVIEW ────────────────────────────────────────────────────────── */}
      <section id="overview" className="scroll-mt-32 py-16 md:py-24 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-[1200px] mx-auto px-4 md:px-8">
          <SectionHead eyebrow={'Overview · The "Better Together" Multiplier'} title="Why Digital Discovery Needs a Real-World Closer" />
          <div className={`flex flex-col gap-4 ${T.bodyLg} text-[#475569] mb-8 max-w-4xl`}>
            <p>
              The media planning conversation is no longer about choosing between digital scale online (<strong className="text-[#0F172A]">URL</strong>) and physical reach <strong className="text-[#0F172A]">In Real Life (IRL)</strong>. It is about understanding the distinct job each channel does in a shopper&apos;s day—and proving how they multiply each other.
            </p>
            <p>
              Social media is the undisputed engine for discovery, sparking curiosity and early interest. But people do not live inside their phone feeds—they pass through them. Buying decisions are finalized out in the street, at the mall, and on the commute. Pairing online targeting with verified Out-of-Home (<strong className="text-[#0F172A]">OOH</strong>) presence unlocks the <strong className="text-[#2554A2]">&ldquo;Better Together&rdquo; Multiplier</strong>.
            </p>
          </div>
          <div className="bg-[#0B132B] text-white rounded-3xl p-6 md:p-8 shadow-sm">
            <div className={`${T.labelSm} uppercase text-[#66C9F3] mb-4`}>What You&apos;ll Find Here</div>
            <div className={`grid md:grid-cols-3 gap-6 ${T.bodyMd} text-[#BFE7FB]/90`}>
              {[
                <>How Social Media and <strong className="text-white">OOH</strong> play complementary roles rather than competing for reach.</>,
                <>Why emerging &ldquo;challenger&rdquo; brands see the biggest awareness and consideration jumps from <strong className="text-white">OOH</strong>.</>,
                <>Real-world case studies and how <strong className="text-white">MW Reindex</strong> measures the URL → IRL loop.</>,
              ].map((t, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className="text-[#66C9F3] font-bold tabular-nums">{i + 1}.</span>
                  <span>{t}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── 01 · THE MEDIA SYSTEM ───────────────────────────────────────────── */}
      <section id="media-system" className="scroll-mt-32 py-16 md:py-24 bg-[#F8FAFC] border-b border-[#E2E8F0]">
        <div className="max-w-[1200px] mx-auto px-4 md:px-8">
          <SectionHead eyebrow="01 · Understanding Channel Roles" title="The Media System: Distinct Roles, Not a Reach Race">
            When you only look at raw reach numbers, social media&apos;s massive daily scale overshadows every other channel. When we instead compare channels by their relative strengths, two clear, complementary jobs emerge.
          </SectionHead>

          <div className="grid md:grid-cols-2 gap-6 items-stretch mb-6">
            {[
              {
                tag: 'URL · The Digital Primer', name: 'Social Media', color: BLUE, tagCls: 'bg-[#2554A2]/10 text-[#2554A2]',
                body: <>Built for sparking curiosity, introducing products, and capturing quick scrolling attention online. <strong className="text-[#0F172A]">It opens the door.</strong></>,
                points: [<>Captures initial attention (<strong className="tabular-nums" style={{ color: BLUE }}>104.2</strong> index)</>, <>Sparks product discovery (<strong className="tabular-nums" style={{ color: BLUE }}>103.5</strong> index)</>, <>Builds early interest online at scale</>],
              },
              {
                tag: 'IRL · The Real-World Closer', name: 'NETT OOH', color: GREEN, tagCls: 'bg-[#2E8B57]/15 text-[#1F6E43]',
                body: <>Excels at turning interest into confidence out in the physical world—reducing hesitation right before a purchase. <strong className="text-[#0F172A]">It closes the sale.</strong></>,
                points: [<>Gives a clear reason to choose (<strong className="tabular-nums" style={{ color: GREEN }}>107.2</strong> index)</>, <>Makes brand claims feel real and trustworthy (<strong className="tabular-nums" style={{ color: GREEN }}>106.6</strong> index)</>, <>Reaches shoppers right near purchase (<strong className="tabular-nums" style={{ color: GREEN }}>105.2</strong> index)</>],
              },
            ].map(card => (
              <article key={card.name} className="bg-white rounded-3xl p-6 border border-[#E2E8F0] border-t-4 shadow-sm flex flex-col justify-between h-full" style={{ borderTopColor: card.color }}>
                <div>
                  <span className={`inline-block px-4 py-1 rounded-full ${T.labelSm} uppercase mb-4 ${card.tagCls}`}>{card.tag}</span>
                  <h3 className={`${T.headlineMd} text-[#1A2B5F] mb-1`}>{card.name}</h3>
                  <p className={`${T.bodyMd} text-[#475569] mb-6`}>{card.body}</p>
                </div>
                <ul className={`flex flex-col gap-2 ${T.bodyMd} text-[#0F172A]`}>
                  {card.points.map((p, i) => (
                    <li key={i} className="flex items-start gap-2 pt-2 border-t border-[#E2E8F0]">
                      <CheckCircleIcon className="w-5 h-5 mt-0.5 shrink-0" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6 flex items-start gap-4 shadow-sm mb-8">
            <InfoIcon className="w-6 h-6 text-[#0369A1] shrink-0" />
            <p className={`${T.bodyMd} text-[#475569]`}>
              <strong className="text-[#0F172A]">What is NETT OOH?</strong> The combined, unduplicated audience reached across all Out-of-Home formats—Static billboards, Indoor digital screens, and Roadside digital boards.
            </p>
          </div>

          <MediaSystemProof />

          <div className="mt-6 bg-[#0B132B] text-white rounded-3xl p-6 md:p-8 flex items-start gap-4 shadow-sm">
            <span className="text-[28px] text-[#66C9F3] leading-none shrink-0 mt-0.5" aria-hidden="true">⬡</span>
            <div className="flex flex-col gap-2">
              <h4 className={`${T.titleMd} md:text-[20px]`}>The Methodology &amp; Interpretation Guardrail</h4>
              <p className={`${T.bodyMd} text-[#BFE7FB]/90`}>
                To remove the scale bias of dominant channels, this data uses vertical indexing where <strong className="text-white tabular-nums">100</strong> represents a channel&apos;s average association across 32 analyzed statements. Because standard deviations vary across these attributes, we apply a strict, standardized performance threshold: only index scores of <strong className="text-white tabular-nums">103+</strong> (or <strong className="text-white tabular-nums">97</strong> and below) are recognized as distinct channel strengths.
              </p>
              <p className={`${T.bodySm} text-[#BFE7FB]/75 pt-2 border-t border-white/10`}>
                <strong className="text-white">Note:</strong> These findings serve as our inaugural Pilot Market Read, capturing descriptive associations of media roles based on a 479-respondent Malaysian panel. While the data highlights the universal overlap between digital discovery and real-world action, these specific indices represent perceived strengths, not absolute reach or causal incrementality.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 02 · CHALLENGER BRANDS ──────────────────────────────────────────── */}
      <ChallengerSection />

      {/* ── 03 · OOH FORMATS ────────────────────────────────────────────────── */}
      <section id="formats" className="scroll-mt-32 py-16 md:py-24 bg-[#F8FAFC] border-b border-[#E2E8F0]">
        <div className="max-w-[1200px] mx-auto px-4 md:px-8">
          <SectionHead eyebrow="03 · Choosing the Right Format" title="Not All OOH is Equal: Specialized Real-World Strengths">
            Billboards and digital screens aren&apos;t one-size-fits-all. Each format plays a different role in a shopper&apos;s day—so matching the format to your campaign goal makes every dollar work harder.
          </SectionHead>
          <div className="grid md:grid-cols-3 gap-6 items-stretch">
            {FORMATS.map(f => (
              <article key={f.name} className={`${CARD_HOVER} bg-white rounded-3xl overflow-hidden border border-[#E2E8F0] shadow-sm flex flex-col h-full`}>
                <div className="relative h-48 bg-[#0B132B]">
                  <Image src={`${IMG}/${f.img}`} alt={f.alt} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
                  <span className={`absolute top-3 left-3 px-4 py-1 rounded-full text-white ${T.labelSm} uppercase shadow ${f.badge}`}>{f.name}</span>
                </div>
                <div className="p-6 flex-1 flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`${T.headlineLg} text-[#1A2B5F] tabular-nums`}>{f.score}</span>
                    <span className={`${T.labelSm} uppercase text-[#475569]`}>{f.scoreLabel}</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#F1F5F9] overflow-hidden">
                    <div className="h-full rounded-full bg-[#2554A2]" style={{ width: f.fill }} />
                  </div>
                  <div className="bg-[#F8FAFC] rounded-xl p-4">
                    <div className={`${T.labelSm} uppercase text-[#2554A2] mb-1`}>Primary Role</div>
                    <div className={`${T.titleMd} text-[#1A2B5F]`}>{f.role}</div>
                  </div>
                  <div className="bg-[#F8FAFC] rounded-xl p-4">
                    <div className={`${T.labelSm} uppercase text-[#475569] mb-1`}>Best Goal / Creative Tactic</div>
                    <p className={`${T.bodySm} text-[#475569]`}>{f.tactic}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── 04 · CASE STUDIES ───────────────────────────────────────────────── */}
      <section id="case-studies" className="scroll-mt-32 py-16 md:py-24 bg-white border-b border-[#E2E8F0]">
        <div className="max-w-[1200px] mx-auto px-4 md:px-8">
          <SectionHead eyebrow="04 · Real-World Case Studies" title="Synergy in Action: Proven Campaign Results">
            Research shows that digital and physical ads reach the exact same people at different points in their day. Here is what happens when brands run them together and measure results against a control group.
          </SectionHead>

          <div className="bg-[#F8FAFC] rounded-3xl border border-[#E2E8F0] p-6 md:p-8 mb-6 flex flex-col md:flex-row items-center gap-6 md:gap-10">
            <div className="relative w-40 h-40 shrink-0">
              <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90" aria-hidden="true">
                <circle cx="60" cy="60" r="48" fill="none" stroke="#E2E8F0" strokeWidth="14" />
                <circle cx="60" cy="60" r="48" fill="none" stroke={BLUE} strokeWidth="14" strokeDasharray="219.8 301.6" strokeLinecap="round" />
                <circle cx="60" cy="60" r="48" fill="none" stroke={CYAN} strokeWidth="14" strokeDasharray="60.3 301.6" strokeDashoffset="-222" strokeLinecap="round" />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[28px] font-bold text-[#1A2B5F] tabular-nums leading-none">72.9%</span>
                <span className={`${T.labelSm} text-[#475569] mt-1`}>Dual Segment<br />(Social + OOH)</span>
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <h3 className={`${T.headlineMd} text-[#1A2B5F]`}>One Audience, Two Environments</h3>
              <p className={`${T.bodyMd} text-[#475569]`}>
                In our Malaysian Pilot Market Read, <strong className="text-[#0F172A]">72.9%</strong> of people sat in the Dual (Social + OOH) segment—compared to just <strong className="text-[#0F172A]">20.0%</strong> in the Social-only segment. Digital and outdoor channels reinforce each other throughout the same person&apos;s day.
              </p>
              <div className={`flex flex-wrap gap-4 ${T.labelMd} text-[#0F172A]`}>
                <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: BLUE }} />Dual (Social + OOH): <strong>72.9%</strong></span>
                <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: CYAN }} />Social-Only: <strong>20.0%</strong></span>
                <span className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-[#E2E8F0]" />Other / OOH-Only: <strong>7.1%</strong></span>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-6 items-stretch">
            {CASES.map(c => (
              <article key={c.n} className={`${CARD_HOVER} bg-white rounded-3xl overflow-hidden border border-[#E2E8F0] shadow-sm flex flex-col h-full`}>
                <div className="relative h-48 bg-[#0B132B]">
                  <Image src={`${IMG}/${c.img}`} alt={c.alt} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
                  <span className={`absolute top-3 left-3 px-4 py-1 rounded-full bg-[#0B132B]/85 text-white ${T.labelSm} uppercase`}>Case Study {c.n}</span>
                </div>
                <div className="p-6 flex-1 flex flex-col gap-3">
                  <div className={`${T.labelSm} uppercase text-[#0369A1]`}>{c.market}</div>
                  <div>
                    <div className={`${T.headlineLg} tabular-nums`} style={{ color: c.color }}>{c.stat}</div>
                    <div className={`${T.labelMd} text-[#475569]`}>{c.statLabel}</div>
                  </div>
                  <p className={`${T.bodySm} text-[#475569]`}>{c.body}</p>
                  {c.chips && (
                    <div className="flex flex-wrap gap-2 mt-auto pt-2">
                      {c.chips.map(ch => (
                        <span key={ch} className={`px-3 py-1 rounded-full bg-[#F1F5F9] border border-[#E2E8F0] ${T.labelMd} text-[#1A2B5F]`}>{ch}</span>
                      ))}
                    </div>
                  )}
                  {c.quote && (
                    <blockquote className={`mt-auto pt-3 border-t border-[#E2E8F0] ${T.bodySm} italic text-[#1A2B5F]`}>{c.quote}</blockquote>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── 05 · KEY TAKEAWAYS ──────────────────────────────────────────────── */}
      <section id="key-takeaways" className="scroll-mt-32 py-16 md:py-24 bg-[#F8FAFC] border-b border-[#E2E8F0]">
        <div className="max-w-[1200px] mx-auto px-4 md:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div className="max-w-3xl flex flex-col gap-2">
              <span className={`${T.labelSm} uppercase text-[#0369A1]`}>05 · Summary</span>
              <h2 className={`${T.headlineLg} text-[#1A2B5F]`}>Key Takeaways</h2>
              <p className={`${T.bodyLg} text-[#475569]`}>Four core proof points from our Pilot Market Read, historical Brand Lift Studies, and live APAC campaigns.</p>
            </div>
            <span className={`${T.labelMd} text-[#475569]`}>Click any key takeaway for more details</span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
            {kpi('dual',
              <>Shoppers reached by both <strong className="text-[#0F172A]">Social + OOH</strong> in the same day.</>,
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-[32px] font-bold leading-none tabular-nums" style={{ color: BLUE }}>72.9%</div>
                  <div className={`${T.labelMd} text-[#1A2B5F] mt-1`}>Dual Audience</div>
                </div>
                <svg viewBox="0 0 48 48" className="w-12 h-12 -rotate-90" aria-hidden="true">
                  <circle cx="24" cy="24" r="18" fill="none" stroke="#E2E8F0" strokeWidth="6" />
                  <circle cx="24" cy="24" r="18" fill="none" stroke={BLUE} strokeWidth="6" strokeDasharray="82.4 113.1" strokeLinecap="round" />
                </svg>
              </div>
            )}
            {kpi('static',
              <><strong className="text-[#0F172A]">Static OOH</strong> Choice Index — top driver for picking a brand over competitors.</>,
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[32px] font-bold leading-none tabular-nums" style={{ color: BLUE }}>131.2</div>
                  <span className={`${T.labelSm} px-2 py-1 rounded-full bg-[#2554A2]/10 text-[#2554A2]`}>+31.2 vs 100</span>
                </div>
                <div className="h-2 mt-3 rounded-full bg-[#F1F5F9] overflow-hidden"><div className="h-full rounded-full" style={{ width: '96%', background: BLUE }} /></div>
              </div>
            )}
            {kpi('challenger',
              <>Average awareness gain for brands starting under 60% awareness after adding <strong className="text-[#0F172A]">OOH</strong>.</>,
              <div>
                <div className="flex items-end justify-between gap-2">
                  <div className="text-[32px] font-bold leading-none tabular-nums text-[#0369A1]">+30.4pp</div>
                  <div className="flex items-end gap-1" aria-hidden="true">
                    <span className="w-2 h-3 rounded-sm bg-[#66C9F3]" /><span className="w-2 h-5 rounded-sm bg-[#2E8B57]" /><span className="w-2 h-8 rounded-sm bg-[#2554A2]" />
                  </div>
                </div>
                <div className={`${T.labelMd} text-[#1A2B5F] mt-1`}>Emerging Brand Lift</div>
              </div>
            )}
            {kpi('tiktok',
              <>Brand favorability jump when pairing TikTok video with DOOH screens vs. control.</>,
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[32px] font-bold leading-none tabular-nums" style={{ color: GREEN }}>+29 pts</div>
                  <BoltIcon className="w-7 h-7 text-[#F59222]" />
                </div>
                <div className={`${T.labelMd} text-[#1A2B5F] mt-1`}>Synergy Favorability Lift</div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── 06 · MW REINDEX + BOOK A DEMO ───────────────────────────────────── */}
      <section id="reindex" className="scroll-mt-32 relative py-16 md:py-24 bg-[#0B132B] text-white overflow-hidden">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <Image src="/assets/images/mw-science/no-boundaries-bg.jpg" alt="" fill sizes="100vw" className="object-cover opacity-50" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0B132B]/80 via-[#0B132B]/70 to-[#0B132B]/95" />
        </div>
        <div className="relative z-10 max-w-[1100px] mx-auto px-4 md:px-8 flex flex-col items-center text-center gap-6">
          <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm">
            <ProductLogo product="science" className="h-6 w-auto" />
            <span className="w-px h-4 bg-white/30" aria-hidden="true" />
            <span className={`${T.labelSm} uppercase text-[#BFE7FB]`}>MW Reindex · Built on MW Science</span>
          </div>
          <h2 className={`${T.headlineLg} text-balance`}>Out of the phone. Into the world. Back with proof.</h2>
          <p className={`${T.bodyLg} text-[#CBD5E1] max-w-3xl text-pretty`}>
            <strong className="text-white">MW Reindex</strong> is the incrementality operating system—the fair test for advertising in the real world. It follows the audience you already bought online into the real world, proves what changed against matched people who were not exposed, and brings those people back to your digital campaigns.
          </p>
          <div className="inline-flex flex-col sm:flex-row items-center gap-2 sm:gap-4 px-6 py-4 rounded-2xl bg-white/5 border border-[#F59222]/40">
            <span className="text-[32px] font-bold text-[#F59222] tabular-nums leading-none">56.7¢</span>
            <span className={`${T.bodyMd} text-[#CBD5E1] text-left`}>of every programmatic digital dollar never reaches a real, viewable ad.</span>
          </div>

          <div className="grid md:grid-cols-3 gap-6 w-full mt-2">
            {REINDEX_STEPS.map(s => (
              <div key={s.n} className={`${CARD_HOVER} p-6 rounded-3xl bg-[#1A2B5F]/80 backdrop-blur-sm border border-[#38BDF8]/25 text-left flex flex-col gap-2`}>
                <div className="w-10 h-10 flex items-center justify-center bg-[#38BDF8]/20 text-[#38BDF8] font-bold [clip-path:polygon(50%_0%,100%_25%,100%_75%,50%_100%,0%_75%,0%_25%)]">{s.n}</div>
                <h4 className={`${T.titleMd} md:text-[20px]`}>{s.title}</h4>
                <p className={`${T.bodyMd} text-[#CBD5E1]`}>{s.body}</p>
              </div>
            ))}
          </div>

          {/* The design's roundtable sign-up, replaced with Book a Demo (site demo form). */}
          <div className="w-full mt-4 rounded-3xl bg-white text-[#0F172A] p-6 md:p-10 flex flex-col md:flex-row items-center justify-between gap-6 text-left shadow-xl">
            <div className="flex flex-col gap-2 max-w-2xl">
              <span className={`${T.labelSm} uppercase text-[#0369A1]`}>See It in Action</span>
              <h3 className={`${T.headlineMd} text-[#1A2B5F]`}>Book a demo of MW Reindex</h3>
              <p className={`${T.bodyMd} text-[#475569]`}>
                See how MW Reindex measures the URL → IRL loop for your brand. Our MW Science team will walk you through the methodology, the controlled test design and how a pilot would work.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row gap-3 shrink-0">
              <CTAButton href="/contact" className={BOOK_DEMO_BTN}>
                <span>Book a Demo</span>
                <ArrowIcon className="w-[18px] h-[18px] transition-transform duration-150 group-hover:translate-x-1" />
              </CTAButton>
              <Link
                href="/url-to-irl#get-the-report"
                className={`inline-flex items-center justify-center px-6 py-3.5 rounded-full border border-[#1A2B5F] text-[#1A2B5F] ${T.labelLg} transition-all duration-150 hover:bg-[#1A2B5F] hover:text-white hover:-translate-y-0.5 active:scale-95`}
              >
                Get the URL2IRL Insights Report
              </Link>
            </div>
          </div>
        </div>
      </section>

      <InsightModal insight={insight} onClose={() => setInsight(null)} />
    </div>
  )
}
