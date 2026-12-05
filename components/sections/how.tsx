"use client"

import { useEffect, useRef, useState } from "react"
import dynamic from "next/dynamic"
import { useTheme } from "next-themes"

import { container } from "@/components/basic/primitives"
import { useInView } from "@/lib/use-in-view"
import type { Spot } from "@/components/sections/car-3d"

const loadCar3D = () => import("@/components/sections/car-3d")
const Car3D = dynamic(() => loadCar3D().then((m) => m.Car3D), { ssr: false })
// The car's code and model start loading the moment this file runs in the browser,
// before the page has finished starting up, so the car is ready before anyone scrolls here.
if (typeof window !== "undefined") {
  void loadCar3D()
  void import("@/lib/car-model").then((m) => m.loadCar())
}

/* Where each module sits in the 3D car: u rear (0) to nose (1), w across with
   the driver's side positive, h floor (0) to roof (1). Same order as MODULES. */
const SPOTS_3D: Spot["at"][] = [[0.84, -0.05, 0.5], [0.56, 0, 0.2], [0.92, 0.62, 0.48], [0.4, 0, 0.18], [0.7, 0.45, 0.58]]

/* How it works, as the install really is: the Canary harness is hardwired
   into the car's powertrain and chassis CAN networks (not the body network),
   the Core adds its own motion sensor and GPS and runs the detection rules,
   and events go out over LTE to Canary and your phone.
   Signal lists are what each module can report; what a given car actually
   shares varies by make and model, and anything missing is "Not reported". */

type Bus = "Powertrain CAN" | "Chassis CAN"
/* What each system handles and the readings it can put on the network,
   grouped the way the car organises them. */
type Group = { name: string; items: string[] }
type Module = { name: string; bus: Bus; handles: string; groups: Group[]; flags: string }
const HEALTH: Group = { name: "Health", items: ["Fault codes"] }

/* Canary taps the powertrain and chassis networks only, never the body
   network (doors, lights, cluster). */
const MODULES: Module[] = [
  { name: "Engine", bus: "Powertrain CAN", handles: "Fuel, ignition, throttle and cooling.", flags: "over-revving, launches and hard running from cold.",
    groups: [
      { name: "Revs and load", items: ["Engine speed", "Engine load", "Rev limiter"] },
      { name: "Driver input", items: ["Accelerator pedal", "Throttle position"] },
      { name: "Temperatures and pressures", items: ["Coolant temperature", "Oil temperature", "Oil pressure", "Intake air temperature", "Boost pressure"] },
      { name: "Fuel", items: ["Fuel level"] },
      HEALTH,
    ] },
  { name: "Transmission", bus: "Powertrain CAN", handles: "Gear selection, the clutch, launch control and drive modes.", flags: "missed downshifts, clutch drops and launch-control starts.",
    groups: [
      { name: "Gears", items: ["Current gear", "Selector position", "Shift requests"] },
      { name: "Modes", items: ["Drive mode", "Launch control"] },
      { name: "Temperatures", items: ["Clutch temperature", "Gearbox oil temperature"] },
      HEALTH,
    ] },
  { name: "Brakes and ABS", bus: "Chassis CAN", handles: "The brakes, the anti-lock system and the four wheel speed sensors.", flags: "hard and panic braking, and wheels locking.",
    groups: [
      { name: "Braking", items: ["Brake pressure", "Brake pedal", "Parking brake"] },
      { name: "Anti-lock brakes", items: ["ABS active", "ABS warning"] },
      { name: "Wheel speed sensors", items: ["Front left", "Front right", "Rear left", "Rear right"] },
      HEALTH,
    ] },
  { name: "Stability control", bus: "Chassis CAN", handles: "Traction control, stability control and the yaw sensor.", flags: "slides, burnouts and stability control switched off.",
    groups: [
      { name: "Motion", items: ["Vehicle speed", "Yaw rate", "Lateral acceleration", "Longitudinal acceleration"] },
      { name: "Traction control", items: ["Active", "Mode"] },
      { name: "Stability control", items: ["Active", "Mode", "Switched off"] },
      HEALTH,
    ] },
  { name: "Steering", bus: "Chassis CAN", handles: "The steering angle sensor and power steering.", flags: "slides and hard cornering, together with stability control.",
    groups: [
      { name: "Steering", items: ["Steering angle", "Steering speed", "Steering torque"] },
      HEALTH,
    ] },
]

