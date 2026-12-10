import React from 'react';
import Image from 'next/image';
import Link from 'next/link';

// Closing band pointing to the companion page /mw-science/url2irl ("Bridging the Gap
// Between the Feed and the Street"): how social and OOH split the job, challenger-brand
// lift, OOH formats and case studies.
export const BridgingLinkSection: React.FC = () => (
  <section className="py-12 sm:py-16 bg-white">
    <div className="max-w-[1300px] mx-auto px-4 sm:px-8 lg:px-12">
      <Link
        href="/mw-science/url2irl"
        className="group grid md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] overflow-hidden rounded-3xl bg-[#0f1d4a] text-white shadow-lg hover:shadow-xl transition-shadow"
      >
        <div className="relative min-h-[200px] md:min-h-[260px]">
          <Image
            src="/assets/images/mw-science/url2irl/hero.jpg"
            alt="From URL to IRL: a person walks out of a phone screen onto a real-world road in Kuala Lumpur"
            fill
            sizes="(min-width: 768px) 40vw, 100vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </div>
        <div className="p-6 sm:p-10 flex flex-col justify-center gap-3">
          <span className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.14em] text-[#22d3ee]">Keep exploring · URL → IRL</span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
            Bridging the Gap Between the Feed and the Street
          </h2>
          <p className="text-sm sm:text-base text-blue-100/85 leading-relaxed">
            Why social media opens the door and OOH closes the sale: channel roles, challenger-brand lift, the strengths of each OOH format and real-world case studies.
          </p>
          <span className="inline-flex items-center gap-2 mt-1 text-sm sm:text-base font-semibold text-white">
            Explore the findings
            <svg className="w-4 h-4 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          </span>
        </div>
      </Link>
    </div>
  </section>
);
