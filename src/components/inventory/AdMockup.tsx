'use client'

// "See your ad here": the visitor drops a logo and a tagline, we build an ad
// (optional stock photo, generic layout, their colour) and put it on this
// billboard's real photo — or they upload their own finished creative, an image
// or a video, and it goes on the screen as is (letterboxed or cropped, never
// stretched; Rif, 11 Nov 2026). The page tells them the size to make it
// (spec.ts) and hands out a blank template at that size. A video gives a
// moving preview and a short recorded clip. Blurred until they register; the
// chosen version goes to the team only on "Send to our team". Everything
// happens in the browser; nothing is uploaded until they submit.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Upload, Image as ImageIcon, Palette, RefreshCw, Move, Lock, Mail, Send, Check, Unlock, Film, Download, Ruler, Wand2 } from 'lucide-react'
import type { PublicSite } from '@/lib/inventory/types'
import type { SiteContent } from '@/lib/inventory/siteContent'
import type { Face } from '@/lib/mockup/compose'
import { aspectFromSize, faceAspect, composeOnSite, drawCreative, drawOwnCreative, loadImage, mediaSize, sampleAccent, wordmark, type Media, type Template } from '@/lib/mockup/compose'
import { creativeSpec, fitReport, isDigitalSite, specSentence, templatePng, type Fit } from '@/lib/mockup/spec'
import { LeadForm, type LeadResult } from '../forms/LeadForm'
import { CornerEditor, ScreenPicker } from './CornerEditor'
import { parseFace } from '@/lib/mockup/screens'
import { rememberFace, rememberedFace } from '@/lib/mockup/placing'

type StockPhoto = { id: number; src: string; thumb: string; alt: string; credit: string; creditUrl: string }

const TEMPLATES: { id: Template; label: string }[] = [
  { id: 'band', label: 'Photo + band' }, { id: 'split', label: 'Split' }, { id: 'poster', label: 'Poster' },
]
const MAX_IMAGE_MB = 15, MAX_VIDEO_MB = 50, MAX_VIDEO_S = 30, CLIP_S = 10
const INDUSTRIES = ['Retail', 'Food & beverage', 'Property', 'Automotive', 'Finance', 'Telco & tech', 'Travel', 'Beauty', 'Entertainment', 'Education', 'Healthcare', 'Other']