const SPOT_LIST: Spot[] = MODULES.map((m, i) => ({ name: m.name, bus: m.bus, at: SPOTS_3D[i] }))

/* The stops: every module, then the Harness and the Core. */
type Stop = { name: string; tab: string; where: string; handles: string; groups: Group[]; flags?: string }
const STOPS: Stop[] = [
  ...MODULES.map((m) => ({ name: m.name, tab: m.name, where: m.bus, handles: m.handles, groups: m.groups, flags: m.flags })),
  { name: "Harness", tab: "Harness", where: "Under the dash, driver's side", handles: "Spliced into the powertrain and chassis networks, and joins both to the Core by one cable.",
    groups: [{ name: "Connects", items: ["Powertrain CAN", "Chassis CAN", "Cable to the Core"] }] },
  { name: "Core", tab: "Core", where: "Under the dash, passenger side", handles: "Its own motion sensor and GPS, the detection rules, and sending events over cellular.", flags: "impacts and power cuts, plus every event from the modules.",
    groups: [
      { name: "Motion sensor", items: ["G-force, three axes", "Rotation, three axes"] },
      { name: "GPS", items: ["Location", "Speed", "Heading"] },
      { name: "Power and signal", items: ["Car battery voltage", "Power cut", "Cellular signal"] },
    ] },
]

/* The car, top down, front to the right (viewBox 1100 × 520), drawn as a
   technical cutaway: body, glass, seats, engine, gearbox, driveshaft and
   exhaust. Two of the car's own networks run through it; the Canary harness
   is spliced into both and runs to the Core under the passenger side of the
   dash. The Core sends events out over LTE. */
type Pt = [number, number]
const CHASSIS_Y = 205, POWER_Y = 345
const CORE: Pt = [660, 300], CW = 36, CH = 17
const busY = (b: Bus) => (b === "Chassis CAN" ? CHASSIS_Y : POWER_Y)
const SPOTS: { at: Pt; label: Pt; side: "top" | "bottom" }[] = [
  { at: [838, 292], label: [880, 476], side: "bottom" },  // Engine, on the block
  { at: [748, 292], label: [730, 476], side: "bottom" },  // Transmission, on the gearbox
  { at: [872, 172], label: [900, 64], side: "top" },      // Brakes and ABS, the ABS unit in the bay
  { at: [560, 262], label: [470, 64], side: "top" },      // Stability control, yaw sensor at the centre
  { at: [628, 226], label: [660, 64], side: "top" },      // Steering, angle sensor on the column
]
/** A module's signal: onto its network, along to the splice, down the harness into the Core. */
const wire = (i: number) => {
  const [x, y] = SPOTS[i].at, by = busY(MODULES[i].bus)
  return `M${x} ${y} V${by} H${CORE[0]} V${by === CHASSIS_Y ? CORE[1] - CH : CORE[1] + CH}`
}
const OUT = `M${CORE[0] - CW} ${CORE[1]} H138`

/* Top-down sports car outline, mirrored about y = 260. */
const BODY = "M180 200 C180 150 222 128 292 126 C352 124 384 134 424 140 C484 147 542 147 602 140 C690 131 790 125 862 137 C922 149 950 198 952 260 C950 322 922 371 862 383 C790 395 690 389 602 380 C542 373 484 373 424 380 C384 386 352 396 292 394 C222 392 180 370 180 320 Z"
const GLASS = "M402 180 Q426 166 480 166 L640 163 Q704 168 716 204 Q722 260 716 316 Q704 352 640 357 L480 354 Q426 354 402 340 Q392 300 392 260 Q392 220 402 180 Z"

