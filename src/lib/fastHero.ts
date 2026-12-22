// Country slugs whose location pages (country page + its city pages) use the faster hero — see
// LocationDetailClient's fastHero prop. Rolled out market by market after checking PageSpeed (Dec 2026).
const LATAM = ['americas', 'latam', 'argentina', 'brazil', 'chile', 'colombia', 'mexico', 'peru']

export const FAST_HERO_COUNTRIES = new Set<string>([
  'india',
  // Americas region + LATAM country pages, in English, Spanish and Portuguese (2026-12-18)
  ...LATAM.flatMap((slug) => [slug, `${slug}-es`, `${slug}-pt`]),
  // United States country page + its 8 city pages (2026-12-18)
  'united-states',
])
