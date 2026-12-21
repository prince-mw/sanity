import { Metadata } from 'next'
import { legacyCountryMetadata, LegacyCountryPage } from './legacyCountry'
import { withXDefault } from '@/lib/hreflang'
import { draftMode } from 'next/headers'
import { notFound } from 'next/navigation'
import LocationDetailClient from '@/components/InventoryLocationDetailClient'
import { FAST_HERO_COUNTRIES } from '@/lib/fastHero'
import { sanitizeHtml } from '@/lib/sanitize'
import { getLocationBySlug, transformLocationFull, getCitiesByCountry, transformCityForList, getSanityImageUrl, getLocationCardsBySlugs } from '@/sanity/lib/fetch'
import { NEARBY_MARKETS, NEARBY_MARKETS_COPY } from '@/lib/nearbyMarkets'
import { getStaticLocationData, STATIC_LOCATION_SLUGS, LocationData } from '@/data/staticLocationData'
import { LOCATION_LANGUAGE_GROUPS, getLocationPageLang, latamHubBack } from '@/lib/locationLanguageGroups'
import { buildLocationJsonLd } from '@/lib/locationSchema'
import { ProposalPromo, newProposalHref } from '@/components/proposal/ProposalPromo'
import { marketOf } from '@/lib/proposal/markets'
import { promoEnabled } from '@/lib/proposal/promo'
import { LandingPageRenderer } from '@/components/location/landing'
import { CountryGuide } from '@/components/location/CountryGuide'
import { sitesFor, inventoryEnabled, inventoryCountry } from '@/lib/inventory/source'
import { guideFor, legacySections, marketData, mergeRelated, pickedStories, tailSections, withoutRepeats, type TemplateSection } from '@/lib/location/countryTemplate'
import { getCountryContent } from '@/lib/inventory/placeContent'
import { inventoryCityCards, oneCityCards } from '@/lib/location/inventoryPlaces'
import { getSingaporeVenues } from '@/sanity/lib/singapore'
import { SG_BASE_PATH } from '@/data/singapore'
import { PLACE_PLANS } from '@/data/place-names'
import { RelatedContent } from '@/components/inventory/ContentBlocks'
import { COUNTRY_GUIDE_DRAFTS } from '@/data/country-guide-drafts'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  // Countries without inventory keep movingwalls.com's own page, exactly as on main (Rif, 17 Dec 2026).
  if (!(await inventoryCountry(slug))) return legacyCountryMetadata({ params })
  
  // Try Sanity first
  const { isEnabled: isPreview } = await draftMode()
  const sanityLocation = await getLocationBySlug(slug, isPreview)
  if (sanityLocation) {
    const seo = sanityLocation.seo
    const title = seo?.metaTitle || sanityLocation.country
    const description = seo?.metaDescription || sanityLocation.description || `Explore OOH advertising opportunities in ${sanityLocation.country}.`
    const ogImage = getSanityImageUrl(seo?.ogImage || sanityLocation.heroImage, { width: 1200, height: 630, fit: 'crop' })
    
    return {
      title,
      description,
      keywords: seo?.enableKeywords !== false && seo?.keywords?.length ? seo.keywords : undefined,
      openGraph: {
        title,
        description,
        type: 'website',
        images: ogImage ? [{ url: ogImage, width: 1200, height: 630 }] : [],
      },
      alternates: {
        canonical: `https://www.movingwalls.com/locations/${slug}`,
        languages: withXDefault(LOCATION_LANGUAGE_GROUPS[slug]),
      },
      robots: seo?.noIndex || process.env.INVENTORY_PREVIEW === '1' ? { index: false, follow: false } : undefined,
    }
  }
  
  // Fall back to static data
  const staticData = getStaticLocationData(slug)
  if (staticData) {
    return {
      title: staticData.name,
      description: staticData.description,
      openGraph: {
        title: staticData.name,
        description: staticData.description,
        type: 'website',
      },
    }
  }
  
  // Default metadata for unknown slugs
  const formattedName = slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
  return {
    title: formattedName,
    description: `Explore Moving Walls operations and OOH advertising opportunities in ${formattedName}.`,
  }
}