function CarDrawing() {
  const wheel = (x: number, y: number) => (
    <g key={`w${x}${y}`}>
      <rect x={x} y={y} width="96" height="34" rx="9" strokeOpacity="0.4" fill="hsl(var(--background))" />
      <rect x={x + 14} y={y + 7} width="68" height="20" rx="4" strokeOpacity="0.22" />
      {Array.from({ length: 9 }, (_, k) => <line key={k} x1={x + 8 + k * 10} x2={x + 8 + k * 10} y1={y + 1} y2={y + 6} strokeOpacity="0.2" />)}
    </g>
  )
  return (
    <g fill="none" stroke="currentColor" strokeLinejoin="round" className="text-foreground">
      {/* Wheels sit under the body; the x-ray shows them through it */}
      {wheel(246, 112)}{wheel(246, 374)}{wheel(724, 112)}{wheel(724, 374)}
      <path d={BODY} strokeOpacity="0.45" strokeWidth="1.5" fill="hsl(var(--background))" fillOpacity="0.78" />
      {/* Shoulder line, inset from the outline */}
      <path d="M200 205 C202 162 236 146 292 144 C380 142 520 160 602 156 C700 150 800 144 858 154 C908 164 930 205 932 260 C930 315 908 356 858 366 C800 376 700 370 602 364 C520 360 380 378 292 376 C236 374 202 358 200 315" strokeOpacity="0.12" />
      {/* Bonnet shut lines and vents */}
      <path d="M738 168 C820 166 890 180 912 214 M738 352 C820 354 890 340 912 306" strokeOpacity="0.16" />
      {/* Glasshouse: windscreen, roof, rear glass */}
      <path d={GLASS} strokeOpacity="0.3" />
      <path d="M640 163 Q676 260 640 357 M480 166 Q462 260 480 354" strokeOpacity="0.2" />
      {/* Mirrors */}
      <path d="M648 140 L668 118 L690 120 L684 142 M648 380 L668 402 L690 400 L684 378" strokeOpacity="0.32" />
      {/* Head and tail lights */}
      <path d="M905 168 Q934 186 944 214 M905 352 Q934 334 944 306" strokeOpacity="0.45" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M190 182 Q186 200 186 214 M190 338 Q186 320 186 306" strokeOpacity="0.45" strokeWidth="2.5" strokeLinecap="round" />
      {/* Seats, with headrests */}
      {[184, 276].map((y) => (
        <g key={y} strokeOpacity="0.24">
          <rect x="514" y={y + 6} width="88" height="52" rx="16" />
          <rect x="520" y={y + 14} width="60" height="36" rx="10" strokeOpacity="0.14" />
          <rect x="498" y={y + 18} width="14" height="28" rx="6" />
        </g>
      ))}
      {/* Dash, steering wheel and column */}
      <path d="M622 178 Q634 260 622 342" strokeOpacity="0.26" />
      <rect x="612" y="196" width="12" height="52" rx="6" strokeOpacity="0.4" />
      <line x1="624" x2="650" y1="222" y2="222" strokeOpacity="0.3" />
      {/* Centre console and gear lever */}
      <rect x="520" y="250" width="100" height="20" rx="6" strokeOpacity="0.2" />
      <circle cx="590" cy="260" r="5" strokeOpacity="0.3" />
      {/* Engine: a V8, two banks of four, with the radiator ahead of it */}
      <rect x="790" y="216" width="98" height="88" rx="10" strokeOpacity="0.38" />
      {[0, 1, 2, 3].map((k) => <g key={k} strokeOpacity="0.28"><circle cx={806 + k * 22} cy="238" r="7" /><circle cx={806 + k * 22} cy="282" r="7" /></g>)}
      <rect x="914" y="200" width="10" height="120" rx="3" strokeOpacity="0.3" />
      {/* Gearbox, driveshaft and rear differential */}
      <path d="M786 246 L770 240 H726 V280 H770 L786 274" strokeOpacity="0.34" />
      <path d="M726 256 H332 M726 264 H332" strokeOpacity="0.2" />
      <circle cx="312" cy="260" r="20" strokeOpacity="0.34" />
      <line x1="294" x2="294" y1="146" y2="374" strokeOpacity="0.2" />
      <line x1="772" x2="772" y1="146" y2="214" strokeOpacity="0.2" />
      <line x1="772" x2="772" y1="306" y2="374" strokeOpacity="0.2" />
      {/* Exhaust: headers to twin pipes and mufflers at the back */}
      <path d="M790 228 C760 228 760 230 700 232 H252 M790 292 C760 292 760 290 700 288 H252" strokeOpacity="0.14" strokeDasharray="6 4" />
      <rect x="206" y="218" width="46" height="26" rx="10" strokeOpacity="0.26" />
      <rect x="206" y="276" width="46" height="26" rx="10" strokeOpacity="0.26" />
    </g>
  )
}

