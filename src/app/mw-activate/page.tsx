import { getAllCaseStudies, SanityCaseStudy, getProductBySlug } from "@/sanity/lib/fetch";
import MWActivate from "./MWActivateClient";
import { getPageTranslations } from '@/sanity/lib/fetch'
import { PageTranslationsProvider } from '@/i18n/PageTranslationsContext'
import { getPartnerIntegrationLogosList } from '@/data/default-integrations'

export const revalidate = 3600;

export default async function MWActivatePage() {
  let caseStudies: SanityCaseStudy[] = [];
  try {
    const data = await getAllCaseStudies();
    caseStudies = data?.slice(0, 4) || [];
  } catch (error) {
    console.error("Error fetching case studies:", error);
  }

  const [product, partnerLogos] = await Promise.all([
    getProductBySlug('mw-activate'),
    getPartnerIntegrationLogosList(),
  ]);

  const translations = await getPageTranslations('mw-activate');
  return <PageTranslationsProvider translations={translations}><MWActivate caseStudies={caseStudies} product={product} partnerLogos={partnerLogos} /></PageTranslationsProvider>;
}
