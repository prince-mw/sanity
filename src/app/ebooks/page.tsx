import { Metadata } from 'next'
import { getAllEbooks, transformEbook, getPageSeo, getSanityImageUrl, getPageTranslations } from '@/sanity/lib/fetch'
import EbooksPageClient, { Ebook } from '@/components/EbooksPageClient'
import { PageTranslationsProvider } from '@/i18n/PageTranslationsContext'

const defaultMeta = {
  title: 'E-Books & Resources | Moving Walls',
  description: 'Download free e-books, guides, and whitepapers about out-of-home advertising, programmatic DOOH, and advertising technology from Moving Walls.',
};

export async function generateMetadata(): Promise<Metadata> {
  const pageSeo = await getPageSeo('ebooks');
  const seo = pageSeo?.seo;
  
  return {
    title: seo?.metaTitle || defaultMeta.title,
    description: seo?.metaDescription || defaultMeta.description,
    keywords: seo?.enableKeywords !== false && seo?.keywords?.length ? seo.keywords : undefined,
    openGraph: {
      title: seo?.metaTitle || defaultMeta.title,
      description: seo?.metaDescription || 'Download free e-books, guides, and whitepapers about out-of-home advertising.',
      type: 'website',
      images: seo?.ogImage ? [{ url: getSanityImageUrl(seo.ogImage, { width: 1200 }), width: 1200, height: 630 }] : [],
    },
    alternates: {
      canonical: "https://www.movingwalls.com/ebooks",
    },
    robots: seo?.noIndex ? { index: false, follow: false } : undefined,
  };
}

// Revalidate every 5 minutes
export const revalidate = 3600;

// Static fallback data
const fallbackEbooks: Ebook[] = [
  {
    id: 1,
    title: "The Ultimate Guide to Programmatic DOOH in 2026",
    description: "A comprehensive guide covering everything you need to know about programmatic digital out-of-home advertising, from basics to advanced strategies.",
    category: "Guide",
    image: "/assets/images/ebooks/programmatic-dooh-guide.jpg",
    featured: true,
    isNew: true,
    year: "2026"  },
  {
    id: 2,
    title: "OOH Measurement Playbook",
    description: "Learn how to effectively measure and optimize your out-of-home campaigns with proven methodologies and metrics.",
    category: "Playbook",
    image: "/assets/images/ebooks/measurement-playbook.jpg",
    featured: false,
    year: "2025"  },
  {
    id: 3,
    title: "APAC OOH Market Report 2025",
    description: "In-depth analysis of the Asia-Pacific out-of-home advertising market, trends, and growth opportunities.",
    category: "Market Report",
    image: "/assets/images/ebooks/apac-market-report.jpg",
    featured: false,
    isNew: true,
    year: "2025"  },
  {
    id: 4,
    title: "Audience Targeting in OOH: A Strategic Guide",
    description: "Master audience targeting strategies for out-of-home advertising campaigns using data-driven approaches.",
    category: "Guide",
    image: "/assets/images/ebooks/audience-targeting-guide.jpg",
    featured: false,
    year: "2025"  },
  {
    id: 5,
    title: "The Future of Retail Media Networks",
    description: "Explore how retail media networks are transforming the advertising landscape and creating new opportunities.",
    category: "Whitepaper",
    image: "/assets/images/ebooks/retail-media-whitepaper.jpg",
    featured: false,
    year: "2025"  },
  {
    id: 6,
    title: "Creative Best Practices for DOOH",
    description: "Design stunning digital out-of-home creatives that capture attention and drive engagement.",
    category: "Playbook",
    image: "/assets/images/ebooks/creative-best-practices.jpg",
    featured: false,
    year: "2024"  }
]

export default async function EbooksPage() {
  const translationsPromise = getPageTranslations('ebooks')
  let ebooks: Ebook[] = fallbackEbooks
  
  try {
    const sanityEbooks = await getAllEbooks()
    
    if (sanityEbooks && sanityEbooks.length > 0) {
      ebooks = sanityEbooks.map(ebook => {
        const transformed = transformEbook(ebook)
        return {
          id: transformed.id,
          title: transformed.title,
          slug: transformed.slug,
          description: transformed.description,
          category: transformed.category,
          image: transformed.image || '/assets/images/ebooks/default-ebook.jpg',
          featured: transformed.featured,
          isNew: transformed.isNew,
          year: transformed.year || '2025',
          viewUrl: transformed.viewUrl
        }
      })
    }
  } catch (error) {
    console.error('Error fetching ebooks from Sanity:', error)
    // Using fallback data
  }
  
  const translations = await translationsPromise

  return (
    <PageTranslationsProvider translations={translations}>
      <EbooksPageClient ebooks={ebooks} />
    </PageTranslationsProvider>
  )
}
