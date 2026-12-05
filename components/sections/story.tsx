"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { CheckIcon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { container } from "@/components/basic/primitives"
import { WaitlistButton } from "@/components/waitlist/waitlist"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { REDROCK, MULHOLLAND, TONE } from "@/lib/route"
import { cn } from "@/lib/utils"
import { mailto } from "@/lib/site"
import { useInView, useNear } from "@/lib/use-in-view"

/* The rest of the home page. Claims stay inside what is true today
   (PRODUCT.md): alerts within seconds, readings from the car, nothing
   invented. No supported-model list, no pricing, no customer names. Values
   that don't come from the recorded drive are labelled "Example". */

const heading = "text-balance text-[clamp(2.25rem,4vw,3.5rem)] font-medium leading-[1.02] tracking-[-0.03em] text-foreground"
const lede = "max-w-[600px] text-pretty text-[17px] leading-[1.6] text-muted-foreground"

/* ── What it catches ──────────────────────────────────────────────────── */

const CATALOGUE: { kind: string; title: string }[] = [
  { kind: "launch", title: "Launch-control starts" },
  { kind: "over_rev", title: "Over-revving" },
  { kind: "hard_brake", title: "Hard braking" },
  { kind: "hard_corner", title: "Hard cornering" },
  { kind: "traction_loss", title: "Slides" },
  { kind: "burnout", title: "Burnouts" },
  { kind: "donut", title: "Donuts" },
  { kind: "impact", title: "Impacts" },
]

/** The reading that shows each kind of event best. */
const CHANNEL: Record<string, { label: string; unit: string; get: (r: { mph: number; rpm: number; g: number }) => number; fmt: (v: number) => string }> = {
  rpm: { label: "Engine speed", unit: "rpm", get: (r) => r.rpm, fmt: (v) => Math.round(v).toLocaleString("en-US") },
  g: { label: "Force on the car", unit: "g", get: (r) => r.g, fmt: (v) => v.toFixed(2) },
  mph: { label: "Speed", unit: "mph", get: (r) => r.mph, fmt: (v) => String(Math.round(v)) },
}
const channelFor = (kind: string) => (["over_rev", "launch", "burnout"].includes(kind) ? CHANNEL.rpm : ["hard_corner", "traction_loss", "hard_brake"].includes(kind) ? CHANNEL.g : CHANNEL.mph)

function useCountUp(target: number, key: string, delay = 300, ms = 1200) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { const id = requestAnimationFrame(() => setV(target)); return () => cancelAnimationFrame(id) }
    let raf = 0; const t0 = performance.now() + delay
    const tick = (t: number) => {
      const x = Math.min(1, Math.max(0, (t - t0) / ms))
      setV(target * (1 - Math.pow(1 - x, 3)))
      if (x < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, key, delay, ms])
  return v
}

/** Clips of each event, rendered from a vehicle physics simulation of the car (real-time
    motion, seamless loops). Kinds without a clip yet show the reading from an example
    drive instead. Each has <kind>.mp4, a first-frame poster and a mid-event still. */
const CLIPS = new Set(["launch", "hard_brake", "hard_corner", "traction_loss", "donut", "burnout", "impact"])

