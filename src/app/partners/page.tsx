import { Metadata } from 'next';
import { getAllPartnerPages, getPageTranslations } from '@/sanity/lib/fetch';
import { draftMode } from 'next/headers';
import { partnersIndexContent } from '@/data/partners';
import PartnersListClient from '@/components/PartnersListClient';
import { PageTranslationsProvider } from '@/i18n/PageTranslationsContext';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: partnersIndexContent.metaTitle,
  description: partnersIndexContent.metaDescription,
  openGraph: {
    title: partnersIndexContent.metaTitle,
    description: partnersIndexContent.metaDescription,
    type: 'website',
    url: 'https://www.movingwalls.com/partners',
  },
  twitter: {
    card: 'summary_large_image',
    title: partnersIndexContent.metaTitle,
    description: partnersIndexContent.metaDescription,
  },
  alternates: {
    canonical: 'https://www.movingwalls.com/partners',
  },
};

export default async function PartnersPage() {
  const { isEnabled: isPreview } = await draftMode();
  const [partners, translations] = await Promise.all([
    getAllPartnerPages(isPreview),
    getPageTranslations('partners'),
  ]);
  return (
    <PageTranslationsProvider translations={translations}>
      <PartnersListClient intro={partnersIndexContent} partners={partners} />
    </PageTranslationsProvider>
  );
}
