import { NextRequest, NextResponse } from 'next/server'
import { readStaff } from '@/lib/staff/auth'
import { staffCountries } from '@/lib/inventory/staffInventory'
import { filterPhotos, missingPhotos } from '@/lib/inventory/missingPhotos'

// The list on /staff/inventory/photos as a CSV, with the same filters. Staff only.
// Never carries media owners or prices.
export const runtime = 'nodejs'

// A cell starting with = + - @ would run as a formula when opened in Excel.
const cell = (v: unknown) => { let s = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }

export async function GET(req: NextRequest) {
  if (!(await readStaff())) return new NextResponse('Staff only', { status: 401 })
  const q = req.nextUrl.searchParams, get = (k: string) => q.get(k) ?? undefined
  const country = get('country') ?? ''
  if (!(await staffCountries()).some(c => c.slug === country)) return new NextResponse('Unknown country', { status: 400 })
  const { rows } = await missingPhotos(country)
  const list = filterPhotos(rows, { need: get('need'), state: get('state'), format: get('format'), setting: get('setting'), q: get('q') })
  const table = [['Reference', 'Site ID', 'Site name', 'State', 'District', 'Address', 'Address source', 'Format', 'Indoor or outdoor', 'Venue', 'Map', 'What it needs'],
    ...list.map(r => [r.ref, r.id, r.apiName ?? r.name, r.state, r.district, r.address, r.address ? (r.addressFromMap ? 'Map point (© OpenStreetMap contributors)' : 'Inventory record') : '', r.format, r.setting, r.venue, r.mapUrl, r.alsoNeeds ? `Photo, and location: ${r.alsoNeeds}` : 'Photo'])]
  return new NextResponse('\ufeff' + table.map(t => t.map(cell).join(',')).join('\r\n'), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="${country}-missing-photos-${new Date().toISOString().slice(0, 10)}.csv"`, 'cache-control': 'no-store' } })
}
