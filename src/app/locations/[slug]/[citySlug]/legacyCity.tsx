// movingwalls.com's own city page, copied word for word from main (Rif, 17 Dec 2026: "nothing the
// team has done goes to waste"). Every country WITHOUT inventory renders through this, exactly as
// on main. The inventory template in page.tsx is only for the countries the Inventory API has.
// When main changes the city page, copy it here again.
import { Metadata } from 'next'
import { withXDefault } from '@/lib/hreflang'
import { draftMode } from 'next/headers'
import { notFound } from 'next/navigation'
import LocationDetailClient from '@/components/LocationDetailClient'
import { FAST_HERO_COUNTRIES } from '@/lib/fastHero'
import { getServerT } from '@/i18n/serverT'
import { messagesMap, getMessage } from '@/i18n/messages'
import { locationLabel } from '@/i18n/locationLabels'
import { getCityBySlug, transformCityFull, getSanityImageUrl, getCitiesByCountry, transformCityForList, getLocationCardsBySlugs } from '@/sanity/lib/fetch'
import { NEARBY_MARKETS, NEARBY_MARKETS_COPY } from '@/lib/nearbyMarkets'
import { buildLocationJsonLd } from '@/lib/locationSchema'
import { LOCATION_LANGUAGE_GROUPS, getLocationPageLang } from '@/lib/locationLanguageGroups'
import { ownLeadCountryFor } from '@/lib/ownLeadForm'

export async function legacyCityMetadata({ params }: { params: Promise<{ slug: string; citySlug: string }> }): Promise<Metadata> {
  const { slug, citySlug } = await params

  const { isEnabled: isPreview } = await draftMode()
  const city = await getCityBySlug(slug, citySlug, isPreview)
  if (!city) {
    const formattedName = citySlug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
    return {
      title: formattedName,
      description: `Explore Moving Walls operations and OOH advertising opportunities in ${formattedName}.`,
    }
  }

  const seo = city.seo
  const title = seo?.metaTitle || `${city.city}, ${city.country?.country || ''}`
  const description = seo?.metaDescription || city.description || `Explore OOH advertising opportunities in ${city.city}.`
  const ogImage = getSanityImageUrl(seo?.ogImage || city.heroImage, { width: 1200, height: 630, fit: 'crop' })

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
    robots: seo?.noIndex ? { index: false, follow: false } : undefined,
  }
}



export async function LegacyCityPage({ params }: { params: Promise<{ slug: string; citySlug: string }> }) {
  const { slug, citySlug } = await params
  const t = await getServerT()

  const { isEnabled: isPreview } = await draftMode()
  const city = await getCityBySlug(slug, citySlug, isPreview)
  if (!city) {
    notFound()
  }

  const cityData = transformCityFull(city)
  const siblingCities = (await getCitiesByCountry(slug, isPreview))
    .filter((c) => c.slug?.current !== citySlug)
    .map(transformCityForList)
  // Only city in its country (e.g. Accra): link neighbouring markets instead
  const useNearby = siblingCities.length === 0 && Boolean(NEARBY_MARKETS[slug])
  const relatedCities = useNearby ? await getLocationCardsBySlugs(NEARBY_MARKETS[slug], isPreview) : siblingCities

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
        initialData={cityData}
        backHref={`/locations/${slug}`}
        backLabel={getLocationPageLang(slug) === 'zh' ? '返回中国市场页面' : ((getLocationPageLang(slug) === 'en' ? t('ui.locations.backTo') : locationLabel(getLocationPageLang(slug), 'ui.locations.backTo', (k) => getMessage(messagesMap.en, k))) as string).replace('{name}', city.country?.country || 'Country')}
        lang={getLocationPageLang(slug)}
        pageType="city"
        fastHero={FAST_HERO_COUNTRIES.has(slug)}
        relatedCities={relatedCities}
        countryName={city.country?.country || undefined}
        ownLeadCountry={await ownLeadCountryFor(slug)}
        relatedHeading={(city.country as { relatedPagesHeading?: string } | undefined)?.relatedPagesHeading || undefined}
        nearbyMarkets={useNearby ? NEARBY_MARKETS_COPY : undefined}
      />
    </>
  )
}
