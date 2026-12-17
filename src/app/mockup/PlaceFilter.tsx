'use client'

import { useRouter } from 'next/navigation'

type Opt = { slug: string; name: string; total: number }
type Props = {
  countries: Opt[]
  cities: Opt[]
  areas: Opt[]
  country?: string
  city?: string
  area?: string
}

/** Country, then city, then area dropdowns for the mock-up page (Rif, 17 Dec 2026: a country dropdown, and the
 *  cities and areas of that country after it, instead of a sidebar). Each choice reloads the page with ?country=… */
export default function PlaceFilter({ countries, cities, areas, country, city, area }: Props) {
  const router = useRouter()
  const go = (q: { country?: string; city?: string; area?: string }) => {
    const p = new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][])
    router.push(`/mockup${p.toString() ? `?${p}` : ''}#sites`, { scroll: false })
  }
  const label = (o: Opt) => `${o.name} (${o.total.toLocaleString('en-US')})`
  const select = 'mw-tap h-12 w-full rounded-xl border border-gray-300 bg-white px-3 text-base text-gray-900 focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/30'
  return (
    <form aria-label="Filter sites by place" className="grid gap-3 sm:grid-cols-3" onSubmit={e => e.preventDefault()}>
      <label className="block">
        <span className="mb-1 block text-sm font-semibold text-gray-700">Country</span>
        <select className={select} value={country ?? ''} onChange={e => go({ country: e.target.value })}>
          {countries.map(o => <option key={o.slug} value={o.slug}>{label(o)}</option>)}
        </select>
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-semibold text-gray-700">City</span>
        <select className={select} value={city ?? ''} onChange={e => go({ country, city: e.target.value })}>
          <option value="">All cities</option>
          {cities.map(o => <option key={o.slug} value={o.slug}>{label(o)}</option>)}
        </select>
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-semibold text-gray-700">Area</span>
        <select className={`${select} disabled:bg-gray-50 disabled:text-gray-400`} value={area ?? ''} disabled={!city || areas.length < 2} onChange={e => go({ country, city, area: e.target.value })}>
          <option value="">{city ? 'All areas' : 'Choose a city first'}</option>
          {areas.map(o => <option key={o.slug} value={o.slug}>{label(o)}</option>)}
        </select>
      </label>
    </form>
  )
}
