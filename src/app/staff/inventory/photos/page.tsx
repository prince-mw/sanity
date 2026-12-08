import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Camera, Download, ExternalLink, ImageOff, MapPin, Search, X, type LucideIcon } from 'lucide-react'
import { readStaff } from '@/lib/staff/auth'
import { staffCountries } from '@/lib/inventory/staffInventory'
import { filterPhotos, missingPhotos, type PhotoFilters, type PhotoSite } from '@/lib/inventory/missingPhotos'
import { CopyMessage } from './CopyMessage'

// Sites kept off the website because they have no photo (Rif, 30 Nov 2026): a
// worklist for following up with onboarding. Find the sites, download exactly
// what is on screen, copy the message. A site leaves by itself once a pull finds
// its photo.
export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Sites without a photo | Moving Walls team', robots: { index: false, follow: false } }

const PAGE = 50
const BASE = '/staff/inventory/photos'
const n = (v: number) => v.toLocaleString('en-US')
const sites = (v: number) => `${n(v)} ${v === 1 ? 'site' : 'sites'}`
const fmt = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'unknown date')
const tally = (rows: PhotoSite[], key: (r: PhotoSite) => string) => [...rows.reduce((m, r) => m.set(key(r), (m.get(key(r)) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1])

const Need = ({ r }: { r: PhotoSite }) => r.alsoNeeds
  ? <><span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 ring-1 ring-amber-200"><MapPin className="h-3.5 w-3.5" aria-hidden="true" />Photo and location</span><span className="mt-1 block text-xs leading-relaxed text-gray-600">{r.alsoNeeds}</span></>
  : <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-mw-blue-50 px-2.5 py-1 text-xs font-semibold text-[#1d4ed8] ring-1 ring-blue-200"><Camera className="h-3.5 w-3.5" aria-hidden="true" />Photo only</span>

const Name = ({ r, country }: { r: PhotoSite; country: string }) => (
  <><Link href={`/staff/inventory/site?country=${country}&id=${r.id}`} className="flex min-h-11 items-center font-semibold text-gray-900 underline-offset-2 [overflow-wrap:anywhere] hover:text-[#2563eb] hover:underline">{r.name}</Link>
    {r.apiName && <span className="mt-0.5 block text-xs text-gray-600 [overflow-wrap:anywhere]">In the API: {r.apiName}</span>}
    <span className="mt-0.5 block text-xs text-gray-600">{r.ref}</span></>
)
const Where = ({ r }: { r: PhotoSite }) => (
  <><span className="text-gray-900">{[r.district, r.state].filter(Boolean).join(', ')}</span>
    <span className="mt-0.5 block text-xs leading-relaxed text-gray-600">{r.address ?? 'No address'}{r.addressFromMap && ' (from map point)'}</span></>
)
const MapLink = ({ r }: { r: PhotoSite }) => r.mapUrl
  ? <a href={r.mapUrl} target="_blank" rel="noopener noreferrer" aria-label={`Open ${r.name} on Google Maps (new tab)`} className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-[#2563eb] hover:underline">Map<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /></a>
  : <span className="inline-flex min-h-11 items-center text-xs text-gray-600">No reliable pin</span>

export default async function MissingPhotosPage({ searchParams }: { searchParams: Promise<PhotoFilters & { country?: string; page?: string }> }) {
  const staff = await readStaff()
  if (!staff) redirect(`/staff/login?back=${BASE}`)
  const raw = await searchParams
  // A repeated parameter arrives as a list: keep the first.
  const sp = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])) as typeof raw
  const countries = await staffCountries()
  const country = countries.find(c => c.slug === sp.country) ?? countries.find(c => c.slug === 'malaysia') ?? countries[0]
  if (!country) return <div className="mw-container mw-hero-top pb-20"><h1 className="text-3xl font-bold">Sites without a photo</h1><p className="mt-3 text-gray-600">No inventory has been pulled yet. The list appears after the first pull.</p></div>

  const { rows, real, pulledAt, staging } = await missingPhotos(country.slug)
  const f: PhotoFilters = { need: sp.need, state: sp.state, format: sp.format, setting: sp.setting, q: sp.q }
  const list = filterPhotos(rows, f)
  const photoOnly = rows.filter(r => !r.alsoNeeds).length
  const pages = Math.max(1, Math.ceil(list.length / PAGE)), page = Math.min(pages, Math.max(1, Math.floor(Number(sp.page)) || 1))
  const shown = list.slice((page - 1) * PAGE, page * PAGE)
  const query = (q: Record<string, string | undefined>) => { const u = new URLSearchParams(); for (const [k, v] of Object.entries({ country: country.slug, ...f, ...q })) if (v) u.set(k, v); return u.toString() }
  const href = (q: Record<string, string | undefined>, at = '#list') => `${BASE}?${query(q)}${at}`
  // Each choice counts what the other filters leave, so a number always matches what the click shows.
  const states = tally(filterPhotos(rows, { ...f, state: undefined }), r => r.state), top = states[0]?.[1] ?? 1
  const formats = tally(rows, r => r.format)
  const needRows = filterPhotos(rows, { ...f, need: undefined })
  const active = [f.need && { k: 'need', label: f.need === 'photo' ? 'Photo only' : 'Photo and location' }, f.state && { k: 'state', label: f.state }, f.format && { k: 'format', label: f.format }, f.setting && { k: 'setting', label: f.setting }, f.q?.trim() && { k: 'q', label: `“${f.q.trim()}”` }].filter(Boolean) as { k: string; label: string }[]
  const ready = list.filter(r => !r.alsoNeeds).length
  const message = `Hi team,\n\n${sites(list.length)} in ${f.state ? `${f.state}, ` : ''}${country.name} ${list.length === 1 ? 'has' : 'have'} no photo in the inventory, so the website doesn't show ${list.length === 1 ? 'it' : 'them'}. ${ready === list.length ? 'A photo is the only thing missing.' : ready === 0 ? `${list.length === 1 ? 'Its location also needs' : 'Their locations also need'} checking (see the last column).` : `${n(ready)} need only a photo; ${n(list.length - ready)} also need their location checked (see the last column).`}\n\nCould you please add at least one photo to each site in the attached list? The reference numbers are in the first column.${staging ? `\n\nNote: this list comes from the staging inventory, pulled on ${fmt(pulledAt)}. Please check production first, as some of these may already have photos there.` : ''}\n\nThank you!`
  const field = 'mt-1 block h-11 w-full rounded-lg border border-gray-400 bg-white px-3 text-sm text-gray-900'
  // The site's base styles remove the browser's own arrow.
  const pick = `${field} appearance-none truncate bg-[url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2020%2020'%20fill='none'%20stroke='%23374151'%20stroke-width='2'%3E%3Cpath%20d='m6%208%204%204%204-4'/%3E%3C/svg%3E")] bg-[length:20px] bg-[right_10px_center] bg-no-repeat pr-9 font-normal`
  const stats: { label: string; value: number; note: string; Icon: LucideIcon; need?: string }[] = [
    { label: 'Without a photo', value: rows.length, note: `${real ? Math.round(rows.length / real * 100) : 0}% of ${n(real)} real sites`, Icon: ImageOff },
    { label: 'Need only a photo', value: photoOnly, note: 'Can go on the website once a photo is added', Icon: Camera, need: 'photo' },
    { label: 'Also need a location fix', value: rows.length - photoOnly, note: 'A photo alone won’t bring these back', Icon: MapPin, need: 'location' },
  ]

  return (
    <div className="bg-white text-gray-900">
      <section className="bg-[#2563eb] text-white mw-hero-top pb-10">
        <div className="mw-container">
          <nav aria-label="Team tools" className="flex flex-wrap items-center gap-x-5 text-sm">
            <span className="font-bold uppercase tracking-wider text-cyan-200">Moving Walls team</span>
            <Link href={`/staff/inventory?country=${country.slug}`} className="inline-flex min-h-11 items-center underline">Inventory hygiene</Link>
            <Link href="/staff/proposals" className="inline-flex min-h-11 items-center underline">Proposals</Link>
            <span className="sm:ml-auto">{staff.name} · <Link href="/api/staff/login?off=1" prefetch={false} className="inline-flex min-h-11 items-center underline">Sign out</Link></span>
          </nav>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">Sites without a photo</h1>
          <p className="mt-2 max-w-[65ch] text-white">These sites are kept off the website until onboarding adds a photo. Choose the sites, download the list and send it with the message below.</p>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {countries.length > 1 && countries.map(c => <Link key={c.slug} href={`${BASE}?country=${c.slug}`} aria-current={c.slug === country.slug ? 'true' : undefined} className={`inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold ${c.slug === country.slug ? 'bg-white text-[#2563eb]' : 'ring-1 ring-white/50'}`}>{c.name}</Link>)}
            <span className="text-sm">{country.name} · pulled {fmt(pulledAt)} from {staging ? 'staging, which may differ from production' : 'the Inventory API'}</span>
          </div>
        </div>
      </section>

      {rows.length === 0 ? (
        <section className="mw-section"><div className="mw-container text-center"><Camera className="mx-auto h-10 w-10 text-[#2563eb]" aria-hidden="true" /><h2 className="mt-4 text-2xl font-bold">Every site has a photo</h2><p className="mt-2 text-gray-600">Nothing to follow up in {country.name}.</p></div></section>
      ) : <>
        <section className="bg-gray-50 mw-section-sm" aria-label="Overview">
          <div className="mw-container grid gap-5 lg:grid-cols-[1fr_1.15fr]">
            <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
              {stats.map(s => { const on = active.every(a => a.k === 'need') && (f.need ?? '') === (s.need ?? ''); return (
                <Link key={s.label} href={`${BASE}?country=${country.slug}${s.need ? `&need=${s.need}` : ''}#list`} aria-current={on ? 'true' : undefined} className={`flex items-start gap-4 rounded-2xl bg-white p-5 ring-1 transition-shadow hover:shadow-md ${on ? 'ring-2 ring-[#2563eb]' : 'ring-gray-200'}`}>
                  <span className="hidden h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-mw-blue-50 text-[#2563eb] lg:flex"><s.Icon className="h-5 w-5" aria-hidden="true" /></span>
                  <span><span className="block text-sm font-semibold text-gray-700">{s.label}</span><span className="mt-1 block text-3xl font-bold tabular-nums leading-none">{n(s.value)}</span><span className="mt-2 block text-sm text-gray-600">{s.note}</span></span>
                </Link>
              ) })}
            </div>
            <div className="hidden rounded-2xl bg-white p-5 ring-1 ring-gray-200 sm:block">
              <h2 className="text-sm font-semibold text-gray-700">Where they are</h2>
              {states.length ? <ul className="mt-2 grid gap-x-6 sm:grid-cols-2">
                {states.map(([name, c]) => (
                  <li key={name}><Link href={href({ state: f.state === name ? undefined : name })} aria-current={f.state === name ? 'true' : undefined} className={`block min-h-11 rounded-lg px-2 py-1.5 hover:bg-gray-50 ${f.state === name ? 'bg-mw-blue-50' : ''}`}>
                    <span className="flex justify-between gap-3 text-sm"><span className={f.state === name ? 'font-semibold text-[#1d4ed8]' : ''}>{name}</span><span className="font-semibold tabular-nums">{n(c)}</span></span>
                    <span className="mt-1 block h-1.5 rounded-full bg-gray-100" aria-hidden="true"><span className="block h-full rounded-full bg-[#2563eb]" style={{ width: `${Math.max(1, c / top * 100)}%` }} /></span>
                  </Link></li>
                ))}
              </ul> : <p className="mt-3 text-sm text-gray-600">No state has sites that match the filters.</p>}
            </div>
          </div>
        </section>

        <section id="list" className="scroll-mt-20 mw-section-sm">
          <div className="mw-container">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div><h2 className="text-2xl font-bold">{sites(list.length)}{active.length ? ` of ${n(rows.length)}` : ''}</h2>
                <p className="mt-1 text-sm text-gray-600">Sites that need only a photo come first.</p></div>
              {list.length > 0 && <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto"><a href="#message" className="inline-flex h-11 w-full items-center justify-center rounded-full border-2 border-[#2563eb] px-5 text-sm font-semibold text-[#2563eb] hover:bg-mw-blue-50 sm:w-auto">Message to send</a><a href={`/api/staff/inventory/photos?${query({})}`} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#2563eb] px-6 text-sm font-semibold text-white hover:bg-[#1d4ed8] sm:w-auto"><Download className="h-4 w-4" aria-hidden="true" />Download {sites(list.length)} (CSV)</a></div>}
            </div>

            <form action={`${BASE}#list`} className="mt-5 grid gap-4 rounded-2xl bg-gray-50 p-4 ring-1 ring-gray-200 sm:grid-cols-2 sm:items-end lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr_auto]">
              <input type="hidden" name="country" value={country.slug} />
              <label className="text-sm font-semibold text-gray-700">Search<input key={f.q} type="search" name="q" defaultValue={f.q ?? ''} placeholder="Name, reference or address" className={`${field} font-normal placeholder:text-gray-500`} /></label>
              <label className="text-sm font-semibold text-gray-700">Needs<select key={f.need} name="need" defaultValue={f.need ?? ''} className={pick}><option value="">Anything</option><option value="photo">Photo only ({n(needRows.filter(r => !r.alsoNeeds).length)})</option><option value="location">Photo and location ({n(needRows.filter(r => r.alsoNeeds).length)})</option></select></label>
              <label className="text-sm font-semibold text-gray-700">State<select key={f.state} name="state" defaultValue={f.state ?? ''} className={pick}><option value="">All states</option>{[...new Set(rows.map(r => r.state))].sort().map(s => <option key={s}>{s}</option>)}</select></label>
              <label className="text-sm font-semibold text-gray-700">Format<select key={f.format} name="format" defaultValue={f.format ?? ''} className={pick}><option value="">All formats</option>{formats.map(([s]) => <option key={s}>{s}</option>)}</select></label>
              <label className="text-sm font-semibold text-gray-700">Setting<select key={f.setting} name="setting" defaultValue={f.setting ?? ''} className={pick}><option value="">Both</option><option>Outdoor</option><option>Indoor</option></select></label>
              <button className="inline-flex h-11 items-center justify-center gap-2 rounded-full border-2 border-[#2563eb] bg-white px-5 text-sm font-semibold text-[#2563eb] hover:bg-mw-blue-50"><Search className="h-4 w-4" aria-hidden="true" />Apply</button>
            </form>
            {active.length > 0 && <div className="mt-3 flex flex-wrap items-center gap-2">
              {active.map(a => <Link key={a.k} href={href({ [a.k]: undefined })} aria-label={`Remove filter ${a.label}`} className="inline-flex min-h-11 max-w-full items-center gap-2 rounded-full bg-mw-blue-50 px-4 text-sm font-semibold text-[#1d4ed8]"><span className="truncate">{a.label}</span><X className="h-4 w-4 flex-shrink-0" aria-hidden="true" /></Link>)}
              <Link href={`${BASE}?country=${country.slug}#list`} className="inline-flex min-h-11 items-center px-2 text-sm font-semibold text-gray-700 underline">Clear all</Link>
            </div>}

            {list.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-gray-300 px-6 py-14 text-center"><Search className="mx-auto h-8 w-8 text-gray-400" aria-hidden="true" /><h3 className="mt-3 text-lg font-bold">No sites match these filters</h3><p className="mt-1 text-sm text-gray-600">Remove one of the filters above, or <Link href={`${BASE}?country=${country.slug}#list`} className="font-semibold text-[#2563eb] underline">show all {n(rows.length)}</Link>.</p></div>
            ) : <>
              <div className="mt-5 hidden overflow-x-auto rounded-2xl ring-1 ring-gray-200 lg:block">
                <table className="w-full table-fixed text-sm">
                  <caption className="sr-only">Sites without a photo</caption>
                  <thead className="bg-gray-50 text-left text-sm text-gray-700"><tr>{[['Site', 'w-[30%]'], ['Location', 'w-[30%]'], ['Format', 'w-[15%]'], ['Needs', 'w-[16%]'], ['Map', 'w-[9%]']].map(([h, w]) => <th key={h} scope="col" className={`px-4 py-3 font-semibold ${w}`}>{h}</th>)}</tr></thead>
                  <tbody className="divide-y divide-gray-100">{shown.map(r => (
                    <tr key={r.id} className="align-top hover:bg-gray-50"><td className="px-4 py-3"><Name r={r} country={country.slug} /></td><td className="px-4 py-3"><Where r={r} /></td><td className="px-4 py-3">{r.format}<span className="mt-0.5 block text-xs text-gray-600">{r.setting}{r.venue && r.venue !== r.setting ? ` · ${r.venue}` : ''}</span></td><td className="px-4 py-3"><Need r={r} /></td><td className="px-4 py-1"><MapLink r={r} /></td></tr>
                  ))}</tbody>
                </table>
              </div>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:hidden">{shown.map(r => (
                <li key={r.id} className="flex flex-col rounded-2xl p-4 text-sm ring-1 ring-gray-200"><div><Name r={r} country={country.slug} /></div><div className="mt-3"><Where r={r} /></div><p className="mt-2 text-xs text-gray-600">{r.format} · {r.setting}{r.venue && r.venue !== r.setting ? ` · ${r.venue}` : ''}</p><div className="mt-auto flex items-center justify-between gap-3 pt-3"><div><Need r={r} /></div><MapLink r={r} /></div></li>
              ))}</ul>
              {list.some(r => r.addressFromMap) && <p className="mt-3 text-xs text-gray-600">Addresses marked “from map point”: © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer" className="underline">OpenStreetMap contributors</a></p>}
              {pages > 1 && <nav aria-label="Pages" className="mt-5 flex flex-wrap items-center justify-center gap-3 text-sm">
                {page > 1 && <Link href={href({ page: String(page - 1) })} className="inline-flex min-h-11 items-center rounded-full px-5 font-semibold text-[#2563eb] ring-1 ring-gray-300">Previous</Link>}
                <span className="text-gray-700">Page {page} of {pages}</span>
                {page < pages && <Link href={href({ page: String(page + 1) })} className="inline-flex min-h-11 items-center rounded-full px-5 font-semibold text-[#2563eb] ring-1 ring-gray-300">Next</Link>}
              </nav>}
            </>}
          </div>
        </section>

        {list.length > 0 && <section id="message" className="scroll-mt-16 bg-gray-50 mw-section-sm"><div className="mw-container grid gap-6 lg:grid-cols-[1fr_1.6fr]">
          <div><h2 className="text-2xl font-bold">Message for onboarding</h2><p className="mt-2 text-gray-600">It matches the sites you filtered. Download the list above and attach it. Nothing is sent from this page.</p><p className="mt-3 text-sm text-gray-600">A site leaves this list by itself after the next pull finds its photo.</p></div>
          <div className="min-w-0 rounded-2xl bg-white p-5 ring-1 ring-gray-200"><CopyMessage text={message} /></div>
        </div></section>}
      </>}
    </div>
  )
}
