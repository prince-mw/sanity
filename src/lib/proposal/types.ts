// Shared types for the instant proposal. Importable from client code: no
// server-only modules here.
import type { PublicSite } from '@/lib/inventory/types'

import type { SixPoints } from '../mockup/panels'
import type { Stroke } from '../mockup/placing'

export type Objective = 'launch' | 'awareness' | 'footfall' | 'event'
export type ProposalStatus = 'draft' | 'sent' | 'approved' | 'changes-requested'
export type VersionSource = 'claude' | 'rules' | 'manual' | 'shortlist' | 'client'

export type Brief = {
  countrySlug: string
  cities: string[]                    // city slugs, one or more; the first is the lead city
  countryWide: boolean                // asked for the whole country: every available city is planned, the rest requested
  citySlug: string; cityName: string  // the lead city (kept for titles and older documents)
  startDate: string | null            // YYYY-MM-DD
  durationWeeks: number | null
  objective: Objective | null
  audience: string                    // in the client's words
  industry: string
  budgetBand: string | null           // sizes the list only; never rendered
  formats: string[]
  targetSites: number
}

export type VersionSite = { siteId: string; siteName: string; reason: string; order: number; citySlug?: string }

export type ProposalVersion = { n: number; createdAt: string; source: VersionSource; summary: string; sites: VersionSite[]; addons?: string[] }

/**
 * The client's creative for the mock-ups (Rif, 11 Nov 2026): either our layout
 * from a logo/brand name + tagline, or their finished file (image or video) as
 * is. Set by sales in the editor or by the client after approval. Asset URLs
 * point at the Sanity CDN (data URLs only in the local file store).
 */
export type Creative = {
  mode: 'make' | 'own'
  brand: string; tagline: string; accent: string; template: 'band' | 'split' | 'poster'
  logoUrl: string | null
  /** Background photo for our layout: a Pexels stock photo (with its credit) or one they uploaded. */
  photoUrl?: string | null
  photoCredit?: { name: string; url: string } | null
  own: { url: string; kind: 'image' | 'video'; width: number; height: number; name: string } | null
  fit: 'letterbox' | 'fill'
  by: 'staff' | 'client'; byName: string; at: string
  /** Per-screen changes after approval (Rif, 12 Nov 2026): the fit on that photo and/or a file just for that screen. */
  screens?: ScreenOverride[]
}

/**
 * One screen's own settings. `faceJson` holds the corners (and curved edges or
 * the 6-point seam) as JSON text, because Sanity documents cannot hold arrays
 * of arrays; read it with screenFor() in lib/mockup/screens.ts.
 */
export type ScreenOverride = {
  _key?: string; siteId: string
  faceJson?: string | null
  own?: Creative['own']
  fit?: 'letterbox' | 'fill' | null
  by: 'staff' | 'client'; byName: string; at: string
}

/** The billboard face on a site's first photo, for the mock-up (from siteContent, or a screen's own fit). */
export type SiteFace = { corners: [number, number][]; edges: [number, number][] | null; kind: 'led' | 'print' | null; seam?: [number, number][] | null; front?: Stroke[] | null } & SixPoints

/** Someone other than the creator who acted on the proposal (approved, added, requested): the second lead. */
export type Participant = { name: string; email: string; at: string; action: string }

export type ProposalDoc = {
  _id: string
  shareId: string
  editTokenHash: string
  status: ProposalStatus
  titleLine: string
  creator: { name: string; email: string; company: string; country: string }
  leadId: string | null
  crmError?: string | null
  dealId?: string | null; dealError?: string | null   // the CRM deal it became (staff/deals.ts)
  brief: Brief
  currentVersion: number
  versions: ProposalVersion[]
  changeRequests: { at: string; message: string }[]
  cityRequests: { at: string; citySlug: string; by?: string }[]   // cities asked for that have no inventory yet
  participants: Participant[]
  shown: { options: string[]; postApproval: string[] }             // what the client sees: at most 2 before approval, at most 2 after (ids of suggestions, add-ons, 'smaller' | 'larger', city slugs)
  derivedFrom: string | null                                       // the shareId this proposal was started from
  creative: Creative | null                                        // the client's creative for the mock-ups
  owner: { name: string; email: string; market: string | null; fallback: boolean } | null   // the market lead for the country (staff/people.ts), stamped at creation
  approvedAt: string | null
  teamStatus?: 'new' | 'replied' | 'deal' | 'not-lead'   // the team's own follow-up (staff dashboard), not the client's status
  statusBy?: string
  statusAt?: string
  remindedAt?: string
  sample?: boolean          // made-up test data: shown on staging and locally, never on movingwalls.com
  createdAt: string
  updatedAt: string
}

export type ProposalTotals = { sites: number; withFigures: number; reach: number | null; impressions: number | null; investment: { currency: string; low: number; high: number; priced: number } | null }

/** One audience type the plan reaches (commuters, shoppers…), with each site's own persona note for it. */
/** `typical`: no planner notes for this site, so the typical audience for its kind of site (never measured data). */
export type AudienceMember = { siteId: string; siteName: string; name: string; who: string; when: string; why: string; typical?: boolean }
export type AudienceGroup = { key: string; label: string; icon: string; members: AudienceMember[] }

export type TierId = 'essentials' | 'recommended' | 'full'
/** A size of the plan the client can switch to; `current` is the one the proposal holds now. */
export type Tier = { id: TierId; label: string; blurb: string; siteIds: string[]; current: boolean; totals: ProposalTotals }
/** One way to make the plan stronger; `siteIds` are added (with `reasons`) or `weeks` changes the run. */
export type Suggestion = { id: string; kind: 'moment' | 'audience' | 'frequency' | 'digital'; title: string; body: string; siteIds: string[]; reasons: Record<string, string>; weeks?: number; delta?: { sites: number; reach: number | null; investment: { currency: string; low: number; high: number } | null } }

/** One city in the plan: its sites' count and figures, and whether inventory exists for it. */
export type CityGroup = { slug: string; name: string; available: boolean; requested: boolean; sites: number; reach: number | null; impressions: number | null }

/** The document plus its sites resolved from the inventory, in the current version's order. */
export type ProposalView = {
  doc: ProposalDoc
  version: ProposalVersion
  sites: (PublicSite & { reason: string })[]
  missing: VersionSite[]              // sites in the version the inventory no longer has
  totals: ProposalTotals
  audience: AudienceGroup[]
  cities: CityGroup[]                 // every city of the market: in the plan, requested, or offered
  tiers: Tier[]
  suggestions: Suggestion[]
  pool: (PublicSite & { reason: string })[]   // every site a tier or suggestion can add, resolved, for the page to render
  faces: Record<string, SiteFace>             // billboard faces per site id, for the mock-ups (only sites whose photo was marked)
}
