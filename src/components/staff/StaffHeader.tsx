import Link from 'next/link'

// The staff dashboard's header: who is signed in, the three tabs, the title
// and up to four numbers (Rif, 18 Dec 2026: proposals, mock-ups and
// enquiries in one place, by market).

export type StaffTab = 'proposals' | 'mockups' | 'enquiries'
const TABS: { id: StaffTab; label: string; href: string }[] = [
  { id: 'proposals', label: 'Proposals', href: '/staff/proposals' },
  { id: 'mockups', label: 'Mock-ups', href: '/staff/mockups' },
  { id: 'enquiries', label: 'Enquiries', href: '/staff/enquiries' },
]

export function StaffHeader({ tab, name, title, intro, stats, counts, statsFor }: { tab: StaffTab; name: string; title: string; intro: string; stats: [string, number][]; counts?: Partial<Record<StaffTab, number>>; statsFor?: string }) {
  return (
    <section className="bg-[#2563eb] text-white mw-hero-top pb-8">
      <div className="mw-container">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-bold uppercase tracking-wider text-cyan-300">Moving Walls team</span>
          <span className="ml-auto text-sm text-blue-100">{name} · <Link href="/api/staff/login?off=1" prefetch={false} className="inline-flex min-h-11 items-center underline">Sign out</Link></span>
        </div>
        <nav aria-label="Dashboard" className="mt-5 flex gap-1 overflow-x-auto rounded-xl bg-white/10 p-1 ring-1 ring-white/15 sm:inline-flex">
          {TABS.map(t => (
            <Link key={t.id} href={t.href} aria-current={t.id === tab ? 'page' : undefined}
              className={`mw-tap flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 text-sm font-semibold sm:flex-none ${t.id === tab ? 'bg-white text-[#2563eb]' : 'text-white hover:bg-white/10'}`}>
              {t.label}{counts?.[t.id] ? <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${t.id === tab ? 'bg-amber-100 text-amber-800' : 'bg-amber-300 text-gray-900'}`} title="New, not yet handled">{counts[t.id]}</span> : null}
            </Link>
          ))}
        </nav>
        <h1 className="mt-6 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-2 max-w-[60ch] text-blue-100/90">{intro}</p>
        {statsFor && <p className="mt-6 text-sm font-semibold text-blue-100">Numbers for: {statsFor}</p>}
        <dl className={`${statsFor ? 'mt-2' : 'mt-6'} grid grid-cols-2 gap-4 sm:grid-cols-4`}>
          {stats.map(([k, v]) => (
            <div key={k} className="rounded-xl bg-white/10 p-4 ring-1 ring-white/15"><dt className="text-xs font-semibold uppercase tracking-wider text-blue-100/80">{k}</dt><dd className="mt-1 text-2xl font-bold">{v}</dd></div>
          ))}
        </dl>
      </div>
    </section>
  )
}