export function AdMockup({ site, content }: { site: PublicSite; content: Pick<SiteContent, 'faceCorners' | 'faceEdges' | 'faceKind'> }) {
  const faceCorners = content.faceCorners
  const initialFace: Face | null = useMemo(() => faceCorners ? { corners: faceCorners, edges: content.faceEdges ?? null, kind: content.faceKind ?? (/led|digital|screen|panel|gantry/i.test(`${site.displayFormat} ${site.format}`) ? 'led' : 'print') } : null, [faceCorners, content.faceEdges, content.faceKind, site])
  // the visitor may nudge the corners for their own mock-up
  const [faceOverride, setFaceOverride] = useState<Face | null>(null)
  const [adjusting, setAdjusting] = useState(false)
  const [logo, setLogo] = useState<HTMLImageElement | null>(null)
  const [brand, setBrand] = useState('')
  const [logoName, setLogoName] = useState<string | null>(null)
  const [tagline, setTagline] = useState('')
  const [industry, setIndustry] = useState('')
  const [template, setTemplate] = useState<Template>('band')
  const [accent, setAccent] = useState('#2563eb')
  const [customAccent, setCustomAccent] = useState(false)
  const [photos, setPhotos] = useState<StockPhoto[]>([])
  const [photoId, setPhotoId] = useState<number | null>(null)
  const [photoImg, setPhotoImg] = useState<HTMLImageElement | null>(null)
  const [siteImg, setSiteImg] = useState<HTMLImageElement | null>(null)
  // Always on this site's own photo (Rif, 30 Nov 2026). Nobody has marked this screen yet? The visitor taps its
  // four corners and only then does the ad appear: never standing over whatever is in the middle of the photo.
  const listedAspect = aspectFromSize(site.size, /unipole|portrait|panel|kiosk/i.test(`${site.displayFormat} ${site.format}`) ? 0.6 : 2)
  const face = faceOverride ?? initialFace
  useEffect(() => { const f = parseFace(rememberedFace(site.id)); if (f) setFaceOverride(f as Face) }, [site.id])
  useEffect(() => { if (!faceOverride) return; const t = setTimeout(() => rememberFace(site.id, faceOverride), 400); return () => clearTimeout(t) }, [faceOverride, site.id])
  const [zoom, setZoom] = useState(1)
  const [searching, setSearching] = useState(false)
  const [preview, setPreview] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  // 'make': logo + tagline → our layout. 'own': their finished creative (image or video) as is.
  const [mode, setMode] = useState<'make' | 'own'>('make')
  const [own, setOwn] = useState<Media | null>(null)
  const [ownName, setOwnName] = useState<string | null>(null)
  const [ownTick, setOwnTick] = useState(0) // bumps when a video has its first frame
  const [fit, setFit] = useState<Fit>('letterbox')
  const [clip, setClip] = useState<string | null>(null) // data URL of the recorded clip
  const [recording, setRecording] = useState(false)
  const liveRef = useRef<HTMLCanvasElement | null>(null)
  const savingRef = useRef(false)
  const isVideo = !!own && 'videoWidth' in own // duck-typed: HTMLVideoElement does not exist during the server render
  const videoOk = isDigitalSite(site) // a printed board takes an image only
  // One mock-up per person: 'loading' → 'none' (not registered) | 'this' (this site unlocked) | 'other' (used on another site)
  type Owner = { name: string; email: string | null } | null
  const [access, setAccess] = useState<{ state: 'loading' | 'none' | 'this' | 'other'; siteName?: string; owner?: Owner; tester?: boolean }>({ state: 'loading' })
  const [thanks, setThanks] = useState<{ owner: Owner } | null>(null)
  const [sent, setSent] = useState<'idle' | 'sending' | 'done' | 'failed'>('idle')
  const [sentPopup, setSentPopup] = useState(false)
  useEffect(() => {
    fetch(`/api/mockup/access?site=${encodeURIComponent(site.id)}`).then(r => r.json()).then(j => setAccess({ state: j.state, siteName: j.siteName, owner: j.owner, tester: !!j.tester })).catch(() => setAccess({ state: 'none' }))
  }, [site.id])
  const unlocked = access.state === 'this'
  const cleanRef = useRef<string | null>(null)
  const creativeRef = useRef<HTMLCanvasElement | null>(null)

  // The creative takes the shape of the face in the photo, so it fills it exactly; the site's size is the fallback.
  const aspect = useMemo(() => siteImg && face ? faceAspect(face, siteImg.width, siteImg.height) : listedAspect, [siteImg, face, listedAspect])
  const shape = siteImg && siteImg.height > 0 ? siteImg.width / siteImg.height : 1.5
  const ready = mode === 'own' ? !!own : (!!tagline.trim() || !!logo || !!brand.trim())
  // What to upload: exact when the record has a resolution, else from the board size, else measured from the photo
  const spec = useMemo(() => creativeSpec({ resolution: site.specs?.resolution, size: site.size, face, photoW: siteImg?.width, photoH: siteImg?.height,
    formatFallback: /unipole|portrait|panel|kiosk/i.test(`${site.displayFormat} ${site.format}`) ? 0.6 : 2 }), [site, face, siteImg])
  const ownSize = useMemo(() => own ? mediaSize(own) : null, [own, ownTick]) // eslint-disable-line react-hooks/exhaustive-deps
  const fitInfo = ownSize && ownSize.width > 0 ? fitReport(ownSize, spec, fit) : null

  // The site photo, once
  useEffect(() => {
    if (!site.photos[0]) return
    loadImage(`/api/mockup/photo?u=${encodeURIComponent(site.photos[0])}`).then(setSiteImg).catch(() => setError('The site photo could not be loaded for the mock-up.'))
  }, [site.photos])

  const onLogo = async (file: File | undefined) => {
    if (!file) return
    if (file.size > 2 * 1024 * 1024) { setError('Please use a logo under 2 MB.'); return }
    const url = URL.createObjectURL(file)
    try {
      const img = await loadImage(url)
      setLogo(img); setLogoName(file.name); setError(null)
      if (!customAccent) setAccent(sampleAccent(img))
    } catch { setError('That file could not be read as an image.') }
  }

  const findPhotos = async () => {
    if (!tagline.trim() && !industry) return
    setSearching(true)
    try {
      const r = await fetch('/api/mockup/photos', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ tagline, industry }) })
      const j = await r.json().catch(() => ({ photos: [] }))
      setPhotos(j.photos ?? [])
      if (!j.photos?.length) { setPhotoId(null); setPhotoImg(null) }
    } finally { setSearching(false) }
  }

  const onOwnPhoto = async (file: File | undefined) => {
    if (!file) return
    if (file.size > 8 * 1024 * 1024) { setError('Please use a photo under 8 MB.'); return }
    try { setPhotoImg(await loadImage(URL.createObjectURL(file))); setPhotoId(-1); setError(null) } catch { setError('That file could not be read as an image.') }
  }

  const onOwnCreative = async (file: File | undefined) => {
    if (!file) return
    setClip(null)
    if (own && 'videoWidth' in own) { (own as HTMLVideoElement).pause(); (own as HTMLVideoElement).src = '' }
    const url = URL.createObjectURL(file)
    if (file.type.startsWith('video/')) {
      if (!videoOk) { setError(`${site.name} is a printed board, so it shows a still image. Upload an image instead.`); return }
      if (file.size > MAX_VIDEO_MB * 1024 * 1024) { setError(`Please use a video under ${MAX_VIDEO_MB} MB.`); return }
      const v = document.createElement('video')
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.src = url
      try {
        await new Promise<void>((res, rej) => { v.onloadedmetadata = () => res(); v.onerror = () => rej(new Error('video')) })
        if (v.duration > MAX_VIDEO_S) { setError(`Please use a video under ${MAX_VIDEO_S} seconds — a standard spot is 10 to 15.`); return }
        v.onloadeddata = () => setOwnTick(t => t + 1)
        await v.play().catch(() => undefined)
        setOwn(v); setOwnName(file.name); setError(null)
      } catch { setError('That video could not be read. Use an MP4 (H.264) or WebM file.') }
      return
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) { setError(`Please use an image under ${MAX_IMAGE_MB} MB.`); return }
    try { setOwn(await loadImage(url)); setOwnName(file.name); setError(null) } catch { setError('That file could not be read as an image.') }
  }
  const downloadTemplate = () => {
    const a = document.createElement('a'); a.href = templatePng(spec, site.name); a.download = `${site.slug}-template-${spec.width}x${spec.height}.png`; a.click()
  }

  const pickPhoto = async (p: StockPhoto | null) => {
    setPhotoId(p?.id ?? null)
    if (!p) { setPhotoImg(null); return }
    try { setPhotoImg(await loadImage(p.src)) } catch { setPhotoImg(null) }
  }

  // Render whenever an input changes
  const render = useCallback(() => {
    if (!ready || !siteImg || !face) { setPreview(null); cleanRef.current = null; return }
    try {
      const W = 1200, H = Math.round(1200 / aspect)
      const creative = creativeRef.current ?? (creativeRef.current = document.createElement('canvas'))
      if (mode === 'own' && own) {
        void ownTick // re-run once a video has its first frame
        // their file at the screen's own size; a video contributes its current frame as the still
        drawOwnCreative(creative, { width: spec.width, height: spec.height, media: own, fit })
      } else {
        // no logo file: the brand name becomes the wordmark, in the colour the layout's text uses
        const dark = (() => { const n = parseInt(accent.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255 < 0.5 })()
        const mark = logo ?? (brand.trim() ? wordmark(brand, template === 'poster' && photoImg ? '#ffffff' : dark ? '#ffffff' : '#111111') : null)
        drawCreative(creative, { width: W, height: Math.max(300, Math.min(H, 2000)), photo: photoImg, logo: mark, tagline: tagline.trim() || ' ', accent, template })
      }
      // zoomed in to place the points: drawn larger so the edges stay crisp (never what is sent)
      const out = composeOnSite(siteImg, creative, face, adjusting ? Math.min(2560, 1600 * Math.max(1, zoom)) : 1600)
      cleanRef.current = null
      if (!adjusting) cleanRef.current = out.toDataURL('image/png')
      setPreview(out.toDataURL('image/jpeg', 0.9))
      setError(null)
    } catch (e) {
      setError('Your browser could not build the preview. Try Chrome or Safari on a laptop.')
      console.error(e)
    }
  }, [ready, aspect, photoImg, logo, brand, tagline, accent, template, siteImg, face, mode, own, ownTick, fit, spec, adjusting, zoom])
  // while a point is dragged the ad follows at a steady pace, instead of waiting for the drag to stop
  const drawnAt = useRef(0)
  useEffect(() => { const t = setTimeout(() => { drawnAt.current = Date.now(); render() }, adjusting ? Math.max(0, 70 - (Date.now() - drawnAt.current)) : 150); return () => clearTimeout(t) }, [render, adjusting])

  // A video creative: the moving preview, drawn frame by frame onto the live canvas (about 15 fps)
  const live = isVideo && unlocked && !adjusting && !!siteImg && !!face
  useEffect(() => {
    if (!live || !own || !siteImg || !face) return
    const v = own as HTMLVideoElement
    const creative = document.createElement('canvas')
    let raf = 0, last = 0, stop = false
    v.play().catch(() => undefined)
    const tick = (t: number) => {
      if (stop) return
      raf = requestAnimationFrame(tick)
      if (t - last < (savingRef.current ? 33 : 66) || v.readyState < 2) return
      last = t
      try {
        drawOwnCreative(creative, { width: spec.width, height: spec.height, media: v, fit })
        const out = composeOnSite(siteImg, creative, face, savingRef.current ? 1600 : 1000)
        const c = liveRef.current; if (!c) return
        if (c.width !== out.width || c.height !== out.height) { c.width = out.width; c.height = out.height }
        c.getContext('2d')!.drawImage(out, 0, 0)
      } catch { stop = true }
    }
    raf = requestAnimationFrame(tick)
    return () => { stop = true; cancelAnimationFrame(raf) }
  }, [live, own, siteImg, face, spec, fit])

  // Record ~10 s of the live canvas: small enough (bitrate-capped) to ride along with "Send to our team"
  const recordClip = async () => {
    const c = liveRef.current; if (!c || recording || !isVideo) return
    const v = own as HTMLVideoElement
    const mime = ['video/webm;codecs=vp9', 'video/webm', 'video/mp4'].find(m => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m))
    if (!mime) { setError('Your browser cannot record the clip. Try Chrome or Safari on a laptop.'); return }
    setRecording(true); setClip(null)
    const stream = c.captureStream(15)
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 1_200_000 })
    const chunks: Blob[] = []
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data) }
    const done = new Promise<void>(res => { rec.onstop = () => res() })
    try { v.currentTime = 0 } catch { /* streams */ }
    rec.start(500)
    await new Promise(r => setTimeout(r, Math.min(CLIP_S, Math.max(3, v.duration || CLIP_S)) * 1000))
    rec.stop(); await done
    const blob = new Blob(chunks, { type: mime.split(';')[0] })
    const fr = new FileReader(); fr.onload = () => { setClip(fr.result as string); setRecording(false) }; fr.readAsDataURL(blob)
  }

  const registered = (r: LeadResult & { tester?: boolean }) => {
    setAccess({ state: 'this', siteName: site.name, owner: r.owner ?? null, tester: !!r.tester })
    if (!r.tester) setThanks({ owner: r.owner ?? null })
  }
  const saveFile = (href: string, name: string) => { const a = document.createElement('a'); a.href = href; a.download = name; a.click() }
  // One full play of the video at full quality, saved to this device (the short clip above is the one that is sent)
  const [saving, setSaving] = useState<number | null>(null)
  const [playing, setPlaying] = useState(true)
  const saveVideo = async () => {
    const c = liveRef.current; if (!c || saving !== null || recording || !isVideo) return
    const v = own as HTMLVideoElement
    const mime = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(m => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m))
    if (!mime) { setError('Your browser cannot record the video. Try Chrome or Safari on a laptop.'); return }
    setSaving(0)
    v.pause(); v.loop = false; savingRef.current = true
    await new Promise<void>(res => { v.onseeked = () => { v.onseeked = null; res() }; setTimeout(res, 2000); v.currentTime = 0 })
    const rec = new MediaRecorder(c.captureStream(30), { mimeType: mime, videoBitsPerSecond: 12_000_000 }), chunks: Blob[] = []
    rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data) }
    const stopped = new Promise<void>(res => { rec.onstop = () => res() })
    const prog = setInterval(() => setSaving(Math.round(100 * v.currentTime / (v.duration || 1))), 250)
    rec.start(500)
    await v.play().catch(() => undefined)
    await new Promise<void>(res => { v.addEventListener('ended', () => res(), { once: true }); setTimeout(res, ((v.duration || CLIP_S) + 4) * 1000) })
    rec.stop(); await stopped; clearInterval(prog); savingRef.current = false
    v.loop = true; v.play().catch(() => undefined); setPlaying(true); setSaving(null)
    const url = URL.createObjectURL(new Blob(chunks, { type: mime.split(';')[0] }))
    saveFile(url, `${site.slug}-mockup.${mime.includes('mp4') ? 'mp4' : 'webm'}`)
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }
  const sendUpdate = async () => {
    if (!cleanRef.current) return
    setSent('sending')
    const r = await fetch('/api/mockup/update', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ siteId: site.id, mockup: cleanRef.current, clip: clip ?? undefined }) }).catch(() => null)
    setSent(r?.ok ? 'done' : 'failed')
    if (r?.ok) setSentPopup(true)
  }

  const input = 'mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base focus:border-mw-blue-500 focus:outline-none'
  const chip = (on: boolean) => `mw-tap rounded-full border px-4 py-1.5 text-sm font-semibold ${on ? 'border-[#2563eb] bg-[#2563eb] text-white' : 'border-gray-200 bg-white text-gray-700'}`

  // The photo stays within the window: while placing the ad there is room for its buttons underneath.
  const stage = { maxWidth: `min(100%, calc(${unlocked && (adjusting || !face) ? 58 : 64}vh * ${shape.toFixed(4)}))` }
  const picking = unlocked && !face && !!site.photos[0] && !!siteImg
  const editing = !!(unlocked && adjusting && face && preview && site.photos[0])

  return (
    <div className="space-y-5">
      {/* The billboard first, across the whole width; the form underneath */}
      <div className={`relative overflow-hidden rounded-2xl bg-gray-100 ring-1 ring-gray-200 ${unlocked ? '' : 'min-h-[340px]'}`}>
        {siteImg && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={siteImg.src} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-70 blur-2xl" />
        )}
          {!unlocked && access.state !== 'loading' && (
          // the default look, before anything is typed too: the site behind glass until they register
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-white/70 p-6 text-center backdrop-blur-md">
            <Lock className="mb-3 h-8 w-8 text-[#2563eb]" aria-hidden="true" />
            {access.state === 'other' ? (
              <>
                <p className="max-w-sm text-sm font-semibold text-gray-900">You've already made a mock-up for {access.siteName}.</p>
                <p className="mt-1 max-w-sm text-sm text-gray-600">Want to see your ad on {site.name} too? {access.owner?.name ? <>{access.owner.name} can do that for you{access.owner.email ? <>: <a className="underline" href={`mailto:${access.owner.email}`}>{access.owner.email}</a></> : '.'}</> : 'Our team can do that for you.'}</p>
              </>
            ) : (
              <>
                <p className="max-w-sm text-sm font-semibold text-gray-900">Your ad is ready to see on {site.name}.</p>
                <p className="mt-1 max-w-sm text-sm text-gray-600">Register once and we'll show it here, email it to you, and put you in touch with the person who can book this site.</p>
                <button type="button" onClick={() => setFormOpen(true)} className="mw-tap mt-4 inline-flex items-center gap-2 rounded-lg bg-[#2563eb] px-5 py-2.5 font-semibold text-white hover:bg-[#1d4ed8]">Show my mock-up</button>
              </>
            )}
          </div>
        )}
        {picking ? (
          <ScreenPicker photo={site.photos[0]} kind={isDigitalSite(site) ? 'led' : 'print'} ratio={listedAspect} alt={site.name} stage={stage} onPick={f => { setFaceOverride(f); setAdjusting(true) }} />
        ) : live ? (
          <canvas ref={liveRef} className="relative mx-auto block h-auto w-full" style={stage} aria-label={`Moving preview of your video on ${site.name}`} />
        ) : editing ? (
          // the points sit on the mock-up itself; dragging re-renders it live
          <CornerEditor photo={site.photos[0]} face={face!} onChange={setFaceOverride} onZoom={setZoom} onDone={() => setAdjusting(false)} stage={stage}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview!} alt={`Preview of your ad on ${site.name}`} className="block h-auto w-full" draggable={false} />
          </CornerEditor>
        ) : preview || siteImg ? (
          <div className="relative mx-auto" style={{ ...stage, aspectRatio: `${shape}` }}>
            {/* the site's own photo stands here until there is an ad to put on it */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview ?? siteImg!.src} alt={preview ? `Preview of your ad on ${site.name}` : site.name} className={`block h-full w-full ${unlocked ? '' : 'blur-xl'}`} />
            {unlocked && !preview && (
              <p className="absolute inset-x-0 bottom-0 bg-black/65 px-4 py-3 text-center text-sm font-semibold text-white">{mode === 'own' ? 'Screen placed. Upload your image or video below to see it here.' : 'Screen placed. Type a tagline or add your logo below to see your ad here.'}</p>
            )}
          </div>
        ) : (
          <div className="flex aspect-[3/2] items-center justify-center p-6 text-gray-500" style={{ maxHeight: '72vh', width: '100%' }}><ImageIcon className="h-10 w-10 text-gray-300" aria-hidden="true" /></div>
        )}
      </div>

      {unlocked && preview && !editing && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="button" onClick={() => setAdjusting(true)} className="mw-tap inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-700 hover:border-[#2563eb]"><Move className="h-4 w-4" aria-hidden="true" /> Adjust the fit</button>
          <p className="text-xs text-gray-500">A preview of how your creative would look on this site. Final artwork is produced to the site’s specifications.</p>
        </div>
      )}

      {/* The ad */}
      <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
        <div className="mb-5 max-w-lg">
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-gray-100 p-1" role="tablist" aria-label="How to make the ad">
          <button type="button" role="tab" aria-selected={mode === 'make'} onClick={() => setMode('make')} className={`mw-tap inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold ${mode === 'make' ? 'bg-white text-[#2563eb] shadow' : 'text-gray-600'}`}><Wand2 className="h-4 w-4" aria-hidden="true" /> Make an ad</button>
          <button type="button" role="tab" aria-selected={mode === 'own'} onClick={() => setMode('own')} className={`mw-tap inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold ${mode === 'own' ? 'bg-white text-[#2563eb] shadow' : 'text-gray-600'}`}><Film className="h-4 w-4 flex-shrink-0" aria-hidden="true" /> <span>Use my own<span className="hidden sm:inline"> creative</span></span></button>
        </div>
        </div>
        {mode === 'own' && (
          <div className="grid items-start gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-mw-blue-100 bg-mw-blue-50/60 p-4">
              <p className="flex items-start gap-2 text-sm text-gray-800"><Ruler className="mt-0.5 h-4 w-4 flex-shrink-0 text-[#2563eb]" aria-hidden="true" /><span>{videoOk ? specSentence(spec, site.name) : specSentence(spec, site.name).replace('an image or video', 'an image').replace('Upload an image or video', 'Upload an image')}</span></p>
              <button type="button" onClick={downloadTemplate} className="mw-tap mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#2563eb] hover:underline"><Download className="h-4 w-4" aria-hidden="true" /> Download a blank template ({spec.width} × {spec.height} px)</button>
            </div>
            <label className="flex cursor-pointer items-center gap-3 rounded-lg border-2 border-dashed border-gray-300 px-4 py-4 hover:border-mw-blue-400">
              <Upload className="h-5 w-5 flex-shrink-0 text-[#2563eb]" aria-hidden="true" />
              <span className="text-sm text-gray-700">{ownName ?? (videoOk ? `Upload an image (under ${MAX_IMAGE_MB} MB) or a video (MP4/WebM, under ${MAX_VIDEO_S} s and ${MAX_VIDEO_MB} MB)` : `Upload an image (under ${MAX_IMAGE_MB} MB). This is a printed board, so no video.`)}</span>
              <input type="file" accept={videoOk ? 'image/png,image/jpeg,image/webp,video/mp4,video/webm,video/quicktime' : 'image/png,image/jpeg,image/webp'} className="sr-only" onChange={e => onOwnCreative(e.target.files?.[0])} />
            </label>
            {fitInfo && (
              <div>
                <p className={`text-sm ${fitInfo.kind === 'exact' ? 'text-emerald-700' : 'text-gray-700'}`}>{fitInfo.text}</p>
                {fitInfo.kind !== 'exact' && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button type="button" aria-pressed={fit === 'letterbox'} onClick={() => setFit('letterbox')} className={chip(fit === 'letterbox')}>Keep whole (black bars)</button>
                    <button type="button" aria-pressed={fit === 'fill'} onClick={() => setFit('fill')} className={chip(fit === 'fill')}>Fill the screen (crop)</button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {mode === 'make' && (
          <div className="grid items-start gap-x-6 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
        <label className="block">
          <span className="text-sm font-semibold text-gray-700">Your tagline</span>
          <input value={tagline} onChange={e => setTagline(e.target.value.slice(0, 60))} placeholder="e.g. Fresh coffee, 2 minutes from here" className={input} />
          <span className="mt-1 block text-xs text-gray-500">{60 - tagline.length} characters left</span>
        </label>
        <div>
          <span className="text-sm font-semibold text-gray-700">Your logo</span>
          <label className="mt-1 flex cursor-pointer items-center gap-3 rounded-lg border-2 border-dashed border-gray-300 min-h-[46px] px-4 py-2 hover:border-mw-blue-400">
            <Upload className="h-5 w-5 flex-shrink-0 text-[#2563eb]" aria-hidden="true" />
            <span className="text-sm text-gray-700">{logoName ? logoName : 'PNG, SVG or JPG, under 2 MB'}</span>
            <input type="file" accept="image/png,image/svg+xml,image/jpeg,image/webp" className="sr-only" onChange={e => onLogo(e.target.files?.[0])} />
          </label>
          <p className="mt-1 text-xs text-gray-500">Stays on your device until you download.</p>
        </div>
        <label className="block">
          <span className="text-sm font-semibold text-gray-700">{logo ? 'Your brand name' : 'No logo? Type your brand name'}</span>
          <input value={brand} onChange={e => setBrand(e.target.value.slice(0, 30))} disabled={!!logo} placeholder="e.g. Jaosamut" className={`${input} disabled:bg-gray-50 disabled:text-gray-400`} />
          <span className="mt-1 block text-xs text-gray-500">{logo ? 'Your logo is used instead.' : 'We\'ll set it as a wordmark where the logo would go.'}</span>
        </label>
        <div>
          <span className="text-sm font-semibold text-gray-700">Background photo <span className="font-normal text-gray-400">(optional)</span></span>
          <div className="mt-1 flex gap-2">
            <select value={industry} onChange={e => setIndustry(e.target.value)} className={`${input} mt-0 flex-1`} aria-label="Industry">
              <option value="">Industry…</option>
              {INDUSTRIES.map(i => <option key={i}>{i}</option>)}
            </select>
            <button type="button" onClick={findPhotos} disabled={searching || (!tagline.trim() && !industry)} className="mw-tap inline-flex items-center gap-2 rounded-lg bg-[#2563eb] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
              {searching ? <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" /> : <ImageIcon className="h-4 w-4" aria-hidden="true" />} Find photos
            </button>
          </div>
          {photos.length > 0 && (
            <ul className="mt-3 grid grid-cols-4 gap-2">
              <li><button type="button" onClick={() => pickPhoto(null)} aria-pressed={photoId === null} className={`mw-tap flex aspect-[4/3] w-full items-center justify-center rounded-lg border-2 text-xs font-semibold ${photoId === null ? 'border-[#2563eb]' : 'border-gray-200'}`} style={{ background: accent, color: '#fff' }}>No photo</button></li>
              {photos.slice(0, 3).map(p => (
                <li key={p.id}>
                  <button type="button" onClick={() => pickPhoto(p)} aria-pressed={photoId === p.id} title={p.alt} className={`mw-tap block aspect-[4/3] w-full overflow-hidden rounded-lg border-2 ${photoId === p.id ? 'border-[#2563eb]' : 'border-gray-200'}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.thumb} alt={p.alt} className="h-full w-full object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-sm font-semibold text-[#2563eb] hover:underline">
            <Upload className="h-4 w-4" aria-hidden="true" /> or upload your own photo
            <input type="file" accept="image/*" className="sr-only" onChange={e => onOwnPhoto(e.target.files?.[0])} />
          </label>
          {photos.length > 0 && photoId != null && photoId !== -1 && (
            <p className="mt-1 text-xs text-gray-500">Photo by {photos.find(p => p.id === photoId)?.credit} on <a className="underline" href={photos.find(p => p.id === photoId)?.creditUrl} target="_blank" rel="noopener">Pexels</a></p>
          )}
        </div>
        <div>
          <span className="text-sm font-semibold text-gray-700">Layout</span>
          <div className="mt-1 flex min-h-[46px] flex-wrap items-center gap-2">
            {TEMPLATES.map(t => <button key={t.id} type="button" aria-pressed={template === t.id} onClick={() => setTemplate(t.id)} className={chip(template === t.id)}>{t.label}</button>)}
          </div>
        </div>
        <label className="block">
          <span className="flex items-center gap-2 text-sm font-semibold text-gray-700"><Palette className="h-4 w-4 text-[#2563eb]" aria-hidden="true" /> Colour</span>
          <span className="mt-1 flex min-h-[46px] items-center gap-3">
            <input type="color" value={accent} onChange={e => { setAccent(e.target.value); setCustomAccent(true) }} className="mw-tap h-11 w-14 cursor-pointer rounded border border-gray-300 bg-white p-1" aria-label="Accent colour" />
            <span className="text-xs text-gray-500">{customAccent ? 'Your pick' : logo ? 'Taken from your logo' : 'Default'}</span>
          </span>
        </label>
          </div>
        )}
        {error && <p className="mt-4 text-sm text-red-600" role="alert">{error}</p>}
      </div>

        {unlocked && isVideo && preview && !adjusting && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="button" onClick={recordClip} disabled={recording || !live} className="mw-tap inline-flex items-center gap-2 rounded-lg bg-[#1B1E2B] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
              {recording ? <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Film className="h-4 w-4" aria-hidden="true" />} {recording ? `Recording ${CLIP_S} seconds…` : clip ? 'Record the clip again' : `Record a ${CLIP_S}-second clip`}
            </button>
            {clip && <a href={clip} download={`${site.slug}-mockup-clip.${clip.startsWith('data:video/mp4') ? 'mp4' : 'webm'}`} className="mw-tap inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:border-mw-blue-400"><Download className="h-4 w-4" aria-hidden="true" /> Download the clip</a>}
            <span className="text-xs text-gray-500">{clip ? 'The clip goes with “Send to our team”.' : 'Record once; the clip is attached when you send.'}</span>
          </div>
        )}
        {unlocked && preview && !adjusting && (
          <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => cleanRef.current && saveFile(cleanRef.current, `${site.slug}-mockup.png`)} className="mw-tap inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:border-[#2563eb]"><Download className="h-4 w-4" aria-hidden="true" /> Save still (PNG)</button>
            {live && <button type="button" onClick={saveVideo} disabled={saving !== null || recording} className="mw-tap inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:border-[#2563eb] disabled:opacity-50"><Film className="h-4 w-4" aria-hidden="true" /> {saving !== null ? `Recording ${saving}%` : 'Save video'}</button>}
            {live && <button type="button" onClick={() => { const v = own as HTMLVideoElement; if (v.paused) { v.play().catch(() => undefined); setPlaying(true) } else { v.pause(); setPlaying(false) } }} disabled={saving !== null} className="mw-tap inline-flex items-center rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:border-[#2563eb] disabled:opacity-50">{playing ? 'Pause' : 'Play'}</button>}
          </div>
          <button type="button" onClick={sendUpdate} disabled={sent === 'sending'} aria-live="polite"
            className="mw-tap flex w-full flex-1 basis-80 items-center gap-3 rounded-xl border-2 border-[#2563eb] bg-white px-5 py-4 text-left text-[#2563eb] transition-colors hover:bg-mw-blue-50 disabled:opacity-60">
            <span className="inline-flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-mw-blue-50"><Send className="h-5 w-5" aria-hidden="true" /></span>
            <span className="flex-1">
              <span className="block text-base font-bold">{sent === 'sending' ? 'Sending…' : sent === 'done' ? 'Sent — check your inbox' : sent === 'failed' ? 'Could not send — try again' : 'Send to our team'}</span>
              <span className="block text-sm text-gray-600">{sent === 'done' ? 'You can keep editing and send a new version any time.' : 'We email you this exact version, with the details of the person who books this site.'}</span>
            </span>
          </button>
          </div>
        )}

      <LeadForm open={formOpen} onClose={() => setFormOpen(false)} onSuccess={registered} closeOnSuccess purpose="mockup" country={site.countryName} siteId={site.id} siteName={site.name}
        onAlreadyUsed={info => setAccess({ state: 'other', siteName: info.siteName, owner: info.owner ?? null })}
        mockupDataUrl={cleanRef.current} title="See your ad on this screen"
        intro={<>One registration shows you your ad on <strong>{site.name}</strong>, emails it to you, and connects you with the person who books this site.</>}
        submitLabel="Show my mock-up" />

      {thanks && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="mockup-thanks-title" onClick={e => { if (e.target === e.currentTarget) setThanks(null) }}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <span className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><Unlock className="h-6 w-6" aria-hidden="true" /></span>
            <h2 id="mockup-thanks-title" className="text-xl font-bold text-[#2563eb]">Your mock-up is unlocked</h2>
            <p className="mt-2 text-gray-700">See your ad on {site.name} below. Change the words, logo, photo or layout as often as you like.</p>
            <ol className="mt-4 space-y-3 text-sm text-gray-700">
              <li className="flex gap-3"><span className="inline-flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-[#2563eb] text-xs font-bold text-white">1</span><span>Use <strong>Adjust the fit</strong> if the ad isn't sitting exactly on the screen.</span></li>
              <li className="flex gap-3"><span className="inline-flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-[#2563eb] text-xs font-bold text-white">2</span><span>When you're happy, press <strong>Send to our team</strong>: we email you that version{thanks.owner?.name ? <> together with the details of <strong>{thanks.owner.name}</strong>, who books this site</> : <> with the details of the person who books this site</>}.</span></li>
            </ol>
            <button type="button" onClick={() => setThanks(null)} className="mw-tap mt-5 w-full rounded-lg bg-[#2563eb] px-4 py-2.5 font-semibold text-white hover:bg-[#1d4ed8]">Show me my ad</button>
          </div>
        </div>
      )}

      {sentPopup && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-labelledby="mockup-sent-title" onClick={e => { if (e.target === e.currentTarget) setSentPopup(false) }}>
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <span className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-mw-blue-50 text-[#2563eb]"><Mail className="h-6 w-6" aria-hidden="true" /></span>
            <h2 id="mockup-sent-title" className="text-xl font-bold text-[#2563eb]">Sent — check your inbox</h2>
            <p className="mt-2 text-gray-700">This version of your ad on {site.name} is on its way to your email{access.owner?.name ? <>, together with a note from <strong>{access.owner.name}</strong>{access.owner.email ? <> ({access.owner.email})</> : null}, who looks after this site</> : ', with the details of the person who books this site'}.</p>
            <p className="mt-2 text-sm text-gray-600">Changed your mind? Keep editing and send again.</p>
            <button type="button" onClick={() => setSentPopup(false)} className="mw-tap mt-5 w-full rounded-lg bg-[#2563eb] px-4 py-2.5 font-semibold text-white hover:bg-[#1d4ed8]">Done</button>
          </div>
        </div>
      )}
    </div>
  )
}