function CarXray({ active, setActive, reduced, labels = true }: { active: number | null; setActive: (i: number | null) => void; reduced: boolean; labels?: boolean }) {
  const on = (i: number) => active === null || active === i
  const pick = (i: number) => ({ onMouseEnter: () => setActive(i), onMouseLeave: () => setActive(null), onClick: () => setActive(active === i ? null : i) })
  return (
    <svg viewBox={labels ? "0 0 1100 520" : "10 104 950 312"} className="h-auto w-full" role="img" aria-label="A technical drawing of a car from above. The car's powertrain and chassis CAN networks run through it. The Canary harness is spliced into both and runs to the Core under the dash. The Core sends events over LTE to Canary and your phone.">
      <CarDrawing />
      {/* The car's own networks */}
      {([["Chassis CAN", CHASSIS_Y, 460, 900], ["Powertrain CAN", POWER_Y, 560, 860]] as const).map(([name, y, x1, x2]) => (
        <g key={name}>
          <path d={`M${x1} ${y} H${x2}`} stroke="currentColor" strokeOpacity="0.5" strokeWidth="2.5" strokeLinecap="round" className="text-foreground" />
          {labels && <text x={x1} y={y + (y === CHASSIS_Y ? -9 : 18)} fontSize="12.5" fill="currentColor" className="text-muted-foreground">{name}</text>}
        </g>
      ))}
      {SPOTS.map((sp, i) => (
        <path key={`s${i}`} d={`M${sp.at[0]} ${sp.at[1]} V${busY(MODULES[i].bus)}`} fill="none" stroke={active === i ? "#ff0049" : "currentColor"} strokeOpacity={active === i ? 0.9 : on(i) ? 0.45 : 0.1} strokeWidth={active === i ? 1.75 : 1.25} className="text-foreground transition-[stroke-opacity]" />
      ))}
      {/* Callouts */}
      {labels && SPOTS.map((sp, i) => {
        const [mx, my] = sp.at, [lx, ly] = sp.label
        const edge = sp.side === "top" ? ly + 12 : ly - 24
        return (
          <g key={`l${i}`} opacity={on(i) ? 1 : 0.3} className="cursor-pointer transition-opacity" {...pick(i)}>
            <path d={`M${mx} ${my} L${lx} ${edge}`} stroke="currentColor" strokeOpacity={active === i ? 0.7 : 0.2} className="text-foreground" />
            <text x={lx} y={ly} textAnchor="middle" fontSize="18" fill="currentColor" className={active === i ? "text-foreground" : "text-foreground/80"}>{MODULES[i].name}</text>
            <text x={lx} y={ly + (sp.side === "top" ? -22 : 20)} textAnchor="middle" fontSize="13" fill="currentColor" className="text-muted-foreground">{MODULES[i].bus}</text>
          </g>
        )
      })}
      {/* Module points */}
      {SPOTS.map((sp, i) => (
        <g key={`m${i}`} className="cursor-pointer" {...pick(i)}>
          <circle cx={sp.at[0]} cy={sp.at[1]} r="14" fill="transparent" />
          <rect x={sp.at[0] - (active === i ? 7 : 6)} y={sp.at[1] - (active === i ? 5 : 4)} width={active === i ? 14 : 12} height={active === i ? 10 : 8} rx="2" fill={active === i ? "#ff0049" : "hsl(var(--background))"} stroke={active === i ? "#ff0049" : "currentColor"} strokeOpacity={on(i) ? 0.85 : 0.25} strokeWidth="1.5" className="text-foreground" />
        </g>
      ))}
      {/* The Canary harness: hardwired into both networks, down to the Core */}
      <path d={`M${CORE[0]} ${CHASSIS_Y} V${CORE[1] - CH} M${CORE[0]} ${POWER_Y} V${CORE[1] + CH}`} stroke="#ff0049" strokeWidth="4" strokeLinecap="round" />
      {[CHASSIS_Y, POWER_Y].map((y) => <rect key={y} x={CORE[0] - 5} y={y - 5} width="10" height="10" transform={`rotate(45 ${CORE[0]} ${y})`} fill="#ff0049" />)}
      {labels && <text x={CORE[0] + 12} y={CHASSIS_Y + 26} fontSize="12" fill="#ff0049" fillOpacity="0.9">Canary harness</text>}
      <rect x={CORE[0] - CW} y={CORE[1] - CH} width={CW * 2} height={CH * 2} rx="9" fill="#ff0049" />
      <text x={CORE[0]} y={CORE[1] + 5} textAnchor="middle" fontSize="13.5" fontWeight="500" fill="#fff">Core</text>
      {/* Out over LTE: events to Canary and your phone */}
      <path d={OUT} fill="none" stroke="#ff0049" strokeOpacity="0.6" strokeDasharray="4 5" strokeWidth="1.5" />
      {labels && <text x="160" y={CORE[1] - 8} fontSize="12" fill="#ff0049" fillOpacity="0.85">LTE</text>}
      <rect x="16" y={CORE[1] - 40} width="122" height="80" rx="14" fill="hsl(var(--card))" stroke="currentColor" strokeOpacity="0.22" className="text-foreground" />
      <text x="77" y={CORE[1] - 8} textAnchor="middle" fontSize="15" fill="currentColor" className="text-foreground">Canary</text>
      <text x="77" y={CORE[1] + 14} textAnchor="middle" fontSize="12.5" fill="currentColor" className="text-muted-foreground">then your phone</text>
      {/* Signals running in, events running out */}
      {!reduced && SPOTS.map((_, i) => on(i) && (
        <circle key={`p${i}`} r="2.75" visibility="hidden" fill={active === i ? "#ff0049" : "currentColor"} fillOpacity="0.85" className="text-foreground">
          {/* Hidden until its staggered start, so it never sits at the corner first. */}
          <set attributeName="visibility" to="visible" begin={`${(i * 0.37).toFixed(2)}s`} />
          <animateMotion dur={`${2 + (i % 3) * 0.35}s`} begin={`${(i * 0.37).toFixed(2)}s`} repeatCount="indefinite" path={wire(i)} />
        </circle>
      ))}
      {!reduced && <circle r="3" fill="#ff0049"><animateMotion dur="2.4s" repeatCount="indefinite" path={OUT} /></circle>}
    </svg>
  )
}