export const revalidate = 3600;

// Generate static params for known locations
export async function generateStaticParams() {
  return STATIC_LOCATION_SLUGS.map((slug) => ({ slug }))
}

function buildFaqJsonLd(faqs: LocationData['faqs']) {
  if (!faqs || faqs.length === 0) return null
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  }
}

export default async function LocationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  // Countries without inventory keep movingwalls.com's own page, exactly as on main (Rif, 17 Dec 2026).
  if (!(await inventoryCountry(slug))) return LegacyCountryPage({ params })

  // Try to fetch from Sanity first
  const { isEnabled: isPreview } = await draftMode()
  const sanityLocation = await getLocationBySlug(slug, isPreview)

  if (sanityLocation) {
    const locationData = transformLocationFull(sanityLocation)
    // Fast-hero pages: sanitise custom HTML once here on the server, so phones don't re-run DOMPurify over
    // large embeds (the Americas pages carry ~76 KB) while the page is loading.
    if (FAST_HERO_COUNTRIES.has(slug) && locationData.sections) {
      locationData.sections = locationData.sections.map((sec) =>
        sec._type === 'customEmbed' && typeof sec.code === 'string' ? { ...sec, code: sanitizeHtml(sec.code), preSanitized: true } : sec
      )
    }
    // Countries grouped into big cities and states (src/data/place-names.ts) say so in the card heading.
    if (PLACE_PLANS[slug] && !locationData.citiesHeading) {
      locationData.citiesHeading = 'Explore by city and state'
      locationData.citiesSubheading ||= `Out-of-home advertising across ${sanityLocation.country || locationData.name}'s cities and states`
    }
    // Pages that link to their sub-pages from their own sections (e.g. Philippines) hide the automatic city grid,
    // except where the inventory pages are on: there every country shows its city cards (Rif, 8 Dec 2026).
    const hideCards = !!(sanityLocation as { hideCityCards?: boolean }).hideCityCards && !inventoryEnabled()
    const cmsCities = hideCards ? [] : (await getCitiesByCountry(slug, isPreview)).map(transformCityForList)
    // Cities the inventory has but the CMS does not list yet still get a card (and a page).
    const placeCards = hideCards ? cmsCities : await inventoryCityCards(slug, cmsCities)
    // A one-city country (Singapore) shows its areas; Singapore's venue pages (MRT, Airport…) keep
    // their cards, as they have on movingwalls.com (Dinesh, 8 Dec 2026).
    const oneCity = inventoryEnabled() ? await oneCityCards(slug, placeCards) : placeCards
    const venues = slug === 'singapore' && inventoryEnabled() ? (await getSingaporeVenues(isPreview)).map(v => ({
      country: sanityLocation.country || locationData.name, city: v.breadcrumbLabel || v.tabLabel, href: `${SG_BASE_PATH}/${v.slug}`,
      description: v.tabDescription, billboards: '', image: v.image?.src ?? '', imageAlt: v.image?.alt,
    })) : []
    const cities = [...venues, ...oneCity]
    // Country pages without city pages (e.g. Egypt) link neighbouring markets at the bottom instead
    const useNearby = cities.length === 0 && Boolean(NEARBY_MARKETS[slug])
    const nearby = useNearby ? await getLocationCardsBySlugs(NEARBY_MARKETS[slug], isPreview) : []
    if (oneCity !== placeCards && !locationData.citiesHeading) {
      locationData.citiesHeading = venues.length ? 'Explore by venue and area' : 'Explore by area'
      locationData.citiesSubheading ||= `Out-of-home advertising across ${sanityLocation.country || locationData.name}`
    }
    const faqJsonLd = buildFaqJsonLd(locationData.faqs)
    const locationJsonLd = buildLocationJsonLd({ countrySlug: slug, countryName: sanityLocation.country || locationData.name })
    // The country template (approved by Rif, 11 Nov 2026), on EVERY country since 12 Nov: fixed slot order, the
    // market guide, visuals from data. Without a written guide the topics come from the CMS blocks by role and
    // the rest of the old content stays after the guide (legacySections). Only full-page custom layouts
    // (hideDefaultHero, e.g. the Americas pages) keep their own page.
    const draft = COUNTRY_GUIDE_DRAFTS[slug] ?? null
    const countryName = sanityLocation.country || locationData.name
    // The page's own country name (Sanity), not the market list's (which spelled the UAE "Uae").
    const promo = promoEnabled() && marketOf(slug) ? <ProposalPromo variant="band" market={countryName} countrySlug={slug} /> : null
    if (!locationData.hideDefaultHero) {
      const sections = (locationData.sections ?? []) as TemplateSection[]
      const [sites, related] = await Promise.all([sitesFor(slug), getCountryContent(countryName, cities.map(c => c.city))])
      const data = marketData(sites)
      // One section per topic (Rif, 7 Dec 2026): hand-picked stories lead the one case-study row.
      const picked = pickedStories(sections)
      const caseStudies = mergeRelated(picked.caseStudies, related.caseStudies)
      const posts = mergeRelated(picked.reading, related.posts)
      const topics = guideFor(slug, countryName, sections)
      // The guide's written city paragraphs become the city cards' text, so each city is one card.
      const written = new Map((draft?.audiences.cities ?? []).map(c => [c.name.trim().toLowerCase(), c.body]))
      const cards = cities.map(c => written.get(c.city.trim().toLowerCase()) ? { ...c, description: written.get(c.city.trim().toLowerCase())! } : c)
      return (
        <>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(locationJsonLd) }} />
          {faqJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />}
          <LocationDetailClient
            initialData={{ ...withoutRepeats(locationData, { hasSites: sites.length > 0, topics }), sectionsPosition: 'before-faqs' }}
            cities={cards}
            pageType="country"
            fastHero={FAST_HERO_COUNTRIES.has(slug)}
            lang={getLocationPageLang(slug)}
            {...latamHubBack(slug)}
            accents
            afterHero={promo}
            sectionsOverride={<>
              <CountryGuide country={countryName} countrySlug={slug} topics={topics} data={data} draft={draft} cityLinks={Object.fromEntries(cities.map(c => [c.city.trim().toLowerCase(), c.href]))} proposalHref={promo ? newProposalHref(slug) : null} tone="brand" placeCards={cities.length === 0} />
              <LandingPageRenderer sections={legacySections(sections, !!draft)} />
              <LandingPageRenderer sections={tailSections(sections, 'proof', { hasSites: sites.length > 0 })} />
              <RelatedContent cityName={countryName} countryName={countryName} caseStudies={caseStudies} posts={posts} firstBg="bg-white" />
              <LandingPageRenderer sections={tailSections(sections, 'cta')} />
            </>}
          />
        </>
      )
    }
    return (
      <>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(locationJsonLd) }} />
        {faqJsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
          />
        )}
        <LocationDetailClient
          initialData={locationData}
          cities={cities}
          pageType="country"
          fastHero={FAST_HERO_COUNTRIES.has(slug)}
          lang={getLocationPageLang(slug)}
          {...latamHubBack(slug)}
          relatedCities={nearby}
          nearbyMarkets={useNearby ? NEARBY_MARKETS_COPY : undefined}
          afterHero={promoEnabled() && marketOf(slug) ? <ProposalPromo variant="band" market={marketOf(slug)!.countryName} countrySlug={slug} /> : null}
        />
      </>
    )
  }

  // Fall back to static data
  const staticData = getStaticLocationData(slug)

  if (staticData) {
    const faqJsonLd = buildFaqJsonLd(staticData.faqs)
    const locationJsonLd = buildLocationJsonLd({ countrySlug: slug, countryName: staticData.name })
    return (
      <>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(locationJsonLd) }} />
        {faqJsonLd && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
          />
        )}
        <LocationDetailClient initialData={staticData} pageType="country" afterHero={promoEnabled() && marketOf(slug) ? <ProposalPromo variant="band" market={marketOf(slug)!.countryName} countrySlug={slug} /> : null} />
      </>
    )
  }

  // No data found - 404
  notFound()
}
