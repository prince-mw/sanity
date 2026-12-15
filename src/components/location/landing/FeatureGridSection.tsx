"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useLocale } from "@/i18n/LocaleContext";
import { getBackgroundClasses, getTextColorClasses, getSubtextColorClasses, type BackgroundColor } from "./utils";
import { useZohoPopup, isZohoFormUrl } from "../../ZohoPopupProvider";

interface Feature {
  _key: string;
  title?: string;
  description?: string;
  icon?: string;
  link?: string;
}

interface FeatureGridSectionProps {
  heading?: string;
  subheading?: string;
  columns?: 2 | 3 | 4;
  features?: Feature[];
  backgroundColor?: BackgroundColor;
}

export function FeatureGridSection({
  heading,
  subheading,
  columns = 3,
  features,
  backgroundColor = 'white',
}: FeatureGridSectionProps) {
  const { t } = useLocale();
  const bgClasses = getBackgroundClasses(backgroundColor);
  const textColor = getTextColorClasses(backgroundColor);
  const subtextColor = getSubtextColorClasses(backgroundColor);
  const { openZohoPopup } = useZohoPopup();

  const gridCols = {
    2: 'md:grid-cols-2',
    3: 'sm:grid-cols-2 lg:grid-cols-3',
    4: 'md:grid-cols-2 lg:grid-cols-4',
  };

  const gridImageSizes = {
    2: '(min-width: 768px) 50vw, 100vw',
    3: '(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw',
    4: '(min-width: 1024px) 25vw, (min-width: 768px) 50vw, 100vw',
  };

  return (
    <section className={`${bgClasses} mw-section`}>
      <div className="mw-container">
        {/* Header */}
        {(heading || subheading) && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center max-w-3xl mx-auto mb-12"
          >
            {heading && (
              <h2 className={`font-bold mb-4 ${textColor} text-3xl lg:text-4xl`}>
                {heading}
              </h2>
            )}
            {subheading && (
              <p className={`text-lg ${subtextColor}`}>
                {subheading}
              </p>
            )}
          </motion.div>
        )}

        {/* Features Grid */}
        {features && features.length > 0 && (
          <div className={`grid ${gridCols[columns]} gap-8`}>
            {features.map((feature, index) => {
              const renderTitle = (titleClass: string) => (
                <h3 className={`text-xl font-semibold mb-2 ${titleClass}`}>
                  {feature.link ? (
                    isZohoFormUrl(feature.link) ? (
                      <button onClick={() => openZohoPopup(feature.link!, feature.title)} className="hover:underline text-left">
                        {feature.title}
                      </button>
                    ) : (
                      <Link href={feature.link} className="hover:underline">
                        {feature.title}
                      </Link>
                    )
                  ) : (
                    feature.title
                  )}
                </h3>
              );

              return (
                <motion.div
                  key={feature._key}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                  className="rounded-2xl overflow-hidden"
                >
                  {feature.icon ? (
                    // Card grows with its text: a fixed height made long text spill off the top on tablets.
                    <div className="group relative flex min-h-72 sm:min-h-80 flex-col justify-end">
                      <Image
                        src={feature.icon}
                        alt={feature.title || t('ui.shared.alt.featureImage')}
                        fill
                        sizes={gridImageSizes[columns]}
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
                      <div className="relative flex flex-col justify-end p-6 pt-24">
                        {feature.title && renderTitle('text-white')}
                        {feature.description && (
                          <p className="text-white/90">{feature.description}</p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div
                      className={`min-h-72 sm:min-h-80 flex flex-col justify-center p-6 ${backgroundColor === 'white' ? 'bg-gray-50 hover:bg-gray-100' : backgroundColor === 'gray' ? 'bg-white hover:shadow-lg' : 'bg-white/10 hover:bg-white/20'} transition-all`}
                    >
                      {feature.title && renderTitle(textColor)}
                      {feature.description && (
                        <p className={subtextColor}>{feature.description}</p>
                      )}
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
