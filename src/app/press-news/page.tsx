import { Metadata } from 'next'
import { getPressReleases, transformPressRelease, getPageSeo, getSanityImageUrl, getPageTranslations } from '@/sanity/lib/fetch'
import PressNewsPageClient, { PressRelease } from '@/components/PressNewsPageClient'
import { PageTranslationsProvider } from '@/i18n/PageTranslationsContext'

const defaultMeta = {
  title: 'Press & News | Moving Walls',
  description: 'Stay updated with Moving Walls latest announcements, product launches, partnerships, and industry recognition.',
};

export async function generateMetadata(): Promise<Metadata> {
  const pageSeo = await getPageSeo('press-news');
  const seo = pageSeo?.seo;
  
  return {
    title: seo?.metaTitle || defaultMeta.title,
    description: seo?.metaDescription || defaultMeta.description,
    keywords: seo?.enableKeywords !== false && seo?.keywords?.length ? seo.keywords : undefined,
    openGraph: {
      title: seo?.metaTitle || defaultMeta.title,
      description: seo?.metaDescription || 'Latest news and announcements from Moving Walls.',
      type: 'website',
      images: seo?.ogImage ? [{ url: getSanityImageUrl(seo.ogImage, { width: 1200 }), width: 1200, height: 630 }] : [],
    },
    alternates: {
      canonical: "https://www.movingwalls.com/press-news",
    },
    robots: seo?.noIndex ? { index: false, follow: false } : undefined,
  };
}

export const revalidate = 3600;

const fallbackPressReleases: PressRelease[] = [
  {
    date: "November 15, 2024",
    category: "Product Launch",
    title: "Moving Walls Launches AI-Powered Audience Targeting Platform",
    excerpt: "Revolutionary machine learning algorithms improve campaign performance by 40% while reducing cost per acquisition.",
    thumbnail: "/assets/images/press/ai-platform-launch.svg"
  },
  {
    date: "October 28, 2024",
    category: "Funding",
    title: "Moving Walls Closes $50M Series C Funding Round",
    excerpt: "Investment led by top-tier VCs will fuel international expansion and product development initiatives.",
    thumbnail: "/assets/images/press/funding-announcement.svg"
  },
  {
    date: "September 12, 2024",
    category: "Partnership",
    title: "Strategic Partnership with Global Transit Authority Network",
    excerpt: "Major partnership expands Moving Walls' out-of-home advertising network to 25 new metropolitan areas.",
    thumbnail: "/assets/images/press/transit-partnership.svg"
  },
  {
    date: "August 5, 2024",
    category: "Recognition",
    title: "Moving Walls Named 'AdTech Company of the Year' by Industry Awards",
    excerpt: "Recognition highlights company's innovation in programmatic advertising and measurement solutions.",
    thumbnail: "/assets/images/press/industry-award.svg"
  },
  {
    date: "July 22, 2024",
    category: "Product Update",
    title: "New Privacy-First Measurement Suite Launches",
    excerpt: "Industry-leading privacy compliance tools help brands navigate evolving data regulations while maintaining effectiveness.",
    thumbnail: "/assets/images/press/privacy-suite.svg"
  },
  {
    date: "June 18, 2024",
    category: "Expansion",
    title: "Moving Walls Opens European Headquarters in London",
    excerpt: "New office serves as regional hub for European operations and client services expansion.",
    thumbnail: "/assets/images/press/london-office.svg"
  }
]

export default async function PressNewsPage() {
  let pressReleases: PressRelease[] = fallbackPressReleases
  const translationsPromise = getPageTranslations('press-news')

  try {
    const sanityPressReleases = await getPressReleases()

    if (sanityPressReleases && sanityPressReleases.length > 0) {
      pressReleases = sanityPressReleases.map(pr => {
        const transformed = transformPressRelease(pr)
        return {
          date: transformed.date || 'Recent',
          category: transformed.category || 'News',
          title: transformed.title,
          excerpt: transformed.excerpt,
          thumbnail: transformed.thumbnail,
          slug: transformed.slug
        }
      })
    }
  } catch (error) {
    console.error('Error fetching press data from Sanity:', error)
  }

  const translations = await translationsPromise

  return (
    <PageTranslationsProvider translations={translations}>
      <PressNewsPageClient pressReleases={pressReleases} />
    </PageTranslationsProvider>
  )
}
