import { getProductBySlug } from "@/sanity/lib/fetch";
import MWMeasureClient from "./MWMeasureClient";
import { getPageTranslations } from '@/sanity/lib/fetch'
import { PageTranslationsProvider } from '@/i18n/PageTranslationsContext'

export const revalidate = 3600;

export default async function MWMeasureServerPage() {
  const [product, translations] = await Promise.all([getProductBySlug('mw-measure'), getPageTranslations('mw-measure')]);

  return <PageTranslationsProvider translations={translations}><MWMeasureClient product={product} /></PageTranslationsProvider>;
}
