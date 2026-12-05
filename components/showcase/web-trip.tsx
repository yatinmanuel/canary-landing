"use client"

import { useMemo, useRef } from "react"
import { Inter_Tight } from "next/font/google"
import {
  ChevronLeftIcon, ChevronRightIcon, HeartPulseIcon, HouseIcon, LayoutGridIcon, MapPinIcon, MinusIcon,
  PanelLeftIcon, PauseIcon, PlayIcon, PlusIcon, SearchIcon, Share2Icon, SkipBackIcon, SkipForwardIcon, SunIcon,
} from "lucide-react"

import { Canary } from "@/components/ui/icons"
import { Dial } from "@/components/showcase/dial"
import { MapView } from "@/components/showcase/map-view"
import { AVG_MPH, DRIVE, EVENTS, MILES, ROUTE, SAMPLES, SECONDS, T0, TOP_MPH, WORD, elapsed, webClock, webShort, type Sample } from "@/components/showcase/drive"

/* The Canary web app's trip report, dark mode, sidebar collapsed to its icon
   rail. Drawn at 1440 x 900 and scaled into the stage. Tokens are the web
   app's own (apps/webapp globals.css, dark). */

const inter = Inter_Tight({ subsets: ["latin"], display: "swap" })

export const WEB_W = 1440
export const WEB_H = 900

const C = { fg: "#f5f4f2", muted: "#a6a29c", pink: "#ff0049", amber: "#f5a524", info: "#d4cfca" }
const SEV: Record<string, string> = { critical: C.pink, warning: C.amber, info: C.info }
const T1 = SAMPLES[SAMPLES.length - 1].t
const NAV = [HouseIcon, LayoutGridIcon, HeartPulseIcon, MapPinIcon]

// Timeline paths never change; build them once (x: 0..1000).
const X = (u: number) => (u * 1000).toFixed(1)
const lane = (h: number, v: (s: Sample) => number) => {
  const p = SAMPLES.map((s, i) => `${i ? "L" : "M"}${X(s.u)},${(h - v(s) * (h - 2)).toFixed(1)}`).join("")
  return { line: p, area: `${p}L1000,${h}L0,${h}Z` }
}
const SPEED = lane(96, (s) => s.mph / (TOP_MPH * 1.08))
const THROTTLE = lane(22, (s) => s.throttle)
const BRAKE = lane(22, (s) => s.brake)

