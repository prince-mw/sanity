import { notFound } from "next/navigation";
import { draftMode } from "next/headers";
import { Metadata } from "next";
import { 
  getPressReleaseBySlug, 
  getRelatedPressReleases, 
  transformPressReleaseDetail, 
  transformPressRelease,
  getAllPressReleases,
  getSanityImageUrl
} from "@/sanity/lib/fetch";
import { extractFaqJsonLd } from "@/lib/faqJsonLd";
import NewsDetailClient from "@/components/NewsDetailClient";

export const revalidate = 3600;

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  try {
    const releases = await getAllPressReleases();
    return releases.map((release) => ({
      slug: release.slug?.current || '',
    }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  
  try {
    const { isEnabled: isPreview } = await draftMode();
    const release = await getPressReleaseBySlug(slug, isPreview);
    if (release) {
      const seo = release.seo;
      const title = seo?.metaTitle || release.title;
      const description = seo?.metaDescription || release.excerpt || `Read the latest news from Moving Walls about ${release.title}`;
      const ogImage = seo?.ogImage 
        ? getSanityImageUrl(seo.ogImage, { width: 1200 })
        : getSanityImageUrl(release.featuredImage, { width: 1200 });
      
      return {
        title,
        description,
        keywords: seo?.enableKeywords !== false && seo?.keywords?.length ? seo.keywords : undefined,
        openGraph: {
          title,
          description,
          type: 'article',
          images: ogImage ? [{ url: ogImage, width: 1200, height: 630 }] : [],
        },
        twitter: {
          card: 'summary_large_image',
          title,
          description,
          images: ogImage ? [ogImage] : [],
        },
        alternates: {
          canonical: `https://www.movingwalls.com/press-news/${slug}`,
        },
        robots: seo?.noIndex ? { index: false, follow: false } : undefined,
      };
    }
  } catch (error) {
    console.error("Error generating metadata:", error);
  }
  
  return {
    title: 'Press & News',
    description: 'Latest news and announcements from Moving Walls.',
  };
}

export default async function PressNewsDetailPage({ params }: PageProps) {
  const { slug } = await params;
  
  let release;
  let relatedNews: Array<{
    slug: string;
    title: string;
    excerpt: string;
    category: string;
    date: string;
    thumbnail: string;
  }> = [];
  let faqJsonLd = null;

  try {
    // Fetch from Sanity
    const { isEnabled: isPreview } = await draftMode();
    const sanityRelease = await getPressReleaseBySlug(slug, isPreview);

    if (sanityRelease) {
      release = transformPressReleaseDetail(sanityRelease);
      faqJsonLd = extractFaqJsonLd(sanityRelease.content);

      // Get related press releases
      const sanityRelated = await getRelatedPressReleases(slug, sanityRelease.category, 3);
      relatedNews = sanityRelated.map(transformPressRelease);
    }
  } catch (error) {
    console.error("Error fetching from Sanity:", error);
  }

  if (!release) {
    notFound();
  }

  return (
    <>
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
        />
      )}
      <NewsDetailClient release={release} relatedNews={relatedNews} />
    </>
  );
}
