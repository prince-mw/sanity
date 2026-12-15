"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import { CTAButton } from "../../CTAButton";
import { useLocale } from "@/i18n/LocaleContext";
import { getBackgroundClasses, getButtonClasses, type BackgroundColor } from "./utils";
import SanityPortableText from "@/components/SanityPortableText";
import { useZohoPopup, isZohoFormUrl } from "../../ZohoPopupProvider";
import { useSectionGraphics } from "./SectionGraphic";

interface TwoColumnSectionProps {
  heading?: string;
  content?: any;
  image?: string;
  imagePosition?: 'left' | 'right';
  ctaText?: string;
  ctaLink?: string;
  backgroundColor?: BackgroundColor;
  /** 'image' centres the CTA button under the image instead of under the text */
  ctaPlacement?: 'text' | 'image';
}

export function TwoColumnSection({
  heading,
  content,
  image,
  imagePosition = 'right',
  ctaText,
  ctaLink,
  backgroundColor = 'white',
  ctaPlacement = 'text',
}: TwoColumnSectionProps) {
  const { t } = useLocale();
  const bgClasses = getBackgroundClasses(backgroundColor);
  const isDark = backgroundColor === 'dark' || backgroundColor === 'blue' || backgroundColor === 'gradient';
  const { openZohoPopup } = useZohoPopup();
  const graphic = useSectionGraphics(heading)[0]?.node ?? null;

  const cta = ctaText && ctaLink ? (
    isZohoFormUrl(ctaLink) ? (
      <button onClick={() => openZohoPopup(ctaLink, ctaText)} className={getButtonClasses('primary', isDark)}>
        {ctaText}
      </button>
    ) : (
      <CTAButton href={ctaLink} className={getButtonClasses('primary', isDark)}>
        {ctaText}
      </CTAButton>
    )
  ) : null;

  return (
    <section className={`${bgClasses} mw-section`}>
      <div className="mw-container">
        <div className={`grid grid-cols-1 ${graphic ? "lg:grid-cols-2 items-start" : "md:grid-cols-2 items-center"} gap-12 [&>*]:min-w-0 ${imagePosition === 'left' ? 'md:grid-flow-dense' : ''}`}>
          {/* Content */}
          <motion.div
            initial={{ opacity: 0, x: imagePosition === 'left' ? 30 : -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className={imagePosition === 'left' ? 'md:col-start-2' : ''}
          >
            {heading && (
              <h2 className={`font-bold mb-6 ${isDark ? 'text-white' : 'text-gray-900'} text-3xl lg:text-4xl`}>
                {heading}
              </h2>
            )}
            
            {content && (
              <div className={`prose prose-lg max-w-none mb-8 ${isDark ? 'prose-invert' : ''}`}>
                <SanityPortableText value={content} />
              </div>
            )}

            {ctaPlacement !== 'image' && cta}
          </motion.div>

          {/* Image */}
          <motion.div
            initial={{ opacity: 0, x: imagePosition === 'left' ? -30 : 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className={`${imagePosition === 'left' ? 'md:col-start-1 md:row-start-1' : ''} ${graphic ? 'lg:sticky lg:top-28' : ''}`}
          >
            {graphic}
            {!graphic && image && (
              <div className="relative aspect-video rounded-2xl overflow-hidden shadow-xl bg-white">
                <Image
                  src={image}
                  alt={heading || t('ui.shared.alt.sectionImage')}
                  fill
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-contain"
                />
              </div>
            )}
            {ctaPlacement === 'image' && cta && <div className="mt-8 flex justify-center">{cta}</div>}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
