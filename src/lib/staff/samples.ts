import 'server-only'
import type { Submission, TeamStatus } from './leadsStore'
import { ensureMarkets } from '@/lib/proposal/marketsData'
import { sitesFor } from '@/lib/inventory/source'
import { rulesPick } from '@/lib/proposal/pick'
import { createProposal, setTeamFields } from '@/lib/proposal/store'
import type { Brief, Objective, ProposalStatus } from '@/lib/proposal/types'

// Made-up website submissions for testing the staff dashboard (Rif, 18 Dec
// 2026: three per market, so every market lead's view can be tried). Every one
// is marked `sample: true`, uses an example.com address, and never shows on
// movingwalls.com itself. No real person or company.

const MARKETS: { country: string; dial: string; people: [string, string][]; site: string; page: string }[] = [
  { country: 'Malaysia', dial: '+60 12-555 01', people: [['Aisyah Rahman', 'Kopi Lane'], ['Daniel Tan', 'Bayu Telco'], ['Nurul Huda', 'Glow Skincare']], site: 'Pudu Sentral Wall Spectacular', page: '/locations/malaysia/kuala-lumpur' },
  { country: 'Indonesia', dial: '+62 812-555-0', people: [['Budi Santoso', 'Teh Senja'], ['Sari Wulandari', 'Pasar Online'], ['Andi Pratama', 'Motor Kita']], site: 'Jl. Sudirman LED', page: '/locations/indonesia/jakarta' },
  { country: 'Vietnam', dial: '+84 90 555 0', people: [['Minh Tran', 'Pho Corner'], ['Lan Nguyen', 'Saigon Mart'], ['Huy Le', 'Viet Bank Digital']], site: 'Da Nang Riverside LED', page: '/locations/vietnam/da-nang' },
  { country: 'Philippines', dial: '+63 917 555 0', people: [['Maria Santos', 'Isla Coffee'], ['Jose Reyes', 'Manila Motors'], ['Ana Cruz', 'PinoyPay']], site: 'EDSA Guadalupe Billboard', page: '/locations/philippines' },
  { country: 'India', dial: '+91 98 555 0', people: [['Priya Sharma', 'Chai Point Co'], ['Rahul Mehta', 'Desi Threads'], ['Ananya Iyer', 'Bengaluru Bikes']], site: 'Mumbai Western Express Highway', page: '/locations/india' },
  { country: 'United Arab Emirates', dial: '+971 50 555 0', people: [['Omar Haddad', 'Desert Dates'], ['Layla Nasser', 'Gulf Luxe'], ['Yusuf Karim', 'Marina Realty']], site: 'Sheikh Zayed Road Unipole', page: '/locations/uae' },
  { country: 'United Kingdom', dial: '+44 7700 900', people: [['Emma Clarke', 'Thames Tea'], ['Oliver Hughes', 'Northern Rail Tours'], ['Sophie Patel', 'Brightside Bank']], site: 'Piccadilly Digital Screen', page: '/locations/united-kingdom' },
  { country: 'South Africa', dial: '+27 82 555 0', people: [['Thabo Nkosi', 'Rooibos Co'], ['Lerato Dlamini', 'Cape Fashion'], ['Pieter van Wyk', 'Karoo Motors']], site: 'N1 Highway Billboard', page: '/locations/south-africa' },
  { country: 'United States', dial: '+1 212 555 0', people: [['Jessica Miller', 'Brooklyn Bagels'], ['Michael Chen', 'Bay Fintech'], ['Ashley Johnson', 'Sunbelt Gyms']], site: 'Times Square Spectacular', page: '/locations/united-states' },
  { country: 'Japan', dial: '+81 90 5550', people: [['Yuki Tanaka', 'Matcha House'], ['Kenji Sato', 'Tokyo Cycles'], ['Aiko Suzuki', 'Shibuya Beauty']], site: 'Shibuya Crossing Screen', page: '/locations/japan' },
  { country: 'Hong Kong', dial: '+852 5555 0', people: [['Wing Lee', 'Harbour Dim Sum'], ['Ka Ming Chan', 'Kowloon Tech'], ['Mei Ling Wong', 'Victoria Jewels']], site: 'Causeway Bay LED', page: '/locations/hong-kong' },
  { country: 'Australia', dial: '+61 412 555', people: [['Liam Walker', 'Bondi Brew'], ['Chloe Martin', 'Outback Outdoors'], ['Jack Thompson', 'Harbour Health']], site: 'Sydney George Street Screen', page: '/locations/australia' },
]

// what each of the three says, in turn: clear intent, intent in the local tongue or vague, and not a lead
const ENQUIRY = [
  (c: string) => `We are launching in ${c} in March and want 4 to 6 weeks of billboards and digital screens in the city centre. Please send rates and availability.`,
  (c: string) => ({ Malaysia: 'Boleh beri sebut harga papan iklan digital di KL untuk bulan Februari?', Indonesia: 'Boleh dibantu penawaran sewa billboard tahunan di Jakarta Selatan?', Vietnam: 'Báo giá màn hình LED ở Đà Nẵng cho tháng 2?', Japan: '2月に渋谷でデジタルサイネージを出したいです。料金を教えてください。', 'Hong Kong': '想了解銅鑼灣LED廣告的價錢。' } as Record<string, string>)[c] ?? `Can you tell me more about advertising options in ${c}? Just exploring for next year.`,
  () => 'Hi, are you hiring? I would like to send my CV for a design role.',
]
const HOURS = [3, 30, 120] // the first is fresh, the second around one working day, the third clearly overdue

