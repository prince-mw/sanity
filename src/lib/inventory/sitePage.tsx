import { Metadata } from 'next'
import { permanentRedirect } from 'next/navigation'
import { areasFor, sitesFor, usingSample } from '@/lib/inventory/source'
import { siteHasPage, siteTitle } from '@/lib/inventory/normalize'
import { getSiteContent, similarSites, siteInsightsFor } from '@/lib/inventory/siteContent'
import { contentWords, siteFaqs, siteOverview } from '@/lib/inventory/siteFaq'
import { getCountryContent } from '@/lib/inventory/placeContent'
import { areaPath, placeLabel, sitePath } from '@/lib/inventory/paths'
import { safeFetch } from '@/sanity/lib/fetch'
import { urlFor } from '@/sanity/lib/client'
import type { RelatedItem } from '@/lib/inventory/siteContent'
import type { PublicSite } from '@/lib/inventory/types'
import { InventorySiteClient } from '@/components/inventory/InventorySiteClient'

// Site page: one billboard or screen, at /locations/{country}/{city}/{site} (Rif, 7 Dec 2026).
// The route is the area route ([areaSlug]): an area's slug wins, then a site's. Only sites with a
// photo get a page; a site that leaves the inventory redirects to its city, so its ranking carries over.

const BASE = 'https://www.movingwalls.com'

// Last resort for the related rows: the latest case studies and articles, so each row always has three
// cards (Rif, 11 Nov 2026: "fill it up with all 3").
async function latest(): Promise<{ posts: RelatedItem[]; caseStudies: RelatedItem[] }> {
  const q = (t: string) => `*[_type == "${t}" && !(_id in path("drafts.**"))] | order(publishedAt desc)[0...3]{ _id, title, "slug": slug.current, excerpt, featuredImage, publishedAt }`
  const [p, c] = await Promise.all([safeFetch<any[]>(q('blogPost'), {}, []), safeFetch<any[]>(q('caseStudy'), {}, [])]) // eslint-disable-line @typescript-eslint/no-explicit-any
  const img = (f: unknown) => { try { return f ? urlFor(f).width(800).height(500).fit('crop').url() : null } catch { return null } }
  const map = (kind: RelatedItem['kind'], d: any): RelatedItem => ({ kind, id: d._id, title: d.title, href: kind === 'post' ? `/blog/${d.slug}` : `/case-studies/${d.slug}`, image: img(d.featuredImage), excerpt: d.excerpt ?? null, publishedAt: d.publishedAt ?? null, score: 10, reason: 'Latest' }) // eslint-disable-line @typescript-eslint/no-explicit-any
  return { posts: (p ?? []).filter(d => d?.slug).map(d => map('post', d)), caseStudies: (c ?? []).filter(d => d?.slug).map(d => map('caseStudy', d)) }
}

export type SiteParams = { slug: string; citySlug: string; siteSlug: string }

/** The site at this link, or one whose link before 7 Dec 2026 this is (`moved`: redirect to its page). */
export async function findSite(p: SiteParams): Promise<{ sites: PublicSite[]; site: PublicSite | null; moved: PublicSite | null }> {
  const sites = await sitesFor(p.slug, p.citySlug)
  const site = sites.find(s => s.slug === p.siteSlug) ?? null
  return { sites, site, moved: site ? null : sites.find(s => s.oldSlug === p.siteSlug) ?? null }
}

export async function siteMetadata(site: PublicSite): Promise<Metadata> {
  const format = site.displayFormat ?? site.format ?? 'Billboard'
  const title = siteTitle(site)
  const content = await getSiteContent(site)
  const description = content.description
    ? content.description.slice(0, 155).replace(/\s+\S*$/, '') + '…'
    : `${format}${site.size ? `, ${site.size}` : ''} at ${site.address ?? placeLabel(site)}. See the site details and location, and add it to an instant proposal.`
  const url = BASE + sitePath(site)
  return {
    // The root layout adds no suffix to an absolute title; siteTitle already ends with the brand.
    title: { absolute: title }, description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: 'website', images: site.photos[0] ? [{ url: site.photos[0] }] : [] },
    robots: usingSample() ? { index: false, follow: false } : undefined,
  }
}

export async function SitePageView({ site, sites }: { site: PublicSite; sites: PublicSite[] }) {
  if (!siteHasPage(site)) permanentRedirect(`/locations/${site.countrySlug}/${site.citySlug}`)
  const [siteContent, similar] = [await getSiteContent(site), similarSites(site, sites)]
  // Fewer than three related items that name the city: top up with the country's own, as the city
  // pages do (Rif, 11 Nov 2026: Penang sites showed none). Done here, not in getSiteContent, so the
  // proposal pages that also read site content do not pay for the extra query.
  const wide = siteContent.posts.length < 3 || siteContent.caseStudies.length < 3 ? await getCountryContent(site.countryName) : null
  const merge = <T extends { id: string }>(a: T[], b: T[]) => [...a, ...b.filter(x => !a.some(y => y.id === x.id))]
  const topped = wide ? { ...siteContent, posts: merge(siteContent.posts, wide.posts), caseStudies: merge(siteContent.caseStudies, wide.caseStudies) } : siteContent
  const last = topped.posts.length < 3 || topped.caseStudies.length < 3 ? await latest() : null
  const content = last ? { ...topped, posts: merge(topped.posts, last.posts), caseStudies: merge(topped.caseStudies, last.caseStudies) } : topped
  const [insights, faqs] = [await siteInsightsFor(similar), siteFaqs(site, content.personas.map(x => x.name))]
  const description = content.description ?? site.description
  const overview = siteOverview(site, description)
  // The 150-word floor (Rif, 11 Nov 2026): the page's own words, not menus, footer or related links.
  const own = contentWords(site.name, description, overview, ...content.personas.flatMap(x => [x.name, x.who, x.when, x.why]), ...faqs.flatMap(f => [f.q, f.a]))
  if (own < 150) console.warn(`[site page] ${site.id} has ${own} words of its own content, under the 150 floor`)
  // The area only when it has its own page (an area of 3+ sites, never the city itself).
  const areaHref = site.areaSlug !== site.citySlug && (await areasFor(site.countrySlug, site.citySlug)).some(a => a.slug === site.areaSlug)
    ? areaPath(site.countrySlug, site.citySlug, site.areaSlug) : null
  const url = BASE + sitePath(site)
  const crumbs = [
    { name: 'Locations', item: `${BASE}/locations` },
    { name: site.countryName, item: `${BASE}/locations/${site.countrySlug}` },
    { name: site.cityName, item: `${BASE}/locations/${site.countrySlug}/${site.citySlug}` },
    ...(areaHref ? [{ name: site.areaName, item: BASE + areaHref }] : []),
    { name: site.heading ?? site.name, item: url },
  ]
  const jsonLd = [
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, ...c })) },
    {
      '@context': 'https://schema.org', '@type': 'Place', name: site.name, url,
      address: site.address ?? undefined,
      geo: site.lat != null ? { '@type': 'GeoCoordinates', latitude: site.lat, longitude: site.lng } : undefined,
      image: site.photos[0] ?? undefined,
    },
    ...(faqs.length ? [{
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    }] : []),
  ]
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <InventorySiteClient site={site} content={content} similar={similar} pagedIds={similar.filter(siteHasPage).map(s => s.id)} faqs={faqs} insights={insights} overview={overview} areaHref={areaHref} />
    </>
  )
}