/** What a stop handles and every reading it can report, grouped. */
function StopBody({ s }: { s: Stop }) {
  return (
    <>
      <p className="mt-2 text-[14px] leading-[1.5] text-foreground/80">{s.handles}</p>
      {s.groups.map((g) => (
        <div key={g.name} className="mt-4">
          <div className="text-[12.5px] text-muted-foreground">{g.name}</div>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {g.items.map((x) => <li key={x} className="rounded-md border border-border bg-foreground/[0.03] px-2.5 py-1 text-[13.5px] text-foreground">{x}</li>)}
          </ul>
        </div>
      ))}
    </>
  )
}
const Flags = ({ s }: { s: Stop }) => s.flags
  ? <p className="border-t border-border pt-3 text-[13px] leading-[1.5] text-muted-foreground"><span className="font-medium text-foreground">Flags</span> {s.flags}</p>
  : null

function Arrow({ dir, onClick }: { dir: "prev" | "next"; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={dir === "prev" ? "Previous system" : "Next system"}
      className="grid size-12 shrink-0 place-items-center rounded-full border border-border bg-card text-foreground transition-colors hover:border-foreground/40 active:bg-foreground/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {dir === "prev" ? <path d="M15 5l-7 7 7 7" /> : <path d="M9 5l7 7-7 7" />}
      </svg>
    </button>
  )
}

