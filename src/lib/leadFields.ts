// The website lead form's choices, matching the country Zoho forms (MalaysiaContact etc.) and the
// Zoho CRM picklists they fill (Mehul, 17 Dec 2026). Values are spelled as the CRM spells them.

/** "I am a.." → CRM Leads.Business_Type1 ("Business Type") */
export const BUSINESS_TYPES = ['Brand', 'Agency', 'Media Owner', 'Others'] as const

/** "I am interested in.." → CRM Leads.Interested_In */
export const INTERESTS = [
  'Advertising on OOH / DOOH',
  'Selling / Connecting Media Networks',
  'OOH Software Demo',
  'Partnerships & Integrations',
  'Other',
] as const

/** What the Zoho forms set without showing it. */
export const HIDDEN_LEAD_FIELDS = {
  Lead_Status: 'Pre-Qualified',
  Lead_Source: 'Website / Webform',
  Legal_Basis_for_Processing_Data: 'Consent Provided',
} as const

/** Phone country codes: the markets first, then the rest alphabetically. */
export const DIAL_CODES: ReadonlyArray<readonly [country: string, code: string]> = [
  ['Malaysia', '+60'], ['Singapore', '+65'], ['Indonesia', '+62'], ['Thailand', '+66'], ['Philippines', '+63'], ['Vietnam', '+84'],
  ['Australia', '+61'], ['Bahrain', '+973'], ['Bangladesh', '+880'], ['Brazil', '+55'], ['Brunei', '+673'], ['Cambodia', '+855'],
  ['Canada', '+1'], ['China', '+86'], ['Egypt', '+20'], ['France', '+33'], ['Germany', '+49'], ['Ghana', '+233'], ['Hong Kong', '+852'],
  ['India', '+91'], ['Italy', '+39'], ['Japan', '+81'], ['Jordan', '+962'], ['Kenya', '+254'], ['Kuwait', '+965'], ['Laos', '+856'],
  ['Mexico', '+52'], ['Morocco', '+212'], ['Myanmar', '+95'], ['Netherlands', '+31'], ['New Zealand', '+64'], ['Nigeria', '+234'],
  ['Oman', '+968'], ['Pakistan', '+92'], ['Qatar', '+974'], ['Saudi Arabia', '+966'], ['South Africa', '+27'], ['South Korea', '+82'],
  ['Spain', '+34'], ['Sri Lanka', '+94'], ['Taiwan', '+886'], ['Turkey', '+90'], ['United Arab Emirates', '+971'],
  ['United Kingdom', '+44'], ['United States', '+1'],
]

/** The phone code for a country, or the fallback when the list has none. */
export function dialCodeFor(country: string, fallback = '+60'): string {
  return DIAL_CODES.find(([c]) => c === country)?.[1] ?? fallback
}
