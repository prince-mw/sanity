'use client'

import { useState, useEffect, type ReactNode } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { motion } from 'framer-motion'
import { LocationData } from '@/data/staticLocationData'
import { CTAButton } from './CTAButton'
import { LandingPageRenderer } from './location/landing'
import { SectionGraphicProvider } from './location/landing/SectionGraphic'
import { locationGraphicLookup } from './motion/locationGraphics'

// The site's own colour language (Rif, 11 Nov 2026): gradient icon tiles as on the Brands and Solutions pages.
const ICON_TILES = ['from-cyan-500 to-blue-600', 'from-emerald-500 to-teal-600', 'from-orange-500 to-rose-600', 'from-amber-500 to-yellow-600', 'from-indigo-500 to-violet-600', 'from-mw-blue-500 to-purple-600']
import { useZohoPopup, useOwnLeadForm, OWN_FORM } from './ZohoPopupProvider'
import { useLocale, PageLabelsProvider } from '@/i18n/LocaleContext'
import { messagesMap, getMessage } from '@/i18n/messages'
import { locationLabel } from '@/i18n/locationLabels'
import type { LocationPageLang } from '@/lib/locationLanguageGroups'

// Animation variants
const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } }
}

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } }
}

const staggerItem = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } }
}

// SVG Icons
const Icons = {
  billboard: (
    <svg className="w-12 h-12 text-mw-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
  ),
  location: (
    <svg className="w-6 h-6 text-mw-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  ),
  plus: (
    <svg className="w-5 h-5 text-mw-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
    </svg>
  ),
  minus: (
    <svg className="w-5 h-5 text-mw-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
    </svg>
  ),
}

// Media type icon mapping
const mediaTypeIcons: Record<string, JSX.Element> = {
  digital: (
    <svg className="w-8 h-8 text-mw-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
  ),
  transit: (
    <svg className="w-8 h-8 text-mw-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4a2 2 0 012 2v2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2m0-8h-4" />
    </svg>
  ),
  mall: (
    <svg className="w-8 h-8 text-mw-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
    </svg>
  ),
  static: (
    <svg className="w-8 h-8 text-mw-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
    </svg>
  ),
  highway: (
    <svg className="w-8 h-8 text-mw-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
    </svg>
  ),
  airport: (
    <svg className="w-8 h-8 text-mw-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
    </svg>
  ),
  bus: (
    <svg className="w-8 h-8 text-mw-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4a2 2 0 012 2v2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" />
    </svg>
  ),
}

// FAQ Accordion Component
const FAQItem = ({ question, answer, isOpen, onClick }: { question: string; answer: string; isOpen: boolean; onClick: () => void }) => (
  <motion.div variants={staggerItem} className="border border-gray-200 rounded-lg overflow-hidden">
    <button
      onClick={onClick}
      className="w-full px-6 py-4 text-left flex items-center justify-between bg-white hover:bg-gray-50 transition-colors"
    >
      <span className="font-semibold text-gray-900">{question}</span>
      {isOpen ? Icons.minus : Icons.plus}
    </button>
    {/* Always rendered (hidden when closed) so search and ad crawlers can read every answer */}
    <div hidden={!isOpen} className="px-6 py-4 bg-gray-50 border-t border-gray-200">
      <p className="text-gray-600">{answer}</p>
    </div>
  </motion.div>
)

interface LocationCityCard {
  city: string
  href: string
  description: string
  billboards: string
  image: string
  imageAlt?: string
  /** Shown on the photo and in the credits list under the cards (free-licence landmark photos). */
  imageCredit?: { by: string; license: string; source: string }
  /** A country with many cities: listed as a link under the cards, not as a card. */
  compact?: boolean
}

/** Copy for the "nearby markets" fallback shown when a page has no sibling cities to link to */
export interface NearbyMarketsCopy {
  heading: string
  subheading: string
  viewAllLabel: string
  viewAllHref: string
}

interface LocationDetailClientProps {
  initialData: LocationData
  backHref?: string
  backLabel?: string
  cities?: LocationCityCard[]
  /** Distinguishes a country page from an individual city page — both render through this same component. */
  pageType?: 'country' | 'city'
  // PageSpeed (Dec 2026): hero text visible immediately, CSS-only background dots, no full-size hidden hero image
  // on phones. Rolled out page group by page group — currently India only (see FAST_HERO_COUNTRIES).
  fastHero?: boolean
  /** City pages only: the country's other cities, linked at the bottom of the page */
  relatedCities?: LocationCityCard[]
  countryName?: string
  /** Credit shown on the hero photo when it's a free-licence landmark photo */
  heroCredit?: string
  /** Overrides the default "Explore Other Cities in <country>" heading */
  relatedHeading?: string
  /** Rendered straight after the hero, before any CMS section (city pages: the inventory finder). */
  afterHero?: ReactNode
  /** The country template: replaces the free page-builder list with the template's own sections (lib/location/countryTemplate.ts). */
  sectionsOverride?: ReactNode
  /** The template's colour treatment: accent bars on cards and the chevron above section headings. */
  accents?: boolean
  /** Language of the template's fixed labels (translated location pages pass 'zh') */
  lang?: LocationPageLang
  /** Set when relatedCities holds neighbouring markets (country pages) instead of sibling cities */
  nearbyMarkets?: NearbyMarketsCopy
}

// Fixed labels in the page template (the page content itself comes from Sanity).
// English-content pages follow the visitor's UI language; the -zh pages keep their own Chinese labels.
const getEnLabels = (t: (key: string) => any) => ({
  getStarted: t('ui.locations.getStarted') as string,
  contactTeam: (place: string) => (t('ui.locations.contactTeam') as string).replace('{place}', place),
  exploreByCity: t('ui.locations.exploreByCity') as string,
  keyCities: (country: string) => <>{(t('ui.locations.keyCities') as string).replace('{country}', country)}</>,
  billboards: t('ui.locations.billboards') as string,
  billboardsHeading: t('ui.locations.billboardsHeading') as string,
  billboardsSub: t('ui.locations.billboardsSub') as string,
  dailyReach: t('ui.locations.dailyReach') as string,
  monthlyImpressions: t('ui.locations.monthlyImpressions') as string,
  mediaTypes: t('ui.locations.mediaTypes') as string,
  faqs: t('ui.locations.faqs') as string,
  otherCities: (country?: string) => country ? (t('ui.locations.otherCitiesIn') as string).replace('{country}', country) : (t('ui.locations.otherCities') as string),
  otherCitiesSub: t('ui.locations.otherCitiesSub') as string,
  explore: (city: string) => (t('ui.locations.explore') as string).replace('{city}', city),
  viewAll: (_back: string, country?: string) => (t('ui.locations.viewAllOf') as string).replace('{name}', country || 'Country'),
  allLocations: t('ui.locations.allLocations') as string,
  oohAdvertisingIn: t('ui.locations.oohAdvertisingIn') as string,
})

const LABELS = {
  zh: {
    getStarted: '立即开始',
    contactTeam: (place: string) => `联系我们的${place}团队`,
    exploreByCity: '按城市探索',
    keyCities: () => <>探索中国主要城市的户外广告机会</>,
    billboards: '个广告牌',
    billboardsHeading: '高曝光广告牌',
    billboardsSub: '优质广告点位，带来最大曝光',
    dailyReach: '日均触达',
    monthlyImpressions: '月度曝光',
    mediaTypes: '可用媒体类型',
    faqs: '常见问题',
    otherCities: () => '探索中国其他城市',
    otherCitiesSub: '一次投放，覆盖更多城市',
    explore: (city: string) => `了解${city}`,
    viewAll: (_back?: string, _country?: string) => '查看中国市场页面',
    allLocations: 'All Locations',
    oohAdvertisingIn: 'OOH Advertising in',
  },
}

export default function LocationDetailClient({ initialData, backHref = '/locations', backLabel: backLabelProp, cities = [], pageType = 'country', relatedCities = [], countryName, relatedHeading, lang = 'en', afterHero, sectionsOverride, accents = false, heroCredit, nearbyMarkets, fastHero = false }: LocationDetailClientProps) {
  const { t } = useLocale()
  const location = initialData
  // Spanish/Portuguese pages (americas-es, americas-pt) keep their template labels in the page's own
  // language; English-content pages follow the visitor's language.
  const pageLang = location.slug?.match(/-(es|pt)$/)?.[1] as 'es' | 'pt' | undefined
  const labelT = lang !== 'en' && lang !== 'zh'
    ? (key: string) => locationLabel(lang, key, (k) => getMessage(messagesMap.en, k))
    : pageLang ? (key: string) => getMessage(messagesMap[pageLang], key) : t
  const L = lang === 'zh' ? LABELS.zh : getEnLabels(labelT)
  const backLabel = backLabelProp ?? L.allLocations
  const [openFAQ, setOpenFAQ] = useState<number | null>(0)
  const { openZohoPopup, setCurrentPageFormUrl } = useZohoPopup()
  // Every contact button on these pages opens the website's own form, not the Zoho one (Rif, 17 Dec 2026).
  const formCountry = pageType === 'city' ? countryName : location.name
  useOwnLeadForm(formCountry)
  // Most city pages have no form of their own in Sanity: their button must still open ours, not leave for /contact,
  // where the lead loses its country and Google Ads can't count it (28 Dec 2026).
  const formUrl = location.contactFormUrl || (formCountry ? OWN_FORM : null)

  // Tell the navbar CTA (and anything else listening) which form belongs to this page, so
  // "Get Started" opens this location/city's form instead of the site default while it's mounted.
  useEffect(() => {
    setCurrentPageFormUrl(location.contactFormUrl || null)
    return () => setCurrentPageFormUrl(null)
  }, [location.contactFormUrl, setCurrentPageFormUrl])

  // The root <html lang> reflects the visitor's chosen UI locale (see LocaleContext) — unrelated
  // to this specific page's actual content language. Force it to match translated location pages
  // so browsers don't offer to auto-translate an already-translated page, then restore whatever
  // it was before on unmount (not a hardcoded "en" — that would clobber a non-English UI locale).
  useEffect(() => {
    const suffix = lang !== 'en' ? lang : location.slug?.match(/-(es|zh|pt)$/)?.[1]
    if (!suffix) return
    const langBySuffix: Record<string, string> = { es: 'es', zh: 'zh-CN', pt: 'pt-BR', ja: 'ja', id: 'id', ms: 'ms', th: 'th', vi: 'vi' }
    const previous = document.documentElement.lang
    document.documentElement.lang = langBySuffix[suffix]
    return () => { document.documentElement.lang = previous }
  }, [location.slug, lang])

  const hasCmsSections = location.sections && location.sections.length > 0
  const sectionsPosition = location.sectionsPosition || 'after-faqs'

  const cmsSections = sectionsOverride !== undefined ? sectionsOverride : hasCmsSections ? (
    <SectionGraphicProvider lookup={locationGraphicLookup(location.slug || '')}>
      <LandingPageRenderer
        sections={fastHero && location.hideDefaultHero
          // The first custom-HTML section is this page's hero (e.g. /locations/americas): no fade-in, so it paints before JavaScript loads (Dinesh, 18 Dec 2026)
          ? location.sections!.map((sec, i) => (i === 0 && sec._type === 'customEmbed' ? { ...sec, noFade: true } : sec))
          : location.sections!}
      />
    </SectionGraphicProvider>
  ) : null

  // Render location page
  // Translated pages: every section on the page (success stories, CTAs…) reads UI labels in the page's language.
  const fixedLang = lang !== 'en' || !!pageLang
  const pageT = lang === 'zh' ? (key: string) => getMessage(messagesMap.zh, key) : labelT

  const content = (
    <main className="min-h-screen bg-white">
      {/* Hero Section */}
      {!location.hideDefaultHero && (
      <section className="relative bg-gradient-to-br from-mw-blue-900 via-mw-blue-800 to-mw-blue-900 overflow-hidden mw-hero-top pb-12 md:pb-16 lg:pb-20">
        <div className="absolute inset-0 bg-black/10"></div>
        
        {/* Animated Background */}
        <div className="absolute inset-0">
          {[
            { left: 5, top: 10 }, { left: 15, top: 25 }, { left: 25, top: 5 }, { left: 35, top: 45 },
            { left: 45, top: 15 }, { left: 55, top: 35 }, { left: 65, top: 8 }, { left: 75, top: 55 },
            { left: 85, top: 20 }, { left: 95, top: 40 }, { left: 10, top: 60 }, { left: 20, top: 75 },
          ].map((pos, i) => (
            fastHero ? (
              <div
                key={i}
                className="absolute w-1 h-1 bg-white rounded-full opacity-20"
                style={{ left: `${pos.left}%`, top: `${pos.top}%`, animation: `heroDotTwinkle ${2 + (i % 3)}s ease-in-out ${(i % 5) * 0.4}s infinite` }}
              />
            ) : (
            <motion.div
              key={i}
              className="absolute w-1 h-1 bg-white rounded-full"
              style={{ left: `${pos.left}%`, top: `${pos.top}%` }}
              animate={{ opacity: [0.2, 0.8, 0.2], scale: [1, 1.5, 1] }}
              transition={{ duration: 2 + (i % 3), repeat: Infinity, delay: (i % 5) * 0.4 }}
            />
            )
          ))}
        </div>

        <div className="relative z-10 mw-container">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            {/* Left Content */}
            {/* fastHero: no fade-in, so the text (the page's largest element on mobile) paints before the JavaScript loads */}
            <motion.div {...(fastHero ? {} : { initial: { opacity: 0, x: -30 }, animate: { opacity: 1, x: 0 }, transition: { duration: 0.8 } })}>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-6">
                {location.heroTitle ? location.heroTitle : (
                  <>
                    {L.oohAdvertisingIn}{' '}
                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-blue-200">
                      {location.name}
                    </span>
                  </>
                )}
              </h1>
              {location.heroSubtitle && (
                <p className="-mt-2 mb-6 text-xl md:text-2xl font-semibold text-mw-blue-100 leading-snug max-w-xl">
                  {location.heroSubtitle}
                </p>
              )}
              
              <p className="text-lg md:text-xl text-mw-blue-100 max-w-xl mb-8 leading-relaxed whitespace-pre-line">
                {location.description}
              </p>
              
              <div className="flex flex-wrap gap-4">
                {formUrl ? (
                  <button
                    onClick={() => openZohoPopup(formUrl, L.contactTeam(location.name))}
                    className="inline-flex items-center gap-2 bg-white text-mw-blue-900 px-6 py-3 rounded-lg font-semibold hover:bg-mw-blue-50 transition-all hover:scale-105"
                  >
                    {location.ctaButtonText || L.getStarted}
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  </button>
                ) : (
                  <CTAButton href="/contact" className="inline-flex items-center gap-2 bg-white text-mw-blue-900 px-6 py-3 rounded-lg font-semibold hover:bg-mw-blue-50 transition-all hover:scale-105">
                    {location.ctaButtonText || L.getStarted}
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  </CTAButton>
                )}
                {location.showAllLocationsButton !== false && (
                  <Link href={backHref} className="inline-flex items-center gap-2 border-2 border-white/30 text-white px-6 py-3 rounded-lg font-semibold hover:bg-white/10 transition-all">
                    {backLabel}
                  </Link>
                )}
              </div>
            </motion.div>

            {/* Right Side - Hero Image (city pages) or Stats Grid (country pages) */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 1, delay: 0.2 }}
              className="hidden lg:block"
            >
              {pageType === 'city' && location.heroImage ? (
                <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden shadow-2xl">
                  <Image
                    src={location.heroImage}
                    alt={location.heroImageAlt || location.heroTitle || location.name}
                    fill
                    sizes={fastHero ? '(min-width: 1024px) 50vw, 1px' : undefined}
                    className="object-cover"
                    priority
                  />
                  {heroCredit && (
                    <span className="absolute bottom-0 right-0 max-w-full truncate rounded-tl-lg bg-black/55 px-2 py-0.5 text-xs text-white/90">{heroCredit}</span>
                  )}
                </div>
              ) : location.stats && location.stats.length > 0 ? (
                <div className="grid grid-cols-2 gap-4 [&>*:last-child:nth-child(odd)]:col-span-2">
                  {location.stats.slice(0, 4).map((stat, index) => (
                    <div key={index} className="bg-white/10 backdrop-blur-sm rounded-2xl p-6 text-center">
                      <div className="text-3xl font-bold text-white mb-1">{stat.value}</div>
                      <div className="text-mw-blue-200 text-sm">{stat.label}</div>
                    </div>
                  ))}
                </div>
              ) : location.heroImage ? (
                <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden shadow-2xl">
                  <Image
                    src={location.heroImage}
                    alt={location.heroImageAlt || location.heroTitle || location.name}
                    fill
                    sizes={fastHero ? '(min-width: 1024px) 50vw, 1px' : undefined}
                    className="object-cover"
                    priority
                  />
                </div>
              ) : null}
            </motion.div>
          </div>
        </div>
      </section>
      )}

      {afterHero}

      {/* CMS Sections - After Hero */}
      {sectionsPosition === 'after-hero' && cmsSections}

      {/* Cities */}
      {cities.length > 0 && (
        <section className="bg-white mw-section">
          <div className="mw-container">
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={fadeUp}
              className="text-center mb-12"
            >
              <h2 className="font-bold text-gray-900 mb-4 text-3xl lg:text-4xl">{location.citiesHeading || L.exploreByCity}</h2>
              <p className="text-lg text-gray-600">{location.citiesSubheading || L.keyCities(location.name)}</p>
            </motion.div>

            <div className="flex flex-wrap justify-center gap-8">
              {/* Reveals start within 0.3s (playbook): the stagger runs inside a row, never down the list. */}
              {cities.filter(c => !c.compact).map((city, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: (index % 3) * 0.1 }}
                  className="w-full sm:w-[calc(50%-16px)] lg:w-[calc(33.333%-22px)]"
                >
                  <Link
                    href={city.href}
                    className="flex h-full flex-col bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100 hover:shadow-xl transition-shadow"
                  >
                    {city.image && (
                      <div className="h-40 bg-gradient-to-br from-mw-blue-100 to-mw-blue-50 relative">
                        <Image
                          src={city.image}
                          alt={city.imageAlt || city.city}
                          fill
                          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                          className="object-cover"
                        />
                        {city.imageCredit && (
                          <span className="absolute bottom-0 right-0 max-w-full truncate rounded-tl-lg bg-black/55 px-2 py-0.5 text-xs text-white/90">
                            Photo: {city.imageCredit.by} · {city.imageCredit.license}
                          </span>
                        )}
                      </div>
                    )}
                    <div className="p-6">
                      <h3 className="text-xl font-bold text-gray-900 mb-2">{city.city}</h3>
                      {city.description && <p className="text-gray-600 text-sm mb-4">{city.description}</p>}
                      {city.billboards && city.billboards !== '0' && (
                        <div className="text-sm font-semibold text-mw-blue-600">{city.billboards} {String(city.billboards) === '1' ? L.billboards.replace(/^billboards$/i, 'billboard') : L.billboards}</div>
                      )}
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
            {cities.some(c => c.compact) && (
              <div className="mt-12">
                <h3 className="mb-4 text-xl font-bold text-gray-900">{lang === 'zh' ? '更多城市' : `More cities in ${location.name}`}</h3>
                {[cities.filter(c => c.compact).slice(0, 24), cities.filter(c => c.compact).slice(24)].map((group, g) => {
                  const list = (
                <ul className="grid grid-cols-2 gap-x-4 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
                  {group.map(c => (
                    <li key={c.href} className="border-b border-gray-100">
                      <Link href={c.href} prefetch={false} className="flex min-h-[44px] items-center justify-between gap-1.5 py-2 text-sm text-gray-700 hover:text-mw-blue-600">
                        <span className="min-w-0 break-words">{c.city}</span>
                        {c.billboards && <span className="shrink-0 text-xs text-gray-500">{c.billboards}</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
                  )
                  // The rest stay in the page for search engines, folded for readers.
                  return g === 0 ? <div key={g}>{list}</div> : group.length > 0 && (
                    <details key={g} className="mt-2">
                      <summary className="mw-tap cursor-pointer text-sm font-semibold text-mw-blue-600">{lang === 'zh' ? `显示其余 ${group.length} 个城市` : `Show ${group.length} more cities`}</summary>
                      {list}
                    </details>
                  )
                })}
              </div>
            )}
            {cities.some(c => c.imageCredit) && (
              <details className="mt-8 text-xs text-gray-500">
                <summary className="mw-tap cursor-pointer font-semibold text-gray-600">Photo credits</summary>
                <p className="mt-2 leading-relaxed">
                  {cities.filter(c => c.imageCredit).map((c, i, all) => (
                    <span key={c.href}>
                      {c.city}: <a href={c.imageCredit!.source} target="_blank" rel="noopener nofollow" className="underline hover:text-mw-blue-600">{c.imageCredit!.by}</a>, {c.imageCredit!.license}, via Wikimedia Commons{i < all.length - 1 ? ' · ' : ''}
                    </span>
                  ))}
                </p>
              </details>
            )}
          </div>
        </section>
      )}

      {/* Stats Section - Mobile */}
      {location.stats && location.stats.length > 0 && (
        <motion.section 
          initial="hidden" 
          whileInView="visible" 
          viewport={{ once: true, margin: "-50px" }} 
          variants={staggerContainer} 
          className="py-8 bg-gray-50 border-b border-gray-200 lg:hidden"
        >
          <div className="mw-container">
            <div className={`grid grid-cols-2 gap-8 max-md:[&>*:last-child:nth-child(odd)]:col-span-2 ${location.stats.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-4'}`}>
              {location.stats.map((stat, index) => (
                <motion.div key={index} variants={staggerItem} className="text-center">
                  <div className="text-3xl md:text-4xl font-bold text-mw-blue-600 mb-2">{stat.value}</div>
                  <div className="text-gray-600">{stat.label}</div>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.section>
      )}

      {/* High Visibility Billboards */}
      {location.highVisibilityBillboards && location.highVisibilityBillboards.length > 0 && (
        <section className="bg-white mw-section">
          <div className="mw-container">
            <motion.div 
              initial="hidden" 
              whileInView="visible" 
              viewport={{ once: true }} 
              variants={fadeUp}
              className="text-center mb-12"
            >
              <h2 className="font-bold text-gray-900 mb-4 text-3xl lg:text-4xl">{location.billboardsHeading || L.billboardsHeading}</h2>
              <p className="text-lg text-gray-600 max-w-2xl mx-auto">{L.billboardsSub}</p>
            </motion.div>
            
            {/* Flex-wrap so fewer than three cards (or an incomplete last row) stay centred */}
            <div className="flex flex-wrap justify-center gap-8">
              {location.highVisibilityBillboards.map((billboard, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: (index % 3) * 0.1 }}
                  className={`w-full ${location.highVisibilityBillboards!.length % 3 === 0 ? 'md:w-[calc(33.333%-22px)]' : 'md:w-[calc(50%-16px)] lg:w-[calc(33.333%-22px)]'} bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100 hover:shadow-xl transition-shadow`}
                >
                  {billboard.image && (
                    <div className="h-48 bg-gradient-to-br from-mw-blue-100 to-mw-blue-50 relative">
                      <Image
                        src={billboard.image}
                        alt={billboard.name}
                        fill
                        sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
                        className="object-cover"
                      />
                    </div>
                  )}
                  <div className="p-6">
                    <h3 className="text-xl font-bold text-gray-900 mb-2">{billboard.name}</h3>
                    <div className="flex items-center gap-2 text-gray-500 text-sm mb-4">
                      {Icons.location}
                      <span>{billboard.location}</span>
                    </div>
                    <p className="text-gray-600 text-sm mb-4">{billboard.description}</p>
                    {/* Hidden until the site has real figures (e.g. pending MW Measure numbers) */}
                    {(billboard.reach || billboard.impressions) && (
                    <div className="grid grid-cols-2 gap-4 pt-4 border-t border-gray-100">
                      <div>
                        <div className="text-lg font-bold text-mw-blue-600">{billboard.reach}</div>
                        <div className="text-xs text-gray-500">{location.billboardsDailyReachLabel || L.dailyReach}</div>
                      </div>
                      <div>
                        <div className="text-lg font-bold text-mw-blue-600">{billboard.impressions}</div>
                        <div className="text-xs text-gray-500">{location.billboardsMonthlyImpressionsLabel || L.monthlyImpressions}</div>
                      </div>
                    </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Media Types */}
      {location.mediaTypes && location.mediaTypes.length > 0 && (
        <section className="bg-white mw-section">
          <div className="mw-container">
            <h2 className="font-bold text-gray-900 mb-8 text-center text-3xl lg:text-4xl">{location.mediaTypesHeading || L.mediaTypes}</h2>
            {/* Flex-wrap rather than grid so an incomplete last row (e.g. 3 formats) is centred */}
            <div className="flex flex-wrap justify-center gap-6">
              {location.mediaTypes.map((media, index) => {
                const cardContent = (
                  <>
                    <div className={accents ? `mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${ICON_TILES[index % ICON_TILES.length]} transition-transform group-hover:scale-110 [&_svg]:h-6 [&_svg]:w-6 [&_svg]:text-white` : 'mb-4'}>
                      {mediaTypeIcons[media.icon] || mediaTypeIcons.digital}
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">{media.name}</h3>
                    <p className="text-gray-600">{media.description}</p>
                  </>
                );
                const cardClassName = accents ? 'group h-full bg-white rounded-2xl p-6 shadow-mw-lg border border-mw-blue-100 hover:shadow-mw-xl hover:-translate-y-1 transition-all duration-300' : 'h-full bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow';
                return (
                  <motion.div
                    key={index}
                    className={`w-full ${location.mediaTypes!.length === 3 ? 'md:w-[calc(33.333%-16px)]' : 'md:w-[calc(50%-12px)] lg:w-[calc(25%-18px)]'}`}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: (index % 4) * 0.1 }}
                  >
                    {media.link ? (
                      <Link href={media.link} className={`${cardClassName} block`}>
                        {cardContent}
                      </Link>
                    ) : (
                      <div className={cardClassName}>
                        {cardContent}
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* CMS Sections - Before FAQs */}
      {sectionsPosition === 'before-faqs' && cmsSections}

      {/* FAQs */}
      {location.faqs && location.faqs.length > 0 && (
        <section className="bg-gray-50 mw-section">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-bold text-gray-900 mb-8 text-center text-3xl lg:text-4xl">{location.faqsHeading || L.faqs}</h2>
            <motion.div 
              initial="hidden" 
              whileInView="visible" 
              viewport={{ once: true }} 
              variants={staggerContainer}
              className="space-y-4"
            >
              {location.faqs.map((faq, index) => (
                <FAQItem
                  key={index}
                  question={faq.question}
                  answer={faq.answer}
                  isOpen={openFAQ === index}
                  onClick={() => setOpenFAQ(openFAQ === index ? null : index)}
                />
              ))}
            </motion.div>
          </div>
        </section>
      )}

      {/* CMS Sections - After FAQs */}
      {sectionsPosition === 'after-faqs' && cmsSections}

      {/* Other cities in this country (city pages), or nearby markets when there are no sibling cities */}
      {(pageType === 'city' || nearbyMarkets) && relatedCities.length > 0 && (
        <section className="bg-mw-gray-50 border-t border-mw-gray-100 mw-section">
          <div className="mw-container">
            <div className="text-center mb-10">
              <h2 className="font-bold text-gray-900 mb-3 text-3xl lg:text-4xl">
                {nearbyMarkets?.heading || relatedHeading || L.otherCities(countryName)}
              </h2>
              <p className="text-lg text-gray-600">{nearbyMarkets?.subheading || L.otherCitiesSub}</p>
            </div>
            <div className="flex flex-wrap justify-center gap-6">
              {relatedCities.map((related) => (
                <Link
                  key={related.href}
                  href={related.href}
                  className="group w-full sm:w-[calc(50%-12px)] lg:w-[calc(25%-18px)] bg-white rounded-2xl p-6 border border-mw-gray-100 shadow-sm hover:shadow-lg hover:border-mw-blue-200 transition-all"
                >
                  <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-mw-blue-600 transition-colors">{related.city}</h3>
                  {related.description && <p className="text-sm text-gray-600 mb-4">{related.description}</p>}
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-mw-blue-600">
                    {L.explore(related.city)}
                    <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                    </svg>
                  </span>
                </Link>
              ))}
            </div>
            <div className="text-center mt-10">
              <Link href={nearbyMarkets?.viewAllHref || backHref} className="mw-tap inline-flex items-center gap-2 font-semibold text-mw-blue-600 hover:text-mw-blue-700">
                {nearbyMarkets?.viewAllLabel || L.viewAll(backLabel, countryName)}
              </Link>
            </div>
          </div>
        </section>
      )}
    </main>
  )

  return fixedLang ? <PageLabelsProvider t={pageT}>{content}</PageLabelsProvider> : content
}
