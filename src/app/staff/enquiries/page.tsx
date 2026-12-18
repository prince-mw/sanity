import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { readStaff } from '@/lib/staff/auth'
import { listSubmissions, ownerOf, showSamples } from '@/lib/staff/leadsStore'
import { marketLeads } from '@/lib/staff/people'
import { newCounts } from '@/lib/staff/counts'
import { LeadsBoard } from '@/components/staff/LeadsBoard'
import { listAllProposals } from '@/lib/proposal/store'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Enquiries | Moving Walls team', robots: { index: false, follow: false } }

export default async function StaffEnquiriesPage({ searchParams }: { searchParams: Promise<{ owner?: string; status?: string; country?: string; item?: string }> }) {
  const staff = await readStaff()
  if (!staff) redirect('/staff/login?back=/staff/enquiries')
  const sp = await searchParams
  const subs = await listSubmissions(['mockup', 'enquiry'])
  const me = marketLeads().find(p => p.email === staff.email) ?? null
  const counts = await newCounts(me?.email ?? null, subs.map(s => ({ purpose: s.purpose, teamStatus: s.teamStatus, ownerEmail: ownerOf(s).email })))
  return <LeadsBoard tab="enquiries" staff={staff} me={me} all={subs.filter(s => s.purpose === 'enquiry')} sp={sp} counts={counts} samples={await showSamples() ? subs.filter(s => s.sample).length + (await listAllProposals(true)).filter(p => p.sample).length : null} />
}
