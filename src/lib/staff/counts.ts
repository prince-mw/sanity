import 'server-only'
import { listSubmissions, ownerOf } from './leadsStore'
import { listAllProposals } from '@/lib/proposal/store'
import type { StaffTab } from '@/components/staff/StaffHeader'

/** How many items on each tab are still "New" (the badge on the tab), for one market lead or everyone. */
export async function newCounts(ownerEmail: string | null, subs?: { purpose: string; teamStatus?: string; ownerEmail: string }[]): Promise<Partial<Record<StaffTab, number>>> {
  const list = subs ?? (await listSubmissions(['mockup', 'enquiry']).catch(() => [])).map(s => ({ purpose: s.purpose, teamStatus: s.teamStatus, ownerEmail: ownerOf(s).email }))
  const props = await listAllProposals().catch(() => [])
  const mine = (e: string) => !ownerEmail || e === ownerEmail
  return {
    proposals: props.filter(p => (p.teamStatus ?? 'new') === 'new' && mine(p.owner?.email ?? '')).length,
    mockups: list.filter(s => s.purpose === 'mockup' && s.teamStatus === 'new' && mine(s.ownerEmail)).length,
    enquiries: list.filter(s => s.purpose === 'enquiry' && s.teamStatus === 'new' && mine(s.ownerEmail)).length,
  }
}
