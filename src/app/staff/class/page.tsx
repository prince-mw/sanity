import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { readStaff } from '@/lib/staff/auth'
import { readClass, space, viewFor } from '@/lib/class/store'
import { ClassPoints } from '@/components/class/ClassPoints'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'AI class points | Moving Walls team', robots: { index: false, follow: false } }

export default async function ClassPage() {
  const staff = await readStaff()
  if (!staff) redirect('/staff/login?back=/staff/class')
  const sp = await space()
  const first = await readClass(sp).then(d => viewFor(d, staff, sp)).catch(e => { console.error('[class] read failed', e); return null })
  return <ClassPoints first={first} />
}
