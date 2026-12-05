import mulholland from "@/lib/routes/mulholland.json"
import redrock from "@/lib/routes/redrock.json"

/* EXAMPLE drives along real roads. The roads are real (OpenStreetMap
   geometry, fetched once via OSRM into lib/routes); the drives on them are
   illustrative, and the page says so.

   The road decides what happens. Curvature is measured along the real
   geometry; the car's speed is limited by grip in corners and by sensible
   acceleration and braking elsewhere; sideways force is speed² × curvature.
   Events are placed where the road calls for them (cornering and slides at
   the tightest bends, hard braking into one, a launch from an actual stop,
   over-revving on the longest straight) and each event's description is
   generated from the readings at that spot, so text and numbers agree. */

export type LngLat = [number, number]
export type Severity = "info" | "warning" | "critical"
export type Ev = { at: number; kind: string; severity: Severity; title: string; detail: string }
export type Reading = { mph: number; rpm: number; gear: number; throttle: number; brake: number; g: number; abs: boolean; gLong: number; gLat: number }

export const TONE: Record<Severity, string> = { critical: "#ff0049", warning: "#f5a524", info: "#a6a29c" }
export const SEVERITY: Record<Severity, string> = { critical: "Critical", warning: "Warning", info: "Notice" }

/** How each kind of event is recognised, in plain words. */
export const RULES: Record<string, string> = {
  hard_brake: "Braking force passes a set limit, measured by the Core, with the brake pedal down.",
  hard_corner: "Sideways force passes a set limit while the car is moving at speed.",
  traction_loss: "The car's direction and its heading disagree: it's sliding, not turning.",
  impact: "Speed drops sharply in a fraction of a second, faster than any brake can stop a car.",
  donut: "The car spins on the spot: a high rotation rate at low speed.",
  burnout: "The driven wheels turn much faster than the car is moving.",
  launch: "Engine held near the limiter, then the clutch is dropped from a standstill.",
  over_rev: "Engine speed hits the limiter, or a downshift pushes it past it.",
}

const G = 9.81, MPH = 2.23694, DS = 5 // metres between samples
const RATIO = [0, 18, 34, 52, 72, 98] // top speed (mph) of each gear, for rpm
const rad = (d: number) => (d * Math.PI) / 180

type Kind = "hard_brake" | "hard_corner" | "traction_loss" | "launch" | "burnout" | "over_rev" | "impact"
type Plan = { kind: Kind; severity: Severity; title: string }
type State = { t: number; s: number; v: number; a: number; lat: number; rpm?: number; throttle?: number; spin?: boolean }

export type Drive = ReturnType<typeof makeDrive>

