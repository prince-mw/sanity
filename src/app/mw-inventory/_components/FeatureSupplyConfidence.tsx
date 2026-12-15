'use client';

import React from 'react';
import { usePageTr } from '@/i18n/usePageTr';
import { FeatureScreenshot } from './FeatureScreenshot';

interface FeatureSupplyConfidenceProps {
  title?: string;
  description?: string;
  imageUrl?: string | null;
  imageAlt?: string;
}

const DEFAULT_IMAGE = 'https://cdn.sanity.io/images/u10im6di/production/ea88434a669269dc4d6c42d1c84a7fd496cd91b1-960x682.png?w=900&q=85&auto=format';
const DEFAULT_ALT = 'MW Studio dashboard: total revenue, occupancy rate, fill rate, active campaigns and inventory intelligence by asset type';

export const FeatureSupplyConfidence: React.FC<FeatureSupplyConfidenceProps> = ({
  title = 'Manage Your Supply With Confidence',
  description = 'Keep your inventory organised in one place, giving your teams the information they need to manage a growing network without relying on fragmented spreadsheets or systems.',
  imageUrl,
  imageAlt = DEFAULT_ALT,
}) => {
  const { tr } = usePageTr();
  return (
    <div className="py-10 sm:py-12 lg:py-14">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">

        <div className="lg:col-span-5 space-y-6">
          <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#062068] font-sans">
            {tr(title)}
          </h3>
          <p className="text-base sm:text-lg text-gray-600 leading-relaxed font-normal">
            {tr(description)}
          </p>
        </div>

        <div className="lg:col-span-7">
          <FeatureScreenshot
            src={imageUrl || DEFAULT_IMAGE}
            alt={tr(imageAlt)}
          />
        </div>

      </div>
    </div>
  );
};
