"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { PauseIcon, PlayIcon, RotateCcwIcon, XIcon } from "lucide-react"

import { container } from "@/components/basic/primitives"
import { track } from "@/components/analytics/posthog"
import { DriveMap, type Pin } from "@/components/map/drive-map"
import { REDROCK as D, RULES, SEVERITY, TONE, fmtClock, type Ev, type Reading } from "@/lib/route"
import { cn } from "@/lib/utils"
import { useInView } from "@/lib/use-in-view"

/* The replay, as in the webapp and the iOS app, on a real map: an example
   drive around the Scenic Loop at Red Rock Canyon, outside Las Vegas, played
   back reading by reading with every event where it happened. The road is
   real; the drive and its readings are illustrative, and the caption says so. */

const RATES = [5, 10, 30] as const // multiples of real time
const SEVERITIES = ["critical", "warning", "info"] as const

type ChannelKey = "mph" | "rpm" | "pedals" | "g"
const CHANNELS: { key: ChannelKey; label: string }[] = [
  { key: "mph", label: "Speed" }, { key: "rpm", label: "Engine" }, { key: "pedals", label: "Pedals" }, { key: "g", label: "Force" },
]
const MAX = { mph: Math.max(...D.samples.map((s) => s.mph)), rpm: 7400, pedals: 1, g: Math.max(...D.samples.map((s) => s.g)) }
const pts = (v: (s: Reading) => number, max: number) => D.samples.map((s) => `${(s.u * 1000).toFixed(1)},${(76 - (v(s) / max) * 68).toFixed(1)}`).join(" ")
const LINES: Record<ChannelKey, string[]> = {
  mph: [pts((s) => s.mph, MAX.mph)], rpm: [pts((s) => s.rpm, MAX.rpm)], g: [pts((s) => s.g, MAX.g)],
  pedals: [pts((s) => s.throttle, 1), pts((s) => s.brake, 1)],
}

function readingsOf(r: Reading) {
  return [
    { label: "Speed", value: `${Math.round(r.mph)}`, unit: "mph", source: "CAN bus" },
    { label: "Engine", value: Math.round(r.rpm).toLocaleString("en-US"), unit: "rpm", source: "CAN bus" },
    { label: "Gear", value: r.mph < 1 ? "N" : String(r.gear), unit: "", source: "CAN bus" },
    { label: "Throttle", value: `${Math.round(r.throttle * 100)}`, unit: "%", source: "CAN bus" },
    { label: "Brake", value: `${Math.round(r.brake * 100)}`, unit: "%", source: "CAN bus", flag: r.abs ? "ABS" : "" },
    { label: "Force", value: r.g.toFixed(2), unit: "g", source: "Core IMU" },
  ]
}

const chartValue = (k: ChannelKey, r: Reading) =>
  k === "rpm" ? `${Math.round(r.rpm).toLocaleString("en-US")} rpm` : k === "g" ? `${r.g.toFixed(2)} g`
  : k === "pedals" ? `throttle ${Math.round(r.throttle * 100)}%, brake ${Math.round(r.brake * 100)}%` : `${Math.round(r.mph)} mph`

