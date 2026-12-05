"use client"

import { useMemo, useState } from "react"

import { Dial } from "@/components/showcase/dial"
import { MapView } from "@/components/showcase/map-view"
import { DRIVE, EVENTS, MILES, ROUTE, SAMPLES, SECONDS, T0, TOP_MPH, WORD, elapsed, iosClock, type Sample } from "@/components/showcase/drive"

/* The Canary iPhone app, dark appearance, at iPhone 16 Pro size (402 x 874 pt):
   the Trip screen (mobile-ios Screens/ActivityView.swift, TripReportView) and
   the full-screen replay it opens (ReplayView.swift, DriveReplayView), from
   their source and the app's own simulator screenshots. */

export const PHONE_W = 402
export const PHONE_H = 874

const P = {
  pink: "#ff0049", pinkText: "#ff3d6e", ghost: "#0c0a09", ground: "#0c0a09", surface: "#1f1c1f", surfaceSolid: "#1d191d",
  ink: "#f5f4f2", secondary: "#aaa2ac", chevron: "#8f8a84", track: "rgba(255,255,255,0.12)", hairline: "rgba(255,255,255,0.08)",
  amber: "#f5a524", info: "#d4cfca",
}
const sevColor = (s: string) => (s === "critical" ? P.pinkText : s === "warning" ? P.amber : P.secondary)
const pinColor = (s: string) => (s === "critical" ? P.pink : s === "warning" ? P.amber : P.info)
const T1 = SAMPLES[SAMPLES.length - 1].t
const DAY = new Date(T0).toLocaleDateString("en-US", { weekday: "long" })

/* SF Symbols, drawn to match at their iOS sizes. */
const I = {
  back: <svg width="12" height="20" viewBox="0 0 12 20" fill="none"><path d="M10 2 2 10l8 8" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  share: <svg width="18" height="22" viewBox="0 0 18 22" fill="none"><path d="M9 14V2M4.5 6.2 9 1.8l4.5 4.4M6 9H3.5A1.5 1.5 0 0 0 2 10.5v8A1.5 1.5 0 0 0 3.5 20h11a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 14.5 9H12" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  close: <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 2l10 10M12 2 2 12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>,
  play: (s = 16) => <svg width={s} height={s} viewBox="0 0 16 16"><path d="M3.5 1.8c0-.9 1-1.4 1.7-.9l9 5.9c.7.5.7 1.5 0 2l-9 5.9c-.7.5-1.7 0-1.7-.9z" fill="currentColor" /></svg>,
  pause: (s = 16) => <svg width={s} height={s} viewBox="0 0 16 16"><rect x="2.5" y="1.5" width="4" height="13" rx="1.2" fill="currentColor" /><rect x="9.5" y="1.5" width="4" height="13" rx="1.2" fill="currentColor" /></svg>,
  back10: <svg width="20" height="16" viewBox="0 0 20 16"><rect x="1" y="1.5" width="2.6" height="13" rx="1" fill="currentColor" /><path d="M18 2.3c0-.8-.9-1.3-1.6-.8L6.6 7.2c-.6.4-.6 1.3 0 1.7l9.8 5.7c.7.4 1.6-.1 1.6-.8z" fill="currentColor" /></svg>,
  fwd10: <svg width="20" height="16" viewBox="0 0 20 16"><rect x="16.4" y="1.5" width="2.6" height="13" rx="1" fill="currentColor" /><path d="M2 2.3c0-.8.9-1.3 1.6-.8l9.8 5.7c.6.4.6 1.3 0 1.7l-9.8 5.7c-.7.4-1.6-.1-1.6-.8z" fill="currentColor" /></svg>,
  triangle: <svg width="14" height="13" viewBox="0 0 14 13" fill="none"><path d="M7 1.3 13 11.7H1z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><path d="M7 5v3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /><circle cx="7" cy="9.9" r=".9" fill="currentColor" /></svg>,
  chevron: <svg width="8" height="13" viewBox="0 0 8 13" fill="none"><path d="m1.5 1.5 5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  seal: <svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M8 1l1.6 1.2 2-.1.6 1.9 1.6 1.2-.6 1.9.6 1.9-1.6 1.2-.6 1.9-2-.1L8 15l-1.6-1.2-2 .1-.6-1.9-1.6-1.2.6-1.9-.6-1.9 1.6-1.2.6-1.9 2 .1z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" /><path d="m5.3 8.1 1.8 1.8 3.6-3.7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  north: <svg width="18" height="20" viewBox="0 0 18 20"><path d="M9 1.5 16.2 18 9 14.2 1.8 18z" fill="#f5f4f2" /></svg>,
  home: <svg width="26" height="24" viewBox="0 0 26 24"><path d="M13 1.5 1.8 11h3.1v11h6.2v-7h3.8v7h6.2V11h3.1z" fill="currentColor" /></svg>,
  fleet: <svg width="24" height="24" viewBox="0 0 24 24"><g fill="currentColor"><rect x="1.5" y="1.5" width="9.5" height="9.5" rx="2.6" /><rect x="13" y="1.5" width="9.5" height="9.5" rx="2.6" /><rect x="1.5" y="13" width="9.5" height="9.5" rx="2.6" /><rect x="13" y="13" width="9.5" height="9.5" rx="2.6" /></g></svg>,
  map: <svg width="24" height="26" viewBox="0 0 24 26" fill="none"><circle cx="12" cy="5" r="3.6" fill="currentColor" /><path d="M12 8.6V20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><path d="M7 16.5c-3 .6-5 1.7-5 3 0 1.9 4.5 3.5 10 3.5s10-1.6 10-3.5c0-1.3-2-2.4-5-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>,
  activity: <svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="currentColor" /><path d="M12 6v6.4H7.6" stroke="#2a2528" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>,
}

