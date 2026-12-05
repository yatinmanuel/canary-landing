import { REDROCK as D, type Ev, type LngLat, type Severity } from "@/lib/route"

/* The example drive, shaped the way the two Canary apps see a trip: one
   reading a second with a time of day, and events with a place and a clock.
   The drive itself is the illustrative Red Rock Canyon loop (lib/route.ts). */

export const DRIVE = D
/** 9:37 PM on the day the page is built; only the clock face matters. */
export const T0 = new Date(2026, 11, 4, 21, 37, 0).getTime()
export const SECONDS = Math.round(D.duration)

export type Sample = { t: number; u: number; mph: number; rpm: number; gear: number; throttle: number; brake: number; gLong: number; gLat: number; abs: boolean; at: LngLat }

/** One reading a second, as the web app's trip replay steps through them. */
export const SAMPLES: Sample[] = Array.from({ length: SECONDS + 1 }, (_, k) => {
  const u = k / SECONDS
  const r = D.readingAt(u)
  return { t: T0 + k * 1000, u, mph: r.mph, rpm: Math.round(r.rpm), gear: r.gear, throttle: r.throttle, brake: r.brake, gLong: r.gLong, gLat: r.gLat, abs: r.abs, at: D.pointAt(D.placeAt(u)) }
})

export type TripEvent = Ev & { n: number; t: number; place: LngLat }
export const EVENTS: TripEvent[] = D.events.map((e, i) => ({ ...e, n: i + 1, t: T0 + e.at * D.duration * 1000, place: D.pointAt(D.placeAt(e.at)) }))

export const TOP_MPH = Math.max(...SAMPLES.map((s) => s.mph))
export const AVG_MPH = SAMPLES.reduce((a, s) => a + s.mph, 0) / SAMPLES.length
export const MILES = D.length / 1609.344
export const ROUTE: LngLat[] = D.coords

/** The sample index at a fraction u of the drive. */
export const indexAt = (u: number) => Math.max(0, Math.min(SECONDS, Math.round(u * SECONDS)))

/** "9:37PM", the iOS app's clock (no space before the period). */
export const iosClock = (t: number) => new Date(t).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace(" ", "")
/** "9:37:00 PM", the web app's replay clock. */
export const webClock = (t: number) => new Date(t).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" })
export const webShort = (t: number) => new Date(t).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
/** "3:44", elapsed time in the iOS replay. */
export const elapsed = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`

export const WORD: Record<Severity, string> = { critical: "Critical", warning: "Attention", info: "Notice" }
