import { Metadata } from 'next'
import MWScienceUrl2IrlClient from '@/components/MWScienceUrl2IrlClient'
import { getPageSeo, getSanityImageUrl } from '@/sanity/lib/fetch'

// URL → IRL landing page under MW Science (Dec 2026). SEO can be overridden from a Sanity
// pageSeo document with pageId "mw-science-url2irl".
const defaultMeta = {
  title: 'URL to IRL: Bridging the Gap Between the Feed and the Street',
  description: 'How social media and OOH work together: Malaysian pilot data, challenger brand lift, OOH format strengths and APAC case studies with MW Reindex.',
}

export async function generateMetadata(): Promise<Metadata> {
  const seo = (await getPageSeo('mw-science-url2irl'))?.seo
  const title = seo?.metaTitle || defaultMeta.title
  const description = seo?.metaDescription || defaultMeta.description
  return {
    title,
    description,
    keywords: seo?.enableKeywords !== false && seo?.keywords?.length ? seo.keywords : undefined,
    openGraph: {
      title,
      description,
      type: 'website',
      images: seo?.ogImage
        ? [{ url: getSanityImageUrl(seo.ogImage, { width: 1200 }), width: 1200, height: 630 }]
        : [{ url: 'https://www.movingwalls.com/assets/images/mw-science/url2irl/hero.jpg', width: 1920, height: 1072 }],
    },
    alternates: { canonical: 'https://www.movingwalls.com/mw-science/url2irl' },
    robots: seo?.noIndex ? { index: false, follow: false } : undefined,
  }
}

export const revalidate = 3600

export default function MWScienceUrl2IrlPage() {
  return <MWScienceUrl2IrlClient />
}
