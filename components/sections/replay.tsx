"use client"

import { useEffect, useMemo, useRef, useState } from "react"

import { container } from "@/components/basic/primitives"
import { track } from "@/components/analytics/posthog"
import { DRIVE, EVENTS, SAMPLES, SECONDS, indexAt, type Sample } from "@/components/showcase/drive"
import { IosReplay, IosTrip, PHONE_H, PHONE_W, Phone } from "@/components/showcase/ios-trip"
import { WEB_H, WEB_W, WebTrip } from "@/components/showcase/web-trip"
import { useInView } from "@/lib/use-in-view"

/* The replay as it really looks in the two Canary apps: the web app's trip
   report in a window, and the iPhone app beside it, both playing the same
   example drive on one clock. Both can be played, scrubbed and stepped. The
   road is real; the drive and its readings are illustrative. */

const FRAME_W = PHONE_W + 22
const FRAME_H = PHONE_H + 22
const SPEED = 6 // drive seconds per second at 1×

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T | null>(null)
  const [el, setEl] = useState<T | null>(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    if (!el) return
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [el])
  const attach = (node: T | null) => { ref.current = node; setEl(node) }
  return [ref, w, attach, el] as const
}

export function Replay() {
  const [u, setU] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [rate, setRate] = useState(2)
  const [screen, setScreen] = useState<"trip" | "replay">("trip")
  const [coverMounted, setCoverMounted] = useState(false)
  const [stage, width, attach, stageEl] = useWidth<HTMLDivElement>()
  const started = useRef(false)

  const open = (at?: number) => {
    setCoverMounted(true)
    requestAnimationFrame(() => setScreen("replay"))
    if (at !== undefined) setU(Math.max(0, at - 2 / DRIVE.duration))
  }

  // Start once in view: the web app plays, and the phone opens its replay.
  useEffect(() => {
    const el = stageEl
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let t = 0
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started.current) {
        started.current = true
        setPlaying(true)
        t = window.setTimeout(() => open(), 1400)
      }
    }, { threshold: 0.35 })
    io.observe(el)
    return () => { io.disconnect(); clearTimeout(t) }
  }, [stageEl])

  // Only what is on screen moves.
  const inView = useInView(stage, 0.1)
  useEffect(() => { if (!inView && playing) { const id = requestAnimationFrame(() => setPlaying(false)); return () => cancelAnimationFrame(id) } }, [inView, playing])
  useEffect(() => {
    if (!playing) return
    let raf = 0, last = performance.now(), shown = 0
    const step = (now: number) => {
      if (now - shown >= 50) {
        const dt = ((now - last) / 1000) * rate * SPEED; last = now; shown = now
        setU((v) => { const n = v + dt / DRIVE.duration; if (n >= 1) { setPlaying(false); return 1 } return n })
      }
      raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [playing, rate])

  // Both apps read the drive smoothly between its once-a-second readings.
  const web = SAMPLES[indexAt(u)]
  const ios: Sample = useMemo(() => {
    const r = DRIVE.readingAt(u)
    return { ...web, u, mph: r.mph, rpm: r.rpm, gear: r.gear, throttle: r.throttle, brake: r.brake, gLong: r.gLong, gLat: r.gLat, abs: r.abs, at: DRIVE.pointAt(DRIVE.placeAt(u)) }
  }, [u, web])

  const toggle = () => { if (u >= 1) setU(0); setPlaying(!playing); track(playing ? "replay_paused" : "replay_played") }
  const seek = (v: number) => { setU(Math.max(0, Math.min(1, v))); setPlaying(false) }
  const jump = (forward: boolean) => {
    const e = forward ? EVENTS.find((x) => x.at > u + 0.002) : [...EVENTS].reverse().find((x) => x.at < u - 0.01)
    seek(e ? Math.max(0, e.at - 1 / DRIVE.duration) : forward ? 1 : 0)
  }
  const cycle = () => setRate((r) => (r >= 8 ? 1 : r * 2))

  // Layout: the window takes most of the stage, the phone overlaps its right edge.
  // The phone only covers the web app's outer margin, never its replay card.
  const desktop = width >= 760
  const K = 0.98 // phone height / window height
  const winW = desktop ? (width + 14) / (1 + (FRAME_W / FRAME_H) * K * (WEB_H / WEB_W)) : 0
  const s = winW / WEB_W
  const winH = WEB_H * s
  const ps = desktop ? (winH * K) / FRAME_H : Math.min(0.86, (width - 8) / FRAME_W)
  const stageH = desktop ? winH * K + width * 0.04 : FRAME_H * ps

  const phone = (
    <Phone>
      <IosTrip u={u} onWatch={() => { open(); if (u >= 1) setU(0); setPlaying(true) }} onEvent={(at) => { open(at); setPlaying(false) }} />
      {coverMounted && (
        <div className="show-cover absolute inset-0 z-[25]" style={{ transform: screen === "replay" ? "translateY(0)" : "translateY(100%)" }} aria-hidden={screen !== "replay"}>
          <IosReplay r={ios} u={u} playing={playing} rate={rate} onClose={() => setScreen("trip")} onToggle={toggle} onJump={jump} onSeek={seek} onRate={cycle} />
        </div>
      )}
    </Phone>
  )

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

        <div className="relative mt-14 overflow-hidden rounded-[28px] border border-white/10">
          {/* The stage: the hero's road, blurred and dimmed */}
          <div aria-hidden className="absolute inset-0 scale-110 bg-cover bg-center blur-[18px] brightness-[0.45] saturate-[0.9]" style={{ backgroundImage: "url(/hero-road.jpg)" }} />
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,transparent,rgba(12,10,9,0.55))]" />

          <div ref={attach} className="relative mx-auto px-4 py-10 sm:px-[4%] sm:py-[5%]">
            <div className="relative" style={{ height: stageH || undefined }}>
              {desktop && (
                <div className="absolute left-0 top-0 overflow-hidden rounded-[16px] border border-white/[0.12] bg-[#0c0a09] shadow-[0_50px_120px_-30px_rgba(0,0,0,0.85)]" style={{ width: winW, height: winH }}>
                  <div style={{ width: WEB_W, height: WEB_H, transform: `scale(${s})`, transformOrigin: "0 0" }}>
                    <WebTrip r={ios} playing={playing} rate={rate} onToggle={toggle} onStep={(d) => seek((indexAt(u) + d) / SECONDS)} onSeek={(i) => seek(i / SECONDS)} onRate={setRate} onJump={jump} />
                  </div>
                </div>
              )}
              {width > 0 && (
                <div className={desktop ? "absolute right-0" : "flex justify-center"} style={desktop ? { top: width * 0.04 } : undefined}>
                  <div style={{ width: FRAME_W * ps, height: FRAME_H * ps }}>
                    <div style={{ transform: `scale(${ps})`, transformOrigin: "0 0" }}>{phone}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <p className="mt-4 max-w-[820px] text-[13px] leading-[1.55] text-muted-foreground">
          The Canary web app and iPhone app, playing an example drive on a real road: Scenic Loop Drive, Red Rock Canyon, Nevada. The drive, its events and readings are illustrative. Map data © OpenStreetMap contributors, tiles by OpenFreeMap.
        </p>
      </div>
    </section>
  )
}
