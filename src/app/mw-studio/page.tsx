import { getAllCaseStudies, SanityCaseStudy, getProductBySlug } from "@/sanity/lib/fetch"
import MWStudio from "./MWStudioClient"
import { getPageTranslations } from '@/sanity/lib/fetch'
import { PageTranslationsProvider } from '@/i18n/PageTranslationsContext'
import { getPartnerIntegrationLogosList } from '@/data/default-integrations'

export const revalidate = 3600;

export default async function MWStudioPage() {
  let caseStudies: SanityCaseStudy[] = []
  try {
    const data = await getAllCaseStudies()
    caseStudies = data?.slice(0, 4) || []
  } catch (error) {
    console.error("Error fetching case studies:", error)
  }

  const [product, partnerLogos, translations] = await Promise.all([
    getProductBySlug('mw-studio').catch(() => null),
    getPartnerIntegrationLogosList(),
    getPageTranslations('mw-studio'),
  ])

  return <PageTranslationsProvider translations={translations}><MWStudio caseStudies={caseStudies} product={product} partnerLogos={partnerLogos} /></PageTranslationsProvider>
}