export function WebTrip({ r, playing, rate, onToggle, onStep, onSeek, onRate, onJump }: {
  r: Sample
  playing: boolean
  rate: number
  onToggle: () => void
  onStep: (d: number) => void
  onSeek: (i: number) => void
  onRate: (rate: number) => void
  onJump: (forward: boolean) => void
}) {
  const u = r.u
  const tSec = u * DRIVE.duration
  const now = EVENTS.find((e) => tSec >= e.at * DRIVE.duration - 2 && tSec <= e.at * DRIVE.duration + 8)
  const next = EVENTS.find((e) => e.at > u)
  const driven = useMemo(() => DRIVE.pathTo(DRIVE.placeAt(u)), [u])
  const pins = useMemo(() => EVENTS.map((e) => ({ n: e.n, at: e.place, color: SEV[e.severity] })), [])

  return (
    <div className={`${inter.className} relative flex text-[#f5f4f2] antialiased`} style={{ width: WEB_W, height: WEB_H, background: "#0c0a09" }}>
      {/* Sidebar, collapsible="icon", collapsed */}
      <aside className="flex w-[64px] shrink-0 flex-col items-center gap-2 py-4">
        <span className="flex h-9 items-center"><Canary className="h-[22px] w-auto fill-[#ff0049]" /></span>
        <span className="cursor-pointer mt-1 flex size-9 items-center justify-center rounded-[10px] border border-white/10 bg-white/[0.06] text-[11px] font-bold">EF</span>
        <span className="cursor-pointer flex size-9 items-center justify-center rounded-[10px] text-[#a6a29c]"><SearchIcon className="size-[18px]" /></span>
        <span className="my-1 h-px w-6 bg-white/10" />
        {NAV.map((Icon, k) => (
          <span key={k} className={`cursor-pointer flex size-9 items-center justify-center rounded-[10px] ${k === 1 ? "bg-[#221f1d] text-[#f5f4f2] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)]" : "text-[#a6a29c]"}`}><Icon className="size-[18px]" /></span>
        ))}
        <span className="cursor-pointer mt-auto flex size-9 items-center justify-center rounded-full bg-[#221f1d] text-[11px] font-medium">AR</span>
      </aside>

      {/* SidebarInset */}
      <main className="relative my-2 mr-2 flex flex-1 flex-col overflow-hidden rounded-[18px] border border-white/[0.06] bg-[#171412]">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/[0.06] px-5">
          <div className="flex items-center gap-2 text-[14px]">
            <PanelLeftIcon className="size-4 cursor-pointer text-[#a6a29c]" />
            <span className="mx-2 h-4 w-px bg-white/10" />
            <span className="cursor-pointer text-[#a6a29c]">Fleet</span><ChevronRightIcon className="size-3.5 text-[#6f6a64]" />
            <span className="cursor-pointer text-[#a6a29c]">Example car</span><ChevronRightIcon className="size-3.5 text-[#6f6a64]" />
            <span className="font-medium">Trip report</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="cursor-pointer flex h-8 items-center gap-2 rounded-[10px] border border-white/10 px-3 text-[13px]"><Share2Icon className="size-3.5" />Share</span>
            <span className="cursor-pointer flex size-8 items-center justify-center text-[#a6a29c]"><SunIcon className="size-4" /></span>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-4 px-6 pb-5 pt-5">
          {/* Title and the numbers */}
          <div className="flex items-end justify-between">
            <div>
              <h2 className="font-display text-[32px] font-medium leading-none tracking-[-0.025em]">Trip report</h2>
              <p className="mt-2 text-[14.5px] text-[#a6a29c]">Example car, Fri, Dec 4, {webShort(T0)} – {webShort(T1)}, Scenic Loop Drive, Red Rock Canyon</p>
            </div>
            <div className="flex items-center gap-6">
              {[["Distance", MILES.toFixed(1), "mi"], ["Duration", `${Math.round(DRIVE.duration / 60)}`, "min"], ["Average", `${Math.round(AVG_MPH)}`, "mph"], ["Top speed", `${Math.round(TOP_MPH)}`, "mph"], ["Events", `${EVENTS.length}`, ""]].map(([l, v, unit], k) => (
                <div key={l} className="flex items-center gap-6">
                  {k > 0 && <span className="h-9 w-px bg-white/10" />}
                  <div>
                    <div className="text-[12px] text-[#a6a29c]">{l}</div>
                    <div className="mt-0.5"><span className="font-display text-[24px] font-medium tabular-nums leading-none">{v}</span>{unit && <span className="ml-1 text-[13px] text-[#a6a29c]">{unit}</span>}</div>
                  </div>
                </div>
              ))}
              <span className="h-9 w-px bg-white/10" />
              <ScoreRing score={62} />
            </div>
          </div>

          {/* Map and the live readings */}
          <div className="grid h-[392px] grid-cols-[minmax(0,1fr)_420px] gap-4">
            <div className="relative overflow-hidden rounded-[20px] border border-white/[0.08]">
              <MapView kind="dark" route={ROUTE} driven={driven} pins={pins} car={r.at} start={ROUTE[0]} bounds={DRIVE.bounds} padding={{ top: 96, bottom: 48, left: 48, right: 48 }} />
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_65%,rgba(12,10,9,0.35))]" />
              <div className="absolute left-4 top-4 w-[330px] rounded-2xl border border-white/10 bg-[#171412]/80 p-3.5 shadow-[0_16px_40px_-16px_rgba(0,0,0,0.7)] backdrop-blur-md">
                {now ? (
                  <div className="flex items-start gap-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-[9px] text-[13px] font-bold tabular-nums text-[#0c0a09]" style={{ background: SEV[now.severity] }}>{now.n}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-[15px] font-medium">{now.title}</span>
                        <span className="shrink-0 text-[12px] tabular-nums text-[#a6a29c]">{webShort(now.t)}</span>
                      </div>
                      <div className="mt-0.5 text-[13px] leading-snug text-[#a6a29c]">{now.detail}</div>
                      <div className="mt-1.5 text-[12px] font-medium" style={{ color: now.severity === "info" ? C.muted : SEV[now.severity] }}>{WORD[now.severity]}</div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-[13.5px]">
                    <span className="text-[#a6a29c]">{next ? "Next event" : "End of trip"}</span>
                    {next && <span><span className="font-medium">{next.title}</span><span className="ml-2 tabular-nums text-[#a6a29c]">in {elapsed(next.at * DRIVE.duration - tSec)}</span></span>}
                  </div>
                )}
              </div>
              <div className="absolute right-4 top-4 flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#171412]/80 backdrop-blur-md">
                <span className="cursor-pointer flex size-8 items-center justify-center"><PlusIcon className="size-4" /></span>
                <span className="h-px bg-white/10" />
                <span className="cursor-pointer flex size-8 items-center justify-center"><MinusIcon className="size-4" /></span>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              <Gauges r={r} />
              <Forces r={r} />
            </div>
          </div>

          {/* Timeline */}
          <Timeline r={r} playing={playing} rate={rate} onToggle={onToggle} onStep={onStep} onSeek={onSeek} onRate={onRate} onJump={onJump} />
        </div>
      </main>
    </div>
  )
}