function StatusBar() {
  return (
    <div className="absolute inset-x-0 top-0 z-30 flex h-[54px] items-center justify-between pl-[51px] pr-[33px] pt-[6px]" style={{ fontFamily: "-apple-system, 'SF Pro Text', 'Inter Tight', system-ui, sans-serif" }}>
      <span className="text-[17px] font-semibold tracking-[-0.2px]">9:41</span>
      <span className="flex items-center gap-[7px]">
        <svg width="19" height="12" viewBox="0 0 19 12"><g fill="currentColor"><rect x="0" y="8" width="3.2" height="4" rx="1" /><rect x="5.2" y="5.5" width="3.2" height="6.5" rx="1" /><rect x="10.4" y="3" width="3.2" height="9" rx="1" /><rect x="15.6" y="0" width="3.2" height="12" rx="1" /></g></svg>
        <svg width="17" height="12" viewBox="0 0 17 12"><path d="M8.5 2.3c2.4 0 4.6.9 6.3 2.5l1.2-1.2A10.6 10.6 0 0 0 8.5.6 10.6 10.6 0 0 0 1 3.6l1.2 1.2a8.9 8.9 0 0 1 6.3-2.5Zm0 3.4c1.5 0 2.9.6 3.9 1.5l1.2-1.2a7.2 7.2 0 0 0-10.2 0l1.2 1.2c1-.9 2.4-1.5 3.9-1.5Zm0 3.4c.6 0 1.2.2 1.6.6L8.5 11.3 6.9 9.7c.4-.4 1-.6 1.6-.6Z" fill="currentColor" /></svg>
        <svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.8" fill="none" stroke="currentColor" strokeOpacity=".4" /><rect x="2" y="2" width="20" height="9" rx="2.5" fill="currentColor" /><path d="M25 4.3v4.4c.9-.3 1.5-1.2 1.5-2.2s-.6-1.9-1.5-2.2Z" fill="currentColor" fillOpacity=".45" /></svg>
      </span>
    </div>
  )
}

