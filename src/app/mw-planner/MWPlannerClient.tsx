'use client';

import React from 'react';
import type { SanityProduct } from '@/sanity/lib/fetch';
import { HeroSection } from './_components/HeroSection';
import { DataPlanningSection } from './_components/DataPlanningSection';
import { FeatureShowcaseSection } from './_components/FeatureShowcaseSection';
import { WorkflowJourneySection } from './_components/WorkflowJourneySection';
import { AudienceCardsSection } from './_components/AudienceCardsSection';
import { MwScienceStrip } from '@/components/MwScienceStrip';
import { FooterCTA } from './_components/FooterCTA';
import { usePageTr } from '@/i18n/usePageTr';

interface MWPlannerClientProps {
  product?: SanityProduct | null;
}

export default function MWPlannerClient({ product }: MWPlannerClientProps) {
  const { deep } = usePageTr();
  // Hero copy from Sanity, translated for the visitor's language (only the fields shown here).
  const hero = product ? deep({ heroBadge: product.heroBadge, heroTitle: product.heroTitle, heroSubtitle: product.heroSubtitle }) : null;
  return (
    <div className="min-h-screen bg-white text-[#191c1e] antialiased selection:bg-[#062068] selection:text-white font-sans">
      <HeroSection
        badge={hero?.heroBadge || undefined}
        title={hero?.heroTitle || undefined}
        subtitle={hero?.heroSubtitle || undefined}
      />
      <DataPlanningSection />
      <FeatureShowcaseSection />
      <WorkflowJourneySection />
      <AudienceCardsSection />
      <MwScienceStrip />
      <FooterCTA />
    </div>
  );
}
