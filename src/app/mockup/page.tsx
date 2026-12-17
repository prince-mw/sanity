import type { Metadata } from 'next'
import Link from 'next/link'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import { ArrowRight } from 'lucide-react'
import { inventoryEnabled, sitesFor } from '@/lib/inventory/source'
import { ensureMarkets } from '@/lib/proposal/marketsData'
import { MARKETS } from '@/lib/proposal/markets'
import type { PublicSite } from '@/lib/inventory/types'
import { SgSectionHeading } from '@/components/SingaporeShared'

// "Pick a billboard, see your ad on it": every site with a photo takes the
// mock-up; browsed by country, city and area in a sidebar, 12 at a time. The entry point the
// promos send people to (Rif, 11 Nov 2026).
export const revalidate = 300

export const metadata: Metadata = {
  title: 'See your ad on a real billboard | Moving Walls',
  description: 'Pick a billboard or digital screen, add your logo and a line or upload your creative, and see it on the real site photo in seconds. Image or video, free.',
}

type Area = { name: string; slug: string; total: number }
type CityGroup = { name: string; slug: string; total: number; sites: PublicSite[]; areas: Area[] }
type Group = { countryName: string; countrySlug: string; total: number; cities: CityGroup[] }

const PER_PAGE = 12

/** Every site with a photo, by country and city, with each city's areas (Rif, 17 Dec 2026: a sidebar, not one long page). */
async function sitesWithFaces(): Promise<Group[]> {
  await ensureMarkets()
  const out: Group[] = []
  for (const m of MARKETS) {
    const cities: CityGroup[] = []
    for (const c of m.cities.filter(c => c.available)) {
      const all = await sitesFor(m.countrySlug, c.slug).catch(() => [] as PublicSite[])
      const sites = all.filter(s => s.photos[0])
      if (!sites.length) continue
      const areas = new Map<string, Area>()
      for (const s of sites) if (s.areaSlug && s.areaName) { const a = areas.get(s.areaSlug) ?? { name: s.areaName, slug: s.areaSlug, total: 0 }; a.total++; areas.set(s.areaSlug, a) }
      cities.push({ name: c.name, slug: c.slug, total: sites.length, sites, areas: [...areas.values()].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name)) })
    }
    if (cities.length) out.push({ countryName: m.countryName, countrySlug: m.countrySlug, total: cities.reduce((n, c) => n + c.total, 0), cities })
  }
  return out
}

type Query = { country?: string; city?: string; area?: string; page?: string }
const href = (q: Query) => { const p = new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][]); const s = p.toString(); return `/mockup${s ? `?${s}` : ''}#sites` }

