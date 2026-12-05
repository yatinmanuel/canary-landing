"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"

import { container } from "@/components/basic/primitives"
import { DRIVE, EVENTS, SAMPLES, SECONDS, indexAt, type Sample } from "@/components/showcase/drive"
import { IosReplay, IosTrip, PHONE_H, PHONE_W, Phone } from "@/components/showcase/ios-trip"
import { WEB_H, WEB_W, WebTrip } from "@/components/showcase/web-trip"
import { useAfterLoad, useNear } from "@/lib/use-in-view"

/* The replay as it really looks in the two Canary apps: the web app's trip
   report in a window, and the iPhone app beside it, both playing the same
   example drive on one clock. Both can be scrubbed and stepped. The
   road is real; the drive and its readings are illustrative. */

const FRAME_W = PHONE_W + 22
const FRAME_H = PHONE_H + 22
// Both apps open paused mid-drive, on the event nearest the middle, so the
// first look is a moment worth reading. Nothing plays: the play, speed and
// "watch the whole trip" buttons are drawn as in the apps but do nothing, and
// the clock only moves when someone scrubs, steps or jumps to an event.
const MID = (() => {
  const e = [...EVENTS].sort((p, q) => Math.abs(p.at - 0.45) - Math.abs(q.at - 0.45))[0]
  // The hardest reading in the event's first seconds, where its card is showing.
  const near = SAMPLES.filter((x) => x.u >= e.at && x.u <= e.at + 4 / DRIVE.duration)
  const peak = near.reduce((b, x) => (Math.hypot(x.gLong, x.gLat) > Math.hypot(b.gLong, b.gLat) ? x : b), near[0])
  return peak?.u ?? e.at
})()

const RATE = 2 // the speed the apps show as selected
const noop = () => {}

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
  const [u, setU] = useState(MID)
  const [screen, setScreen] = useState<"trip" | "replay">("replay")
  const [coverMounted, setCoverMounted] = useState(true)
  const [stage, width, attach] = useWidth<HTMLDivElement>()
  // The two apps (and MapLibre with its map tiles) mount once the page has
  // loaded or the stage is close, whichever comes first, so they never compete
  // with the hero. The stage keeps its size meanwhile, so nothing shifts.
  const near = useNear(stage, "400px")
  const afterLoad = useAfterLoad()
  const live = near || afterLoad

  const open = (at: number) => {
    setCoverMounted(true)
    requestAnimationFrame(() => setScreen("replay"))
    setU(Math.max(0, at - 2 / DRIVE.duration))
  }

  // Both apps read the drive smoothly between its once-a-second readings.
  const web = SAMPLES[indexAt(u)]
  const ios: Sample = useMemo(() => {
    const r = DRIVE.readingAt(u)
    return { ...web, u, mph: r.mph, rpm: r.rpm, gear: r.gear, throttle: r.throttle, brake: r.brake, gLong: r.gLong, gLat: r.gLat, abs: r.abs, at: DRIVE.pointAt(DRIVE.placeAt(u)) }
  }, [u, web])

  const seek = (v: number) => setU(Math.max(0, Math.min(1, v)))
  const jump = (forward: boolean) => {
    const e = forward ? EVENTS.find((x) => x.at > u + 0.002) : [...EVENTS].reverse().find((x) => x.at < u - 0.01)
    seek(e ? Math.max(0, e.at - 1 / DRIVE.duration) : forward ? 1 : 0)
  }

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
      <IosTrip u={u} onWatch={noop} onEvent={open} />
      {coverMounted && (
        <div className="show-cover absolute inset-0 z-[25]" style={{ transform: screen === "replay" ? "translateY(0)" : "translateY(100%)" }} aria-hidden={screen !== "replay"}>
          <IosReplay r={ios} u={u} playing={false} rate={RATE} onClose={() => setScreen("trip")} onToggle={noop} onJump={jump} onSeek={seek} onRate={noop} />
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
          {/* Same src and sizes as the hero's photo, so it reuses that optimised file
              instead of downloading the 3840px original. */}
          <Image src="/hero-road.jpg" alt="" aria-hidden fill sizes="100vw" className="scale-110 object-cover object-center blur-[18px] brightness-[0.45] saturate-[0.9]" />
          <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,transparent,rgba(12,10,9,0.55))]" />

          <div ref={attach} className="relative mx-auto px-4 py-10 sm:px-[4%] sm:py-[5%]">
            <div className="relative" style={{ height: stageH || undefined }}>
              {desktop && live && (
                <div className="absolute left-0 top-0 overflow-hidden rounded-[16px] border border-white/[0.12] bg-[#0c0a09] shadow-[0_50px_120px_-30px_rgba(0,0,0,0.85)]" style={{ width: winW, height: winH }}>
                  <div style={{ width: WEB_W, height: WEB_H, transform: `scale(${s})`, transformOrigin: "0 0" }}>
                    <WebTrip r={ios} playing={false} rate={RATE} onToggle={noop} onStep={(d) => seek((indexAt(u) + d) / SECONDS)} onSeek={(i) => seek(i / SECONDS)} onRate={noop} onJump={jump} />
                  </div>
                </div>
              )}
              {width > 0 && live && (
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