export function sampleSubmissions(now = Date.now()): Omit<Submission, '_id'>[] {
  const out: Omit<Submission, '_id'>[] = []
  MARKETS.forEach((m, mi) => m.people.forEach(([name, company], i) => {
    const [firstName, ...rest] = name.split(' ')
    const email = `${firstName.toLowerCase()}.sample@example.com`
    const base = { name, firstName, lastName: rest.join(' '), company: `${company} (sample)`, email, phone: `${m.dial}${10 + i}`, country: m.country, sample: true, pageUrl: `https://stg.movingwalls.com${m.page}` }
    // enquiries: intent, maybe, not a lead
    out.push({ ...base, purpose: 'enquiry', submittedAt: new Date(now - (HOURS[i] + mi) * 3600_000).toISOString(),
      businessType: i === 1 ? 'Agency' : i === 2 ? 'Others' : 'Brand', interest: i === 2 ? 'Others' : 'Advertising on OOH / DOOH',
      message: ENQUIRY[i](m.country), teamStatus: i === 2 ? 'not-lead' : 'new', ...(i === 2 ? { statusBy: 'Sample', statusAt: new Date(now - 2 * 3600_000).toISOString() } : {}),
      utm: i === 0 ? { source: 'google', medium: 'cpc', campaign: `${m.country} Search (sample)` } : undefined })
    // mock-ups: new, replied, deal
    out.push({ ...base, purpose: 'mockup', submittedAt: new Date(now - (HOURS[(i + 1) % 3] + mi) * 3600_000).toISOString(),
      businessType: i === 1 ? 'Agency' : 'Brand', interest: 'Advertising on OOH / DOOH', siteName: `${m.site} (sample)`, siteId: `sample-${mi}-${i}`,
      teamStatus: (['new', 'replied', 'deal'] as TeamStatus[])[i], ...(i ? { statusBy: 'Sample', statusAt: new Date(now - 3600_000).toISOString() } : {}) })
  }))
  return out
}

// ---- sample proposals: three per inventory country, built from real sites by
// the rules picker (no AI call), owned like a real one by the country's lead.


const PROPOSAL_PEOPLE = [['Farah Lim', 'Sunrise Juice'], ['Arjun Das', 'Metro Gyms'], ['Chen Wei', 'Lotus Travel']]
const PROPOSAL_SETUPS: { objective: Objective; weeks: number; band: 'low' | 'mid' | 'high'; status: ProposalStatus; team: TeamStatus; hours: number; audience: string }[] = [
  { objective: 'launch', weeks: 4, band: 'mid', status: 'sent', team: 'new', hours: 4, audience: 'young professionals commuting to the city centre' },
  { objective: 'awareness', weeks: 8, band: 'high', status: 'changes-requested', team: 'new', hours: 50, audience: 'families shopping at weekends' },
  { objective: 'footfall', weeks: 2, band: 'low', status: 'approved', team: 'deal', hours: 120, audience: 'office workers near malls' },
]

/** Creates the sample proposals; returns how many. */
export async function addSampleProposals(now = Date.now()): Promise<number> {
  const markets = (await ensureMarkets()).filter(m => m.cities.some(c => c.available))
  let n = 0
  for (const [mi, m] of markets.entries()) {
    const cities = m.cities.filter(c => c.available)
    for (const [i, setup] of PROPOSAL_SETUPS.entries()) {
      const city = cities[i % cities.length]
      const brief: Brief = {
        countrySlug: m.countrySlug, cities: [city.slug], countryWide: false, citySlug: city.slug, cityName: city.name,
        startDate: null, durationWeeks: setup.weeks, objective: setup.objective, audience: setup.audience, industry: '', budgetBand: setup.band, formats: [], targetSites: 4 + i,
      }
      const candidates = await sitesFor(m.countrySlug, city.slug)
      if (!candidates.length) continue
      const pick = rulesPick(brief, candidates, [], brief.targetSites)
      const [name, company] = PROPOSAL_PEOPLE[i]
      const { doc } = await createProposal({ creator: { name: `${name}`, email: `${name.split(' ')[0].toLowerCase()}.${m.countrySlug}.sample@example.com`, company: `${company} (sample)`, country: m.countryName }, leadId: null, brief, version: pick })
      const at = new Date(now - (setup.hours + mi) * 3600_000).toISOString()
      await setTeamFields(doc._id, { sample: true, status: setup.status, teamStatus: setup.team, createdAt: at, ...(setup.team !== 'new' ? { statusBy: 'Sample', statusAt: at } : {}), ...(setup.status === 'approved' ? { approvedAt: at } : {}) })
      n++
    }
  }
  return n
}
