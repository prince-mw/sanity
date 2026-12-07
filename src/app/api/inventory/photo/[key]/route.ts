import { NextRequest, NextResponse } from 'next/server'
import { photoFromKey } from '@/lib/inventory/photo'

// A site photo with its plain white (or black) border trimmed (src/lib/inventory/photo.ts).
// A photo without one, or anything that fails here, is sent as it is: never worse than the original.

export const runtime = 'nodejs'

const CACHE = 'public, max-age=2592000, s-maxage=2592000, immutable'

/** Trim only a page-like border: the corner is near white or near black, and it removes 10%+ of the picture. */
async function trimmed(buf: Buffer): Promise<Buffer | null> {
  try {
    const sharp = (await import('sharp')).default
    const img = sharp(buf, { failOn: 'none' }).rotate()
    const meta = await img.metadata()
    if (!meta.width || !meta.height) return null
    const { data } = await sharp(buf, { failOn: 'none' }).rotate().extract({ left: 0, top: 0, width: 1, height: 1 }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
    const [r, g, b] = data
    const pageLike = (r > 235 && g > 235 && b > 235) || (r < 20 && g < 20 && b < 20)
    if (!pageLike) return null
    const { data: out, info } = await sharp(buf, { failOn: 'none' }).rotate().trim({ threshold: 20 }).jpeg({ quality: 85 }).toBuffer({ resolveWithObject: true })
    const kept = (info.width * info.height) / (meta.width * meta.height)
    return kept < 0.9 && info.width >= 200 && info.height >= 150 ? out : null
  } catch { return null }
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ key: string }> }) {
  const url = photoFromKey((await params).key)
  if (!url) return new NextResponse('Not found', { status: 404 })
  const r = await fetch(url, { headers: { 'User-Agent': 'movingwalls.com site photos' }, next: { revalidate: 86400 } }).catch(() => null)
  if (!r?.ok) return NextResponse.redirect(url, 307)
  const buf = Buffer.from(await r.arrayBuffer())
  const cut = await trimmed(buf)
  return new NextResponse(new Uint8Array(cut ?? buf), {
    headers: { 'content-type': cut ? 'image/jpeg' : r.headers.get('content-type') ?? 'image/jpeg', 'cache-control': CACHE, 'x-photo-trimmed': cut ? '1' : '0' },
  })
}
