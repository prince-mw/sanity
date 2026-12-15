import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import { Suspense } from "react";
import { draftMode, headers } from "next/headers";
import HeaderWrapper from "@/components/HeaderWrapper";
import Footer from "@/components/Footer";
import GlobalCTA from "@/components/GlobalCTA";
import CookieConsent from "@/components/CookieConsent";
import ScrollToTop from "@/components/ScrollToTop";
import Analytics from "@/components/Analytics";
import ZohoLeadScript from "@/components/ZohoLeadScript";
import PreviewBanner from "@/components/PreviewBanner";
import PolyfillLoader from "@/components/PolyfillLoader";
import { LocaleProvider } from "@/i18n/LocaleContext";
import { type Locale } from "@/i18n/config";
import { getRequestLocale } from "@/i18n/serverLocale";
import { FormPopupProvider } from "@/components/FormPopupProvider";
import { ZohoPopupProvider } from "@/components/ZohoPopupProvider";
import { ShortlistProvider } from "@/lib/proposal/shortlist";
import FormViewTracker from "@/components/FormViewTracker";
import { getAllActiveZohoForms, getFooterContent, getAnalyticsConfig } from "@/sanity/lib/fetch";
import "./globals.css";

// Revalidate layout data (footer, forms, analytics) every hour
export const revalidate = 3600;

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
});

const siteUrl = "https://www.movingwalls.com";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Moving Walls - Connected Media Platform for OOH Advertising",
    template: "%s",
  },
  icons: {
    icon: [
      { url: "/favicon.png", type: "image/png", sizes: "144x144" },
    ],
    shortcut: "/favicon.ico",
    apple: [
      { url: "/apple-icon.png", type: "image/png", sizes: "180x180" },
    ],
  },
  description: "Moving Walls delivers innovative out-of-home advertising solutions with AI-powered media planning, programmatic buying, and real-time measurement to amplify your brand reach across 2.8B+ screens worldwide.",
  keywords: [
    "OOH advertising",
    "out-of-home advertising",
    "DOOH",
    "digital out-of-home",
    "programmatic OOH",
    "media planning",
    "billboard advertising",
    "outdoor advertising",
    "advertising platform",
    "Moving Walls",
  ],
  authors: [{ name: "Moving Walls" }],
  creator: "Moving Walls",
  publisher: "Moving Walls",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: siteUrl,
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    siteName: "Moving Walls",
    title: "Moving Walls - Connected Media Platform for OOH Advertising",
    description: "Transform your advertising with AI-powered OOH media planning, programmatic buying, and real-time measurement across 2.8B+ screens worldwide.",
    images: [
      {
        url: "/assets/images/og-image.svg",
        width: 1200,
        height: 630,
        alt: "Moving Walls - Connected Media Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Moving Walls - Connected Media Platform for OOH Advertising",
    description: "Transform your advertising with AI-powered OOH media planning, programmatic buying, and real-time measurement.",
    images: ["/assets/images/og-image.svg"],
    creator: "@movingwalls",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    google: 'QR2GNEiQbiAG-cWusvnAGSNJ7CZshOqsWDO5xpzpj64',
  },
};