export function makeDrive(o: { name: string; place: string; coords: LngLat[]; plan: Plan[]; vmax: number }) {
  const { coords } = o
  // Local metres (equirectangular around the route), then even 5 m samples.
  const lat0 = rad(coords[0][1])
  const xy = coords.map(([lng, lat]) => [rad(lng) * Math.cos(lat0) * 6371000, rad(lat) * 6371000])
  const cum = [0]
  for (let i = 1; i < xy.length; i++) cum.push(cum[i - 1] + Math.hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1]))
  const length = cum[cum.length - 1]
  const n = Math.floor(length / DS)
  const P: number[][] = []
  for (let i = 0, j = 1; i <= n; i++) {
    const d = i * DS
    while (j < cum.length - 1 && cum[j] < d) j++
    const k = (d - cum[j - 1]) / (cum[j] - cum[j - 1] || 1)
    P.push([xy[j - 1][0] + (xy[j][0] - xy[j - 1][0]) * k, xy[j - 1][1] + (xy[j][1] - xy[j - 1][1]) * k])
  }
  // Curvature (1/m): heading change over ±20 m, then smoothed over ±25 m.
  const W = 4
  const heading = (i: number) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]) }
  const raw = P.map((_, i) => {
    let d = heading(Math.min(n, i + W)) - heading(Math.max(0, i - W))
    while (d > Math.PI) d -= 2 * Math.PI
    while (d < -Math.PI) d += 2 * Math.PI
    return Math.abs(d) / (2 * W * DS)
  })
  const K = raw.map((_, i) => { let s = 0, c = 0; for (let j = i - 5; j <= i + 5; j++) if (j >= 0 && j <= n) { s += raw[j]; c++ } return s / c })

  // Where things can happen.
  const peaks: number[] = []
  const order = K.map((k, i) => [k, i]).sort((a, b) => b[0] - a[0])
  for (const [, i] of order) if (i > 40 && i < n - 40 && peaks.every((p) => Math.abs(p - i) > 300 / DS)) peaks.push(i)
  let straight = Math.floor(n / 2), best = Infinity
  for (let i = 60; i < n - 60; i++) { let s = 0; for (let j = i - 40; j <= i + 40; j++) s += K[j]; if (s < best) { best = s; straight = i } }

  // Assign each planned event a place on the road.
  const used = new Set<number>()
  const nextPeak = (minIndex = 0) => { const p = peaks.find((x) => !used.has(x) && x >= minIndex) ?? peaks[0]; used.add(p); return p }
  const placed = o.plan.map((p) => {
    switch (p.kind) {
      case "hard_corner": case "traction_loss": case "impact": return { ...p, i: nextPeak() }
      // Hard braking needs room to build speed first: a bend at least 600 m in.
      case "hard_brake": { const c = nextPeak(Math.round(600 / DS)); return { ...p, i: Math.max(10, c - Math.round(70 / DS)), corner: c } }
      case "launch": return { ...p, i: Math.max(20, straight - Math.round(250 / DS)) }
      case "burnout": return { ...p, i: 0 }
      case "over_rev": return { ...p, i: straight }
    }
  })

  // Speed targets: grip-limited in corners, event overrides on top.
  // A driver reads the road ahead, not every kink in the map's line: speed
  // follows curvature averaged over ±150 m, with gentle throttle and braking.
  const comfort = 3.2 // m/s² sideways, everyday spirited driving
  const KS = K.map((_, i) => { let m = 0, c = 0; for (let j = i - 30; j <= i + 30; j++) if (j >= 0 && j <= n) { m += K[j]; c++ } return Math.max(m / c, K[i] * 0.5) })
  const target = KS.map((k) => Math.min(o.vmax, Math.sqrt(comfort / Math.max(k, 1e-6))))
  const accel = K.map(() => 1.2), decel = K.map(() => 1.8)
  const stops = new Map<number, number>() // index → seconds stopped
  for (const e of placed) {
    const span = (m: number) => [Math.max(0, e.i - Math.round(m / DS)), Math.min(n, e.i + Math.round(m / DS))]
    if (e.kind === "hard_corner" || e.kind === "traction_loss") {
      const want = (e.kind === "hard_corner" ? 0.98 : 0.86) * G
      const [a, b] = span(25); for (let i = a; i <= b; i++) target[i] = Math.max(target[i], Math.sqrt(want / Math.max(K[i], 1e-6)))
    }
    if (e.kind === "hard_brake" && "corner" in e) {
      for (let i = Math.max(0, e.i - 80); i < e.i; i++) { target[i] = o.vmax; accel[i] = 3.4 } // carrying speed in
      // The braking zone uses the corner's exact shape, not the averaged road.
      for (let i = e.i; i <= e.corner; i++) { decel[i] = 8.2; target[i] = Math.min(o.vmax, Math.sqrt(comfort / Math.max(K[i], 1e-6))) }
    }
    if (e.kind === "launch" || e.kind === "burnout") {
      target[e.i] = 0; stops.set(e.i, e.kind === "launch" ? 9 : 7)
      for (let i = e.i; i < Math.min(n, e.i + 30); i++) accel[i] = e.kind === "launch" ? 7.5 : 4.5
    }
    if (e.kind === "over_rev") { const [a, b] = span(200); for (let i = a; i <= b; i++) target[i] = o.vmax }
  }
  target[0] = 0; target[n] = 0

  // Forward (acceleration) and backward (braking) passes.
  const v = target.slice()
  for (let i = 1; i <= n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * accel[i] * DS))
  for (let i = n - 1; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * decel[i] * DS))
  // Even out the small lifts between bends (±60 m), except around the events,
  // which keep their exact speeds; never faster than the road allows.
  const keep = new Set<number>()
  for (const e of placed) for (let i = e.i - 90; i <= ("corner" in e ? e.corner : e.i) + 40; i++) keep.add(i)
  const vs = v.map((x, i) => { if (keep.has(i)) return x; let m = 0, c = 0; for (let j = i - 12; j <= i + 12; j++) if (j >= 0 && j <= n) { m += v[j]; c++ } return Math.min(m / c, x * 1.12, target[i] * 1.12) })
  for (let i = 0; i <= n; i++) v[i] = vs[i]
  // An impact: speed drops by ~18 mph in a few metres, then the car limps on.
  for (const e of placed) if (e.kind === "impact") {
    const drop = Math.min(8, v[e.i] * 0.6)
    for (let i = e.i + 1; i <= Math.min(n, e.i + 40); i++) v[i] = Math.min(v[i], v[e.i] - drop + (i - e.i - 1) * 0.08)
  }

  // Walk the road into timed states (stops add standing time).
  const states: State[] = []
  let t = 0
  for (let i = 0; i <= n; i++) {
    const a = i < n ? (v[i + 1] ** 2 - v[i] ** 2) / (2 * DS) : 0
    const stop = stops.get(i)
    if (stop) {
      const kind = placed.find((e) => e.i === i)?.kind
      for (let k = 0; k <= 10; k++) states.push({ t: t + (stop * k) / 10, s: i * DS, v: 0, a: 0, lat: 0, rpm: kind === "launch" ? 900 + 6000 * Math.min(1, k / 6) : 900 + 5600 * (k > 2 ? 1 : 0), throttle: kind === "launch" ? Math.min(1, k / 6) : k > 2 ? 1 : 0, spin: kind === "burnout" && k > 2 })
      t += stop
    }
    states.push({ t, s: i * DS, v: v[i], a, lat: v[i] ** 2 * K[i] })
    if (i < n) t += DS / Math.max(0.6, (v[i] + v[i + 1]) / 2)
  }
  const duration = t

  const overRev = placed.find((e) => e.kind === "over_rev")
  function toReading(st: State): Reading {
    const mph = st.v * MPH
    const gear = mph < 1 ? 1 : Math.max(1, RATIO.findIndex((r, i) => i > 0 && mph < r)) || 5
    let rpm = st.rpm ?? (mph < 1 ? 900 : 1100 + (mph / RATIO[gear]) * 5800)
    const revving = overRev && Math.abs(st.s - overRev.i * DS) < 45
    if (revving) rpm = Math.max(rpm, 7250 - Math.abs(st.s - overRev.i * DS) * 4)
    // A deceleration beyond any brake (an impact) isn't the pedal: the driver brakes after.
    const brake = -st.a > 11 ? 0.35 : Math.min(1, Math.max(0, -st.a / 9))
    const throttle = st.throttle ?? (revving ? 0.95 : Math.min(1, Math.max(0, st.a > 0 ? 0.25 + st.a / 4 : 0.15 - brake)))
    return { mph, rpm: Math.min(rpm, 7350), gear, throttle, brake, g: Math.min(2, Math.hypot(st.a, st.lat) / G), abs: -st.a > 7, gLong: st.a / G, gLat: st.lat / G }
  }

  /** The state at a fraction u of the drive's time. */
  function stateAt(u: number): State {
    const tt = Math.max(0, Math.min(1, u)) * duration
    let lo = 0, hi = states.length - 1
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (states[m].t <= tt) lo = m; else hi = m }
    const A = states[lo], B = states[hi], k = (tt - A.t) / (B.t - A.t || 1)
    const mix = (p: number, q: number) => p + (q - p) * k
    return { t: tt, s: mix(A.s, B.s), v: mix(A.v, B.v), a: k < 0.5 ? A.a : B.a, lat: mix(A.lat, B.lat), rpm: A.rpm !== undefined && B.rpm !== undefined ? mix(A.rpm, B.rpm) : undefined, throttle: A.throttle ?? B.throttle, spin: A.spin }
  }
  const readingAt = (u: number) => toReading(stateAt(u))
  const placeAt = (u: number) => stateAt(u).s / (n * DS)
  const timeAtIndex = (i: number, after = false) => (states.find((st) => st.s >= i * DS && (!after || st.v > 0))?.t ?? 0) / duration

  // The events, timed and described from the readings where they happen.
  const events: Ev[] = placed.map((e) => {
    let at = timeAtIndex(e.i)
    if (e.kind === "hard_brake" && "corner" in e) {
      let iMax = e.i, aMin = 0
      for (let i = e.i; i <= e.corner; i++) { const a = (v[Math.min(n, i + 1)] ** 2 - v[i] ** 2) / (2 * DS); if (a < aMin) { aMin = a; iMax = i } }
      at = timeAtIndex(iMax)
    }
    if (e.kind === "launch" || e.kind === "burnout") at = (states.find((st) => st.s >= e.i * DS)!.t + (stops.get(e.i) ?? 0) * 0.85) / duration
    const r = readingAt(at)
    const mph = Math.round(r.mph)
    const detail = {
      hard_brake: `${(-r.gLong).toFixed(2)} g of braking at ${mph} mph${r.abs ? ", ABS active" : ""}`,
      hard_corner: `${r.g.toFixed(2)} g sideways at ${mph} mph`,
      traction_loss: `Rear stepped out at ${mph} mph on a tight bend`,
      launch: `${Math.round(r.rpm / 100) * 100} rpm, clutch dropped from a stop`,
      burnout: "Rear wheels spinning from a standstill",
      over_rev: `Limiter hit at ${Math.round(r.rpm / 10) * 10} rpm on the straight`,
      impact: `Speed fell ${Math.round(Math.min(8, v[e.i] * 0.6) * MPH)} mph in a fraction of a second`,
    }[e.kind]
    return { at, kind: e.kind, severity: e.severity, title: e.title, detail }
  }).sort((a, b) => a.at - b.at)

  const pointAt = (f: number): LngLat => {
    const d = Math.max(0, Math.min(1, f)) * length
    let i = cum.findIndex((c) => c >= d); if (i <= 0) i = 1
    const k = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1)
    return [coords[i - 1][0] + (coords[i][0] - coords[i - 1][0]) * k, coords[i - 1][1] + (coords[i][1] - coords[i - 1][1]) * k]
  }
  const pathTo = (f: number): LngLat[] => { const d = Math.max(0, Math.min(1, f)) * length; const out = coords.filter((_, i) => cum[i] <= d); out.push(pointAt(f)); return out }

  const samples = Array.from({ length: 401 }, (_, i) => ({ u: i / 400, ...readingAt(i / 400) }))
  const lngs = coords.map((c) => c[0]), lats = coords.map((c) => c[1])
  const bounds: [LngLat, LngLat] = [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]]

  return { name: o.name, place: o.place, coords, events, duration, length, bounds, pointAt, pathTo, readingAt, placeAt, samples }
}

