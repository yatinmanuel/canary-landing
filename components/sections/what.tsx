"use client"

import { useRef } from "react"

import { container } from "@/components/basic/primitives"
import { useNear } from "@/lib/use-in-view"
import { cn } from "@/lib/utils"

/* What Canary is, in plain words, straight after the hero: one frame of the slide
   clip, zoomed in, with the alert an owner would get as it happens, and how Canary
   differs from a GPS tracker. The frame is f-0113 of event-clips render-drift3
   (frame 112 of /events/traction_loss.mp4), where /events/traction_loss.json reads
   a 33° slide angle, the figure the alert gives. No hardware here; "Wired into the
   car's network" covers that further down. The alert is an illustration of the app,
   not a real one. */

const DIFFS = [
  { yes: "How,", no: "not where", say: "A tracker shows dots on a map. Canary shows how the car was driven." },
  { yes: "A reason,", no: "not a score", say: "Every alert explains exactly why, so anyone can check it." },
  { yes: "Now,", no: "not later", say: "You know while the car is out, not when it comes back." },
]

export function WhatItIs() {
  const box = useRef<HTMLElement>(null)
  // The alert arrives once, when the frame is well on screen, and stays.
  const seen = useNear(box, "0px 0px -35% 0px")

  return (
    <section ref={box} id="what" className="scroll-mt-20 bg-background py-28 lg:py-36">
      <div className={container}>
        <h2 className="max-w-[980px] text-balance text-[clamp(2.75rem,6vw,5rem)] font-medium leading-[0.98] tracking-[-0.04em] text-foreground">
          Not another GPS tracker.
        </h2>

        <div className="mt-12 grid gap-10 lg:mt-16 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
          {/* On phones the alert sits just under the clip, overlapping its edge, so it never covers the car. */}
          <div className="relative min-w-0">
          <div className="relative aspect-video overflow-hidden rounded-[24px] bg-[var(--ghost-black)] ring-1 ring-inset ring-border sm:aspect-[4/3] lg:aspect-auto lg:h-full lg:min-h-[520px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/events/traction_loss-zoom.jpg" alt="A blue BMW sliding sideways through a hairpin at night, trailing tyre smoke."
              loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover object-[62%_50%]" />
            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-1/2 bg-gradient-to-t from-black/70 to-transparent sm:block" />
          </div>
            <div role="img" aria-label="Example alert: Slide detected. BMW 4 Series slid at a 33° angle."
              className={cn("relative mx-auto -mt-7 flex w-[calc(100%-1.5rem)] max-w-[340px] items-start gap-2.5 rounded-[14px] border border-white/10 bg-[rgb(28_25_23/0.86)] px-3 py-2.5 text-white backdrop-blur-md transition-[opacity,transform] duration-500 ease-out delay-300 motion-reduce:transition-none sm:absolute sm:bottom-5 sm:left-5 sm:m-0 sm:w-[340px]",
                seen ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0")}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/media/canary-app-icon.svg" alt="" className="size-8 shrink-0 rounded-[8px]" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[13.5px] font-medium">Slide detected</span>
                  <span className="text-[12px] text-white/55">now</span>
                </div>
                <p className="mt-0.5 text-[13px] leading-[1.4] text-white/85">BMW 4 Series slid at a 33° angle. Tap to view the trip.</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-10">
            <p className="max-w-[520px] text-pretty text-[18px] leading-[1.6] text-muted-foreground">
              Handing over your keys has always meant hoping for the best. Canary changes that: the car speaks for itself, the moment something happens.
            </p>
            <ul className="border-t border-border">
              {DIFFS.map((d) => (
                <li key={d.no} className="border-b border-border py-6">
                  <p className="text-[clamp(1.6rem,2.4vw,2rem)] font-medium leading-[1.05] tracking-[-0.02em] text-foreground">
                    {d.yes} <span className="text-faint">{d.no}</span>
                  </p>
                  <p className="mt-2 text-[15.5px] leading-[1.5] text-muted-foreground">{d.say}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
