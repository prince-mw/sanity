// Maps a location page's slug to its sibling-language URLs (for hreflang alternates
// and the top-nav language dropdown's redirect behavior). Every slug in a group should
// list the same set of languages, since either slug can be the "current" page.
export const LOCATION_LANGUAGE_GROUPS: Record<string, Record<string, string>> = {
  americas: {
    en: 'https://www.movingwalls.com/locations/americas',
    es: 'https://www.movingwalls.com/locations/americas-es',
    'pt-BR': 'https://www.movingwalls.com/locations/americas-pt',
  },
  'americas-es': {
    en: 'https://www.movingwalls.com/locations/americas',
    es: 'https://www.movingwalls.com/locations/americas-es',
    'pt-BR': 'https://www.movingwalls.com/locations/americas-pt',
  },
  'americas-pt': {
    en: 'https://www.movingwalls.com/locations/americas',
    es: 'https://www.movingwalls.com/locations/americas-es',
    'pt-BR': 'https://www.movingwalls.com/locations/americas-pt',
  },
  china: {
    en: 'https://www.movingwalls.com/locations/china',
    'zh-CN': 'https://www.movingwalls.com/locations/china-zh',
  },
  'china-zh': {
    en: 'https://www.movingwalls.com/locations/china',
    'zh-CN': 'https://www.movingwalls.com/locations/china-zh',
  },
  ...cityPairs('china', 'china-zh', 'zh-CN', [
    'beijing', 'shanghai', 'guangzhou', 'shenzhen', 'chengdu',
    'changsha', 'chongqing', 'hangzhou', 'nanjing', 'qingdao', 'suzhou', 'tianjin', 'wuhan', 'xiamen', 'xian',
  ]),
  japan: {
    en: 'https://www.movingwalls.com/locations/japan',
    ja: 'https://www.movingwalls.com/locations/japan-ja',
  },
  'japan-ja': {
    en: 'https://www.movingwalls.com/locations/japan',
    ja: 'https://www.movingwalls.com/locations/japan-ja',
  },
  ...cityPairs('japan', 'japan-ja', 'ja', ['tokyo', 'osaka', 'nagoya', 'fukuoka']),
  // Local-language Google Ads landing pages (SEA, Dec 2026). Only Bahasa Indonesia is also a site UI
  // language (switcher); ms/th/vi pages are reached from ads and paired for hreflang only.
  ...countryPair('indonesia', 'indonesia-id', 'id'),
  ...cityPairs('indonesia', 'indonesia-id', 'id', ['jakarta']),
  ...countryPair('malaysia', 'malaysia-ms', 'ms'),
  ...countryPair('thailand', 'thailand-th', 'th'),
  ...cityPairs('thailand', 'thailand-th', 'th', ['bangkok']),
  ...countryPair('vietnam', 'vietnam-vi', 'vi'),
  // LATAM country pages (Dec 2026): English + Spanish + Portuguese, like the Americas region page.
  ...['mexico', 'brazil', 'peru', 'chile', 'argentina', 'colombia', 'latam'].reduce((acc, c) => ({ ...acc, ...latamTrio(c) }), {}),
}

export const LATAM_COUNTRIES = ['mexico', 'brazil', 'peru', 'chile', 'argentina', 'colombia']

// LATAM country pages' hero button goes up to the LATAM page in the same language instead of "All Locations" (2026-12-21).
const LATAM_HUB_LABEL: Record<string, string> = { en: 'All LATAM Markets', es: 'Todos los mercados LATAM', pt: 'Todos os mercados LATAM' }
export function latamHubBack(slug: string): { backHref?: string; backLabel?: string } {
  const m = slug.match(/^([a-z]+)(?:-(es|pt))?$/)
  if (!m || !LATAM_COUNTRIES.includes(m[1])) return {}
  const lang = m[2] || 'en'
  return { backHref: `/locations/latam${m[2] ? `-${m[2]}` : ''}`, backLabel: LATAM_HUB_LABEL[lang] }
}

function latamTrio(country: string) {
  const group = {
    en: `https://www.movingwalls.com/locations/${country}`,
    es: `https://www.movingwalls.com/locations/${country}-es`,
    'pt-BR': `https://www.movingwalls.com/locations/${country}-pt`,
  }
  return { [country]: group, [`${country}-es`]: group, [`${country}-pt`]: group }
}

