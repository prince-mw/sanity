import { Metadata } from 'next'
import { legacyCityMetadata, LegacyCityPage } from './legacyCity'
import { withXDefault } from '@/lib/hreflang'
import { draftMode } from 'next/headers'
import { notFound } from 'next/navigation'
import LocationDetailClient from '@/components/InventoryLocationDetailClient'
import { FAST_HERO_COUNTRIES } from '@/lib/fastHero'
import { getServerT } from '@/i18n/serverT'
import { messagesMap, getMessage } from '@/i18n/messages'
import { locationLabel } from '@/i18n/locationLabels'
import { getCityBySlug, getLocationBySlug, getAllCitySlugPairs, transformCityFull, getSanityImageUrl, getCitiesByCountry, transformCityForList, getLocationCardsBySlugs } from '@/sanity/lib/fetch'
import { NEARBY_MARKETS, NEARBY_MARKETS_COPY } from '@/lib/nearbyMarkets'
import { buildLocationJsonLd } from '@/lib/locationSchema'
import { LOCATION_LANGUAGE_GROUPS, getLocationPageLang } from '@/lib/locationLanguageGroups'
import { areasFor, inventoryEnabled, inventoryCountry, sitesFor, usingSample } from '@/lib/inventory/source'
import { siteHasPage, toSiteCard } from '@/lib/inventory/normalize'
import { CityInventorySection } from '@/components/inventory/CityInventorySection'
import { ProposalPromo, newProposalHref } from '@/components/proposal/ProposalPromo'
import { LandingPageRenderer } from '@/components/location/landing'
import { CountryGuide } from '@/components/location/CountryGuide'
import { cityGuideFor, dataGuideFor, guideFromDraft, legacySections, marketData, mergeRelated, pickedStories, tailSections, withoutRepeats, type TemplateSection } from '@/lib/location/countryTemplate'
import { generatedCityFaqs, generatedCityGuide } from '@/lib/location/generatedGuide'
import { CITY_GUIDE_DRAFTS } from '@/data/city-guide-drafts'
import { promoEnabled } from '@/lib/proposal/promo'
import { marketOf } from '@/lib/proposal/markets'
import { getPlaceContent } from '@/lib/inventory/placeContent'
import { inventoryCity, inventoryCityCards, isStatePage, stateCities } from '@/lib/location/inventoryPlaces'
import { PLACE_PHOTOS } from '@/data/place-photos'
import { PLACE_PLANS } from '@/data/place-names'
import type { SanityLocationCity } from '@/sanity/lib/fetch'
import { RelatedContent } from '@/components/inventory/ContentBlocks'

export async function generateMetadata({ params }: { params: Promise<{ slug: string; citySlug: string }> }): Promise<Metadata> {
  const { slug, citySlug } = await params
  // Countries without inventory keep movingwalls.com's own page, exactly as on main (Rif, 17 Dec 2026).
  if (!(await inventoryCountry(slug))) return legacyCityMetadata({ params })

  const { isEnabled: isPreview } = await draftMode()
  const city = (await getCityBySlug(slug, citySlug, isPreview)) ?? (await inventoryCity(slug, citySlug) as unknown as SanityLocationCity | null)
  if (!city) {
    const formattedName = citySlug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
    return {
      title: formattedName,
      description: `Explore Moving Walls operations and OOH advertising opportunities in ${formattedName}.`,
    }
  }

  const seo = city.seo
  const country = city.country?.country || ''
  // Places made by the inventory have no SEO fields: name the search phrase in the title.
  // A city named like its country (Singapore) is named once (Dinesh, 8 Dec 2026: "Singapore, Singapore").
  const title = seo?.metaTitle || `Billboard & Outdoor Advertising in ${city.city}${country && country.toLowerCase() !== String(city.city).toLowerCase() ? `, ${country}` : ''} | Moving Walls`
  const description = seo?.metaDescription || city.description || `Explore OOH advertising opportunities in ${city.city}.`
  const ogImage = (seo?.ogImage || city.heroImage)
    ? getSanityImageUrl(seo?.ogImage || city.heroImage, { width: 1200, height: 630, fit: 'crop' })
    : PLACE_PHOTOS[`${slug}/${citySlug}`]?.image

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
      canonical: `https://www.movingwalls.com/locations/${slug}/${citySlug}`,
      languages: withXDefault(LOCATION_LANGUAGE_GROUPS[`${slug}/${citySlug}`]),
    },
    robots: seo?.noIndex || process.env.INVENTORY_PREVIEW === '1' ? { index: false, follow: false } : undefined,
  }
}

