import { NextRequest, NextResponse } from 'next/server'
import { photoFromKey } from '@/lib/inventory/photo'

// A site photo with its plain white (or black) border trimmed, resized to the width the page asks
// for (src/lib/inventory/photo.ts: photoLoader). This route does the resizing itself, because
// Next's resizer (/_next/image) cannot read an API route on Amplify. Anything that fails here
// sends the photo as it is: never worse than the original.

export const runtime = 'nodejs'

const CACHE = 'public, max-age=2592000, s-maxage=2592000, immutable'
const clamp = (v: string | null, lo: number, hi: number, d: number) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.min(hi, Math.max(lo, Math.round(n))) : d }

/** Trim only a page-like border: the corner is near white or near black, and it removes 10%+ of the picture. */
async function prepared(buf: Buffer, width: number, quality: number): Promise<{ out: Buffer; trimmed: boolean } | null> {
  try {
    const sharp = (await import('sharp')).default
    const base = () => sharp(buf, { failOn: 'none' }).rotate()
    const meta = await base().metadata()
    if (!meta.width || !meta.height) return null
    let trimmed = false
    let img = base()
    const { data } = await base().extract({ left: 0, top: 0, width: 1, height: 1 }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
    const [r, g, b] = data
    if ((r > 235 && g > 235 && b > 235) || (r < 20 && g < 20 && b < 20)) {
      const { data: cut, info } = await base().trim({ threshold: 20 }).toBuffer({ resolveWithObject: true })
      if ((info.width * info.height) / (meta.width * meta.height) < 0.9 && info.width >= 200 && info.height >= 150) {
        img = sharp(cut); trimmed = true
      }
    }
    const out = await img.resize({ width, withoutEnlargement: true }).jpeg({ quality, mozjpeg: true }).toBuffer()
    return { out, trimmed }
  } catch { return null }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  const url = photoFromKey((await params).key)
  if (!url) return new NextResponse('Not found', { status: 404 })
  const width = clamp(req.nextUrl.searchParams.get('w'), 16, 2048, 1200)
  const quality = clamp(req.nextUrl.searchParams.get('q'), 40, 90, 75)
  const r = await fetch(url, { headers: { 'User-Agent': 'movingwalls.com site photos' }, next: { revalidate: 86400 } }).catch(() => null)
  if (!r?.ok) return NextResponse.redirect(url, 307)
  const buf = Buffer.from(await r.arrayBuffer())
  const done = await prepared(buf, width, quality)
  return new NextResponse(new Uint8Array(done?.out ?? buf), {
    headers: {
      'content-type': done ? 'image/jpeg' : r.headers.get('content-type') ?? 'image/jpeg',
      'cache-control': CACHE,
      'x-photo-trimmed': done?.trimmed ? '1' : '0',
    },
  })
}
