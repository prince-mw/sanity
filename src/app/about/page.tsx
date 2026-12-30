import { Metadata } from 'next'
import AboutPageClient from '@/components/AboutPageClient'
import { getPageSeo, getSanityImageUrl, getCompanyPage, transformCompanyPage, getPageTranslations } from '@/sanity/lib/fetch'
import { PageTranslationsProvider } from '@/i18n/PageTranslationsContext'

const defaultMeta = {
  title: 'About Us | Moving Walls',
  description: 'Moving Walls is a global connected media and programmatic out-of-home company powered by US patented measurement technology. Learn about our mission to transform outdoor advertising.',
};

export async function generateMetadata(): Promise<Metadata> {
  const pageSeo = await getPageSeo('about');
  const seo = pageSeo?.seo;
  
  return {
    title: seo?.metaTitle || defaultMeta.title,
    description: seo?.metaDescription || defaultMeta.description,
    keywords: seo?.enableKeywords !== false && seo?.keywords?.length ? seo.keywords : undefined,
    openGraph: {
      title: seo?.metaTitle || 'About Moving Walls',
      description: seo?.metaDescription || 'Transforming how brands reach real people in real places.',
      type: 'website',
      images: seo?.ogImage ? [{ url: getSanityImageUrl(seo.ogImage, { width: 1200 }), width: 1200, height: 630 }] : [],
    },
    alternates: {
      canonical: "https://www.movingwalls.com/about",
    },
    robots: seo?.noIndex ? { index: false, follow: false } : undefined,
  };
}

export const revalidate = 3600;

export default async function AboutPage() {
  let initialData = null
  const translationsPromise = getPageTranslations('about')
  try {
    const raw = await getCompanyPage('about')
    if (raw) initialData = transformCompanyPage(raw)
  } catch {
    // fall through to static data
  }
  const translations = await translationsPromise
  return (
    <PageTranslationsProvider translations={translations}>
      <AboutPageClient initialData={initialData} />
    </PageTranslationsProvider>
  )
}
