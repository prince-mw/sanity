'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { useMemo } from 'react'
import { useLocale } from '@/i18n/LocaleContext'
import { usePageTr } from '@/i18n/usePageTr'
import { shouldShowLocationForLocale } from '@/lib/locationLanguageGroups'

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

// Static fallback location data
const staticLocations: LocationItem[] = [
  {
    country: "Malaysia",
    city: "Kuala Lumpur",
    href: "/locations/malaysia",
    description: "Our headquarters and APAC hub",
    image: "https://images.unsplash.com/photo-1596422846543-75c6fc197f07?w=800&q=80"
  },
  {
    country: "Singapore",
    city: "Singapore",
    href: "/locations/singapore",
    description: "Strategic Southeast Asia operations",
    image: "https://images.unsplash.com/photo-1525625293386-3f8f99389edd?w=800&q=80"
  },
  {
    country: "Indonesia",
    city: "Jakarta",
    href: "/locations/indonesia",
    description: "Largest market in Southeast Asia",
    image: "https://images.unsplash.com/photo-1555899434-94d1368aa7af?w=800&q=80"
  },
  {
    country: "India",
    city: "Mumbai",
    href: "/locations/india",
    description: "Rapidly growing OOH market",
    image: "https://images.unsplash.com/photo-1529253355930-ddbe423a2ac7?w=800&q=80"
  },
  {
    country: "Philippines",
    city: "Manila",
    href: "/locations/philippines",
    description: "Dynamic advertising landscape",
    image: "https://images.unsplash.com/photo-1518509562904-e7ef99cdcc86?w=800&q=80"
  },
  {
    country: "Japan",
    city: "Tokyo",
    href: "/locations/japan",
    description: "Premium digital OOH market",
    image: "https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=800&q=80"
  },
  {
    country: "Australia",
    city: "Sydney",
    href: "/locations/australia",
    description: "Leading Oceania operations",
    image: "https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?w=800&q=80"
  },
  {
    country: "Sri Lanka",
    city: "Colombo",
    href: "/locations/sri-lanka",
    description: "Emerging South Asian market",
    image: "https://images.unsplash.com/photo-1580481072645-022f9a6dbf27?w=800&q=80"
  },
  {
    country: "Thailand",
    city: "Bangkok",
    href: "/locations/thailand",
    description: "Vibrant advertising ecosystem",
    image: "https://images.unsplash.com/photo-1508009603885-50cf7c579365?w=800&q=80"
  },
]

const stats = [
  { label: "Countries", value: "20+" },
  { label: "Billboard Inventory", value: "850K+" },
  { label: "Daily Impressions", value: "1.5B+" },
  { label: "Partner Networks", value: "250+" },
]

interface LocationItem {
  country: string
  city: string
  href: string
  description: string
  image: string
  slug?: string
}

interface LocationsPageClientProps {
  initialLocations?: LocationItem[]
}

export default function LocationsPageClient({ initialLocations }: LocationsPageClientProps) {
  const { locale } = useLocale()
  const { tr } = usePageTr()
  const locations = initialLocations && initialLocations.length > 0 ? initialLocations : staticLocations

  // Only affects locations that have a language-paired sibling (e.g. china/china-zh) —
  // ordinary locations without a slug (or with no pairing) always pass through.
  const localizedLocations = useMemo(
    () => locations
      .filter(loc => !loc.slug || shouldShowLocationForLocale(loc.slug, locale))
      .sort((a, b) => a.country.localeCompare(b.country)),
    [locations, locale]
  )

  return (
    <main className="min-h-screen bg-white">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-mw-blue-900 via-mw-blue-800 to-mw-blue-900 pt-32 pb-20 overflow-hidden">
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
            <defs>
              <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                <path d="M 10 0 L 0 0 0 10" fill="none" stroke="white" strokeWidth="0.5"/>
              </pattern>
            </defs>
            <rect width="100" height="100" fill="url(#grid)" />
          </svg>
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
            className="text-center"
          >
            <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 backdrop-blur-sm rounded-full mb-6">
              <svg className="w-5 h-5 text-mw-blue-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-white text-sm font-medium">{tr('Global Presence')}</span>
            </motion.div>

            <motion.h1 variants={fadeUp} className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6">
              {tr('Our Global')}{locale === 'ja' || locale === 'zh' ? '' : ' '}<span className="text-mw-blue-300">{tr('Locations')}</span>
            </motion.h1>

            <motion.p variants={fadeUp} className="text-xl text-mw-blue-100 max-w-3xl mx-auto mb-12">
              {tr('With offices across Asia-Pacific and beyond, we provide localized support and access to premium OOH inventory worldwide.')}
            </motion.p>

            {/* Stats */}
            <motion.div variants={staggerContainer} className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
              {stats.map((stat) => (
                <motion.div
                  key={stat.label}
                  variants={staggerItem}
                  className="bg-white/10 backdrop-blur-sm rounded-xl p-6 text-center"
                >
                  <div className="text-3xl md:text-4xl font-bold text-white mb-1">{stat.value}</div>
                  <div className="text-mw-blue-200 text-sm">{tr(stat.label)}</div>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Locations Grid */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="text-center mb-16"
          >
            <motion.h2 variants={fadeUp} className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              {tr('Explore Our Markets')}
            </motion.h2>
            <motion.p variants={fadeUp} className="text-lg text-gray-600 max-w-2xl mx-auto">
              {tr('Click on any location to discover available billboard inventory and local advertising opportunities.')}
            </motion.p>
          </motion.div>

          <motion.div
            key={locale}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerContainer}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
          >
            {localizedLocations.length === 0 ? (
              <div className="md:col-span-2 lg:col-span-3 text-center py-16">
                <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <h3 className="text-xl font-semibold text-gray-700 mb-2">{tr('No Locations Available')}</h3>
                <p className="text-gray-500 max-w-md mx-auto">{tr('Office location information is not available at the moment. Check back soon.')}</p>
              </div>
            ) : localizedLocations.map((location) => (
              <motion.div key={location.country} variants={staggerItem}>
                <Link href={location.href} className="group block">
                  <div className="bg-white rounded-2xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 group-hover:-translate-y-1">
                    {/* Image */}
                    <div className="relative h-48 overflow-hidden">
                      <div
                        className="absolute inset-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-110"
                        style={{ backgroundImage: `url(${location.image})` }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                      <div className="absolute bottom-4 left-4">
                        <h3 className="text-xl font-bold text-white">{tr(location.country)}</h3>
                        <p className="text-white/80 text-sm">{tr(location.city)}</p>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="p-6">
                      <p className="text-gray-600 mb-4">{tr(location.description)}</p>
                      <div className="flex items-center justify-end">
                        <span className="text-mw-blue-600 group-hover:translate-x-1 transition-transform">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>
    </main>
  )
}
