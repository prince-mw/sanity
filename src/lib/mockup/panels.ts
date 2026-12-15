// Screens with a middle: six points, where each middle (top and bottom) is
//   bend  one sharp point: two flat panels meet there
//   mid   two points: straight to the first, rounded to the second, straight again
//   full  one point: the whole edge bows from corner to corner through it
// Ported from the Billboard Mock-up Studio (Rif, Nov 2026). Pure maths.

import { squareToQuad, project, type Quad } from './homography'

export type Pt = [number, number]
export type MidType = 'bend' | 'mid' | 'full'
export type SixPoints = {
  mids?: Pt[] | null                    // middle of the top and bottom edge; present = six-point mode
  types?: MidType[] | null
  arcs?: ([Pt, Pt] | null)[] | null     // the two points of a 'mid' edge
  auto?: boolean | null                 // false = the picture is split at `split`, otherwise by the widths in the photo
  split?: number | null
}
export type Mapper = ((u: number, v: number) => Pt) & { knots?: number[] }
type Corners = { corners: Pt[] }

export const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1])
export const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
export const bez = (a: Pt, c: Pt, b: Pt, w: number): Pt =>
  [(1 - w) * (1 - w) * a[0] + 2 * (1 - w) * w * c[0] + w * w * b[0], (1 - w) * (1 - w) * a[1] + 2 * (1 - w) * w * c[1] + w * w * b[1]]
function bezLen(a: Pt, c: Pt, b: Pt) { let s = 0, p = a; for (let i = 1; i <= 16; i++) { const q = bez(a, c, b, i / 16); s += dist(p, q); p = q } return s }

/** Where line p1→p2 meets line p3→p4, with the position along each. */
function lineHit(p1: Pt, p2: Pt, p3: Pt, p4: Pt) {
  const d = (p2[0] - p1[0]) * (p4[1] - p3[1]) - (p2[1] - p1[1]) * (p4[0] - p3[0])
  if (Math.abs(d) < 1e-9) return null
  const t = ((p3[0] - p1[0]) * (p4[1] - p3[1]) - (p3[1] - p1[1]) * (p4[0] - p3[0])) / d
  const s = ((p3[0] - p1[0]) * (p2[1] - p1[1]) - (p3[1] - p1[1]) * (p2[0] - p1[0])) / d
  return { p: [p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t] as Pt, t, s }
}
/** Control point of the rounded part: where the two straight edges would meet. */
export function arcControl(L: Pt, A1: Pt, A2: Pt, R: Pt): Pt {
  const h = lineHit(L, A1, R, A2)
  return h && h.t > 1 && h.s > 1 && h.t < 50 && h.s < 50 ? h.p : lerp(A1, A2, 0.5)
}
export const defaultArcs = (L: Pt, M: Pt, R: Pt): [Pt, Pt] => [lerp(M, L, 0.15), lerp(M, R, 0.15)]
export const midType = (f: SixPoints, i: number): MidType => f.types?.[i] ?? 'bend'
/** A face on the six points, starting as two bends in the middle of the straight edges. */
export function startSix<T extends Corners & SixPoints>(f: T): T {
  if (f.mids?.length === 2) return f
  const H = squareToQuad(f.corners as Quad)
  return { ...f, mids: [project(H, 0.5, 0), project(H, 0.5, 1)], types: ['bend', 'bend'], arcs: [null, null], auto: true, split: 0.5 }
}
/** Switch one middle between bend, mid curve and full curve, keeping its shape. */
export function setMidType<T extends Corners & SixPoints>(f: T, i: number, t: MidType): T {
  const was = midType(f, i)
  if (t === was || !f.mids) return f
  const L = f.corners[i ? 3 : 0], R = f.corners[i ? 2 : 1]
  const types = [midType(f, 0), midType(f, 1)], arcs = [f.arcs?.[0] ?? null, f.arcs?.[1] ?? null], mids = [...f.mids]
  if (was === 'mid' && arcs[i]) {
    const [a, b] = arcs[i]!, C = arcControl(L, a, b, R)
    mids[i] = t === 'bend' ? C : bez(a, C, b, 0.5)
  }
  if (t === 'mid') arcs[i] = defaultArcs(L, mids[i], R)
  types[i] = t
  return { ...f, types, arcs, mids }
}

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))
const chordFrac = (L: Pt, M: Pt, R: Pt) => { const a = dist(L, M), b = dist(M, R); return a + b > 1e-6 ? a / (a + b) : 0.5 }

