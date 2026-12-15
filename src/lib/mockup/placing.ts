// Placing the ad by hand: four tapped corners in any order, and the brush that
// brings people standing in front of the screen back to the front. Client-safe.

import type { Pt } from './panels'

/** A brush stroke on the photo: points as fractions, radius as a fraction of the photo's width. */
export type Stroke = { p: Pt[]; r: number; erase?: boolean }
export const MAX_BRUSH_POINTS = 1200

/** Four taps in any order → TL, TR, BR, BL; null when they do not make a screen. */
export function orderCorners(taps: Pt[], W: number, H: number): Pt[] | null {
  if (taps.length !== 4) return null
  const cx = taps.reduce((s, p) => s + p[0], 0) / 4, cy = taps.reduce((s, p) => s + p[1], 0) / 4
  const round = [...taps].sort((a, b) => Math.atan2((a[1] - cy) * H, (a[0] - cx) * W) - Math.atan2((b[1] - cy) * H, (b[0] - cx) * W))
  const first = round.reduce((best, p, i) => (p[0] * W + p[1] * H < round[best][0] * W + round[best][1] * H ? i : best), 0)
  const q = [0, 1, 2, 3].map(i => round[(first + i) % 4])
  // every corner must turn the same way (no dented or folded shape) and the screen must have some size
  for (let i = 0; i < 4; i++) {
    const a = q[i], b = q[(i + 1) % 4], c = q[(i + 2) % 4]
    if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) <= 0.00004) return null
  }
  return q
}

const okPt = (p: unknown): p is Pt => Array.isArray(p) && p.length === 2 && p.every(n => typeof n === 'number' && n >= -0.2 && n <= 1.2)
export function readStrokes(v: unknown): Stroke[] | null {
  if (!Array.isArray(v) || !v.length || v.length > 200) return null
  let n = 0
  for (const s of v as Stroke[]) {
    if (!s || !Array.isArray(s.p) || !s.p.every(okPt) || typeof s.r !== 'number' || !(s.r > 0 && s.r < 0.3)) return null
    n += s.p.length
  }
  return n <= MAX_BRUSH_POINTS ? (v as Stroke[]).map(s => ({ p: s.p, r: s.r, ...(s.erase ? { erase: true } : {}) })) : null
}

// The screen a visitor placed, kept on their device so the site page and their proposal agree.
const KEY = (siteId: string) => `mw_screen_${siteId}`
export function rememberFace(siteId: string, face: unknown) { try { localStorage.setItem(KEY(siteId), JSON.stringify(face)) } catch { /* private window: this visit only */ } }
export function rememberedFace(siteId: string): string | null { try { return localStorage.getItem(KEY(siteId)) } catch { return null } }
