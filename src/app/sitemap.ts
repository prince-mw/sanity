import { MetadataRoute } from 'next'
import { client } from '@/sanity/lib/client'
import { defaultPartners } from '@/data/partners'
import { SG_BASE_PATH } from '@/data/singapore'
import { getSingaporeVenues } from '@/sanity/lib/singapore'
import { sitemapPlaces } from '@/lib/inventory/sitemapPlaces'

// Rendered on request rather than kept in the server's page cache: on Amplify the cached copy stopped
// refreshing (webhook and hourly revalidation never reached it), so pages published after a deploy were
// missing for days. CloudFront still caches /sitemap.xml for 10 minutes (s-maxage=600 in next.config.ts),
// so Sanity sees at most a handful of these queries an hour per edge location.
export const dynamic = 'force-dynamic'

// Publishing filter for Sanity queries
const publishedFilter = `isPublished == true && status == "published" && (scheduledPublishAt == null || scheduledPublishAt <= now())`

// Fetch all slugs for sitemap
async function getSitemapData() {
  const query = `{
    "blogPosts": *[_type == "blogPost" && ${publishedFilter}] | order(publishedAt desc) {
      "slug": slug.current,
      "lastModified": _updatedAt
    },
    "caseStudies": *[_type == "caseStudy" && ${publishedFilter}] | order(publishedAt desc) {
      "slug": slug.current,
      "lastModified": _updatedAt
    },
    "pressReleases": *[_type == "pressRelease" && ${publishedFilter}] | order(publishedAt desc) {
      "slug": slug.current,
      "lastModified": _updatedAt
    },
    "events": *[_type == "event" && ${publishedFilter}] | order(startDate desc) {
      "slug": slug.current,
      "lastModified": _updatedAt
    },
    "webinars": *[_type == "webinar" && ${publishedFilter}] | order(date desc) {
      "slug": slug.current,
      "lastModified": _updatedAt
    },
    "ebooks": *[_type == "ebook" && ${publishedFilter}] {
      "slug": slug.current,
      "lastModified": _updatedAt
    },
    "landingPages": *[_type == "landingPage" && ${publishedFilter}] {
      "slug": slug.current,
      "lastModified": _updatedAt
    },
    "products": *[_type == "product" && ${publishedFilter}] {
      "slug": slug.current,
      "lastModified": _updatedAt
    },
    "teamMembers": *[_type == "teamMember" && ${publishedFilter}] {
      "slug": slug.current,
      "lastModified": _updatedAt
    },
    "locations": *[_type == "location" && isActive == true && seo.noIndex != true] {
      "slug": slug.current,
      "lastModified": _updatedAt
    },
    "locationCities": *[_type == "locationCity" && isActive == true && seo.noIndex != true && defined(country->slug.current) && defined(slug.current)] {
      "countrySlug": country->slug.current,
      "citySlug": slug.current,
      "lastModified": _updatedAt
    },
    "noIndexCities": *[_type == "locationCity" && seo.noIndex == true && defined(country->slug.current) && defined(slug.current)] {
      "countrySlug": country->slug.current,
      "citySlug": slug.current
    },
    "locationRedirects": *[_type == "redirectSettings" && _id == "redirectSettings"][0].redirects[isActive == true && string::startsWith(lower(source), "/locations/")].source,
    "partnerPages": *[_type == "partnerPage" && isPublished != false && defined(slug.current)] {
      "slug": slug.current,
      "lastModified": _updatedAt
    },
    "partnerPageTotal": count(*[_type == "partnerPage"]),
    "pageSeoDocs": *[_type == "pageSeo" && defined(pageId)] {
      pageId,
      "lastModified": _updatedAt
    }
  }`

  // Not kept in the server's data cache either (see the note on `dynamic` above)
  return client.fetch(query, {}, { cache: 'no-store' })
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://www.movingwalls.com'
  const currentDate = new Date().toISOString()

  // Static pages with priorities. changeFreq reflects how often each page's content
  // actually changes — avoid 'daily' unless content genuinely updates that often.
  const staticPages = [
    { route: '', priority: 1, changeFreq: 'monthly' as const },
    { route: '/about', priority: 0.9, changeFreq: 'monthly' as const },
    { route: '/contact', priority: 0.9, changeFreq: 'monthly' as const },
    { route: '/platform', priority: 0.9, changeFreq: 'weekly' as const },
    // /race-week-malaysia-singapore is intentionally NOT listed here — it comes from the
    // Sanity landingPage doc (slug: race-week-malaysia-singapore) via landingPageEntries
    // below, so it automatically drops out of the sitemap when that doc is
    // unpublished/archived after the campaign ends.
    // Products
    { route: '/mw-planner', priority: 0.9, changeFreq: 'monthly' as const },
    { route: '/mw-market', priority: 0.9, changeFreq: 'monthly' as const },
    { route: '/mw-activate', priority: 0.9, changeFreq: 'monthly' as const },
    { route: '/mw-measure', priority: 0.9, changeFreq: 'monthly' as const },
    { route: '/mw-influence', priority: 0.9, changeFreq: 'monthly' as const },
    { route: '/mw-science', priority: 0.9, changeFreq: 'monthly' as const },
    { route: '/mw-science/lab', priority: 0.8, changeFreq: 'monthly' as const },
    { route: '/mw-science/url2irl', priority: 0.8, changeFreq: 'monthly' as const },
    { route: '/mw-studio', priority: 0.9, changeFreq: 'monthly' as const },
    { route: '/mw-inventory', priority: 0.9, changeFreq: 'monthly' as const },
    // Solutions
    { route: '/brands', priority: 0.85, changeFreq: 'monthly' as const },
    { route: '/agencies', priority: 0.85, changeFreq: 'monthly' as const },
    { route: '/media-owners', priority: 0.85, changeFreq: 'monthly' as const },
    { route: '/retail', priority: 0.85, changeFreq: 'monthly' as const },
    // URL2IRL Insights Report landing page: in the sitemap but deliberately not in the menu (Nov 2026)
    { route: '/url-to-irl', priority: 0.8, changeFreq: 'monthly' as const },
    { route: '/partners', priority: 0.7, changeFreq: 'monthly' as const },
    // Healthcare/Finance industry pages temporarily hidden — templated content, not final. Re-add once published.
    // Resources
    { route: '/blog', priority: 0.9, changeFreq: 'weekly' as const },
    { route: '/case-studies', priority: 0.85, changeFreq: 'weekly' as const },
    { route: '/events', priority: 0.8, changeFreq: 'monthly' as const },
    { route: '/webinars', priority: 0.8, changeFreq: 'monthly' as const },
    { route: '/ebooks', priority: 0.75, changeFreq: 'monthly' as const },
    // Whitepapers page and content type removed.
    { route: '/press-news', priority: 0.8, changeFreq: 'weekly' as const },
    // About
    { route: '/our-story', priority: 0.7, changeFreq: 'monthly' as const },
    { route: '/our-journey', priority: 0.7, changeFreq: 'monthly' as const },
    // Leadership page temporarily hidden — under construction. Re-add once published.
    { route: '/careers', priority: 0.8, changeFreq: 'weekly' as const },
    // Other
    // Integrations page temporarily hidden — being updated. Re-add once published.
    { route: '/locations', priority: 0.7, changeFreq: 'weekly' as const },
    { route: '/ooh-formats', priority: 0.7, changeFreq: 'monthly' as const },
    // API Reference page temporarily hidden — being reworked. Re-add once published.
    // Documentation page temporarily hidden — being reworked. Re-add once published.
    { route: '/community', priority: 0.6, changeFreq: 'monthly' as const },
    // Help Center page temporarily hidden — being updated. Re-add once published.
    { route: '/products', priority: 0.85, changeFreq: 'monthly' as const },
    { route: '/moving-hearts', priority: 0.4, changeFreq: 'yearly' as const },
    { route: '/search', priority: 0.5, changeFreq: 'weekly' as const },
    // Legal
    { route: '/privacy', priority: 0.3, changeFreq: 'yearly' as const },
    { route: '/cookies', priority: 0.3, changeFreq: 'yearly' as const },
    { route: '/terms', priority: 0.3, changeFreq: 'yearly' as const },
    // Press releases (series-c-funding, london-headquarters, ai-powered-audience-targeting,
    // privacy-first-measurement, transit-partnership, adtech-company-of-year) temporarily
    // hidden — being reworked. Re-add once published.
  ]

  // Fetch dynamic content from Sanity
  let sanityData = {
    blogPosts: [] as Array<{ slug: string; lastModified: string }>,
    caseStudies: [] as Array<{ slug: string; lastModified: string }>,
    pressReleases: [] as Array<{ slug: string; lastModified: string }>,
    events: [] as Array<{ slug: string; lastModified: string }>,
    webinars: [] as Array<{ slug: string; lastModified: string }>,
    ebooks: [] as Array<{ slug: string; lastModified: string }>,
    landingPages: [] as Array<{ slug: string; lastModified: string }>,
    products: [] as Array<{ slug: string; lastModified: string }>,
    teamMembers: [] as Array<{ slug: string; lastModified: string }>,
    locations: [] as Array<{ slug: string; lastModified: string }>,
    locationCities: [] as Array<{ countrySlug: string; citySlug: string; lastModified: string }>,
    noIndexCities: [] as Array<{ countrySlug: string; citySlug: string }>,
    locationRedirects: [] as string[] | null,
    partnerPages: [] as Array<{ slug: string; lastModified: string }>,
    partnerPageTotal: 0,
    pageSeoDocs: [] as Array<{ pageId: string; lastModified: string }>,
  }

  try {
    sanityData = await getSitemapData()
  } catch (error) {
    console.error('Error fetching Sanity data for sitemap:', error)
  }

  // Map each static route to its pageSeo document's real last-updated time (pageId matches the
  // route slug without a leading "/"; the homepage uses pageId "home"). Falls back to the current
  // build/request time for routes that have no pageSeo document (e.g. /products, /search).
  const pageSeoLastModified = new Map(sanityData.pageSeoDocs.map((doc) => [doc.pageId, doc.lastModified]))
  const lastModifiedForRoute = (route: string) => pageSeoLastModified.get(route === '' ? 'home' : route.slice(1)) || currentDate

  // Static pages entries
  const staticEntries: MetadataRoute.Sitemap = staticPages.map(({ route, priority, changeFreq }) => ({
    url: `${baseUrl}${route}`,
    lastModified: lastModifiedForRoute(route),
    changeFrequency: changeFreq,
    priority,
  }))

  // Location pages entries (sourced from Sanity so new/removed countries stay in sync)
  const locationEntries: MetadataRoute.Sitemap = sanityData.locations
    .filter((loc) => loc.slug)
    .map((loc) => ({
      url: `${baseUrl}/locations/${loc.slug}`,
      lastModified: loc.lastModified || currentDate,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    }))

  // Singapore venue pages (Sanity singaporeVenuePage docs, falling back to src/data/singapore.ts)
  const singaporeVenueEntries: MetadataRoute.Sitemap = (await getSingaporeVenues()).map((v) => ({
    url: `${baseUrl}${SG_BASE_PATH}/${v.slug}`,
    lastModified: currentDate,
    changeFrequency: 'monthly' as const,
    priority: 0.6,
  }))

  // Blog posts entries
  const blogEntries: MetadataRoute.Sitemap = sanityData.blogPosts
    .filter(post => post.slug)
    .map(post => ({
      url: `${baseUrl}/blog/${post.slug}`,
      lastModified: post.lastModified || currentDate,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }))

  // Case studies entries
  const caseStudyEntries: MetadataRoute.Sitemap = sanityData.caseStudies
    .filter(cs => cs.slug)
    .map(cs => ({
      url: `${baseUrl}/case-studies/${cs.slug}`,
      lastModified: cs.lastModified || currentDate,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    }))

  // Press releases entries
  const pressEntries: MetadataRoute.Sitemap = sanityData.pressReleases
    .filter(pr => pr.slug)
    .map(pr => ({
      url: `${baseUrl}/press-news/${pr.slug}`,
      lastModified: pr.lastModified || currentDate,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    }))

  // Events entries
  const eventEntries: MetadataRoute.Sitemap = sanityData.events
    .filter(event => event.slug)
    .map(event => ({
      url: `${baseUrl}/events/${event.slug}`,
      lastModified: event.lastModified || currentDate,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    }))

  // Webinars entries
  const webinarEntries: MetadataRoute.Sitemap = sanityData.webinars
    .filter(webinar => webinar.slug)
    .map(webinar => ({
      url: `${baseUrl}/webinars/${webinar.slug}`,
      lastModified: webinar.lastModified || currentDate,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    }))

  // Ebooks entries
  const ebookEntries: MetadataRoute.Sitemap = sanityData.ebooks
    .filter(ebook => ebook.slug)
    .map(ebook => ({
      url: `${baseUrl}/ebooks/${ebook.slug}`,
      lastModified: ebook.lastModified || currentDate,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    }))

  // Landing pages entries
  const landingPageEntries: MetadataRoute.Sitemap = sanityData.landingPages
    .filter(lp => lp.slug)
    .map(lp => ({
      url: `${baseUrl}/${lp.slug}`,
      lastModified: lp.lastModified || currentDate,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }))

  // Leadership/team member entries
  const leadershipEntries: MetadataRoute.Sitemap = sanityData.teamMembers
    .filter(member => member.slug)
    .map(member => ({
      url: `${baseUrl}/leadership/${member.slug}`,
      lastModified: member.lastModified || currentDate,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    }))

  // Location city entries
  const locationCityEntries: MetadataRoute.Sitemap = sanityData.locationCities
    .filter(city => city.countrySlug && city.citySlug)
    .map(city => ({
      url: `${baseUrl}/locations/${city.countrySlug}/${city.citySlug}`,
      lastModified: city.lastModified || currentDate,
      changeFrequency: 'weekly' as const,
      priority: 0.55,
    }))

  // City and area pages made from the inventory, listed once: Sanity's entry wins, and a page that is
  // noindex or redirected in Sanity stays out (docs/specs/sitemap-inventory-places.md).
  // No lastModified: the day of the pull is not the day the page changed.
  const skip = new Set([
    ...[...locationEntries, ...singaporeVenueEntries, ...locationCityEntries].map(e => e.url.slice(baseUrl.length)),
    ...sanityData.noIndexCities.map(c => `/locations/${c.countrySlug}/${c.citySlug}`),
    ...(sanityData.locationRedirects ?? []).map(source => source.toLowerCase().replace(/\/$/, '')),
  ])
  const inventoryPlaceEntries: MetadataRoute.Sitemap = (await sitemapPlaces())
    .filter(place => !skip.has(place.path))
    .map(place => ({
      url: `${baseUrl}${place.path}`,
      changeFrequency: 'weekly' as const,
      priority: place.level === 'city' ? 0.55 : 0.5,
    }))

  // Partner pages — falls back to the bundled defaults until partnerPage docs exist in Sanity
  const partnerSlugs = sanityData.partnerPageTotal > 0
    ? sanityData.partnerPages
    : defaultPartners.map(p => ({ slug: p.slug, lastModified: '' }))
  const partnerEntries: MetadataRoute.Sitemap = partnerSlugs
    .filter(p => p.slug)
    .map(p => ({
      url: `${baseUrl}/partners/${p.slug}`,
      lastModified: p.lastModified || currentDate,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    }))

  return [
    ...staticEntries,
    ...partnerEntries,
    ...locationEntries,
    ...singaporeVenueEntries,
    ...blogEntries,
    ...caseStudyEntries,
    ...pressEntries,
    ...eventEntries,
    ...webinarEntries,
    ...ebookEntries,
    ...landingPageEntries,
    ...leadershipEntries,
    ...locationCityEntries,
    ...inventoryPlaceEntries,
  ]
}