/** (u, v) → photo pixels for a six-point face. */
export function sixMapper(face: Corners & SixPoints, W: number, H: number): Mapper {
  const P = ([x, y]: Pt): Pt => [x * W, y * H]
  const q = face.corners.map(P) as Quad
  const m = face.mids!.map(P)
  const ends: [Pt, Pt][] = [[q[0], q[1]], [q[3], q[2]]]
  const types = [0, 1].map(i => midType(face, i) === 'mid' && !face.arcs?.[i] ? 'bend' : midType(face, i))
  const full = [0, 1].filter(i => types[i] === 'full')
  let base: (u: number, v: number) => Pt, sm: number, knots: number[]
  if (full.length === 2) {
    // both edges bow corner to corner: the straight perspective face, bent by the bulges below
    const Hm = squareToQuad(q); base = (u, v) => project(Hm, u, v)
    sm = clamp(face.auto !== false ? (chordFrac(q[0], m[0], q[1]) + chordFrac(q[3], m[1], q[2])) / 2 : face.split || 0.5, 0.1, 0.9)
    knots = [sm]
  } else {
    const r = panels(face, P, q, m, ends, types)
    base = r.f; knots = r.knots; sm = (knots[0] + knots[1]) / 2
  }
  const D = full.map(i => { const e = base(sm, i); return [i, m[i][0] - e[0], m[i][1] - e[1]] as const })
  const k = 1 / (sm * (1 - sm))
  const f: Mapper = (u, v) => {
    const p = base(u, v), w = u * (1 - u) * k
    let [x, y] = p
    for (const [i, dx, dy] of D) { const t = i ? v : 1 - v; x += dx * w * t; y += dy * w * t }
    return [x, y]
  }
  f.knots = knots
  return f
}