// Organization structured data for SEO
const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Moving Walls",
  url: "https://www.movingwalls.com",
  logo: "https://www.movingwalls.com/assets/images/og-image.svg",
  description: "Moving Walls delivers innovative out-of-home advertising solutions with AI-powered media planning, programmatic buying, and real-time measurement.",
  foundingDate: "2014",
  sameAs: [
    "https://www.linkedin.com/company/moving-walls/",
    "https://x.com/movingwalls",
    "https://www.facebook.com/movingwalls/",
    "https://www.youtube.com/@MovingWallsMy",
    "https://www.instagram.com/mymovingwalls/"
  ],
  contactPoint: [
    {
      "@type": "ContactPoint",
      telephone: "+65-8755-6364",
      contactType: "customer service",
      areaServed: "Worldwide",
      availableLanguage: ["English"]
    }
  ],
  address: {
    "@type": "PostalAddress",
    streetAddress: "Far East Finance Building, #8-02, 14 Robinson Road",
    addressLocality: "Singapore",
    postalCode: "048545",
    addressCountry: "SG"
  }
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { isEnabled: isPreview } = await draftMode();
  const [allForms, footerContent, analyticsConfig] = await Promise.all([
    getAllActiveZohoForms(),
    getFooterContent(),
    getAnalyticsConfig(),
  ]);

  const initialLocale: Locale = await getRequestLocale();
  // /proposals/* is a one-page funnel: no site header, footer or global CTA (set by the middleware).
  const funnel = (await headers()).get('x-mw-funnel') === '1';
  // Pages written in a language that isn't a site language (e.g. /locations/thailand-th) still declare
  // their own language; the menu keeps the visitor's language. Set by middleware.
  const htmlLang = (await headers()).get('x-page-html-lang') || initialLocale;

  return (
    <html lang={htmlLang} className="scroll-smooth">
      <head>
        {/* Google Site Verification - CMS override if available */}
        {analyticsConfig?.googleSiteVerification && (
          <meta name="google-site-verification" content={analyticsConfig.googleSiteVerification} />
        )}
        <link rel="preload" href="/assets/videos/SequenceBG.mp4" as="video" type="video/mp4" />
        <link rel="preconnect" href="https://cdn.sanity.io" />
        <link rel="preconnect" href="https://u10im6di.api.sanity.io" />
        <link rel="dns-prefetch" href="https://cdn.sanity.io" />
        <link rel="dns-prefetch" href="https://u10im6di.api.sanity.io" />

        {/* Warm up connections for third-party tracking scripts (still lazy-loaded, just faster once they do load) */}
        {(analyticsConfig?.googleAnalytics?.enabled || analyticsConfig?.googleTagManager?.enabled) && (
          <link rel="preconnect" href="https://www.googletagmanager.com" />
        )}
        {analyticsConfig?.metaPixel?.enabled && (
          <link rel="preconnect" href="https://connect.facebook.net" />
        )}
        {analyticsConfig?.linkedinInsight?.enabled && (
          <link rel="preconnect" href="https://snap.licdn.com" />
        )}
      </head>
      {/* suppressHydrationWarning: browser extensions (e.g. Grammarly) inject data-gr-* attributes onto <body>
          before React hydrates, which would otherwise falsely report as a hydration mismatch */}
      <body className={`${poppins.variable} font-sans antialiased bg-white text-mw-gray-900`} suppressHydrationWarning data-funnel={funnel ? '1' : undefined}>
        {/* Cross-Browser Polyfills */}
        <PolyfillLoader />
        
        {/* Analytics & Tracking - Managed via Sanity CMS */}
        <Suspense fallback={null}>
          <Analytics config={analyticsConfig} />
        </Suspense>
        {/* GA4 form_open when an embedded Zoho form scrolls into view (popups track themselves) */}
        <FormViewTracker />

        {/* Zoho Lead Tracking Script - CMS-managed */}
        <ZohoLeadScript
          enabled={analyticsConfig?.zohoLeadTracking?.enabled !== false}
          script={analyticsConfig?.zohoLeadTracking?.script}
        />
        
        {/* Structured Data - Organization */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <LocaleProvider initialLocale={initialLocale}>
          <FormPopupProvider forms={allForms}>
            <ZohoPopupProvider>
             <ShortlistProvider>
              {/* HeaderWrapper is an async Server Component (fetches the mega menu from Sanity).
                  It gets its own Suspense boundary, isolated from {children}, so that a page
                  segment's notFound()/redirect() can still set the correct response status —
                  wrapping both under one Suspense would let the shell start streaming (and the
                  200 status commit) before the page's own render/notFound() resolves. */}
              {!funnel && (
                <Suspense fallback={null}>
                  <HeaderWrapper />
                </Suspense>
              )}
              <main className={isPreview ? 'pb-16' : ''}>
                {children}
              </main>
              {!funnel && <GlobalCTA />}
              {!funnel && <Footer content={footerContent} />}
             </ShortlistProvider>
            </ZohoPopupProvider>
          </FormPopupProvider>
          {!funnel && <ScrollToTop />}
          <CookieConsent />
          <PreviewBanner isPreview={isPreview} />
        </LocaleProvider>
      </body>
    </html>
  );
}
