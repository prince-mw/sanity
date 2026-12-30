import { Metadata } from "next";
import { getAllCaseStudies, transformCaseStudy, getPageSeo, getSanityImageUrl, getPageTranslations } from "@/sanity/lib/fetch";
import { caseStudies as staticCaseStudies } from "@/data/case-studies";
import CaseStudiesListClient from "@/components/CaseStudiesListClient";
import { PageTranslationsProvider } from "@/i18n/PageTranslationsContext";

const defaultMeta = {
  title: "Case Studies | Moving Walls",
  description: "Discover how brands across industries leverage Moving Walls to transform their out-of-home advertising campaigns with measurable results.",
};

export async function generateMetadata(): Promise<Metadata> {
  const pageSeo = await getPageSeo('case-studies');
  const seo = pageSeo?.seo;
  
  return {
    title: seo?.metaTitle || defaultMeta.title,
    description: seo?.metaDescription || defaultMeta.description,
    keywords: seo?.enableKeywords !== false && seo?.keywords?.length ? seo.keywords : undefined,
    openGraph: {
      title: seo?.metaTitle || defaultMeta.title,
      description: seo?.metaDescription || "Real-world success stories from brands using Moving Walls platform.",
      type: "website",
      images: seo?.ogImage ? [{ url: getSanityImageUrl(seo.ogImage, { width: 1200 }), width: 1200, height: 630 }] : [],
    },
    alternates: {
      canonical: "https://www.movingwalls.com/case-studies",
    },
    robots: seo?.noIndex ? { index: false, follow: false } : undefined,
  };
}

export const revalidate = 3600;

export default async function CaseStudiesPage() {
  const translationsPromise = getPageTranslations("case-studies");
  let caseStudies;

  try {
    const sanityCaseStudies = await getAllCaseStudies();
    
    if (sanityCaseStudies && sanityCaseStudies.length > 0) {
      caseStudies = sanityCaseStudies.map(transformCaseStudy);
    } else {
      caseStudies = staticCaseStudies;
    }
  } catch (error) {
    console.error("Error fetching from Sanity, using static data:", error);
    caseStudies = staticCaseStudies;
  }

  const countries = ["All", ...Array.from(new Set(caseStudies.map((cs) => cs.country).filter(Boolean))).sort()];
  const industries = ["All", ...Array.from(new Set(caseStudies.map((cs) => cs.industry).filter(Boolean))).sort()];

  const translations = await translationsPromise;

  return (
    <PageTranslationsProvider translations={translations}>
      <CaseStudiesListClient
        caseStudies={caseStudies}
        countries={countries}
        industries={industries}
      />
    </PageTranslationsProvider>
  );
}
