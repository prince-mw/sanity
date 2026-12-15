export default function Loading() {
  return (
    <div className="bg-white" role="status" aria-label="Loading sites without a photo">
      <div className="bg-[#2563eb] mw-hero-top pb-10"><div className="mw-container"><div className="h-10 w-80 max-w-full rounded-lg bg-white/15" /><div className="mt-4 h-5 w-[32rem] max-w-full rounded bg-white/10" /></div></div>
      <div className="mw-container mw-section-sm grid animate-pulse gap-4 sm:grid-cols-3">{[0, 1, 2].map(i => <div key={i} className="h-28 rounded-2xl bg-gray-100" />)}</div>
      <div className="mw-container space-y-3 pb-16">{[0, 1, 2, 3, 4, 5].map(i => <div key={i} className="h-14 animate-pulse rounded-xl bg-gray-100" />)}</div>
    </div>
  )
}
