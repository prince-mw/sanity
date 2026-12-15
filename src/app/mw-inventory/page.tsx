import { getProductBySlug } from "@/sanity/lib/fetch";
import MWInventoryClient from "./MWInventoryClient";
import { getPageTranslations } from '@/sanity/lib/fetch'
import { PageTranslationsProvider } from '@/i18n/PageTranslationsContext'

export const revalidate = 3600;

export default async function MWInventoryServerPage() {
  const [product, translations] = await Promise.all([getProductBySlug('mw-inventory'), getPageTranslations('mw-inventory')]);

  return <PageTranslationsProvider translations={translations}><MWInventoryClient product={product} /></PageTranslationsProvider>;
}
