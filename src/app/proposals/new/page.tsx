import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import { sitesFor, inventoryEnabled } from '@/lib/inventory/source'
import { ensureMarkets } from '@/lib/proposal/marketsData'
import { BriefForm } from '@/components/proposal/BriefForm'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Build an instant OOH proposal | Moving Walls', robots: { index: false, follow: false } }

// Where the brief starts (Mehul, 18 Dec 2026: it must match where you are
// building from): the ?country=&city= a location page's link carries, else
// the visitor's own country when it is a market, else Malaysia. The form then
// prefers the country of a shortlist, if there is one and no link chose.
const ISO: Record<string, string> = { MY: 'malaysia', SG: 'singapore', ID: 'indonesia', TH: 'thailand', PH: 'philippines', VN: 'vietnam', IN: 'india' }

export default async function NewProposalPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!inventoryEnabled()) notFound()
  // Format choices come from the live inventory of the first market with sites.
  const markets = await ensureMarkets()
  // No inventory country (a failed pull): no form rather than an empty one.
  if (!markets.length) notFound()
  const formats: Record<string, string[]> = {}
  for (const m of markets) for (const c of m.cities.filter(x => x.available)) {
    const sites = await sitesFor(m.countrySlug, c.slug)
    formats[`${m.countrySlug}/${c.slug}`] = Array.from(new Set(sites.map(s => s.displayFormat ?? s.format).filter(Boolean) as string[])).sort()
  }
  const q = await searchParams
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.toLowerCase().trim() ?? ''
  const linked = markets.find(m => m.countrySlug === one(q.country))
  const geo = ISO[((await headers()).get('cloudfront-viewer-country') ?? '').toUpperCase()]
  const start = linked ?? markets.find(m => m.countrySlug === geo) ?? markets.find(m => m.countrySlug === 'malaysia') ?? markets[0]
  const city = linked?.cities.find(c => c.slug === one(q.city))?.slug ?? null
  return <BriefForm markets={markets} formats={formats} startCountry={start.countrySlug} startCity={city} linked={!!linked} />
}
