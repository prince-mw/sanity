import type { NextConfig } from "next";

// Set by amplify.yml on the staging branch only.
const STAGING_SITE = process.env.INVENTORY_PREVIEW === '1';

const nextConfig: NextConfig = {
  // The inventory pull (.inventory, git-ignored) has to travel with the server: area, site and
  // hourly-refreshed pages read it at run time. It travels gzipped (.inventory-server, written by
  // scripts/inventory-pack.mjs), never raw: Amplify caps an SSR bundle at 220 MiB and the raw
  // country files passed it once Vietnam was added (16 Dec 2026). No files, no effect.
  outputFileTracingIncludes: {
    '/**': ['./.inventory-server/*.gz'],
  },
  outputFileTracingExcludes: {
    '/**': ['./.inventory/**'],
  },

  // Allow middleware to handle trailing slash redirects for CMS redirect rules
  skipTrailingSlashRedirect: true,

  // Pass server-side env vars to SSR/API runtime (required for AWS Amplify)
  env: {
    SANITY_WEBHOOK_SECRET: process.env.SANITY_WEBHOOK_SECRET,
    SANITY_API_TOKEN: process.env.SANITY_API_TOKEN,
    SANITY_API_READ_TOKEN: process.env.SANITY_API_READ_TOKEN,
    SANITY_PREVIEW_SECRET: process.env.SANITY_PREVIEW_SECRET,
    ZOHO_CRM_CLIENT_ID: process.env.ZOHO_CRM_CLIENT_ID,
    ZOHO_CRM_CLIENT_SECRET: process.env.ZOHO_CRM_CLIENT_SECRET,
    ZOHO_CRM_REFRESH_TOKEN: process.env.ZOHO_CRM_REFRESH_TOKEN,
    ZOHO_ACCOUNTS_URL: process.env.ZOHO_ACCOUNTS_URL,
    ZOHO_API_URL: process.env.ZOHO_API_URL,
    ZOHO_LEAD_RULE_ID: process.env.ZOHO_LEAD_RULE_ID,
    MOCKUP_COOKIE_SECRET: process.env.MOCKUP_COOKIE_SECRET,
    MOCKUP_TESTER_KEY: process.env.MOCKUP_TESTER_KEY,
    STAFF_MAIL_FROM: process.env.STAFF_MAIL_FROM,
    STAFF_MAIL_REGION: process.env.STAFF_MAIL_REGION,
    PEXELS_API_KEY: process.env.PEXELS_API_KEY,
    ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
    INVENTORY_PREVIEW: process.env.INVENTORY_PREVIEW,
  },

  /* Performance Optimizations */
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'www.movingwalls.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'cdn.sanity.io',
        pathname: '/**',
      },
      // Inventory API site photos (Sandeep, 13 Nov 2026: stored as URLs in their
      // DB). test-cdn = staging; the production host is still to be confirmed.
      {
        protocol: 'https',
        hostname: 'test-cdn.movingwalls.com',
        pathname: '/inventory/**',
      },
      {
        protocol: 'https',
        hostname: 'cdn.movingwalls.com',
        pathname: '/inventory/**',
      },
      // Landmark photos on the country page's place cards (src/data/place-photos.ts).
      { protocol: 'https', hostname: 'upload.wikimedia.org', pathname: '/wikipedia/commons/**' },
      { protocol: 'https', hostname: 'thumb.wikimedia.org', pathname: '/wikipedia/commons/**' },
    ],
    // Image optimization settings
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    formats: ['image/avif', 'image/webp'],
  },
  
  // Compiler optimizations
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production' ? { exclude: ['error', 'warn'] } : false,
  },

  // SEO-Friendly Cache Headers
  async headers() {
    return [
      // The staging site is never indexed (robots.txt must keep allowing it, or Google never sees this).
      ...(STAGING_SITE ? [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }] : []),
      // Internal dashboard: never index (deliberately not listed in robots.txt)
      {
        source: '/internal-insights/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
          { key: 'Cache-Control', value: 'private, no-store' },
        ],
      },
      {
        // Gated reports (e.g. the URL2IRL Insights Report, delivered after the quiz on
        // /url-to-irl): reachable by link, but kept out of search results.
        source: '/reports/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
        ],
      },
      {
        source: '/internal-insights',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
          { key: 'Cache-Control', value: 'private, no-store' },
        ],
      },
      // Static assets - Long-term cache (1 year) with immutable
      {
        source: '/:path*.(ico|svg|png|jpg|jpeg|gif|webp|avif)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      // Videos - Long-term cache
      {
        source: '/:path*.(mp4|webm|ogg)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      // Fonts - Long-term cache
      {
        source: '/:path*.(woff|woff2|ttf|otf|eot)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      // JS/CSS bundles - Long-term cache (Next.js adds hash to filenames)
      {
        source: '/_next/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      // HTML pages — always revalidate; browser never serves stale HTML to users.
      // `no-cache` = browser sends conditional GET every time (efficient: 304 if unchanged).
      // Removes stale-while-revalidate=3600 which was serving 1-hour-old pages.
      {
        source: '/:path*',
        missing: [
          { type: 'header', key: 'accept', value: '(.*text/css.*|.*javascript.*|.*image/.*|.*font/.*|.*video/.*|.*audio/.*)' },
        ],
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, must-revalidate',
          },
        ],
      },
      // API routes - No cache
      {
        source: '/api/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-store, no-cache, must-revalidate',
          },
        ],
      },
      // Sitemap & robots.txt - short CDN cache. A 1-day max-age let CloudFront keep serving an old
      // sitemap for a day or more after a publish, even though the Sanity webhook refreshes it.
      {
        source: '/(sitemap.xml|robots.txt)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, s-maxage=600, must-revalidate',
          },
        ],
      },
      // Security headers for all routes
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'X-Frame-Options',
            value: 'SAMEORIGIN',
          },
          {
            key: 'Content-Security-Policy',
            value: "frame-ancestors 'self' https://movingwalls-cms.sanity.studio https://www.sanity.io http://localhost:3333",
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(self)',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