export function Replay() {
  const [u, setU] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [rate, setRate] = useState<(typeof RATES)[number]>(10)
  const [channel, setChannel] = useState<ChannelKey>("mph")
  const [hover, setHover] = useState<number | null>(null)
  const [open, setOpen] = useState<Ev | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const started = useRef(false)

  // Start once, when it scrolls into view, unless the visitor prefers less motion.
  useEffect(() => {
    const el = box.current
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting && !started.current) { started.current = true; setPlaying(true) } }, { threshold: 0.4 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // Pause when it scrolls out of view, so only what's on screen moves.
  const inView = useInView(box, 0.1)
  useEffect(() => { if (!inView && playing) { const id = requestAnimationFrame(() => setPlaying(false)); return () => cancelAnimationFrame(id) } }, [inView, playing])
  useEffect(() => {
    if (!playing) return
    // Advance the clock every frame, but re-render (and redraw the map) at
    // most 20 times a second: the car moves a few metres between updates.
    let raf = 0, last = performance.now(), shown = 0
    const step = (now: number) => {
      if (now - shown >= 50) {
        const dt = ((now - last) / 1000) * rate; last = now; shown = now
        setU((v) => { const n = v + dt / D.duration; if (n >= 1) { setPlaying(false); return 1 } return n })
      }
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [playing, rate])

  const r = useMemo(() => D.readingAt(u), [u])
  const passed = D.events.filter((e) => e.at <= u)
  const latest = passed[passed.length - 1]
  const seconds = u * D.duration

  const car = useMemo(() => D.pointAt(D.placeAt(u)), [u])
  const driven = useMemo(() => D.pathTo(D.placeAt(u)), [u])
  // Pins only change colour when an event is passed, so rebuild them only then.
  const passedCount = passed.length
  const pins: Pin[] = useMemo(() => D.events.map((e, i) => ({ id: i, at: D.pointAt(D.placeAt(e.at)), color: i < passedCount ? TONE[e.severity] : "#5d5955", n: String(i + 1) })), [passedCount])
  const hoverAt = useMemo(() => (hover === null ? null : D.pointAt(D.placeAt(hover))), [hover])

  const jump = (v: number) => { setU(Math.max(0, Math.min(1, v))); setPlaying(false) }
  const toggle = () => { if (u >= 1) setU(0); setPlaying(!playing); track(playing ? "replay_paused" : "replay_played") }
  const openEvent = (e: Ev) => { jump(e.at); setOpen(e); track("replay_event_opened", { kind: e.kind }) }

  const onKey = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).closest("input,button")) return
    const step = (e.shiftKey ? 60 : 10) / D.duration
    if (e.key === " ") { e.preventDefault(); toggle() }
    else if (e.key === "ArrowRight") { e.preventDefault(); jump(u + step) }
    else if (e.key === "ArrowLeft") { e.preventDefault(); jump(u - step) }
    else if (e.key === "Escape") setOpen(null)
  }

  return (
    <section id="replay" className="scroll-mt-20 bg-background py-28 lg:py-36">
      <div className={container}>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-end">
          <h2 className="max-w-[620px] text-balance text-[clamp(2.25rem,4vw,3.5rem)] font-medium leading-[1.02] tracking-[-0.03em] text-foreground">
            Play back any drive, reading by reading
          </h2>
          <p className="max-w-[520px] text-pretty text-[17px] leading-[1.6] text-muted-foreground lg:justify-self-end">
            A GPS tracker leaves dots on a map. Canary keeps the whole drive as the car reported it: speed, engine, pedals and the forces on the car. Scrub to any moment, or jump to what happened.
          </p>
        </div>

        <div
          ref={box}
          tabIndex={0}
          onKeyDown={onKey}
          aria-label="Drive replay. Space plays or pauses; arrow keys step through it."
          className="mt-14 rounded-[20px] border border-border bg-card p-2 outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
        >
          <div className="flex items-center justify-between gap-3 px-2 pb-3 pt-1">
            <div className="flex min-w-0 items-center gap-3">
              <span className="truncate text-[14px] font-medium text-foreground">{D.name}</span>
              <span className="hidden gap-4 text-[13px] text-muted-foreground sm:flex"><span>{(D.length / 1609.34).toFixed(1)} mi</span><span>{fmtClock(D.duration)}</span><span>{D.events.length} events</span><span>Example</span></span>
            </div>
            <span className="hidden text-[12px] text-muted-foreground md:inline">
              <kbd className="rounded border border-border px-1.5 py-0.5 font-sans">Space</kbd> play <span className="ml-3" /><kbd className="rounded border border-border px-1.5 py-0.5 font-sans">←</kbd> <kbd className="rounded border border-border px-1.5 py-0.5 font-sans">→</kbd> 10 s
            </span>
          </div>

          <div className="grid gap-3 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            {/* Where the car was, on the real road */}
            <div className="relative h-[360px] overflow-hidden rounded-xl border border-border sm:h-[440px] lg:h-auto lg:min-h-[460px]">
              <DriveMap drive={D} car={car} driven={driven} pins={pins} hover={hoverAt} onPin={(i) => openEvent(D.events[i])} label={`Map of the example drive: ${D.place}`} />
              {latest && !open && (
                <button type="button" key={latest.at} onClick={() => openEvent(latest)}
                  className="absolute left-3 top-3 flex max-w-[80%] items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 text-left shadow-float transition-colors animate-in fade-in slide-in-from-top-1 duration-300 hover:border-foreground/20">
                  <span className="size-2 shrink-0 rounded-full" style={{ background: TONE[latest.severity] }} />
                  <span className="min-w-0">
                    <span className="block text-[14px] font-medium text-foreground">{latest.title}</span>
                    <span className="block truncate text-[12.5px] text-muted-foreground">{latest.detail}</span>
                  </span>
                </button>
              )}
              <div className="absolute bottom-3 left-3 hidden gap-3 rounded-lg border border-border bg-card px-3 py-1.5 text-[11.5px] text-muted-foreground sm:flex">
                {SEVERITIES.map((s) => (
                  <span key={s} className="inline-flex items-center gap-1.5"><span className="size-1.5 rounded-full" style={{ background: TONE[s] }} />{SEVERITY[s]}</span>
                ))}
              </div>
            </div>


            {/* Every reading at this moment, or the event that was opened */}
            {open ? (
              <div className="flex flex-col rounded-xl border border-border bg-background p-4 animate-in fade-in duration-200">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11.5px] font-medium" style={{ background: `${TONE[open.severity]}22`, color: TONE[open.severity] }}>
                      {SEVERITY[open.severity]}
                    </span>
                    <div className="mt-2 text-[20px] font-medium tracking-[-0.01em] text-foreground">{open.title}</div>
                    <div className="text-[13.5px] text-muted-foreground">{open.detail}, at {fmtClock(open.at * D.duration)}</div>
                  </div>
                  <button type="button" onClick={() => setOpen(null)} aria-label="Close event" className="rounded-xl p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><XIcon className="size-4" /></button>
                </div>
                <div className="mt-4 text-[12px] font-medium text-muted-foreground">At the moment it happened</div>
                <div className="mt-2 divide-y divide-border rounded-xl border border-border">
                  {readingsOf(D.readingAt(open.at)).map((x) => (
                    <div key={x.label} className="flex items-center justify-between px-3 py-2 text-[13.5px]">
                      <span className="text-foreground">{x.label} <span className="text-[11.5px] text-muted-foreground">({x.source})</span></span>
                      <span className="font-medium tabular-nums text-foreground">{x.value} {x.unit}</span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 text-[12px] font-medium text-muted-foreground">Why it was flagged</div>
                <p className="mt-1.5 text-[13.5px] leading-[1.55] text-foreground/85">{RULES[open.kind]}</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
                {readingsOf(r).map((x) => (
                  <div key={x.label} className="flex flex-col justify-between rounded-xl border border-border bg-background px-4 py-3.5">
                    <div className="flex items-center justify-between gap-2 text-[12.5px] text-muted-foreground">
                      <span>{x.label}</span>
                      {x.flag && <span className="rounded-md bg-warn/15 px-2 py-0.5 text-[11px] font-medium text-warn">{x.flag}</span>}
                    </div>
                    <div className="mt-3 flex items-baseline gap-1">
                      <span className="text-[30px] font-medium leading-none tracking-[-0.02em] text-foreground tabular-nums">{x.value}</span>
                      {x.unit && <span className="text-[13px] text-muted-foreground">{x.unit}</span>}
                    </div>
                    <div className="mt-2 text-[11px] text-muted-foreground/80">{x.source}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Timeline */}
          <div className="mt-3 rounded-xl border border-border bg-background px-4 pb-4 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
              <div role="tablist" aria-label="Chart" className="flex gap-1 rounded-xl bg-secondary p-1">
                {CHANNELS.map((c) => (
                  <button key={c.key} role="tab" aria-selected={c.key === channel} type="button" onClick={() => setChannel(c.key)}
                    className={cn("rounded-lg px-3 py-1 text-[12.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                      c.key === channel ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                    {c.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1" aria-label="Playback speed">
                {RATES.map((x) => (
                  <button key={x} type="button" onClick={() => setRate(x)} aria-pressed={rate === x}
                    className={cn("rounded-lg px-2.5 py-1 text-[12.5px] tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                      rate === x ? "bg-secondary text-foreground" : "text-muted-foreground hover:text-foreground")}>
                    {x}×
                  </button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button type="button" onClick={toggle} aria-label={playing ? "Pause" : u >= 1 ? "Play again" : "Play"}
                className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background">
                {playing ? <PauseIcon className="size-4" /> : u >= 1 ? <RotateCcwIcon className="size-4" /> : <PlayIcon className="ml-0.5 size-4" />}
              </button>
              <div className="relative flex-1"
                onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(); setHover(Math.max(0, Math.min(1, (e.clientX - b.left) / b.width))) }}
                onPointerLeave={() => setHover(null)}>
                <svg viewBox="0 0 1000 80" preserveAspectRatio="none" className="h-16 w-full" aria-hidden>
                  <polyline points={LINES[channel][0]} fill="none" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.5" vectorEffect="non-scaling-stroke" className="text-foreground" />
                  {LINES[channel][1] && <polyline points={LINES[channel][1]} fill="none" stroke="#f5a524" strokeOpacity="0.85" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />}
                  {D.events.map((e, i) => <line key={i} x1={Math.round(e.at * 1e4) / 10} x2={Math.round(e.at * 1e4) / 10} y1="0" y2="80" stroke={TONE[e.severity]} strokeWidth="2" vectorEffect="non-scaling-stroke" />)}
                  {hover !== null && <line x1={hover * 1000} x2={hover * 1000} y1="0" y2="80" stroke="currentColor" strokeOpacity="0.35" strokeDasharray="3 3" strokeWidth="1" vectorEffect="non-scaling-stroke" className="text-foreground" />}
                  <line x1={Math.round(u * 1e4) / 10} x2={Math.round(u * 1e4) / 10} y1="0" y2="80" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" className="text-foreground" />
                </svg>
                {hover !== null && (
                  <div className="pointer-events-none absolute -top-9 -translate-x-1/2 whitespace-nowrap rounded-lg border border-border bg-card px-2 py-1 text-[11.5px] tabular-nums text-foreground shadow-md" style={{ left: `${hover * 100}%` }}>
                    {fmtClock(hover * D.duration)}<span className="ml-2">{chartValue(channel, D.readingAt(hover))}</span>
                  </div>
                )}
                <input type="range" min={0} max={1} step={0.0005} value={u} onChange={(e) => jump(Number(e.target.value))} aria-label="Scrub through the drive"
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
              </div>
              <span className="w-[84px] shrink-0 text-right text-[13px] text-muted-foreground tabular-nums">{fmtClock(seconds)} / {fmtClock(D.duration)}</span>
            </div>
            {channel === "pedals" && <div className="mt-1 pl-[52px] text-[11.5px] text-muted-foreground"><span className="inline-flex items-center gap-4"><span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-px w-3 bg-foreground/70" />throttle</span><span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-px w-3 bg-warn" />brake</span></span></div>}
            <div className="-mx-4 mt-3 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pl-[52px]">
              {D.events.map((e, i) => (
                <button key={i} type="button" onClick={() => openEvent(e)}
                  className={cn("inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-1.5 text-[12.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                    open === e ? "border-foreground/40 bg-secondary text-foreground" : e.at <= u ? "border-border text-foreground hover:bg-secondary" : "border-border/60 text-muted-foreground hover:text-foreground")}>
                  <span className="size-1.5 rounded-full" style={{ background: TONE[e.severity] }} />
                  <span className="tabular-nums text-muted-foreground">{i + 1}</span>{e.title}
                  <span className="tabular-nums text-muted-foreground">{fmtClock(e.at * D.duration)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
        <p className="mt-4 max-w-[820px] text-[13px] leading-[1.55] text-muted-foreground">
          Example drive on a real road: Scenic Loop Drive, Red Rock Canyon, Nevada. The route follows OpenStreetMap; the speeds follow the road&apos;s bends, and each event sits where the road makes it possible. The drive, its events and readings are illustrative.
        </p>
      </div>
    </section>
  )
}
