import { Metadata } from 'next'
import { draftMode } from 'next/headers'
import SingaporeLandingClient from '@/components/SingaporeLandingClient'
import { getLocationBySlug } from '@/sanity/lib/fetch'
import { getSingaporeMain, getSingaporeVenues } from '@/sanity/lib/singapore'
import { sgFaqJsonLd, SG_CONTACT_FORM_URL } from '@/data/singapore'
import { inventoryEnabled } from '@/lib/inventory/source'
import LocationPage, { generateMetadata as locationMetadata } from '../[slug]/page'

// Dedicated Singapore page — takes precedence over the generic /locations/[slug] route.
// Content comes from the Sanity `singaporePage` + `singaporeVenuePage` docs (falling back to
// src/data/singapore.ts). The Singapore form URL and the "Trusted Globally by Marketers" logo
// strip still come from the Singapore location document.

const url = 'https://www.movingwalls.com/locations/singapore'

// Where the inventory pages are on (stg.movingwalls.com, Rif 8 Dec 2026), Singapore uses the same
// country template as every other country, so the import can be compared. movingwalls.com keeps
// this page until the inventory goes live there.
const template = { params: Promise.resolve({ slug: 'singapore' }) }

export async function generateMetadata(): Promise<Metadata> {
  if (inventoryEnabled()) return locationMetadata(template)
  const { isEnabled: isPreview } = await draftMode()
  const { main } = await getSingaporeMain(isPreview)
  return {
    title: main.metaTitle,
    description: main.metaDescription,
    openGraph: { title: main.metaTitle, description: main.metaDescription, type: 'website', url },
    twitter: { card: 'summary_large_image', title: main.metaTitle, description: main.metaDescription },
    alternates: { canonical: url },
  }
}

export const revalidate = 3600

async function getSingaporeShared() {
  const doc = await getLocationBySlug('singapore')
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const sections: any[] = (doc as any)?.sections || []
  /* eslint-enable @typescript-eslint/no-explicit-any */
  return {
    formUrl: doc?.contactFormUrl || SG_CONTACT_FORM_URL,
    logoSection: sections.find((s) => s._type === 'logoCarousel') || null,
  }
}

export default async function SingaporePage() {
  if (inventoryEnabled()) return LocationPage(template)
  const { isEnabled: isPreview } = await draftMode()
  const [{ formUrl, logoSection }, { main }, venues] = await Promise.all([
    getSingaporeShared(),
    getSingaporeMain(isPreview),
    getSingaporeVenues(isPreview),
  ])
  const faqJsonLd = sgFaqJsonLd(main.faqs)
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.movingwalls.com' },
      { '@type': 'ListItem', position: 2, name: 'Locations', item: 'https://www.movingwalls.com/locations' },
      { '@type': 'ListItem', position: 3, name: 'Singapore', item: url },
    ],
  }

  return (
    <>
      {faqJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <SingaporeLandingClient main={main} venues={venues} formUrl={formUrl} logoSection={logoSection} />
    </>
  )
}