function countryPair(country: string, translatedCountry: string, lang: string) {
  const group = {
    en: `https://www.movingwalls.com/locations/${country}`,
    [lang]: `https://www.movingwalls.com/locations/${translatedCountry}`,
  }
  return { [country]: group, [translatedCountry]: group }
}

// City pages with a translated sibling under the translated country page, keyed "country/city":
// /locations/china/beijing <-> /locations/china-zh/beijing.
function cityPairs(country: string, translatedCountry: string, lang: string, cities: string[]) {
  const groups: Record<string, Record<string, string>> = {}
  for (const city of cities) {
    const group = {
      en: `https://www.movingwalls.com/locations/${country}/${city}`,
      [lang]: `https://www.movingwalls.com/locations/${translatedCountry}/${city}`,
    }
    groups[`${country}/${city}`] = group
    groups[`${translatedCountry}/${city}`] = group
  }
  return groups
}

// The site's UI locale codes (see src/i18n/config.ts) don't always match the hreflang-style
// keys used above (e.g. the UI locale is "zh", but the hreflang/group key is "zh-CN"). This
// maps a UI locale to its group key; locales with no entry here never have a translated
// location-page sibling, so the dropdown just behaves as a plain UI-string swap for them.
const UI_LOCALE_TO_GROUP_KEY: Record<string, string> = {
  en: 'en',
  es: 'es',
  pt: 'pt-BR',
  zh: 'zh-CN',
  ja: 'ja',
  id: 'id',
}

export function getLocationGroupKeyForLocale(locale: string): string | undefined {
  return UI_LOCALE_TO_GROUP_KEY[locale]
}

// Which group key each slug in a pair actually represents — lets the /locations grid
// pick the one sibling that matches the current nav locale instead of showing both.
const LOCATION_OWN_GROUP_KEY: Record<string, string> = {
  americas: 'en',
  'americas-es': 'es',
  'americas-pt': 'pt-BR',
  china: 'en',
  'china-zh': 'zh-CN',
  japan: 'en',
  'japan-ja': 'ja',
  indonesia: 'en',
  'indonesia-id': 'id',
  malaysia: 'en',
  'malaysia-ms': 'ms',
  thailand: 'en',
  'thailand-th': 'th',
  vietnam: 'en',
  'vietnam-vi': 'vi',
  ...Object.fromEntries([...LATAM_COUNTRIES, 'latam'].flatMap((c) => [[c, 'en'], [`${c}-es`, 'es'], [`${c}-pt`, 'pt-BR']])),
}

// Should this location card show in the /locations grid for the given nav locale?
// Ordinary, unpaired locations (the vast majority) always show. For a slug that's part
// of a language pair, only its matching sibling shows — falling back to the English
// sibling when the current locale has no counterpart in this particular group (e.g.
// a Japanese visitor sees americas, never americas-es).
export function shouldShowLocationForLocale(slug: string, locale: string): boolean {
  const ownKey = LOCATION_OWN_GROUP_KEY[slug]
  if (!ownKey) return true

  const group = LOCATION_LANGUAGE_GROUPS[slug]
  const requestedKey = getLocationGroupKeyForLocale(locale)
  const targetKey = requestedKey && group[requestedKey] ? requestedKey : 'en'

  return ownKey === targetKey
}

// Group key for a location page path: "china" for /locations/china, "china/beijing" for a
// city page. Excludes the bare "/locations" listing page.
export function getLocationSlugFromPathname(pathname: string): string | undefined {
  const m = pathname.match(/^\/locations\/([^/]+)(?:\/([^/]+))?\/?$/)
  if (!m) return undefined
  return m[2] ? `${m[1]}/${m[2]}` : m[1]
}

// Translated location pages (slug ending in "-zh", "-ja", "-id", "-ms", "-th", "-vi") show the page template's
// fixed labels in that language. Also used by city pages, whose own slug ("tokyo") doesn't carry the language.
export type LocationPageLang = 'en' | 'zh' | 'ja' | 'id' | 'ms' | 'th' | 'vi'
export function getLocationPageLang(countrySlug: string): LocationPageLang {
  const m = countrySlug.match(/-(zh|ja|id|ms|th|vi)$/)
  return (m?.[1] as LocationPageLang) ?? 'en'
}