/** One tab per stop, Overview first; any of them can be picked directly. */
const TABS: { label: string; i: number | null }[] = [{ label: "Overview", i: null }, ...STOPS.map((s, i) => ({ label: s.tab, i }))]

export function HowItWorks() {
  // null is the overview; 0..4 the modules, then the Harness and the Core.
  const [active, setActive] = useState<number | null>(null)
  const n = STOPS.length
  const go = (d: 1 | -1) => setActive((a) => { const k = (a === null ? -1 : a) + d; return k < 0 || k >= n ? (k < -1 ? n - 1 : null) : k })
  const [reduced, setReduced] = useState(false)
  useEffect(() => { const id = requestAnimationFrame(() => setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches)); return () => cancelAnimationFrame(id) }, [])
  const box = useRef<HTMLElement>(null)
  const inView = useInView(box, 0.15)
  // Pulses only run while this section is on screen.
  const still = reduced || !inView
  const [ready, setReady] = useState(false)
  // The car is drawn in the theme's colours (light lines on dark, dark lines on light), so it redraws when the theme changes.
  const { resolvedTheme } = useTheme()
  const [failed, setFailed] = useState(false)
  const [wide, setWide] = useState(true)
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)")
    const on = () => setWide(mq.matches)
    const id = requestAnimationFrame(on)
    mq.addEventListener("change", on)
    return () => { cancelAnimationFrame(id); mq.removeEventListener("change", on) }
  }, [])
  // On phones, keep the picked tab in view in the swipeable row (without moving the page).
  const row = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const r = row.current, t = r?.children[active === null ? 0 : active + 1] as HTMLElement | undefined
    if (r && t) r.scrollTo({ left: t.offsetLeft - (r.clientWidth - t.clientWidth) / 2, behavior: reduced ? "auto" : "smooth" })
  }, [active, reduced])
  const spots = SPOT_LIST
  const overlay = wide && !failed
  const s = active === null ? null : STOPS[active]
  // The part of the frame the panel and the tab bar cover, so the car centres in the rest.
  const inset = overlay ? { r: s ? 404 : 0, b: 72 } : { r: 0, b: 0 }

  const tab = (t: (typeof TABS)[number], big: boolean) => {
    const on = active === t.i
    return (
      <button key={t.label} type="button" onClick={() => setActive(t.i)} aria-current={on ? "true" : undefined}
        className={`shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${big ? "h-11 border px-4 text-[14.5px]" : "h-10 px-3.5 text-[14px]"} ${on ? "border-primary bg-primary font-medium text-primary-foreground" : big ? "border-border bg-card text-foreground/80" : "text-foreground/70 hover:bg-foreground/5 hover:text-foreground"}`}>
        {t.label}
      </button>
    )
  }

  return (
    <section ref={box} id="how" className="scroll-mt-20 bg-background-alt py-28 lg:py-36">
      <div className={container}>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-end">
          <h2 className="max-w-[620px] text-balance text-[clamp(2.25rem,4vw,3.5rem)] font-medium leading-[1.02] tracking-[-0.03em] text-foreground">Wired into the car&apos;s own network</h2>
          <p className="max-w-[520px] text-pretty text-[17px] leading-[1.6] text-muted-foreground lg:justify-self-end">
            The Canary harness is spliced into the car&apos;s powertrain and chassis CAN networks, the lines its engine, gearbox, brakes and steering already use to talk to each other. The harness sits under the driver&apos;s side of the dash and connects to the Core on the passenger side, which adds its own motion sensor and GPS, checks every reading against clear rules, and sends events over LTE.
          </p>
        </div>

        <div className="mt-14 rounded-[20px] border border-border bg-card p-2">
          {failed ? (
            <div className="px-4 pt-6 sm:px-8 lg:px-10">
              <div className="hidden lg:block"><CarXray active={active !== null && active < MODULES.length ? active : null} setActive={setActive} reduced={still} /></div>
              <div className="lg:hidden"><CarXray active={active !== null && active < MODULES.length ? active : null} setActive={setActive} reduced={still} labels={false} /></div>
            </div>
          ) : (
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-background sm:aspect-[16/9] lg:aspect-[1.9/1]">
              {/* A still of the car's opening frame shows at once; the live 3D fades in over it when ready. */}
              {(["light", "dark"] as const).map((t) => (
                <picture key={t} className={`car-still-${t}`}>
                  <source media="(min-width: 1024px)" srcSet={`/media/car-still-19-${t}.webp`} />
                  <source media="(min-width: 640px)" srcSet={`/media/car-still-169-${t}.webp`} />
                  {/* Lazy, so the other theme's still (hidden) is never fetched. */}
                  <img src={`/media/car-still-43-${t}.webp`} alt="" aria-hidden loading="lazy" decoding="async" className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${ready ? "opacity-0" : "opacity-100"}`} />
                </picture>
              ))}
              <Car3D key={resolvedTheme ?? "dark"} spots={spots} active={active} setActive={setActive} still={still} labels={wide} inset={inset} onFail={() => setFailed(true)} onReady={() => setReady(true)} />
              <p className="pointer-events-none absolute left-4 top-3 hidden text-[12px] text-muted-foreground lg:block">Drag to turn the car, or pick a system.</p>
              {overlay && (
                <div className="absolute inset-x-3 bottom-3 flex items-center justify-center gap-2">
                  <Arrow dir="prev" onClick={() => go(-1)} />
                  <div className="flex min-w-0 gap-1 overflow-x-auto rounded-full border border-border bg-card/95 p-1 [scrollbar-width:none]">
                    {TABS.map((t) => tab(t, false))}
                  </div>
                  <Arrow dir="next" onClick={() => go(1)} />
                </div>
              )}
              {overlay && s && (
                <aside aria-live="polite" className="absolute bottom-[76px] right-3 top-3 flex w-[380px] flex-col overflow-y-auto rounded-[14px] border border-border bg-card/95 px-6 py-5">
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="text-[21px] font-medium tracking-[-0.01em] text-foreground">{s.name}</h3>
                    <span className="text-right text-[12.5px] text-muted-foreground">{s.where}</span>
                  </div>
                  <StopBody s={s} />
                  <div className="mt-auto pt-5"><Flags s={s} /></div>
                </aside>
              )}
            </div>
          )}
        </div>

        {!overlay && (
          <>
            <div ref={row} className="-mx-7 mt-3 flex gap-2 overflow-x-auto px-7 pb-1 [scrollbar-width:none] md:-mx-8 md:px-8">
              {TABS.map((t) => tab(t, true))}
            </div>
            <div aria-live="polite" className="mt-3 rounded-[20px] border border-border bg-card p-5">
              <div className="flex items-center gap-3">
                <Arrow dir="prev" onClick={() => go(-1)} />
                <div className="min-w-0 flex-1 text-center">
                  <h3 className="text-[19px] font-medium leading-tight text-foreground">{s ? s.name : "Overview"}</h3>
                  <div className="mt-0.5 text-[13px] text-muted-foreground">{s ? `${active! + 1} of ${n}, ${s.where}` : `${n} stops`}</div>
                </div>
                <Arrow dir="next" onClick={() => go(1)} />
              </div>
              {s ? (
                <>
                  <StopBody s={s} />
                  {s.flags && <div className="mt-5"><Flags s={s} /></div>}
                </>
              ) : (
                <p className="mt-4 text-center text-[14px] leading-[1.5] text-muted-foreground">Five systems, one harness, one Core. Tap one to see what it handles and every reading it can report.</p>
              )}
            </div>
          </>
        )}
        <p className="mt-4 max-w-[820px] text-[13px] leading-[1.55] text-muted-foreground">
          Canary connects to the powertrain and chassis networks only, not the body network (doors, lights, instrument cluster). Which signals a car shares varies by make and model; anything it doesn&apos;t send shows as &ldquo;Not reported&rdquo;, never as a guess.
        </p>
      </div>
    </section>
  )
}
