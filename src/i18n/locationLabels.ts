import { LOCATION_LABELS_EXTRA } from './locationLabelsExtra'
import { messagesMap, getMessage } from './messages'
import type { LocationPageLang } from '@/lib/locationLanguageGroups'

// Template label lookup for a translated location page: site translation files where the language is a site
// language (ja, id), plus the extra labels for the ads-only languages (ms, th, vi) and the -id quote button.
export function locationLabel(lang: LocationPageLang, key: string, fallback: (key: string) => unknown): string {
  const extra = (LOCATION_LABELS_EXTRA as Record<string, Record<string, string>>)[lang]?.[key]
  if (extra) return extra
  if (lang === 'ja' || lang === 'id') return getMessage(messagesMap[lang], key) as string
  return fallback(key) as string
}
