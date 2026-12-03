import { getProductBySlug } from "@/sanity/lib/fetch";
import MWInfluenceClient from "./MWInfluenceClient";
import { getPageTranslations } from '@/sanity/lib/fetch'
import { PageTranslationsProvider } from '@/i18n/PageTranslationsContext'

export const revalidate = 3600;

export default async function MWInfluenceServerPage() {
  const [product, translations] = await Promise.all([getProductBySlug('mw-influence'), getPageTranslations('mw-influence')]);

  return <PageTranslationsProvider translations={translations}><MWInfluenceClient product={product} /></PageTranslationsProvider>;
}