function EventChart({ kind }: { kind: string }) {
  // The reading around this event in whichever example drive has one.
  const drive = [REDROCK, MULHOLLAND].find((d) => d.events.some((e) => e.kind === kind))
  const e = drive?.events.find((x) => x.kind === kind)
  const ch = channelFor(kind)
  const peak = drive && e ? ch.get(drive.readingAt(e.at)) : 0
  const shown = useCountUp(peak, kind)
  if (!drive || !e) return (
    <div className="absolute inset-0 grid place-items-center px-8 text-center text-[15px] text-muted-foreground">
      <p className="max-w-[420px]">Neither example drive includes this one, so there&apos;s no chart to show. The rule is the same.</p>
    </div>
  )
  const from = Math.max(0, e.at - 0.05), to = Math.min(1, e.at + 0.03), n = 140
  const vals = Array.from({ length: n + 1 }, (_, i) => ch.get(drive.readingAt(from + ((to - from) * i) / n)))
  const max = Math.max(...vals) * 1.15 || 1
  const y = (v: number) => 300 - (v / max) * 270
  const pts = vals.map((v, i) => `${((i / n) * 800).toFixed(1)},${y(v).toFixed(1)}`).join(" ")
  const x = ((e.at - from) / (to - from)) * 800
  const ei = Math.round((x / 800) * n), w = 10
  const hot = vals.slice(Math.max(0, ei - w), ei + w + 1).map((v, k) => `${(((Math.max(0, ei - w) + k) / n) * 800).toFixed(1)},${y(v).toFixed(1)}`).join(" ")
  const tone = TONE[e.severity]
  return (
    <figure className="absolute inset-0 flex flex-col px-5 pb-4 pt-5 sm:px-8 sm:pb-6 sm:pt-7">
      <div>
        <div className="text-[13px] text-muted-foreground">{ch.label}</div>
        <div className="mt-1 text-[clamp(2.5rem,5vw,4rem)] font-medium leading-none tracking-[-0.04em] tabular-nums text-foreground">
          {ch.fmt(shown)}<span className="ml-1.5 text-[0.4em] font-normal tracking-normal text-muted-foreground">{ch.unit}</span>
        </div>
      </div>
      <div className="relative mt-4 min-h-0 flex-1">
        <svg viewBox="0 0 800 300" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" role="img" aria-label={`${ch.label} around this event in an example drive, peaking at ${ch.fmt(peak)} ${ch.unit}`}>
          <defs>
            <filter id="ev-glow" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
            <linearGradient id="ev-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={tone} stopOpacity="0.22" /><stop offset="1" stopColor={tone} stopOpacity="0" /></linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((g) => <line key={g} x1="0" x2="800" y1={300 * g} y2={300 * g} stroke="currentColor" strokeOpacity="0.06" className="text-foreground" />)}
          <polygon points={`0,300 ${pts} 800,300`} fill="url(#ev-fill)" />
          <polyline className="ev-draw text-foreground" pathLength={1} points={pts} fill="none" stroke="currentColor" strokeOpacity="0.85" strokeWidth="2.25" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          <polyline className="ev-hot" points={hot} fill="none" stroke={tone} strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" filter="url(#ev-glow)" />
          <g className="ev-mark"><line x1={x} x2={x} y1="0" y2="300" stroke={tone} strokeWidth="1.5" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" /></g>
        </svg>
        {/* The moment the rule matched: kept outside the stretched SVG so it stays round. */}
        <span className="ev-mark pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: `${(x / 800) * 100}%`, top: `${(y(peak) / 300) * 100}%`, background: tone }}>
          <span className="ev-ping absolute inset-0 rounded-full" style={{ background: tone }} />
        </span>
      </div>
      <figcaption className="mt-3 text-[12px] text-muted-foreground">Example drive, {drive.place}</figcaption>
    </figure>
  )
}

const DWELL = 6500
const FADE = 700

/** The signals Canary weighs for each event, read live off the clip: each frame of the video
    is a frame of the Blender scene behind it, and public/events/<kind>.json holds that scene's
    readings frame by frame (event-clips: tools/telemetry.py, then tools/tracks.py). The real
    rules weigh these and more; `raise` marks the frame the rule matches. */
type Signal = { key: string; label: string; source: string; unit?: string; max: number; dp?: number; switch?: [string, string] }
const CORE = "in the Core", CAN = "from the car’s network"
const SIGNALS: Record<string, Signal[]> = {
  launch: [
    { key: "brake", label: "Brake pedal", source: `Brake pressure, ${CAN}`, unit: "%", max: 100 },
    { key: "thr", label: "Accelerator", source: `Pedal position, ${CAN}`, unit: "%", max: 100 },
    { key: "rpm", label: "Engine speed", source: `Engine, ${CAN}`, unit: "rpm", max: 7500 },
    { key: "pull", label: "Forward force", source: `Accelerometer, ${CORE}`, unit: "g", max: 0.6, dp: 2 },
  ],
  hard_brake: [
    { key: "speed", label: "Speed", source: `Vehicle speed, ${CAN}`, unit: "mph", max: 60 },
    { key: "brake", label: "Brake pedal", source: `Brake pressure, ${CAN}`, unit: "%", max: 100 },
    { key: "decel", label: "Deceleration", source: `Accelerometer, ${CORE}`, unit: "g", max: 1.2, dp: 2 },
    { key: "lock", label: "Wheel lock", source: `ABS wheel-speed sensors, ${CAN}`, max: 1, switch: ["None", "Locked"] },
  ],
  hard_corner: [
    { key: "lat", label: "Sideways force", source: `Accelerometer, ${CORE}`, unit: "g", max: 1.6, dp: 2 },
    { key: "yaw", label: "Rotation rate", source: `Gyroscope, ${CORE}`, unit: "°/s", max: 120 },
    { key: "speed", label: "Speed", source: `Vehicle speed, ${CAN}`, unit: "mph", max: 60 },
    { key: "steer", label: "Steering angle", source: `Steering-angle sensor, ${CAN}`, unit: "°", max: 540 },
  ],
  traction_loss: [
    { key: "slip", label: "Slide angle", source: `Heading against direction of travel, ${CORE}`, unit: "°", max: 50 },
    { key: "yaw", label: "Rotation rate", source: `Gyroscope, ${CORE}`, unit: "°/s", max: 120 },
    { key: "lat", label: "Sideways force", source: `Accelerometer, ${CORE}`, unit: "g", max: 1.6, dp: 2 },
    { key: "steer", label: "Steering angle", source: `Steering-angle sensor, ${CAN}`, unit: "°", max: 540 },
  ],
  burnout: [
    { key: "rear", label: "Rear wheel speed", source: `ABS wheel-speed sensors, ${CAN}`, unit: "mph", max: 50 },
    { key: "front", label: "Front wheel speed", source: `ABS wheel-speed sensors, ${CAN}`, unit: "mph", max: 50 },
    { key: "gps", label: "GPS speed", source: `GPS, ${CORE}`, unit: "mph", max: 50 },
  ],
  donut: [
    { key: "speed", label: "Speed", source: `Vehicle speed, ${CAN}`, unit: "mph", max: 50 },
    { key: "rear", label: "Rear wheel speed", source: `ABS wheel-speed sensors, ${CAN}`, unit: "mph", max: 50 },
    { key: "thr", label: "Accelerator", source: `Pedal position, ${CAN}`, unit: "%", max: 100 },
    { key: "steer", label: "Steering angle", source: `Steering-angle sensor, ${CAN}`, unit: "°", max: 540 },
  ],
  impact: [
    { key: "g", label: "G-force", source: `Accelerometer, ${CORE}`, unit: "g", max: 4, dp: 2 },
    { key: "wheel", label: "Vehicle speed", source: `Wheel-speed sensors, ${CAN}`, unit: "mph", max: 50 },
    { key: "gps", label: "GPS speed", source: `GPS, ${CORE}`, unit: "mph", max: 50 },
  ],
  over_rev: [
    { key: "rpm", label: "Engine speed", source: `Engine, ${CAN}`, unit: "rpm", max: 7500 },
    { key: "gear", label: "Gear", source: `Transmission, ${CAN}`, max: 8 },
  ],
}
type Track = { fps: number; frames: number; raise: number; signals: { key: string; values: number[] }[] }

function useReducedMotion() {
  const [r, setR] = useState(false)
  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)")
    const f = () => setR(m.matches); f()
    m.addEventListener("change", f); return () => m.removeEventListener("change", f)
  }, [])
  return r
}

