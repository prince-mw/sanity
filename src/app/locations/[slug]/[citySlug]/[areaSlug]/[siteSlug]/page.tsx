import { notFound, permanentRedirect } from 'next/navigation'
import { sitesFor } from '@/lib/inventory/source'
import { sitePath } from '@/lib/inventory/paths'

// Site links before 7 Dec 2026 had the area in them (/{country}/{city}/{area}/{site}). Site pages
// are now /{country}/{city}/{site} (src/lib/inventory/sitePage.tsx); every old link moves there,
// by its old or new slug, so links already shared keep working. A site that has gone moves to its city.

type Props = { params: Promise<{ slug: string; citySlug: string; areaSlug: string; siteSlug: string }> }

export const revalidate = 86400

export default async function OldSiteLink({ params }: Props) {
  const p = await params
  const sites = await sitesFor(p.slug, p.citySlug)
  const site = sites.find(s => s.slug === p.siteSlug) ?? sites.find(s => s.oldSlug === p.siteSlug)
  if (site) permanentRedirect(sitePath(site))
  if (sites.length) permanentRedirect(`/locations/${p.slug}/${p.citySlug}`)
  notFound()
}
