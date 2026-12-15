// Constants shared by the Sales follow-up data (followup.ts, crmEmails.ts; server-only) and its client component

export type FollowupGroup = 'No status update' | 'Contacted' | 'Qualified' | 'Became a deal' | 'Closed (junk / not qualified / lost)'
export const GROUP_ORDER: FollowupGroup[] = ['No status update', 'Contacted', 'Qualified', 'Became a deal', 'Closed (junk / not qualified / lost)']

export type AttentionReason = 'No status update after 7 days' | 'Qualified or contacted, no deal after 30 days' | 'Owner not updated in CRM'
export const REASON_ORDER: AttentionReason[] = ['No status update after 7 days', 'Qualified or contacted, no deal after 30 days', 'Owner not updated in CRM']

/** First-reply result of an enquiry against the 23-hour rule (working hours, weekends skipped) */
export type SlaStatus = 'Replied within 23h' | 'Replied late' | 'No reply after 23h' | 'Waiting, under 23h' | 'Not checked yet' | 'Junk (not counted)'
export const SLA_ORDER: SlaStatus[] = ['Replied within 23h', 'Replied late', 'No reply after 23h', 'Waiting, under 23h', 'Junk (not counted)', 'Not checked yet']

export type EmailAttention = 'No reply after 23 hours' | 'Customer waiting for our reply'