export const revalidate = 3600;

export async function generateStaticParams() {
  const pairs = await getAllCitySlugPairs()
  return pairs.map(({ countrySlug, citySlug }) => ({ slug: countrySlug, citySlug }))
}

export default async function CityPage({ params }: { params: Promise<{ slug: string; citySlug: string }> }) {
  const { slug, citySlug } = await params
  // Countries without inventory keep movingwalls.com's own page, exactly as on main (Rif, 17 Dec 2026).
  if (!(await inventoryCountry(slug))) return LegacyCityPage({ params })
  const t = await getServerT()

  const { isEnabled: isPreview } = await draftMode()
  // Sanity's city page when there is one, else the inventory's city: sites decide what exists.
  const city = (await getCityBySlug(slug, citySlug, isPreview)) ?? (await inventoryCity(slug, citySlug) as unknown as SanityLocationCity | null)
  if (!city) {
    notFound()
  }

  const cityData = transformCityFull(city)
  // A place without its own hero photo shows its landmark (src/data/place-photos.ts), credited.
  const placePhoto = PLACE_PHOTOS[`${slug}/${citySlug}`]
  if (!cityData.heroImage && placePhoto) cityData.heroImage = placePhoto.image
  const heroCredit = cityData.heroImage && placePhoto && cityData.heroImage === placePhoto.image ? `Photo: ${placePhoto.by} · ${placePhoto.license}, via Wikimedia Commons` : undefined
  // Countries grouped into big cities and states link the biggest other places (two full rows),
  // the same set the country page shows; others keep their CMS city list.
  const cmsRelated = (await getCitiesByCountry(slug, isPreview)).map(transformCityForList)
  // Every country with inventory: the same biggest places as its country page (Dinesh, 8 Dec 2026:
  // Jakarta linked only the 4 CMS cities, Bangkok none).
  const inventoryCards = inventoryEnabled() ? await inventoryCityCards(slug, cmsRelated) : []
  const ownRelated = (inventoryCards.length ? inventoryCards.slice(0, 9) : cmsRelated)
    .filter((c) => c.href !== `/locations/${slug}/${citySlug}`)
    .slice(0, inventoryCards.length ? 8 : undefined)
  // Only city in its country (e.g. Accra): link neighbouring markets instead
  const useNearby = ownRelated.length === 0 && Boolean(NEARBY_MARKETS[slug])
  const relatedCities = useNearby ? await getLocationCardsBySlugs(NEARBY_MARKETS[slug], isPreview) : ownRelated

  // Inventory from the Inventory API (sample until the key is set): only cities that have some.
  // A state page (Kerala) has no sites of its own: it shows its cities' sites and links each city, and keeps
  // its own CMS text, so no generated guide replaces it (docs/specs/kerala-state-page.md).
  const statePage = isStatePage(slug, citySlug)
  const stateCityList = statePage && inventoryEnabled() ? await stateCities(slug, citySlug) : []
  const [inventory, inventoryAreas] = statePage
    ? [stateCityList.flatMap(c => c.sites), []]
    : await Promise.all([sitesFor(slug, citySlug), areasFor(slug, citySlug)])
  // Every city page has Kuala Lumpur's sections (Rif, 30 Nov 2026). What the CMS page doesn't fill
  // comes from the sites, and from the country page for client logos, stories and the closing banner.
  const placeName = city.city || citySlug
  const cityTemplated = !(cityData as { hideDefaultHero?: boolean }).hideDefaultHero
  const standIn = inventory.length > 0 && cityTemplated && !statePage ? generatedCityGuide(slug, citySlug, placeName, inventory) : null
  if (standIn) {
    const ownFaqs = generatedCityFaqs(slug, citySlug, placeName, inventory)
    // A count written by hand goes stale ("71 sites" beside 847): the "how many" answer is always the inventory's.
    const howMany = ownFaqs.find(f => /^how many/i.test(f.question))
    cityData.faqs = cityData.faqs?.length ? cityData.faqs.map(f => howMany && /^how many\b.*\b(screens?|sites?|billboards?)\b/i.test(f.question) ? { ...f, answer: howMany.answer } : f) : ownFaqs
  }

  const faqJsonLd = cityData.faqs && cityData.faqs.length > 0 ? {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: cityData.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  } : null

  const autoContent = await getPlaceContent({ kind: 'city', countrySlug: slug, countryName: city.country?.country || slug, citySlug, cityName: city.city || citySlug })

  // The city template (Rif, 11 Nov 2026), on EVERY city since 12 Nov: hero, proposal band, every site,
  // the city guide, related content, proof, FAQ. Without a written guide the topics come from the CMS
  // blocks by role and the rest of the old content stays (legacySections).
  const cityName = placeName
  const ownSections = ((cityData as { sections?: TemplateSection[] }).sections ?? []) as TemplateSection[]
  const sectionsOf = async (country: string) => (((await getLocationBySlug(country, isPreview)) as { sections?: TemplateSection[] } | null)?.sections ?? [])
  const BORROWED = ['logoCarousel', 'successStories', 'ctaBanner']
  const countrySections = standIn ? await sectionsOf(slug) : []
  // A country page without the logo strip or closing banner (Singapore's has no banner) borrows Malaysia's,
  // the approved ones; never its case studies, which are Malaysian campaigns.
  const SHARED = ['logoCarousel', 'ctaBanner']
  const fallback = standIn && slug !== 'malaysia' && SHARED.some(t => !countrySections.some(s => s._type === t)) ? await sectionsOf('malaysia') : []
  const borrowed = [...countrySections, ...fallback.filter(f => SHARED.includes(f._type) && !countrySections.some(s => s._type === f._type))]
    .filter(s => BORROWED.includes(s._type) && !ownSections.some(o => o._type === s._type))
    .map(s => s._type === 'ctaBanner' ? { ...s, heading: `Ready to plan your ${cityName} campaign?`, subheading: `Tell us your dates and audience, and we will come back with availability across the ${inventory.length.toLocaleString('en-US')} ${inventory.length === 1 ? 'site' : 'sites'} in ${cityName}.` } : s)
  // The same for the closing banner's "all 71 Kuala Lumpur sites".
  const counted = standIn ? ownSections.map(s => s._type === 'ctaBanner' && typeof s.subheading === 'string'
    ? { ...s, subheading: s.subheading.replace(/\ball \d[\d,]*\+?(?= (?:[\w-]+ ){0,4}(?:sites|screens|billboards)\b)/i, `all ${inventory.length.toLocaleString('en-US')}`) } : s) : ownSections
  const citySections = [...counted, ...borrowed]
  // One section per topic (Rif, 7 Dec 2026): the stories block's picks lead the one case-study row.
  const picked = pickedStories(citySections)
  const placeContent = { ...autoContent, caseStudies: mergeRelated(picked.caseStudies, autoContent.caseStudies), posts: mergeRelated(picked.reading, autoContent.posts) }
  const handWritten = CITY_GUIDE_DRAFTS[`${slug}/${citySlug}`] ?? null
  const writtenTopics = !handWritten && standIn ? guideFromDraft(standIn, cityName) : cityGuideFor(slug, citySlug, cityName, citySections)
  // No written guide and no CMS text (most places the inventory makes): a guide from the data.
  const guideTopics = writtenTopics.length ? writtenTopics : dataGuideFor(cityName, inventory)
  // A written area card with no sites in the inventory is not shown (it led to an empty page; Dinesh, 8 Dec 2026).
  const withSites = new Set(inventoryAreas.filter(a => a.sites.length > 0).map(a => a.name.trim().toLowerCase()))
  const draftIn = handWritten ?? standIn
  const cityDraft = draftIn && inventory.length > 0 && inventoryEnabled()
    ? { ...draftIn, audiences: { ...draftIn.audiences, cities: draftIn.audiences.cities.filter(c => withSites.has(c.name.trim().toLowerCase())) } }
    : draftIn
  const templated = cityTemplated
  const showPromo = promoEnabled() && !!marketOf(slug)
  // Featured sites and media types repeat the site list and the formats topic: not on templated pages with sites.
  // Templated pages share one order (Kuala Lumpur's): logos and the closing banner, then the FAQ.
  // Before, it followed each city's own CMS setting, so Metro Manila put the FAQ first (Dinesh, 8 Dec 2026).
  const shownData = templated ? { ...withoutRepeats(cityData, { hasSites: inventory.length > 0, topics: guideTopics }), sectionsPosition: 'before-faqs' as const } : cityData
  const guide = templated && guideTopics.length > 0 ? (
    <CountryGuide key="guide" country={cityName} countrySlug={slug} topics={guideTopics} data={marketData(inventory, statePage ? 'city' : 'area')} draft={cityDraft}
      cityLinks={statePage
        ? Object.fromEntries(stateCityList.map(c => [c.name.trim().toLowerCase(), `/locations/${slug}/${c.slug}`]))
        : Object.fromEntries(inventoryAreas.map(a => [a.name.trim().toLowerCase(), `/locations/${slug}/${citySlug}/${a.slug}`]))}
      linkBase={statePage ? `/locations/${slug}` : `/locations/${slug}/${citySlug}`} placeWord={statePage ? ['city', 'cities'] : ['area', 'areas']} proposalHref={showPromo ? newProposalHref(slug, statePage ? null : citySlug) : null} tone="brand" />
  ) : null

  const locationJsonLd = buildLocationJsonLd({
    countrySlug: slug,
    countryName: city.country?.country || slug,
    citySlug,
    cityName: city.city || citySlug,
  })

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
        initialData={shownData}
        backHref={`/locations/${slug}`}
        backLabel={getLocationPageLang(slug) === 'zh' ? '返回中国市场页面' : ((getLocationPageLang(slug) === 'en' ? t('ui.locations.backTo') : locationLabel(getLocationPageLang(slug), 'ui.locations.backTo', (k) => getMessage(messagesMap.en, k))) as string).replace('{name}', city.country?.country || 'Country')}
        lang={getLocationPageLang(slug)}
        pageType="city"
        fastHero={FAST_HERO_COUNTRIES.has(slug)}
        relatedCities={relatedCities}
        countryName={city.country?.country || undefined}
        relatedHeading={(city.country as { relatedPagesHeading?: string } | undefined)?.relatedPagesHeading || (PLACE_PLANS[slug] ? `Explore other cities and states in ${city.country?.country || slug}` : inventoryCards.length ? `Explore other cities in ${city.country?.country || slug}` : undefined)}
        heroCredit={heroCredit}
        nearbyMarkets={useNearby ? NEARBY_MARKETS_COPY : undefined}
        accents={templated}
        sectionsOverride={templated ? <><LandingPageRenderer sections={legacySections(citySections, !!cityDraft)} /><LandingPageRenderer sections={tailSections(citySections, 'all', { hasSites: inventory.length > 0 })} /></> : undefined}
        afterHero={inventory.length > 0 ? (<>
          <ProposalPromo key="promo" variant="band" market={city.country?.country || slug} place={city.city || citySlug} countrySlug={slug} citySlug={statePage ? undefined : citySlug} />
          <CityInventorySection key="inventory"
            cityName={city.city || citySlug}
            citySlug={citySlug}
            countrySlug={slug}
            countryName={city.country?.country || slug}
            content={placeContent!}
            sites={inventory.map(toSiteCard)}
            pagedIds={inventory.filter(siteHasPage).map(s => s.id)}
            areas={statePage
              ? stateCityList.map(c => ({ name: c.name, slug: c.slug, kind: 'buyer' as const, count: c.sites.length, href: `/locations/${slug}/${c.slug}` }))
              : inventoryAreas.filter(a => a.slug !== citySlug).map(a => ({ name: a.name, slug: a.slug, kind: a.kind, count: a.sites.length }))}
            sample={usingSample()}
            guide={guide ?? undefined}
            showAreas={statePage || !cityDraft?.audiences?.cities?.length}
            placeWord={statePage ? 'city' : 'area'}
            /* Descriptions load with Details (api/inventory/site), not for every site up front. */
          />
        </>) : templated ? <>{guide}<RelatedContent key="related" cityName={cityName} countryName={city.country?.country || slug} caseStudies={placeContent.caseStudies} posts={placeContent.posts} firstBg="bg-white" /></> : null}
      />
    </>
  )
}