export const fmtClock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`

/** GPS trackers typically report every 30 s or so; Canary reads continuously. */
export const GPS_EVERY = 30

export const MULHOLLAND = makeDrive({
  name: "Mulholland Drive", place: "Mulholland Drive, Los Angeles", coords: mulholland.coordinates as LngLat[], vmax: 26,
  plan: [
    { kind: "hard_brake", severity: "info", title: "Hard braking" },
    { kind: "launch", severity: "warning", title: "Launch-control start" },
    { kind: "over_rev", severity: "warning", title: "Over-revving" },
    { kind: "traction_loss", severity: "warning", title: "Slide" },
    { kind: "hard_corner", severity: "info", title: "Hard cornering" },
  ],
})

export const REDROCK = makeDrive({
  name: "Red Rock Canyon loop", place: "Scenic Loop Drive, Red Rock Canyon", coords: redrock.coordinates as LngLat[], vmax: 31,
  plan: [
    { kind: "burnout", severity: "warning", title: "Burnout" },
    { kind: "launch", severity: "warning", title: "Launch-control start" },
    { kind: "over_rev", severity: "warning", title: "Over-revving" },
    { kind: "hard_brake", severity: "info", title: "Hard braking" },
    { kind: "hard_corner", severity: "info", title: "Hard cornering" },
    { kind: "traction_loss", severity: "warning", title: "Slide" },
    { kind: "impact", severity: "critical", title: "Impact" },
  ],
})