const card = "rounded-[20px] border border-white/[0.08] bg-[#1c1916]"

/** Speed on the dial, gear and a segmented rev bar. */
function Gauges({ r }: { r: Sample }) {
  const segs = 28, lit = Math.round((r.rpm / 7500) * segs)
  return (
    <div className={`${card} flex h-[206px] items-center gap-5 py-3 pl-3 pr-5`}>
      <Dial mph={r.mph} size={182} />
      <div className="flex flex-1 flex-col gap-4">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-[12px] text-[#a6a29c]">Gear</div>
            <div className="font-display text-[34px] font-medium leading-none">{r.mph < 1 ? "N" : r.gear}</div>
          </div>
          <span className={`rounded-lg px-2 py-1 text-[11.5px] font-medium ${r.abs ? "bg-[#f5a524]/15 text-[#f5a524]" : "bg-white/[0.06] text-[#a6a29c]"}`}>{r.abs ? "ABS active" : "ABS idle"}</span>
        </div>
        <div>
          <div className="flex items-baseline justify-between">
            <span className="text-[12px] text-[#a6a29c]">Engine</span>
            <span className="text-[14px] tabular-nums">{(Math.round(r.rpm / 10) * 10).toLocaleString("en-US")} <span className="text-[12px] text-[#a6a29c]">rpm</span></span>
          </div>
          <div className="mt-2 flex h-[18px] gap-[3px]">
            {Array.from({ length: segs }, (_, k) => (
              <span key={k} className="flex-1 rounded-[2px]" style={{ background: k < lit ? (k >= segs - 4 ? C.pink : k >= segs - 9 ? C.amber : C.fg) : "rgba(255,255,255,0.07)" }} />
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[10px] tabular-nums text-[#6f6a64]"><span>0</span><span>2.5k</span><span>5k</span><span>7.5k</span></div>
        </div>
      </div>
    </div>
  )
}

/** Forces on the car (the Core's IMU) and the pedals. */
function Forces({ r }: { r: Sample }) {
  const k = Math.round(r.u * SECONDS)
  const trail = SAMPLES.slice(Math.max(0, k - 12), k + 1)
  const S = 58 / 1.2 // px per g
  const p = (s: { gLat: number; gLong: number }) => [70 - s.gLat * S, 70 - s.gLong * S]
  const [cx, cy] = p(r)
  return (
    <div className={`${card} flex flex-1 items-center gap-5 px-4 py-3`}>
      <svg viewBox="0 0 140 140" className="size-[138px] shrink-0">
        <circle cx="70" cy="70" r={S} fill="none" stroke="rgba(255,255,255,0.1)" />
        <circle cx="70" cy="70" r={S / 2} fill="none" stroke="rgba(255,255,255,0.07)" strokeDasharray="2 3" />
        <line x1="70" x2="70" y1="12" y2="128" stroke="rgba(255,255,255,0.07)" />
        <line x1="12" x2="128" y1="70" y2="70" stroke="rgba(255,255,255,0.07)" />
        <text x="70" y="9" textAnchor="middle" fontSize="8.5" fill="#6f6a64">Accel</text>
        <text x="70" y="138" textAnchor="middle" fontSize="8.5" fill="#6f6a64">Brake</text>
        <text x="72" y={70 - S / 2 - 2} fontSize="7.5" fill="#6f6a64">0.6 g</text>
        <polyline points={trail.map((s) => p(s).join(",")).join(" ")} fill="none" stroke="#ff0049" strokeOpacity="0.45" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={cx} cy={cy} r="9" fill="#ff0049" opacity="0.25" />
        <circle cx={cx} cy={cy} r="4.5" fill="#f5f4f2" stroke="#ff0049" strokeWidth="2" />
      </svg>
      <div className="flex flex-1 flex-col gap-2.5">
        <div className="grid grid-cols-2 gap-3">
          <div><div className="text-[12px] text-[#a6a29c]">{r.gLong < -0.03 ? "Braking" : r.gLong > 0.03 ? "Accelerating" : "Steady"}</div><div className="text-[17px] tabular-nums">{Math.abs(r.gLong).toFixed(2)} g</div></div>
          <div><div className="text-[12px] text-[#a6a29c]">Cornering</div><div className="text-[17px] tabular-nums">{Math.abs(r.gLat).toFixed(2)} g{Math.abs(r.gLat) >= 0.03 ? <span className="ml-1 text-[12px] text-[#a6a29c]">{r.gLat > 0 ? "left" : "right"}</span> : null}</div></div>
        </div>
        {([["Throttle", r.throttle, C.fg], ["Brake", r.brake, C.amber]] as const).map(([l, v, c]) => (
          <div key={l}>
            <div className="flex justify-between text-[12px]"><span className="text-[#a6a29c]">{l}</span><span className="tabular-nums">{Math.round(v * 100)}%</span></div>
            <div className="mt-1.5 h-[6px] overflow-hidden rounded-full bg-white/[0.07]"><div className="h-full rounded-full" style={{ width: `${v * 100}%`, background: c }} /></div>
          </div>
        ))}
      </div>
    </div>
  )
}

function Lane({ id, h, d, color, u }: { id: string; h: number; d: { line: string; area: string }; color: string; u: number }) {
  return (
    <svg viewBox={`0 0 1000 ${h}`} preserveAspectRatio="none" className="block w-full" style={{ height: h }}>
      <defs>
        <clipPath id={`wt-${id}`}><rect x="0" y="0" width={Math.max(0, Math.min(1, u)) * 1000} height={h} /></clipPath>
        <linearGradient id={`wt-${id}-f`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity="0.45" /><stop offset="1" stopColor={color} stopOpacity="0.02" /></linearGradient>
      </defs>
      <g opacity="0.3"><path d={d.area} fill={`url(#wt-${id}-f)`} /><path d={d.line} fill="none" stroke={color} strokeWidth="1.3" vectorEffect="non-scaling-stroke" /></g>
      <g clipPath={`url(#wt-${id})`}><path d={d.area} fill={`url(#wt-${id}-f)`} /><path d={d.line} fill="none" stroke={color} strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" /></g>
    </svg>
  )
}

function Timeline({ r, playing, rate, onToggle, onStep, onSeek, onRate, onJump }: {
  r: Sample; playing: boolean; rate: number
  onToggle: () => void; onStep: (d: number) => void; onSeek: (i: number) => void; onRate: (rate: number) => void; onJump: (forward: boolean) => void
}) {
  const u = r.u
  const box = useRef<HTMLDivElement>(null)
  const seekAt = (x: number) => { const b = box.current!.getBoundingClientRect(); onSeek(Math.round(Math.max(0, Math.min(1, (x - b.left) / b.width)) * SECONDS)) }
  const btn = "flex size-9 items-center justify-center rounded-full border border-white/10 hover:bg-[#221f1d]"
  return (
    <div className={`${card} flex flex-1 flex-col px-5 pb-4 pt-4`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-5">
          <span className="text-[14px] font-medium">Timeline</span>
          <span className="flex items-center gap-4 text-[12px] text-[#a6a29c]">
            <span className="flex items-center gap-1.5"><span className="h-[2px] w-3.5 rounded bg-[#ff0049]" />Speed</span>
            <span className="flex items-center gap-1.5"><span className="h-[2px] w-3.5 rounded bg-[#f5f4f2]" />Throttle</span>
            <span className="flex items-center gap-1.5"><span className="h-[2px] w-3.5 rounded bg-[#f5a524]" />Brake</span>
          </span>
        </div>
        <span className="text-[13px] tabular-nums"><span>{webClock(r.t)}</span><span className="ml-3 text-[#a6a29c]">{elapsed(u * DRIVE.duration)} of {elapsed(DRIVE.duration)}</span></span>
      </div>

      <div className="mt-3 flex gap-3">
        <div className="flex w-[56px] shrink-0 flex-col text-[11px] text-[#6f6a64]">
          <span className="h-[24px]">Events</span>
          <span className="flex h-[96px] items-start pt-1">Speed</span>
          <span className="flex h-[26px] items-center">Throttle</span>
          <span className="flex h-[26px] items-center">Brake</span>
        </div>
        <div ref={box} className="relative flex-1 cursor-pointer touch-none" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); seekAt(e.clientX) }} onPointerMove={(e) => { if (e.buttons) seekAt(e.clientX) }}>
          <div className="relative h-[24px]">
            {EVENTS.map((e) => (
              <button key={e.n} type="button" onPointerDown={(ev) => { ev.stopPropagation(); onSeek(Math.max(0, Math.round(e.at * SECONDS) - 2)) }} title={e.title}
                className="absolute top-0 flex size-[20px] -translate-x-1/2 items-center justify-center rounded-full text-[10.5px] font-bold tabular-nums text-[#0c0a09] ring-2 ring-[#1c1916]"
                style={{ left: `${e.at * 100}%`, background: SEV[e.severity], opacity: e.at <= u ? 1 : 0.55 }}>{e.n}</button>
            ))}
          </div>
          <div className="relative">
            <div className="pointer-events-none absolute inset-x-0 top-[32px] h-px bg-white/[0.05]" />
            <div className="pointer-events-none absolute inset-x-0 top-[64px] h-px bg-white/[0.05]" />
            <Lane id="sp" h={96} d={SPEED} color="#ff0049" u={u} />
            <div className="h-1" /><Lane id="th" h={22} d={THROTTLE} color="#f5f4f2" u={u} />
            <div className="h-1" /><Lane id="br" h={22} d={BRAKE} color="#f5a524" u={u} />
          </div>
          {EVENTS.map((e) => <span key={e.n} className="pointer-events-none absolute bottom-0 top-[22px] w-px" style={{ left: `${e.at * 100}%`, background: SEV[e.severity], opacity: 0.35 }} />)}
          <span className="pointer-events-none absolute -bottom-1 top-[18px] w-[2px] -translate-x-1/2 rounded bg-[#f5f4f2] shadow-[0_0_10px_rgba(255,0,73,0.8)]" style={{ left: `${u * 100}%` }}>
            <span className="absolute -left-[4px] -top-[2px] size-[10px] rounded-full bg-[#f5f4f2] ring-[3px] ring-[#ff0049]" />
          </span>
        </div>
      </div>
      <div className="ml-[68px] mt-1.5 flex justify-between text-[11px] tabular-nums text-[#6f6a64]">
        {[0, 0.25, 0.5, 0.75, 1].map((f) => <span key={f}>{webShort(T0 + f * (T1 - T0))}</span>)}
      </div>

      <div className="mt-auto flex items-center gap-2 pt-3">
        <button type="button" onClick={onToggle} aria-label={playing ? "Pause replay" : "Play replay"} className="flex size-10 items-center justify-center rounded-full bg-[#ff0049] text-[#0c0a09] shadow-[0_6px_20px_-6px_rgba(255,0,73,0.8)] hover:opacity-90">
          {playing ? <PauseIcon className="size-[18px] fill-current" /> : <PlayIcon className="ml-0.5 size-[18px] fill-current" />}
        </button>
        <button type="button" onClick={() => onJump(false)} aria-label="Previous event" className={btn}><SkipBackIcon className="size-4" /></button>
        <button type="button" onClick={() => onStep(-1)} aria-label="Previous reading" className={btn}><ChevronLeftIcon className="size-4" /></button>
        <button type="button" onClick={() => onStep(1)} aria-label="Next reading" className={btn}><ChevronRightIcon className="size-4" /></button>
        <button type="button" onClick={() => onJump(true)} aria-label="Next event" className={btn}><SkipForwardIcon className="size-4" /></button>
        <div className="ml-auto flex rounded-[11px] border border-white/10 bg-[#0c0a09] p-[3px]" role="group" aria-label="Replay speed">
          {[1, 2, 4, 8].map((s) => (
            <button key={s} type="button" onClick={() => onRate(s)} aria-pressed={rate === s} className={`h-7 rounded-[8px] px-2.5 text-[12.5px] tabular-nums ${rate === s ? "bg-[#221f1d] text-[#f5f4f2]" : "text-[#a6a29c]"}`}>{s * 10}×</button>
          ))}
        </div>
      </div>
    </div>
  )
}

function ScoreRing({ score }: { score: number }) {
  const c = 2 * Math.PI * 15
  return (
    <div className="flex items-center gap-2.5">
      <span className="relative inline-flex size-11 shrink-0 items-center justify-center text-[#f5a524]">
        <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden>
          <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="3" />
          <circle cx="18" cy="18" r="15" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray={`${(score / 100) * c} ${c}`} strokeLinecap="round" />
        </svg>
        <span className="text-[13px] font-medium tabular-nums">{score}</span>
      </span>
      <span className="text-[12px] leading-tight text-[#a6a29c]">Drive<br />score</span>
    </div>
  )
}
