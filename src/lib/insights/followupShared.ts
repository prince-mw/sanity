// Constants shared by the Sales follow-up data (followup.ts, server-only) and its client component

export type FollowupGroup = 'No status update' | 'Contacted' | 'Qualified' | 'Became a deal' | 'Closed (junk / not qualified / lost)'
export const GROUP_ORDER: FollowupGroup[] = ['No status update', 'Contacted', 'Qualified', 'Became a deal', 'Closed (junk / not qualified / lost)']

export type AttentionReason = 'No status update after 7 days' | 'Qualified or contacted, no deal after 30 days' | 'Owner not updated in CRM'
export const REASON_ORDER: AttentionReason[] = ['No status update after 7 days', 'Qualified or contacted, no deal after 30 days', 'Owner not updated in CRM']