export default async function MockupIndexPage({ searchParams }: { searchParams: Promise<Query> }) {
  if (!inventoryEnabled()) notFound()
  const q = await searchParams
  const groups = await sitesWithFaces()
  const total = groups.reduce((n, g) => n + g.total, 0)
  const country = groups.find(g => g.countrySlug === q.country) ?? groups[0]
  const city = country?.cities.find(c => c.slug === q.city)
  const area = city?.areas.find(a => a.slug === q.area)
  const pool = area ? city!.sites.filter(s => s.areaSlug === area.slug) : city ? city.sites : country ? country.cities.flatMap(c => c.sites) : []
  const pages = Math.max(1, Math.ceil(pool.length / PER_PAGE))
  const page = Math.min(pages, Math.max(1, Number(q.page) || 1))
  const shown = pool.slice((page - 1) * PER_PAGE, page * PER_PAGE)
  const place = area ? `${area.name}, ${city!.name}` : city ? city.name : country?.countryName ?? ''
  const scope: Query = { country: country?.countrySlug, city: city?.slug, area: area?.slug }
  const link = (active: boolean, depth: 0 | 1 | 2) => `mw-tap flex min-h-[40px] items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-left ${depth === 1 ? 'ml-3 text-sm' : depth === 2 ? 'ml-6 text-sm' : 'font-semibold'} ${active ? 'bg-blue-50 font-semibold text-[#2563eb]' : 'text-gray-700 hover:bg-gray-50'}`
  const count = (n: number) => <span className="flex-shrink-0 text-xs font-normal text-gray-500">{n.toLocaleString('en-US')}</span>
  const sidebar = (
    <nav aria-label="Filter sites by place">
      <ul className="space-y-0.5">
        {groups.map(g => (
          <li key={g.countrySlug}>
            <Link href={href({ country: g.countrySlug })} aria-current={g === country && !city ? 'page' : undefined} className={link(g === country && !city, 0)}>{g.countryName}{count(g.total)}</Link>
            {g === country && (
              <ul className="mt-0.5 space-y-0.5">
                {g.cities.map(c => (
                  <li key={c.slug}>
                    <Link href={href({ country: g.countrySlug, city: c.slug })} aria-current={c === city && !area ? 'page' : undefined} className={link(c === city && !area, 1)}>{c.name}{count(c.total)}</Link>
                    {c === city && c.areas.length > 1 && (
                      <ul className="mt-0.5 space-y-0.5">
                        {c.areas.map(a => <li key={a.slug}><Link href={href({ country: g.countrySlug, city: c.slug, area: a.slug })} aria-current={a === area ? 'page' : undefined} className={link(a === area, 2)}>{a.name}{count(a.total)}</Link></li>)}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </nav>
  )
  return (
    <div className="bg-white">
      <section className="bg-[#2563eb] text-white mw-hero-top pb-10 lg:pb-14">
        <div className="mw-container">
          <p className="text-sm font-bold uppercase tracking-wider text-cyan-300">Ad mock-up</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">See your ad on a real billboard.</h1>
          <p className="mt-4 max-w-2xl text-lg text-blue-100">Pick a site below. On its page, add your logo and a line, or upload your finished image or video, and it appears on the screen in that site&apos;s real photo, at the right perspective and in the screen&apos;s own light. Register once to see it, and we email you the version you choose together with the person who books that site.</p>
          <ul className="mt-6 grid gap-2 sm:grid-cols-3">
            {['Your logo and a line, or your own creative', 'Image or video, fitted to the screen', 'Free: one registration, nothing to install'].map(t => <li key={t} className="flex items-center gap-2 text-sm font-semibold"><span className="h-2 w-2 flex-shrink-0 rounded-full bg-cyan-300" aria-hidden="true" />{t}</li>)}
          </ul>
        </div>
      </section>

      <section className="mw-section" id="sites">
        <div className="mw-container">
          <SgSectionHeading title={total ? `${total.toLocaleString('en-US')} ${total === 1 ? 'site' : 'sites'} ready for your ad` : 'Sites are being prepared'} intro="Choose a country, city and area, then pick a site: your ad appears on that site’s own photo." />
          {total > 0 && (
            <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
              {/* Phones: the places fold away above the sites; larger screens: a sticky sidebar */}
              <details className="rounded-xl border border-gray-200 lg:hidden">
                <summary className="mw-tap flex min-h-[48px] cursor-pointer items-center justify-between px-4 font-semibold text-gray-900">Filter by place <span className="text-sm font-normal text-gray-500">{place}</span></summary>
                <div className="border-t border-gray-200 p-2">{sidebar}</div>
              </details>
              <aside className="hidden lg:block"><div className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-1">{sidebar}</div></aside>
              <div>
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-gray-200 pb-2">
                  <h3 className="text-xl font-bold text-gray-900">{pool.length.toLocaleString('en-US')} {pool.length === 1 ? 'site' : 'sites'} in {place}</h3>
                  {city && <Link href={`/locations/${country!.countrySlug}/${city.slug}${area ? `/${area.slug}` : ''}`} className="mw-tap text-sm font-semibold text-[#2563eb] hover:underline">See {area ? area.name : city.name} on the map →</Link>}
                </div>
                <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {shown.map(s => (
                    <li key={s.id}>
                      <Link href={`/locations/${s.countrySlug}/${s.citySlug}/${s.slug}#see-your-ad`} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white transition-all hover:-translate-y-1 hover:border-mw-blue-200 hover:shadow-precision-lg">
                        <span className="relative block aspect-[16/10] bg-gray-100"><Image src={s.photos[0]} alt="" fill sizes="(min-width: 1280px) 30vw, (min-width: 640px) 45vw, 100vw" className="object-cover" /></span>
                        <span className="flex flex-1 flex-col p-5">
                          <span className="text-xs font-bold uppercase tracking-wider text-mw-blue-600">{s.displayFormat ?? s.format}{s.areaName ? ` · ${s.areaName}` : ''}</span>
                          <span className="mt-1 font-bold leading-snug text-gray-900">{s.name}</span>
                          {s.size && <span className="mt-1 text-sm text-gray-500">{s.size}{s.specs?.resolution ? ` · ${s.specs.resolution}` : ''}</span>}
                          <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-[#2563eb] group-hover:underline">See your ad here <ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
                {pages > 1 && (
                  <nav aria-label="Pages" className="mt-8 flex items-center justify-between gap-4">
                    {page > 1 ? <Link href={href({ ...scope, page: String(page - 1) })} className="mw-tap inline-flex min-h-[44px] items-center rounded-lg border border-gray-300 px-4 font-semibold text-gray-700 hover:bg-gray-50">← Previous</Link> : <span />}
                    <span className="text-sm text-gray-600">Page {page} of {pages}</span>
                    {page < pages ? <Link href={href({ ...scope, page: String(page + 1) })} className="mw-tap inline-flex min-h-[44px] items-center rounded-lg border border-gray-300 px-4 font-semibold text-gray-700 hover:bg-gray-50">Next →</Link> : <span />}
                  </nav>
                )}
              </div>
            </div>
          )}
          {!total && <p className="text-gray-600">No site is ready yet. <Link href="/locations" className="font-semibold text-[#2563eb] hover:underline">Browse our locations</Link> and ask us for a mock-up on any site.</p>}
        </div>
      </section>

      <section className="bg-gray-50 mw-section-sm">
        <div className="mw-container grid gap-8 md:grid-cols-3">
          {[
            ['How the mock-up works', 'You place the ad on the screen in the photo, corner by corner, with zoom and snapping to help. Bent and curved screens have six points. Your creative is warped onto it in perspective, lit by the screen’s own light in the photo, and softened to the photo’s sharpness, so it looks placed, not pasted. You can drag the corners yourself if the fit is not exact.'],
            ['What you can upload', 'A logo (PNG, SVG or JPG) with a tagline, and we lay the ad out for you in your colour. Or your finished creative: an image, or a video up to 30 seconds. Each site page tells you the size the screen plays, with a blank template to download, and shows exactly how a different size would be fitted.'],
            ['What happens next', 'Register once and the mock-up unlocks on that site. Press “Send to our team” and we email you that exact version, with the details of the person who books the site. In an instant proposal, every site in your plan is mocked up with the same creative once you approve it.'],
          ].map(([h, b]) => <div key={h}><h3 className="font-bold text-gray-900">{h}</h3><p className="mt-2 text-sm leading-relaxed text-gray-600">{b}</p></div>)}
        </div>
      </section>
    </div>
  )
}