const fmtVal = (v: number, dp = 0) => dp ? v.toFixed(dp) : Math.round(v).toLocaleString("en-US")

export function Events() {
  const [i, setI] = useState(0)
  const [auto, setAuto] = useState(true)
  const [hold, setHold] = useState(false)
  const [tracks, setTracks] = useState<Record<string, Track>>({})
  const box = useRef<HTMLElement>(null)
  const inView = useInView(box, 0.3)
  // Clips and their posters (about 5 MB together) load only once the section is close.
  const near = useNear(box, "800px")
  const reduced = useReducedMotion()
  const vids = useRef<Record<string, HTMLVideoElement | null>>({})
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const live = useRef<HTMLDivElement>(null)        // the rule panel: meters, states and the verdict
  const tabBar = useRef<HTMLSpanElement | null>(null)
  const timeBar = useRef<HTMLSpanElement>(null)
  const sel = CATALOGUE[i]
  const clip = CLIPS.has(sel.kind)
  const sigs = SIGNALS[sel.kind]
  const track = tracks[sel.kind]
  const nextKind = CATALOGUE[(i + 1) % CATALOGUE.length].kind
  const advancing = auto && inView && !hold && !reduced

  // The readings behind each clip (about 3 KB each), fetched once the section is near.
  useEffect(() => {
    if (!inView || Object.keys(tracks).length) return
    let gone = false
    Promise.all([...CLIPS].map((k) => fetch(`/events/${k}.json`).then((r) => (r.ok ? r.json() : null)).then((j) => [k, j] as const).catch(() => [k, null] as const)))
      .then((all) => { if (!gone) setTracks(Object.fromEntries(all.filter(([, j]) => j))) })
    return () => { gone = true }
  }, [inView, tracks])

  // Only the selected clip plays, and only while the section is on screen. A newly picked
  // clip starts from its first frame (an empty road) and fades in over the last one,
  // which keeps playing until it has faded out.
  useEffect(() => {
    const timers: number[] = []
    for (const [k, v] of Object.entries(vids.current)) {
      if (!v) continue
      v.muted = true
      if (k === sel.kind && inView && !reduced) {
        if (v.paused) v.play().catch(() => {})
      } else if (!v.paused) {
        timers.push(window.setTimeout(() => { v.pause(); if (k !== sel.kind) v.currentTime = 0 }, k === sel.kind ? 0 : FADE))
      }
    }
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [sel.kind, inView, reduced])

  // The meters follow the clip frame by frame: each frame of the video is a frame of the
  // simulation, so the reading shown is the reading at that moment. Written straight to the
  // DOM (no re-render per frame). With reduced motion the poster is the still at 42 % of the
  // clip, and the meters hold at that frame.
  useEffect(() => {
    const panel = live.current
    if (!clip || !track || !panel) return
    const v = vids.current[sel.kind]
    const rows = Array.from(panel.querySelectorAll<HTMLElement>("[data-sig]"))
    const byKey = Object.fromEntries(track.signals.map((t) => [t.key, t.values]))
    let last = -1, lastT = 0, raf = 0
    const paint = (f: number) => {
      if (f === last) return
      last = f
      rows.forEach((row) => {
        const cfg = sigs.find((x) => x.key === row.dataset.sig); const vals = byKey[row.dataset.sig ?? ""]
        if (!cfg || !vals) return
        const val = vals[f] ?? 0
        const fill = row.querySelector<HTMLElement>("[data-fill]")
        if (fill) fill.style.transform = `scaleX(${Math.min(1, val / cfg.max)})`
        const out = row.querySelector<HTMLElement>("[data-val]")
        if (out) out.textContent = cfg.switch ? cfg.switch[val >= 0.5 ? 1 : 0] : fmtVal(val, cfg.dp)
      })
      panel.dataset.raised = f + 1 >= track.raise ? "1" : "0"
      const p = `scaleX(${(f + 1) / track.frames})`
      if (timeBar.current) timeBar.current.style.transform = p
      if (tabBar.current) tabBar.current.style.transform = p
    }
    if (reduced || !v) { paint(Math.min(track.frames - 1, Math.floor(track.frames * 0.42))); return }
    const tick = () => {
      const f = Math.max(0, Math.min(track.frames - 1, Math.floor(v.currentTime * track.fps + 0.001)))
      // A clip moves on after it has played through once.
      if (v.currentTime + 0.25 < lastT && advancing) { setI((n) => (n + 1) % CATALOGUE.length); return }
      lastT = v.currentTime
      paint(f)
      raf = requestAnimationFrame(tick)
    }
    paint(0)
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [sel.kind, clip, track, sigs, reduced, advancing])

  // Over-revving has no clip yet: its chart stays up for a fixed time.
  useEffect(() => {
    if (clip || !advancing) return
    const id = window.setTimeout(() => setI((n) => (n + 1) % CATALOGUE.length), DWELL)
    return () => window.clearTimeout(id)
  }, [clip, advancing, i])

  // On phones the tabs are a sideways strip: keep the selected one in view.
  const rail = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const ul = rail.current; const li = tabs.current[i]
    if (!ul || !li || ul.scrollWidth <= ul.clientWidth) return
    ul.scrollTo({ left: li.offsetLeft - (ul.clientWidth - li.offsetWidth) / 2, behavior: reduced ? "auto" : "smooth" })
  }, [i, reduced])

  const pick = (n: number, focus = false) => {
    const k = (n + CATALOGUE.length) % CATALOGUE.length
    setI(k); setAuto(false)
    if (focus) tabs.current[k]?.focus()
  }
  const onKey = (e: React.KeyboardEvent) => {
    const m: Record<string, number> = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: CATALOGUE.length - 1 }
    if (e.key in m) { e.preventDefault(); pick(m[e.key], true) }
  }
  const raiseAt = track ? (track.raise - 0.5) / track.frames : null
  const roundBtn = "grid size-11 place-items-center rounded-full border border-border text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"

  return (
    <section ref={box} id="events" className="scroll-mt-20 bg-background py-28 lg:py-36">
      <div className={container}>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-end">
          <h2 className={`${heading} max-w-[620px]`}>What it catches, and exactly why</h2>
          <p className={`${lede} lg:justify-self-end`}>Each event comes from a rule you can read. No black box decides your car was abused; the readings do, and you can check them.</p>
        </div>

        <div className="mt-14" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
          {/* The events, as tabs */}
          <div className="flex flex-col gap-4 border-t border-border lg:flex-row lg:items-start lg:justify-between lg:gap-8">
            <div ref={rail} role="tablist" aria-label="Events Canary recognises" onKeyDown={onKey}
              className="-mx-7 flex gap-7 overflow-x-auto px-7 [scrollbar-width:none] md:-mx-8 md:px-8 lg:mx-0 lg:flex-wrap lg:gap-x-7 lg:gap-y-0 lg:overflow-visible lg:px-0">
              {CATALOGUE.map((e, n) => (
                <button key={e.kind} ref={(el) => { tabs.current[n] = el }} type="button" role="tab" id={`ev-tab-${e.kind}`} aria-selected={n === i} aria-controls="ev-panel" tabIndex={n === i ? 0 : -1}
                  onClick={() => pick(n)}
                  className={cn("relative -mt-px shrink-0 whitespace-nowrap pb-3 pt-4 text-[15px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    n === i ? "text-foreground" : "text-muted-foreground hover:text-foreground")}>
                  <span aria-hidden className={cn("absolute inset-x-0 top-0 h-px", n === i ? "bg-foreground/25" : "bg-transparent")} />
                  {n === i && <span ref={(el) => { tabBar.current = el }} aria-hidden className="absolute inset-x-0 top-0 h-px origin-left bg-foreground" style={{ transform: clip ? "scaleX(0)" : "scaleX(1)" }} />}
                  {e.title}
                </button>
              ))}
            </div>
            <div className="flex shrink-0 items-center justify-between gap-3 lg:pt-2">
              <span className="text-[14px] tabular-nums text-muted-foreground"><span className="text-foreground">{i + 1}</span> of {CATALOGUE.length}</span>
              <span className="flex gap-2">
                <button type="button" aria-label="Previous event" onClick={() => pick(i - 1)} className={roundBtn}><ChevronLeftIcon className="size-4" aria-hidden /></button>
                <button type="button" aria-label="Next event" onClick={() => pick(i + 1)} className={roundBtn}><ChevronRightIcon className="size-4" aria-hidden /></button>
              </span>
            </div>
          </div>

          <div id="ev-panel" role="tabpanel" aria-labelledby={`ev-tab-${sel.kind}`} className="mt-7 grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            {/* The clip, and where in it the rule matched */}
            <div className="min-w-0">
              <div className="relative aspect-video overflow-hidden rounded-[20px] bg-[var(--ghost-black)] ring-1 ring-inset ring-border">
                {CATALOGUE.filter((e) => CLIPS.has(e.kind)).map((e) => (
                  <video key={e.kind} ref={(el) => { vids.current[e.kind] = el }}
                    className={cn("ev-video absolute inset-0 h-full w-full object-cover transition-opacity ease-out motion-reduce:transition-none", e.kind === sel.kind ? "opacity-100" : "opacity-0")}
                    style={{ transitionDuration: `${FADE}ms` }}
                    src={near ? `/events/${e.kind}.mp4` : undefined} poster={near && (e.kind === sel.kind || e.kind === nextKind) ? `/events/${e.kind}${reduced ? "-still" : ""}.jpg` : undefined}
                    muted playsInline loop disablePictureInPicture disableRemotePlayback controls={false}
                    preload={!near ? "none" : e.kind === sel.kind || e.kind === nextKind ? "auto" : "none"}
                    aria-hidden tabIndex={-1} />
                ))}
                {!clip && (inView || !auto) && <div key={sel.kind} className="canary-fade-in absolute inset-0 bg-background"><EventChart kind={sel.kind} /></div>}
              </div>
              {clip && (
                <div aria-hidden className="relative mt-4 h-9">
                  <span className="absolute inset-x-0 top-0 h-px bg-border" />
                  <span ref={timeBar} className="absolute inset-x-0 top-0 h-px origin-left bg-foreground/60" style={{ transform: "scaleX(0)" }} />
                  {raiseAt !== null && (
                    <span className="absolute top-0" style={{ left: `${raiseAt * 100}%` }}>
                      <span className="absolute -top-[5px] left-0 h-[11px] w-px -translate-x-1/2 bg-primary" />
                      <span className="absolute left-0 top-3 -translate-x-1/2 whitespace-nowrap text-[12.5px] text-muted-foreground">Rule matched here</span>
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* The rule, condition by condition */}
            <div key={sel.kind} ref={live} data-raised="0" className="group/rule canary-fade-up min-w-0">
              <h3 className="text-[clamp(1.75rem,2.6vw,2.25rem)] font-medium leading-[1.05] tracking-[-0.025em] text-foreground">{sel.title}</h3>
              <p className="mt-2 text-[15px] leading-[1.5] text-muted-foreground">{clip ? "What Canary reads as it happens, among other signals." : "What Canary reads for it, among other signals."}</p>
              <ul className="mt-6 border-t border-border">
                {sigs.map((c) => (
                  <li key={c.key} data-sig={c.key} className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 border-b border-border py-4">
                    <span className="text-[16px] leading-[1.35] text-foreground">{c.label}</span>
                    {clip ? (
                      <span className="text-right text-[15px] tabular-nums text-foreground"><span data-val>{c.switch ? c.switch[0] : "0"}</span>{c.unit && <span className="ml-1 text-muted-foreground">{c.unit}</span>}</span>
                    ) : <span />}
                    <span className="col-span-2 mt-1 text-[13px] text-muted-foreground">{c.source}</span>
                    {clip && !c.switch && (
                      <span className="col-span-2 mt-3 block h-1 overflow-hidden rounded-full bg-secondary">
                        <span data-fill className="block h-full origin-left rounded-full bg-foreground" style={{ transform: "scaleX(0)" }} />
                      </span>
                    )}
                  </li>
                ))}
              </ul>
              {clip ? (
                <p className="mt-5 text-[16px] leading-[1.45] text-muted-foreground">
                  <span className="group-data-[raised=1]/rule:hidden">Watching the readings.</span>
                  <span className="hidden text-foreground group-data-[raised=1]/rule:inline">The rule matched, so the drive is marked <span className="font-medium text-primary-ink">{sel.title}</span>.</span>
                </p>
              ) : (
                <p className="mt-5 text-[16px] leading-[1.45] text-muted-foreground">No clip yet; the chart shows an example drive.</p>
              )}
            </div>
          </div>
        </div>
        <p className="mt-12 max-w-[760px] text-[13px] leading-[1.6] text-muted-foreground">Clips are rendered from a physics simulation of the car, not recorded drives, and the readings beside each clip are measured off that simulation as it plays. Canary’s rules weigh these signals and more. The over-revving chart comes from an example drive. You choose which events alert you.</p>
      </div>
    </section>
  )
}

/* ── Who it's for ─────────────────────────────────────────────────────── */

const AUDIENCES = [
  { key: "rental", tab: "Rental fleets", job: "Every car goes out with a stranger. Know which renters treated it well, and have the drive on record when one didn't.", gets: ["Events tied to the booking that was out", "A replay of every rental", "A clean record for renters who drove well"] },
  { key: "hosts", tab: "Car-sharing hosts", job: "Look after a handful of cars without watching an app all day. Canary tells you when it matters, and stays quiet when it doesn't.", gets: ["Only the events you choose", "Every trip, kept to play back", "One view of all your cars"] },
  { key: "fleets", tab: "Company fleets and dealers", job: "Loaners, demo cars and pool cars, each with a record of how it's been driven and by which trip.", gets: ["Events for every car on one screen", "Your team, with the right access", "Replays to settle questions fast"] },
  { key: "families", tab: "Families", job: "A new driver in the house. Know how the car is being driven, without riding along.", gets: ["Alerts for hard driving and impacts", "A calm summary after each drive", "A replay of any drive, when you need it"] },
]

export function WhoItsFor() {
  const [i, setI] = useState(0)
  const [auto, setAuto] = useState(true)
  const box = useRef<HTMLElement>(null)
  const inView = useInView(box, 0.3)
  const playing = auto && inView
  useEffect(() => {
    if (!playing) return
    const id = window.setTimeout(() => setI((n) => (n + 1) % AUDIENCES.length), DWELL)
    return () => window.clearTimeout(id)
  }, [playing, i])
  return (
    <section ref={box} id="who" className="scroll-mt-20 bg-background-alt py-28 lg:py-36">
      <div className={container}>
        <h2 className={`${heading} max-w-[680px]`}>For anyone who hands their car to someone else</h2>
        <div className="mt-14 grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
          <ul aria-label="Who it's for" className="border-t border-border">
            {AUDIENCES.map((x, n) => (
              <li key={x.key} className="relative border-b border-border">
                <button type="button" aria-expanded={n === i} onClick={() => { setI(n); setAuto(false) }}
                  className={cn("relative flex w-full items-baseline gap-5 py-5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                    n === i ? "text-foreground" : "text-faint hover:text-foreground")}>
                  <span className="w-6 text-[13px] tabular-nums text-muted-foreground">0{n + 1}</span>
                  <span className="text-[clamp(1.5rem,2.4vw,2.1rem)] font-medium leading-[1.05] tracking-[-0.025em]">{x.tab}</span>
                </button>
                {n === i && (
                  <div className="canary-fade-up pb-7 pl-11">
                    <p className="max-w-[520px] text-[16.5px] leading-[1.6] text-foreground/85">{x.job}</p>
                    <ul className="mt-5 space-y-2.5">
                      {x.gets.map((g) => <li key={g} className="flex items-center gap-3 text-[15px] text-muted-foreground"><CheckIcon aria-hidden className="size-4 text-primary" />{g}</li>)}
                    </ul>
                  </div>
                )}
                {n === i && auto && (
                    <span key={`${i}-${inView}`} aria-hidden className="absolute inset-x-0 -bottom-px h-px origin-left bg-primary"
                      style={{ animation: `how-progress ${DWELL}ms linear forwards`, animationPlayState: playing ? "running" : "paused" }} />
                )}
              </li>
            ))}
          </ul>
          <div className="relative lg:sticky lg:top-28 lg:self-start">
            <div aria-hidden className="pointer-events-none absolute -inset-10 [background:radial-gradient(50%_50%_at_50%_50%,rgba(255,0,73,0.14),transparent_70%)]" />
            <div className="relative overflow-hidden rounded-[18px] border border-white/10 bg-[#0c0a09] shadow-shot">
              <Image src="/product/dashboard-home.webp" alt="Canary home dashboard for a fleet of four cars around Los Angeles"
                width={2400} height={1686} sizes="(min-width: 1024px) 700px, 100vw" className="h-auto w-full" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ── FAQ ──────────────────────────────────────────────────────────────── */

const FAQ: { id: string; q: string; a: string }[] = [
  { id: "cars", q: "Which cars does Canary work with?", a: "We're starting with the cars our first fleets run and adding models one at a time, because every make reports its readings a little differently. Tell us what you drive when you join the waitlist, and we'll tell you when it's supported." },
  { id: "gps", q: "Does it replace my GPS tracker?", a: "It doesn't have to. Canary reads what a GPS box can't: what the car itself is doing. Keep your tracker if you rely on it." },
  { id: "speed", q: "How quickly will I hear about abuse?", a: "Within seconds. The Core recognises it in the car and your phone gets an alert straight away." },
  { id: "choose", q: "Can I choose what alerts me?", a: "Yes. Each kind of event has a default severity, and you decide which ones notify you and which are just kept on record." },
  { id: "invent", q: "What if the car doesn't report something?", a: "Canary shows “Not reported”. Every number comes from the car or the Core, and it never estimates a reading the car didn't send." },
  { id: "rules", q: "Who decides a car was abused?", a: "Clear rules you can read, not a model deciding on its own. Every event says which rule matched and shows the readings behind it." },
  { id: "data", q: "Who can see my cars?", a: "Only the people on your team you give access to. We don't sell your data or use it for advertising." },
  { id: "cost", q: "What does it cost?", a: "Pricing comes with early access. Join the waitlist and we'll share it with you first." },
  { id: "when", q: "When can I start?", a: "We're bringing on a small number of fleets first. Join the waitlist with your fleet size and we'll reach out." },
]

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-20 bg-background py-28 lg:py-36">
      <div className={`${container} grid gap-12 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]`}>
        <div>
          <h2 className={`${heading} max-w-[420px]`}>Questions owners ask</h2>
          <p className="mt-6 max-w-[360px] text-[15.5px] leading-[1.6] text-muted-foreground">
            Something else? <a href={mailto()} className="text-foreground underline underline-offset-4 hover:text-primary">Email us</a>.
          </p>
        </div>
        <Accordion type="single" collapsible className="border-t border-border">
          {FAQ.map((f) => (
            <AccordionItem key={f.id} value={f.id} id={`faq-${f.id}`} className="scroll-mt-24">
              <AccordionTrigger>{f.q}</AccordionTrigger>
              <AccordionContent>{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}

/* ── Closing ──────────────────────────────────────────────────────────── */

export function Closing() {
  return (
    <section className="relative overflow-hidden bg-background-alt py-32 lg:py-44">
      <div className={`${container} relative flex flex-col items-center text-center`}>
        <h2 className={`${heading} max-w-[720px]`}>Be first when Canary opens up</h2>
        <p className="mt-6 max-w-[520px] text-[17px] leading-[1.6] text-muted-foreground">We&apos;re bringing on a small number of fleets first. Tell us about yours, and we&apos;ll be in touch.</p>
        <WaitlistButton from="closing" className="mt-10 h-[52px] px-8 text-[15px]" />
        <p className="mt-5 text-[13px] text-muted-foreground">Work email, organization and fleet size. About 20 seconds.</p>
      </div>
    </section>
  )
}
