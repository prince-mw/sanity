'use client'

// "Fit the ad to the screen": the handles sit on the rendered mock-up itself
// (passed in as children), so dragging a point moves the ad live. Flat screens
// have four corners (they snap onto the real edge when let go); screens with a
// middle have six points, each middle a bend, a mid curve or a full curve.
// Zoom to place points exactly; arrow keys nudge the chosen one. The controls
// are the Billboard Mock-up Studio's (Rif, Nov 2026).

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Brush, Check, ChevronDown, Eraser, Minus, Plus, RotateCcw, Undo2 } from 'lucide-react'
import { faceMapper, faceOutline, startingFace, type Face } from '@/lib/mockup/compose'
import { midType, setMidType, startSix, type MidType, type Pt } from '@/lib/mockup/panels'
import { MAX_BRUSH_POINTS, orderCorners } from '@/lib/mockup/placing'
import { snapQuad } from '@/lib/mockup/snap'

const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
const straightMids = (c: Pt[]): Pt[] => [mid(c[0], c[1]), mid(c[1], c[2]), mid(c[2], c[3]), mid(c[3], c[0])]
const TYPES: [MidType, string][] = [['bend', 'Bend'], ['mid', 'Mid curve'], ['full', 'Full curve']]
const NEXT: Record<MidType, MidType> = { bend: 'mid', mid: 'full', full: 'bend' }
type Sel = { kind: 'c' | 'e' | 'm' | 'a'; i: number } // corner, curved side, middle, curve start/end (edge*2 + 0|1)

const readPoint = (f: Face, s: Sel): Pt =>
  s.kind === 'c' ? f.corners[s.i] : s.kind === 'e' ? (f.edges ?? straightMids(f.corners))[s.i] : s.kind === 'm' ? f.mids![s.i] : f.arcs![s.i >> 1]![s.i & 1]
function movePoint(f: Face, s: Sel, p: Pt): Face {
  if (s.kind === 'c') return { ...f, corners: f.corners.map((q, i) => (i === s.i ? p : q)) }
  if (s.kind === 'e') return { ...f, edges: (f.edges ?? straightMids(f.corners)).map((q, i) => (i === s.i ? p : q)) }
  if (s.kind === 'm') return { ...f, mids: f.mids!.map((q, i) => (i === s.i ? p : q)) }
  return { ...f, arcs: [0, 1].map(e => { const a = f.arcs?.[e] ?? null; return a && e === s.i >> 1 ? ((s.i & 1) ? [a[0], p] : [p, a[1]]) as [Pt, Pt] : a }) }
}
/** The older two-panel form becomes six points with the same even split. */
const modern = (f: Face): Face => f.seam?.length === 2 && !f.mids ? { ...f, seam: null, mids: f.seam, types: ['bend', 'bend'], arcs: [null, null], auto: false, split: 0.5 } : f