type Edge = { curve: boolean; L: Pt; R: Pt; M: Pt; C: Pt; K1: Pt; K2: Pt; r1: number; r2: number }
/** Bend and mid-curve edges: flat panels either side, the rounded part between. */
function panels(face: Corners & SixPoints, P: (p: Pt) => Pt, q: Quad, m: Pt[], ends: [Pt, Pt][], types: string[]) {
  const other = types.findIndex(t => t !== 'full')
  const [Lo, Ro] = ends[other]
  const arc = (i: number) => face.arcs![i]!.map(P) as [Pt, Pt]
  const frac = types[other] === 'mid' ? chordFrac(Lo, arcControl(Lo, arc(other)[0], arc(other)[1], Ro), Ro) : chordFrac(Lo, m[other], Ro)
  const ch: Edge[] = [0, 1].map(i => {
    const [L, R] = ends[i]
    if (types[i] === 'mid') {
      const [A1, A2] = arc(i), C = arcControl(L, A1, A2, R)
      return { curve: true, L, R, M: C, C, K1: A1, K2: A2, r1: dist(A1, C) / Math.max(1e-6, dist(L, C)), r2: dist(A2, C) / Math.max(1e-6, dist(R, C)) }
    }
    const M = types[i] === 'full' ? lerp(L, R, frac) : m[i]
    return { curve: false, L, R, M, C: M, K1: M, K2: M, r1: 0, r2: 0 }
  })
  // a bend facing a curve gets a matching zone around its point so the picture lines up
  const curved = ch.find(c => c.curve)
  if (curved) for (const c of ch) if (!c.curve) { c.K1 = lerp(c.M, c.L, Math.min(0.9, curved.r1)); c.K2 = lerp(c.M, c.R, Math.min(0.9, curved.r2)) }
  const z = ch.map(c => [dist(c.L, c.K1), c.curve ? bezLen(c.K1, c.C, c.K2) : dist(c.K1, c.M) + dist(c.M, c.K2), dist(c.K2, c.R)])
  const z0 = (z[0][0] + z[1][0]) / 2, zm = (z[0][1] + z[1][1]) / 2, z2 = (z[0][2] + z[1][2]) / 2, tot = Math.max(1e-6, z0 + zm + z2)
  let s1: number, s2: number
  if (face.auto !== false) { s1 = z0 / tot; s2 = (z0 + zm) / tot }
  else { const half = zm / tot / 2, c = clamp(face.split || 0.5, 0.05 + half, 0.95 - half); s1 = c - half; s2 = c + half }
  s1 = clamp(s1, 0.03, 0.97); s2 = clamp(s2, s1, 0.97)
  const HL = squareToQuad([q[0], ch[0].K1, ch[1].K1, q[3]]), HR = squareToQuad([ch[0].K2, q[1], q[2], ch[1].K2])
  const mid = (c: Edge, w: number): Pt => {
    if (c.curve) return bez(c.K1, c.C, c.K2, w)
    const a = dist(c.K1, c.M), b = dist(c.M, c.K2), t = w * (a + b)
    return a + b < 1e-6 ? c.M : t <= a ? lerp(c.K1, c.M, a ? t / a : 0) : lerp(c.M, c.K2, b ? (t - a) / b : 1)
  }
  const pace = (Hm: number[], u: number, v: number) => { const a = project(Hm, u, 0), d = dist(a, project(Hm, u, 1)); return d > 1e-6 ? dist(a, project(Hm, u, v)) / d : v }
  const f = (u: number, v: number): Pt => {
    if (u <= s1) return project(HL, u / s1, v)
    if (u >= s2) return project(HR, (u - s2) / (1 - s2), v)
    const w = (u - s1) / (s2 - s1)
    // down the middle the picture runs at the pace of the panels either side, so it never tears where they meet
    return lerp(mid(ch[0], w), mid(ch[1], w), pace(HL, 1, v) * (1 - w) + pace(HR, 0, v) * w)
  }
  return { f, knots: [s1, s2] }
}

const okPt = (p: unknown): p is Pt => Array.isArray(p) && p.length === 2 && p.every(n => typeof n === 'number' && n >= -0.5 && n <= 1.5)
/** The six-point part of a stored face, or nothing when it is absent or malformed. */
export function readSix(j: SixPoints): SixPoints {
  if (!Array.isArray(j.mids) || j.mids.length !== 2 || !j.mids.every(okPt)) return {}
  const arcs = [0, 1].map(i => { const a = j.arcs?.[i]; return Array.isArray(a) && a.length === 2 && a.every(okPt) ? a : null })
  const types = [0, 1].map(i => { const t = j.types?.[i]; return t === 'full' || (t === 'mid' && arcs[i]) ? t : 'bend' })
  return { mids: j.mids, types, arcs, auto: j.auto !== false, split: typeof j.split === 'number' && j.split >= 0.05 && j.split <= 0.95 ? j.split : 0.5 }
}

/**
 * No screen marked on this photo yet: a starting place for the points, in the
 * site's own shape, so the ad always appears on the real photo and the visitor
 * drags it onto the screen.
 */
export function startingCorners(ratio: number, photoW: number, photoH: number): Pt[] {
  let w = 0.5 * photoW, h = w / ratio
  if (h > 0.5 * photoH) { h = 0.5 * photoH; w = h * ratio }
  const x = (photoW - w) / 2 / photoW, y = Math.max(0.08, 0.42 - h / 2 / photoH), X = 1 - x, Y = y + h / photoH
  return [[x, y], [X, y], [X, Y], [x, Y]]
}