const Glass = ({ children, className = "", onClick, label }: { children: React.ReactNode; className?: string; onClick?: () => void; label?: string }) => (
  <button type="button" onClick={onClick} aria-label={label} className={`ios-glass flex size-[44px] items-center justify-center rounded-full ${className}`}>{children}</button>
)
const Card = ({ children, className = "", style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) => (
  <div className={`rounded-[24px] border-[0.5px] border-white/[0.08] px-4 py-[14px] ${className}`} style={{ background: P.surface, ...style }}>{children}</div>
)
const TileLabel = ({ icon, title, trailing }: { icon: React.ReactNode; title: string; trailing?: React.ReactNode }) => (
  <div className="flex items-center gap-[6px]" style={{ color: P.secondary }}>
    <span className="flex w-[14px] justify-center">{icon}</span>
    <span className="text-[16px] font-medium">{title}</span>
    <span className="ml-auto">{trailing}</span>
  </div>
)

export function Phone({ children }: { children: React.ReactNode }) {
  return (
    <div className="ios-phone relative shrink-0" style={{ width: PHONE_W + 22, height: PHONE_H + 22 }}>
      <div className="absolute inset-0 rounded-[66px] bg-[#1b1a1c] shadow-[0_0_0_1.5px_#3a3739,0_40px_90px_-20px_rgba(0,0,0,0.75)]" />
      <div className="absolute inset-[3px] rounded-[63px] bg-black" />
      <div className="absolute left-[11px] top-[11px] overflow-hidden rounded-[55px] text-[#f5f4f2]" style={{ width: PHONE_W, height: PHONE_H, background: P.ground }}>
        {children}
        <StatusBar />
        <div className="absolute left-1/2 top-[11px] z-40 h-[37px] w-[125px] -translate-x-1/2 rounded-full bg-black" />
      </div>
    </div>
  )
}

/** The Trip screen: title, map, numbers, the replay tile and the events. */
export function IosTrip({ u, onWatch, onEvent }: { u: number; onWatch: () => void; onEvent: (at: number) => void }) {
  const top = TOP_MPH
  const spark = useMemo(() => SAMPLES.filter((_, k) => k % 2 === 0).map((s) => `${((s.t - T0) / (T1 - T0)) * 338},${64 * (1 - s.mph / top)}`).join(" "), [top])
  return (
    <div className="absolute inset-0">
      <div className="ios-scroll absolute inset-0 overflow-y-auto overscroll-contain pb-[120px] pt-[108px]">
        <div className="flex flex-col gap-3 px-4">
          <div className="flex flex-col gap-1 px-1 pb-1">
            <div className="text-[31px] font-medium leading-[1.12] tracking-[-0.3px]">{DAY} trip</div>
            <div className="text-[17px] tabular-nums" style={{ color: P.secondary }}>Example car · {iosClock(T0)}–{iosClock(T1)}</div>
          </div>
          <div className="relative h-[210px] overflow-hidden rounded-[24px]">
            <MapView kind="apple" route={ROUTE} driven={ROUTE} pins={EVENTS.map((e) => ({ n: e.n, at: e.place, color: pinColor(e.severity) }))} start={ROUTE[0]} bounds={DRIVE.bounds} padding={26} />
            <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(circle at center, transparent 90px, ${P.surfaceSolid} 250px)` }} />
            <span className="pointer-events-none absolute bottom-[10px] left-[12px] flex items-center gap-[3px] text-[12px] font-semibold text-white/70"><svg width="10" height="12" viewBox="0 0 10 12"><path d="M8.2 6.4c0-1.5 1.2-2.2 1.3-2.3-.7-1-1.8-1.2-2.2-1.2-.9-.1-1.8.6-2.3.6s-1.2-.5-2-.5C1.9 3 .9 3.6.4 4.6c-1.1 1.9-.3 4.8.8 6.3.5.8 1.1 1.6 1.9 1.6.8 0 1-.5 2-.5s1.2.5 2 .5 1.3-.8 1.8-1.5c.6-.9.8-1.7.8-1.7S8.2 8.8 8.2 6.4ZM6.7 1.9c.4-.5.7-1.2.6-1.9-.6 0-1.3.4-1.7.9-.4.4-.7 1.1-.6 1.8.6 0 1.3-.4 1.7-.8Z" fill="currentColor" /></svg>Maps <span className="ml-2 text-[10px] font-normal underline">Legal</span></span>
          </div>
          <Card>
            <div className="flex">
              {[[MILES.toFixed(1), "Miles"], [`${Math.round(DRIVE.duration / 60)} min`, "Duration"], [`${Math.round(top)}`, "Top mph"], [`${EVENTS.length}`, "Events"]].map(([v, c], k) => (
                <div key={c} className="flex flex-1 flex-col gap-1">
                  <span className="text-[25px] font-medium tabular-nums leading-tight" style={{ color: k === 3 && EVENTS.some((e) => e.severity === "critical") ? P.pinkText : P.ink }}>{v}</span>
                  <span className="text-[15px]" style={{ color: P.secondary }}>{c}</span>
                </div>
              ))}
            </div>
          </Card>
          <Card className="flex flex-col gap-3">
            <TileLabel icon={I.play(12)} title="Replay" trailing={<span className="text-[14px]">Speed over the trip</span>} />
            <svg viewBox="0 0 338 64" className="h-16 w-full overflow-visible" preserveAspectRatio="none">
              <polyline points={spark} fill="none" stroke={P.ink} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
              {EVENTS.map((e) => <rect key={e.n} x={e.at * 338 - 1} y="0" width="2" height="64" fill={e.severity === "critical" ? P.pink : P.amber} />)}
              <rect x={u * 338 - 1} y="0" width="2" height="64" fill={P.ink} opacity={u > 0 ? 0.5 : 0} />
            </svg>
            <div className="flex items-center gap-3">
              <button type="button" onClick={onWatch} aria-label="Play the replay" className="flex size-10 items-center justify-center rounded-full transition-transform active:scale-[0.97]" style={{ background: P.pink, color: P.ghost }}>{I.play(16)}</button>
              <span className="text-[18px]">Watch the whole trip</span>
            </div>
          </Card>
          <Card className="flex flex-col gap-[2px] !pb-1">
            <TileLabel icon={I.triangle} title="Events on this trip" />
            {EVENTS.map((e, k) => (
              <button key={e.n} type="button" onClick={() => onEvent(e.at)} className="flex min-h-[58px] items-center gap-3 text-left" style={{ boxShadow: k ? `inset 0 0.5px 0 ${P.hairline}` : undefined }}>
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full text-[12px] font-bold tabular-nums" style={{ background: e.severity === "critical" ? P.pink : P.amber, color: P.ghost }}>{e.n}</span>
                <span className="flex flex-1 flex-col gap-[3px]">
                  <span className="text-[17px] font-medium leading-tight">{e.title}</span>
                  <span className="text-[15px] tabular-nums leading-tight" style={{ color: sevColor(e.severity) }}>{WORD[e.severity]} · {iosClock(e.t)}</span>
                </span>
                <span style={{ color: P.chevron }}>{I.chevron}</span>
              </button>
            ))}
          </Card>
          <div className="flex gap-2 px-[6px] text-[13px] leading-snug" style={{ color: P.secondary }}>
            <span className="mt-[2px]">{I.seal}</span>
            Recorded and signed by the Canary Core in the vehicle. The record can&apos;t be edited, including by clearing codes.
          </div>
        </div>
      </div>

      {/* Navigation bar */}
      <div className="absolute inset-x-0 top-[54px] z-20 flex h-[56px] items-center justify-between px-4">
        <div className="pointer-events-none absolute inset-x-0 -top-[54px] h-[130px] bg-gradient-to-b from-[#0c0a09] via-[#0c0a09]/85 to-transparent" />
        <Glass className="relative" label="Back">{I.back}</Glass>
        <span className="relative text-[17px] font-medium">Trip</span>
        <Glass className="relative !text-[#ff3d6e]" label="Share trip">{I.share}</Glass>
      </div>

      {/* Tab bar */}
      <div className="ios-glass absolute bottom-[22px] left-[22px] right-[22px] z-20 flex h-[59px] items-center justify-between rounded-full px-[5px]">
        {[["Home", I.home], ["Fleet", I.fleet], ["Map", I.map], ["Activity", I.activity]].map(([t, icon], k) => (
          <span key={t as string} className={`cursor-pointer flex h-[49px] flex-1 flex-col items-center justify-center gap-[1px] rounded-full text-[12px] font-semibold ${k === 3 ? "bg-white/[0.12]" : ""}`} style={{ color: k === 3 ? P.pinkText : P.ink }}>
            <span className="flex h-[26px] items-center">{icon as React.ReactNode}</span>{t as string}
          </span>
        ))}
      </div>
    </div>
  )
}

/** The full-screen replay: map, the live readings and the transport. */
export function IosReplay({ r, u, playing, rate, onClose, onToggle, onJump, onSeek, onRate }: {
  r: Sample
  u: number
  playing: boolean
  rate: number
  onClose: () => void
  onToggle: () => void
  onJump: (forward: boolean) => void
  onSeek: (u: number) => void
  onRate: () => void
}) {
  const [follow, setFollow] = useState(true)
  const t = u * DRIVE.duration
  const k = Math.round(u * SECONDS)
  const driven = useMemo(() => DRIVE.pathTo(DRIVE.placeAt(u)), [u])
  const pins = useMemo(() => EVENTS.map((e) => ({ n: e.n, at: e.place, color: pinColor(e.severity) })), [])
  const prev = SAMPLES[Math.max(0, k - 3)].at
  const heading = Math.atan2(r.at[0] - prev[0], r.at[1] - prev[1])
  // Shown from 1 s before an incident to 6 s after.
  const now = EVENTS.find((e) => t >= e.at * DRIVE.duration - 1 && t <= e.at * DRIVE.duration + 6)
  const next = EVENTS.find((e) => e.at > u)
  const segs = 22, lit = Math.round((r.rpm / 7500) * segs)
  const seek = (e: React.PointerEvent<HTMLDivElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    onSeek(Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)))
  }

  return (
    <div className="absolute inset-0" style={{ background: P.ground }}>
      <div className="ios-scroll absolute inset-x-0 bottom-[178px] top-[110px] overflow-y-auto overscroll-contain">
        <div className="flex flex-col gap-3 px-4 pb-4 pt-1">
          {/* Map */}
          <div className="relative h-[204px] overflow-hidden rounded-[24px]">
            <MapView kind="apple" route={ROUTE} driven={driven} pins={pins} car={r.at} follow={follow} zoom={14.6} bounds={DRIVE.bounds} padding={34} />
            <div className="pointer-events-none absolute inset-0" style={{ background: `radial-gradient(circle at center, transparent 110px, rgba(29,25,29,0.75) 260px)` }} />
            {follow ? (
              <span className="pointer-events-none absolute left-1/2 top-1/2 -ml-[17px] -mt-[17px] flex size-[34px] items-center justify-center rounded-full" style={{ background: "rgba(255,0,73,0.22)", boxShadow: "0 0 18px rgba(255,0,73,0.55)" }}>
                <span className="flex size-[22px] items-center justify-center rounded-full bg-[#f5f4f2]" style={{ transform: `rotate(${heading}rad)` }}>
                  <svg width="10" height="11" viewBox="0 0 10 11"><path d="M5 0 9.5 10.5 5 8.2.5 10.5z" fill="#ff0049" /></svg>
                </span>
              </span>
            ) : null}
            <div className="ios-glass absolute inset-x-[10px] top-[10px] rounded-[18px] px-3 py-[10px]">
              {now ? (
                <div className="flex items-center gap-[10px]">
                  <span className="flex size-[28px] shrink-0 items-center justify-center rounded-[9px] text-[13px] font-bold tabular-nums" style={{ background: pinColor(now.severity), color: P.ghost }}>{now.n}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-medium leading-tight" style={{ color: now.severity === "critical" ? P.pinkText : P.ink }}>{now.title}</span>
                    <span className="block truncate text-[12.5px] leading-snug" style={{ color: P.secondary }}>{now.detail}</span>
                  </span>
                  <span className="text-[12px] font-medium" style={{ color: sevColor(now.severity) }}>{WORD[now.severity]}</span>
                </div>
              ) : (
                <div className="flex items-center justify-between text-[13.5px]">
                  <span style={{ color: P.secondary }}>{next ? "Next" : "Trip complete"}</span>
                  {next && <span className="truncate pl-2"><span className="font-medium">{next.title}</span><span className="ml-[6px] tabular-nums" style={{ color: P.secondary }}>in {elapsed(next.at * DRIVE.duration - t)}</span></span>}
                </div>
              )}
            </div>
            <button type="button" onClick={() => setFollow((f) => !f)} aria-label={follow ? "Show the whole drive" : "Follow the car"} className="ios-glass absolute bottom-[10px] right-[10px] flex size-[38px] items-center justify-center rounded-full" style={{ color: follow ? P.pinkText : P.ink }}>
              <svg width="16" height="16" viewBox="0 0 16 16"><path d="M14.6 1.4 1.6 6.9c-.6.3-.5 1.2.1 1.3l5.3 1 1 5.3c.1.6 1 .7 1.3.1z" fill={follow ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>
            </button>
          </div>

          {/* Speed */}
          <Card className="flex items-center gap-2 !py-2 !pl-2">
            <Dial mph={r.mph} size={134} gear={r.mph < 1 ? "N" : `${r.gear}`} />
            <div className="flex flex-1 flex-col gap-3 pr-1">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-[13px]" style={{ color: P.secondary }}>Engine</div>
                  <div className="text-[24px] font-medium tabular-nums leading-tight">{(Math.round(r.rpm / 50) * 50).toLocaleString("en-US")}<span className="ml-1 text-[13px] font-normal" style={{ color: P.secondary }}>rpm</span></div>
                </div>
              </div>
              <div className="flex h-[22px] items-end gap-[2px]">
                {Array.from({ length: segs }, (_, i) => (
                  <span key={i} className="flex-1 rounded-[2px]" style={{ height: `${40 + (i / segs) * 60}%`, background: i < lit ? (i >= segs - 3 ? P.pink : i >= segs - 7 ? P.amber : P.ink) : P.track }} />
                ))}
              </div>
              <span className="w-fit rounded-full px-[9px] py-[3px] text-[12px] font-medium" style={r.abs ? { background: "rgba(245,165,36,0.16)", color: P.amber } : { background: P.track, color: P.secondary }}>{r.abs ? "ABS working" : "No warning lights"}</span>
            </div>
          </Card>

          {/* Forces and pedals */}
          <div className="grid grid-cols-2 gap-3">
            <Card className="flex flex-col gap-2 !px-[14px]">
              <TileLabel icon={<svg width="13" height="13" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="5.8" stroke="currentColor" strokeWidth="1.5" /><circle cx="7" cy="7" r="2" fill="currentColor" /></svg>} title="Forces" />
              <GCircle k={k} r={r} />
              <div className="flex justify-between text-[12px] tabular-nums">
                <span><span style={{ color: P.secondary }}>{r.gLong < -0.03 ? "Brake " : "Accel "}</span>{Math.abs(r.gLong).toFixed(2)}</span>
                <span><span style={{ color: P.secondary }}>Turn </span>{Math.abs(r.gLat).toFixed(2)}</span>
              </div>
            </Card>
            <Card className="flex flex-col gap-2 !px-[14px]">
              <TileLabel icon={<svg width="13" height="13" viewBox="0 0 14 14"><rect x="1.5" y="3" width="4" height="9" rx="1.2" fill="currentColor" /><rect x="8.5" y="1" width="4" height="11" rx="1.2" fill="currentColor" /></svg>} title="Pedals" />
              <div className="flex flex-1 justify-around gap-3 pt-1">
                {([["Throttle", r.throttle, P.ink], ["Brake", r.brake, P.amber]] as const).map(([l, v, c]) => (
                  <div key={l} className="flex flex-col items-center gap-[6px]">
                    <span className="text-[13px] font-medium tabular-nums">{Math.round(v * 100)}%</span>
                    <div className="relative h-[84px] w-[34px] overflow-hidden rounded-[11px]" style={{ background: P.track }}>
                      <div className="absolute inset-x-0 bottom-0 rounded-[11px]" style={{ height: `${Math.max(0, Math.min(1, v)) * 100}%`, background: c, boxShadow: v > 0.05 ? `0 0 14px ${c}55` : undefined }} />
                    </div>
                    <span className="text-[12px]" style={{ color: P.secondary }}>{l}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Navigation bar */}
      <div className="absolute inset-x-0 top-[54px] z-20 flex h-[56px] items-center justify-between px-4">
        <Glass onClick={onClose} label="Close">{I.close}</Glass>
        <span className="flex flex-col items-center leading-tight">
          <span className="text-[17px] font-medium">Example car</span>
          <span className="text-[12px] tabular-nums" style={{ color: P.secondary }}>{DAY} trip, {iosClock(T0)}</span>
        </span>
        <Glass className="!text-[#ff3d6e]" label="Share trip">{I.share}</Glass>
      </div>

      {/* Transport */}
      <div className="ios-glass absolute inset-x-[10px] bottom-[14px] z-20 rounded-[30px] px-[14px] pb-[12px] pt-[12px]">
        <div className="relative h-[58px] cursor-pointer touch-none" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); seek(e) }} onPointerMove={(e) => { if (e.buttons) seek(e) }} role="slider" aria-label="Drive timeline" aria-valuemin={0} aria-valuemax={Math.round(DRIVE.duration)} aria-valuenow={Math.round(t)} tabIndex={0}>
          <svg viewBox="0 0 1000 46" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[46px] w-full">
            <defs>
              <linearGradient id="ios-tl" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#ff0049" stopOpacity="0.55" /><stop offset="1" stopColor="#ff0049" stopOpacity="0" /></linearGradient>
              <clipPath id="ios-tl-c"><rect x="0" y="0" width={Math.max(0, Math.min(1, u)) * 1000} height="46" /></clipPath>
            </defs>
            <g opacity="0.3"><path d={TL.area} fill="url(#ios-tl)" /><path d={TL.line} fill="none" stroke={P.secondary} strokeWidth="1.2" vectorEffect="non-scaling-stroke" /></g>
            <g clipPath="url(#ios-tl-c)"><path d={TL.area} fill="url(#ios-tl)" /><path d={TL.line} fill="none" stroke="#ff3d6e" strokeWidth="1.6" vectorEffect="non-scaling-stroke" /></g>
          </svg>
          {EVENTS.map((e) => (
            <span key={e.n} className="pointer-events-none absolute top-0 flex size-[14px] -translate-x-1/2 items-center justify-center rounded-full text-[8.5px] font-bold" style={{ left: `${e.at * 100}%`, background: pinColor(e.severity), color: P.ghost, opacity: e.at <= u ? 1 : 0.5 }}>{e.n}</span>
          ))}
          <span className="pointer-events-none absolute bottom-0 top-[12px] w-[2px] -translate-x-1/2 rounded-full bg-[#f5f4f2]" style={{ left: `${u * 100}%`, boxShadow: "0 0 8px rgba(255,0,73,0.9)" }} />
        </div>
        <div className="mt-[6px] flex justify-between text-[12px] tabular-nums" style={{ color: P.secondary }}>
          <span>{elapsed(t)}</span><span>-{elapsed(Math.max(0, DRIVE.duration - t))}</span>
        </div>
        <div className="mt-[2px] flex items-center justify-between">
          <button type="button" onClick={onRate} aria-label={`Playback speed ${rate} times`} className="flex h-[34px] w-[48px] items-center justify-center rounded-full text-[14px] font-semibold tabular-nums" style={{ background: P.track }}>{rate}×</button>
          <span className="flex items-center gap-[18px]">
            <button type="button" onClick={() => onJump(false)} aria-label="Previous incident" className="flex size-11 items-center justify-center">{I.back10}</button>
            <button type="button" onClick={onToggle} aria-label={playing ? "Pause" : "Play"} className="flex size-[58px] items-center justify-center rounded-full transition-transform active:scale-95" style={{ background: P.pink, color: P.ghost, boxShadow: "0 8px 24px -6px rgba(255,0,73,0.7)" }}>{playing ? I.pause(22) : <span className="ml-[3px]">{I.play(22)}</span>}</button>
            <button type="button" onClick={() => onJump(true)} aria-label="Next incident" className="flex size-11 items-center justify-center">{I.fwd10}</button>
          </span>
          <span className="flex h-[34px] w-[48px] items-center justify-center rounded-full text-[13px] font-semibold tabular-nums" style={{ background: P.track, color: EVENTS.some((e) => e.severity === "critical" && e.at <= u) ? P.pinkText : P.ink }} aria-label="Events passed">{EVENTS.filter((e) => e.at <= u).length}/{EVENTS.length}</span>
        </div>
      </div>
    </div>
  )
}

const TL = (() => {
  const p = SAMPLES.filter((_, i) => i % 2 === 0).map((s, i) => `${i ? "L" : "M"}${(s.u * 1000).toFixed(1)},${(46 - (s.mph / TOP_MPH) * 42).toFixed(1)}`).join("")
  return { line: p, area: `${p}L1000,46L0,46Z` }
})()

function GCircle({ k, r }: { k: number; r: Sample }) {
  const S = 44 / 1.2
  const trail = SAMPLES.slice(Math.max(0, k - 12), k + 1)
  const p = (s: { gLat: number; gLong: number }) => `${(50 - s.gLat * S).toFixed(1)},${(50 - s.gLong * S).toFixed(1)}`
  const [cx, cy] = p(r).split(",").map(Number)
  return (
    <svg viewBox="0 0 100 100" className="mx-auto h-[96px] w-[96px]">
      <circle cx="50" cy="50" r={S} fill="none" stroke="rgba(255,255,255,0.12)" />
      <circle cx="50" cy="50" r={S / 2} fill="none" stroke="rgba(255,255,255,0.08)" strokeDasharray="2 3" />
      <line x1="50" x2="50" y1="6" y2="94" stroke="rgba(255,255,255,0.08)" />
      <line x1="6" x2="94" y1="50" y2="50" stroke="rgba(255,255,255,0.08)" />
      <polyline points={trail.map(p).join(" ")} fill="none" stroke="#ff0049" strokeOpacity="0.5" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={cx} cy={cy} r="8" fill="#ff0049" opacity="0.28" />
      <circle cx={cx} cy={cy} r="4" fill="#f5f4f2" stroke="#ff0049" strokeWidth="1.8" />
    </svg>
  )
}