export function CornerEditor({ photo, face: faceIn, onChange, children, onZoom, onDone, stage }: { photo: string; face: Face; onChange: (f: Face) => void; children: React.ReactNode; onZoom?: (z: number) => void; onDone?: () => void; stage?: React.CSSProperties }) {
  const face = useMemo(() => modern(faceIn), [faceIn])
  const start = useRef(faceIn)
  const kept = useRef<Face | null>(null) // the six points, kept while the screen is set to flat
  const [size, setSize] = useState<[number, number]>([800, 450])
  const [snap, setSnap] = useState(true)
  const [guides, setGuides] = useState(true)
  const [painting, setPainting] = useState(false), [erase, setErase] = useState(false), [brush, setBrush] = useState(0.018)
  const stroke = useRef(false)
  const [sel, setSel] = useState<Sel | null>(null)
  const [view, setView] = useState({ z: 1, x: 0, y: 0 })
  const [boxW, setBoxW] = useState(800)
  const frame = useRef<HTMLDivElement>(null), box = useRef<HTMLDivElement>(null)
  const pixels = useRef<ImageData | null>(null)
  const drag = useRef<Sel | null>(null), pan = useRef<{ px: number; py: number; x: number; y: number } | null>(null)
  const faceRef = useRef(face); faceRef.current = face
  const snapRef = useRef(snap); snapRef.current = snap
  const viewRef = useRef(view); viewRef.current = view
  const change = useRef(onChange); change.current = onChange
  const [W, H] = size
  const six = face.mids?.length === 2, curved = !!face.edges && !six
  const outline = useMemo(() => faceOutline(face, W, H, 48), [face, W, H])
  const folds = useMemo(() => {
    if (!face.mids) return []
    const f = faceMapper(face, W, H)
    return Array.from(new Set(f.knots ?? [])).map(k => [f(k, 0), f(k, 1)] as const)
  }, [face, W, H])
  const scale = W / Math.max(1, boxW * view.z) // photo pixels per screen pixel: handles keep their size at any zoom
  const at = (e: { clientX: number; clientY: number }): Pt => { const r = box.current!.getBoundingClientRect(); return [+((e.clientX - r.left) / r.width).toFixed(4), +((e.clientY - r.top) / r.height).toFixed(4)] }
  const put = (f: Face) => { faceRef.current = f; change.current(f) }

  // the photo's pixels, through the same-origin proxy, for snapping
  useEffect(() => {
    const img = new Image(); img.crossOrigin = 'anonymous'
    img.onload = () => { const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(img, 0, 0); pixels.current = g.getImageData(0, 0, c.width, c.height); setSize([c.width, c.height]) }
    img.src = `/api/mockup/photo?u=${encodeURIComponent(photo)}`
  }, [photo])
  useEffect(() => {
    const el = box.current; if (!el) return
    const ro = new ResizeObserver(() => setBoxW(el.offsetWidth)); ro.observe(el)
    return () => ro.disconnect()
  }, [])
  // A small screen in a big photo opens zoomed in, so its points do not sit on top of each other
  const opened = useRef(false)
  useEffect(() => {
    const el = box.current
    if (opened.current || !el || W === 800 || el.offsetHeight < 50) return
    opened.current = true
    const xs = faceRef.current.corners.map(c => c[0]), ys = faceRef.current.corners.map(c => c[1])
    const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys)
    if (w * el.offsetWidth >= 160) return
    const z = Math.min(6, 0.5 / Math.max(w, h)), cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2
    if (z > 1.2) setView(clampView(z, el.offsetWidth * (0.5 - cx * z), el.offsetHeight * (0.5 - cy * z)))
  }, [W, boxW]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { onZoom?.(view.z) }, [view.z]) // eslint-disable-line react-hooks/exhaustive-deps

  const clampView = useCallback((z: number, x: number, y: number) => {
    const el = box.current
    if (!el || z <= 1) return { z: 1, x: 0, y: 0 }
    return { z, x: Math.min(0, Math.max(el.offsetWidth * (1 - z), x)), y: Math.min(0, Math.max(el.offsetHeight * (1 - z), y)) }
  }, [])
  /** Zoom so the photo point under (cx, cy) stays put; the middle when none is given. */
  const zoomAt = useCallback((to: number, cx?: number, cy?: number) => {
    const z = Math.min(10, Math.max(1, to)), r = frame.current!.getBoundingClientRect(), v = viewRef.current
    const mx = cx === undefined ? r.width / 2 : cx - r.left, my = cy === undefined ? r.height / 2 : cy - r.top
    setView(clampView(z, mx - ((mx - v.x) / v.z) * z, my - ((my - v.y) / v.z) * z))
  }, [clampView])
  // Ctrl + wheel (and a trackpad pinch) zooms; a plain wheel keeps scrolling the page
  useEffect(() => {
    const el = frame.current; if (!el) return
    const wheel = (e: WheelEvent) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoomAt(viewRef.current.z * Math.exp(-(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY) * 0.0018), e.clientX, e.clientY) }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [zoomAt])

  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (pan.current) { const p = pan.current; setView(v => clampView(v.z, p.x + e.clientX - p.px, p.y + e.clientY - p.py)); return }
      if (stroke.current) {
        const f = faceRef.current, all = f.front ?? [], last = all[all.length - 1]
        if (!last) return
        const p = at(e), q = last.p[last.p.length - 1]
        // points far enough apart to draw a smooth line, no more: the strokes are saved with a proposal
        if (Math.hypot(p[0] - q[0], p[1] - q[1]) < last.r / 2 || all.reduce((n, s) => n + s.p.length, 0) >= MAX_BRUSH_POINTS) return
        put({ ...f, front: [...all.slice(0, -1), { ...last, p: [...last.p, p] }] })
        return
      }
      if (!drag.current) return
      const r = box.current!.getBoundingClientRect()
      const p: Pt = [Math.min(1.1, Math.max(-0.1, (e.clientX - r.left) / r.width)), Math.min(1.1, Math.max(-0.1, (e.clientY - r.top) / r.height))]
      put(movePoint(faceRef.current, drag.current, p))
    }
    const up = () => {
      const f = faceRef.current, px = pixels.current
      if (drag.current?.kind === 'c' && !f.mids && snapRef.current && px) {
        const { quad } = snapQuad(px, f.corners.map(([x, y]) => [x * px.width, y * px.height]), Math.max(6, Math.round(px.width / 250)))
        put({ ...f, corners: quad.map(([x, y]) => [x / px.width, y / px.height]) })
      }
      drag.current = null; pan.current = null; stroke.current = false
    }
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up)
    return () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up) }
  }, [clampView]) // eslint-disable-line react-hooks/exhaustive-deps

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomAt(view.z * 1.5) }
    else if (e.key === '-' || e.key === '_') { e.preventDefault(); zoomAt(view.z / 1.5) }
    else if (e.key === '0') { e.preventDefault(); zoomAt(1) }
    else if (sel && e.key.startsWith('Arrow')) {
      e.preventDefault()
      const step = e.shiftKey ? 5 : 1, [x, y] = readPoint(face, sel)
      put(movePoint(face, sel, [x + (e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0) / W, y + (e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0) / H]))
    }
  }
  const setType = (i: number, t: MidType) => { setSel(null); put(setMidType(face, i, t)) }
  const toSix = () => {
    if (six) return
    setSel(null)
    const k = kept.current
    put(startSix({ ...face, edges: null, seam: null, ...(k ? { mids: k.mids, types: k.types, arcs: k.arcs, auto: k.auto, split: k.split } : {}) }))
  }
  const toFlat = () => { if (!six) return; setSel(null); kept.current = face; put({ ...face, mids: null, types: null, arcs: null, seam: null }) }
  const setAuto = (auto: boolean) => {
    const k = faceMapper(face, W, H).knots
    put({ ...face, auto, split: !auto && k?.length ? Math.min(0.95, Math.max(0.05, (k[0] + k[k.length - 1]) / 2)) : face.split ?? 0.5 })
  }

  const handle = (p: Pt, kind: Sel['kind'], i: number, label: string, color: string, diamond = false) => {
    const on = sel?.kind === kind && sel.i === i, r = 8 * scale
    const ring = { fill: color, fillOpacity: 0.9, stroke: on ? '#fff' : '#000', strokeWidth: (on ? 3 : 1.5) * scale }
    return (
      <g key={`${kind}${i}`} transform={`translate(${p[0] * W} ${p[1] * H})`} tabIndex={0} role="button" aria-label={label} style={{ cursor: 'grab', touchAction: 'none', outline: 'none' }}
        onFocus={() => setSel({ kind, i })}
        onPointerDown={e => { e.preventDefault(); e.stopPropagation(); drag.current = { kind, i }; setSel({ kind, i }); e.currentTarget.focus({ preventScroll: true }) }}
        onDoubleClick={kind === 'm' || kind === 'a' ? () => { const m = kind === 'a' ? i >> 1 : i; setType(m, NEXT[midType(face, m)]) } : undefined}>
        <circle r={20 * scale} fill="transparent" />{/* finger-sized target */}
        {diamond ? <rect x={-r * 0.75} y={-r * 0.75} width={r * 1.5} height={r * 1.5} transform="rotate(45)" {...ring} /> : <circle r={r} {...ring} />}
        <circle r={1.3 * scale} fill="#000" />
      </g>
    )
  }
  const btn = 'mw-tap inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border px-3 text-sm font-semibold disabled:opacity-40'
  const seg = (on: boolean) => `${btn} ${on ? 'border-[#2563eb] bg-[#2563eb] text-white' : 'border-gray-300 bg-white text-gray-700 hover:border-[#2563eb]'}`
  const zoomBtn = 'mw-tap inline-flex h-11 min-w-[44px] items-center justify-center px-1 text-sm font-semibold text-gray-800 hover:bg-gray-100'
  const check = { appearance: 'auto' as const }
  const strokes = face.front ?? []
  const shape = !six ? 'flat' : midType(face, 0) === midType(face, 1) ? midType(face, 0) : 'mixed'
  const setShape = (t: 'flat' | MidType) => {
    if (t === 'flat') { toFlat(); return }
    const k = kept.current
    let f: Face = six ? face : startSix({ ...face, edges: null, seam: null, ...(k ? { mids: k.mids, types: k.types, arcs: k.arcs, auto: k.auto, split: k.split } : {}) })
    for (const i of [0, 1]) f = setMidType(f, i, t)
    setSel(null); put(f)
  }

  return (
    <div onKeyDown={onKey}>
      <div ref={frame} className="relative mx-auto select-none overflow-hidden" style={{ ...stage, touchAction: painting || view.z > 1 ? 'none' : 'pan-y', cursor: painting ? 'crosshair' : view.z > 1 ? 'move' : undefined }}
        onPointerDown={e => {
          if (painting) {
            e.preventDefault()
            if (strokes.reduce((n, s) => n + s.p.length, 0) > MAX_BRUSH_POINTS - 60) return
            stroke.current = true
            put({ ...face, front: [...strokes, { p: [at(e.nativeEvent)], r: +(brush / view.z).toFixed(5), ...(erase ? { erase: true } : {}) }] })
          } else if (view.z > 1 && e.button <= 1) pan.current = { px: e.clientX, py: e.clientY, x: view.x, y: view.y }
        }}>
        <div ref={box} className="relative origin-top-left" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})` }}>
          {children}
          {(painting || guides) && (
            <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full overflow-visible">
              <polygon points={outline.map(p => p.join(',')).join(' ')} fill="none" stroke="#00ff66" strokeWidth={1.5 * scale} strokeDasharray={`${6 * scale} ${4 * scale}`} pointerEvents="none" />
              {!painting && folds.map(([a, b], i) => <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#fff" strokeOpacity={0.4} strokeWidth={1.5 * scale} strokeDasharray={`${3 * scale} ${3 * scale}`} />)}
              {!painting && face.corners.map((p, i) => handle(p, 'c', i, ['Top-left', 'Top-right', 'Bottom-right', 'Bottom-left'][i] + ' corner', '#ffd400'))}
              {!painting && curved && face.edges!.map((p, i) => handle(p, 'e', i, ['Top', 'Right', 'Bottom', 'Left'][i] + ' side', '#4fc3f7'))}
              {!painting && six && [0, 1].map(i => midType(face, i) === 'mid' && face.arcs?.[i]
                ? face.arcs[i]!.map((p, k) => handle(p, 'a', i * 2 + k, `${i ? 'Bottom' : 'Top'} curve ${k ? 'end' : 'start'}`, '#4fc3f7'))
                : handle(face.mids![i], 'm', i, `${i ? 'Bottom' : 'Top'} middle point`, midType(face, i) === 'full' ? '#b48cff' : '#ff7ab6', midType(face, i) !== 'full'))}
            </svg>
          )}
        </div>
      </div>

      <div className="relative space-y-3 bg-white px-4 py-3 text-sm">
        {painting ? (
          <>
            <p className="font-semibold text-gray-900">Paint over the people or things in front of the screen.</p>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setPainting(false)} className={`${btn} border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800`}><Check className="h-4 w-4" aria-hidden="true" /> Done</button>
              {([['Small', 0.008], ['Medium', 0.018], ['Large', 0.04]] as const).map(([l, r]) => <button key={l} type="button" aria-pressed={brush === r} onClick={() => setBrush(r)} className={seg(brush === r)}>{l}</button>)}
              <button type="button" aria-pressed={erase} onClick={() => setErase(e => !e)} className={seg(erase)}><Eraser className="h-4 w-4" aria-hidden="true" /> Eraser</button>
              <button type="button" disabled={!strokes.length} onClick={() => put({ ...face, front: strokes.slice(0, -1) })} className={seg(false)}><Undo2 className="h-4 w-4" aria-hidden="true" /> Undo</button>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              {onDone && <button type="button" onClick={onDone} className={`${btn} border-emerald-700 bg-emerald-700 px-5 text-white hover:bg-emerald-800`}><Check className="h-4 w-4" aria-hidden="true" /> Done</button>}
              <span className="inline-flex items-center rounded-lg border border-gray-300" role="group" aria-label="Zoom">
                <button type="button" className={zoomBtn} onClick={() => zoomAt(view.z / 1.5)} aria-label="Zoom out"><Minus className="h-4 w-4" aria-hidden="true" /></button>
                <button type="button" className={zoomBtn} onClick={() => zoomAt(view.z > 1 ? 1 : 3)} aria-label={view.z > 1 ? 'Fit the whole photo' : 'Zoom in to 300%'}>{Math.round(view.z * 100)}%</button>
                <button type="button" className={zoomBtn} onClick={() => zoomAt(view.z * 1.5)} aria-label="Zoom in"><Plus className="h-4 w-4" aria-hidden="true" /></button>
              </span>
              <button type="button" onClick={() => setPainting(true)} className={seg(false)}><Brush className="h-4 w-4" aria-hidden="true" /> Someone in front?</button>
              <button type="button" onClick={() => { setSel(null); kept.current = null; put(start.current) }} className={`${btn} border-transparent text-gray-600 hover:bg-gray-100`}><RotateCcw className="h-4 w-4" aria-hidden="true" /> Reset</button>
            </div>
            <p className="text-gray-600">Drag the points onto the edge of the screen.<span className="hidden [@media(hover:hover)]:inline"> Arrow keys move a point by one pixel; Ctrl + scroll zooms.</span></p>
            <details className="group">
              <summary className="mw-tap inline-flex min-h-[44px] cursor-pointer list-none items-center gap-1.5 font-semibold text-[#2563eb] [&::-webkit-details-marker]:hidden"><ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" /> Curved or bent screen?</summary>
              <div className="space-y-3 pb-1 pt-1">
                <div className="flex flex-wrap gap-2" role="group" aria-label="Shape of the screen">
                  {([['flat', 'Flat'], ['bend', 'Folded'], ['mid', 'Rounded corner'], ['full', 'Curved']] as const).map(([t, label]) => <button key={t} type="button" aria-pressed={shape === t} onClick={() => setShape(t)} className={seg(shape === t)}>{label}</button>)}
                </div>
                {six && [0, 1].map(i => (
                  <div key={i} className="flex flex-wrap items-center gap-2">
                    <span className="w-full text-gray-600 sm:w-28">{i ? 'Bottom edge' : 'Top edge'}</span>
                    {TYPES.map(([t, label]) => <button key={t} type="button" aria-pressed={midType(face, i) === t} onClick={() => setType(i, t)} className={seg(midType(face, i) === t)}>{label}</button>)}
                  </div>
                ))}
                <div className="flex flex-wrap items-center gap-x-5 text-gray-700">
                  {!six && <label className="mw-tap inline-flex min-h-[44px] items-center gap-2"><input type="checkbox" style={check} checked={snap} onChange={e => setSnap(e.target.checked)} /> Snap corners to the edge</label>}
                  {!six && <label className="mw-tap inline-flex min-h-[44px] items-center gap-2"><input type="checkbox" style={check} checked={curved} onChange={e => put({ ...face, edges: e.target.checked ? straightMids(face.corners) : null })} /> Curve each side</label>}
                  {six && <label className="mw-tap inline-flex min-h-[44px] items-center gap-2"><input type="checkbox" style={check} checked={face.auto !== false} onChange={e => setAuto(e.target.checked)} /> Set the fold for me</label>}
                  <label className="mw-tap inline-flex min-h-[44px] items-center gap-2"><input type="checkbox" style={check} checked={guides} onChange={e => setGuides(e.target.checked)} /> Show the points</label>
                </div>
                {six && face.auto === false && (
                  <label className="flex min-h-[44px] items-center gap-3 text-gray-700"><span>Fold at</span><input type="range" min={5} max={95} value={Math.round((face.split ?? 0.5) * 100)} onChange={e => put({ ...face, split: Number(e.target.value) / 100 })} className="min-w-0 flex-1" /><span className="w-10 text-right">{Math.round((face.split ?? 0.5) * 100)}%</span></label>
                )}
              </div>
            </details>
          </>
        )}
      </div>
    </div>
  )
}

/** A photo whose screen nobody has marked: tap its four corners, in any order. The ad appears only after that. */
export function ScreenPicker({ photo, kind, ratio, alt, stage, onPick }: { photo: string; kind: 'led' | 'print'; ratio: number; alt: string; stage?: React.CSSProperties; onPick: (f: Face) => void }) {
  const [taps, setTaps] = useState<Pt[]>([])
  const [bad, setBad] = useState(false)
  const img = useRef<HTMLImageElement>(null)
  const src = `/api/mockup/photo?u=${encodeURIComponent(photo)}`
  const tap = (e: React.MouseEvent) => {
    const el = img.current
    if (!el || !el.naturalWidth) return
    const r = el.getBoundingClientRect(), W = el.naturalWidth, H = el.naturalHeight
    const p: Pt = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]
    const next = [...taps, p]
    setBad(false)
    if (next.length < 4) { setTaps(next); return }
    const q = orderCorners(next, W, H)
    if (!q) { setTaps([]); setBad(true); return }
    let corners = q
    try {
      const c = document.createElement('canvas'); c.width = W; c.height = H
      const g = c.getContext('2d', { willReadFrequently: true })!; g.drawImage(el, 0, 0)
      const s = snapQuad(g.getImageData(0, 0, W, H), q.map(([x, y]) => [x * W, y * H] as Pt), Math.max(6, Math.round(W / 250))).quad.map(([x, y]) => [x / W, y / H] as Pt)
      if (orderCorners(s, W, H)) corners = s
    } catch { /* the tapped points stand */ }
    setTaps([]); onPick({ corners, edges: null, kind })
  }
  const btn = 'mw-tap inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-sm font-semibold'
  return (
    <div>
      <div className="relative mx-auto cursor-crosshair select-none" style={stage} onClick={tap}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={img} src={src} alt={alt} className="block h-auto w-full" draggable={false} />
        {taps.map(([x, y], i) => <span key={i} className="pointer-events-none absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-black bg-[#ffd400] text-xs font-bold text-black" style={{ left: `${x * 100}%`, top: `${y * 100}%` }}>{i + 1}</span>)}
      </div>
      <div className="relative flex flex-wrap items-center gap-x-4 gap-y-1 bg-white px-4 py-3">
        <p className="min-w-0 flex-1 basis-60 text-sm" role="status"><strong className="block text-base text-gray-900">{bad ? 'Those four points don’t make a screen. Tap its corners again.' : `Tap the four corners of the screen (${taps.length} of 4)`}</strong><span className="text-gray-600">Any order. You can move them afterwards.</span></p>
        {taps.length > 0 && <button type="button" onClick={() => setTaps(t => t.slice(0, -1))} className={`${btn} border border-gray-300 text-gray-700`}><Undo2 className="h-4 w-4" aria-hidden="true" /> Undo</button>}
        <button type="button" onClick={() => { const el = img.current; if (el?.naturalWidth) onPick(startingFace(ratio, { width: el.naturalWidth, height: el.naturalHeight }, kind)) }} className={`${btn} text-[#2563eb] hover:underline`}>Start in the middle instead</button>
      </div>
    </div>
  )
}
