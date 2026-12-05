"use client"

import { useId } from "react"

/* A speed dial: 260° sweep open at the bottom, a ring of ticks that light up
   to the current speed, a glowing pink arc and the number in the middle. */

const START = 140, SWEEP = 260
const rad = (d: number) => (d * Math.PI) / 180
const at = (deg: number, r: number) => [100 + r * Math.cos(rad(deg)), 100 + r * Math.sin(rad(deg))] as const

export function Dial({ mph, max = 100, size = 176, gear }: { mph: number; max?: number; size?: number; gear?: string }) {
  const id = useId().replace(/:/g, "")
  const f = Math.max(0, Math.min(1, mph / max))
  const R = 76
  const arc = (to: number) => {
    const [x0, y0] = at(START, R), [x1, y1] = at(START + to * SWEEP, R)
    return `M${x0.toFixed(2)},${y0.toFixed(2)}A${R},${R} 0 ${to * SWEEP > 180 ? 1 : 0} 1 ${x1.toFixed(2)},${y1.toFixed(2)}`
  }
  const ticks = 50
  const [ex, ey] = at(START + f * SWEEP, R)
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className="shrink-0 overflow-visible" aria-hidden>
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="#ff0049" stopOpacity="0.35" /><stop offset="0.6" stopColor="#ff0049" /><stop offset="1" stopColor="#ff4d7d" /></linearGradient>
        <filter id={`${id}b`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" /></filter>
        <radialGradient id={`${id}r`}><stop offset="0" stopColor="#ff0049" stopOpacity={0.1 + f * 0.14} /><stop offset="1" stopColor="#ff0049" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="100" cy="100" r="70" fill={`url(#${id}r)`} />
      {Array.from({ length: ticks + 1 }, (_, k) => {
        const d = START + (k / ticks) * SWEEP, major = k % 5 === 0
        const [x0, y0] = at(d, 89), [x1, y1] = at(d, major ? 97 : 94)
        const lit = k / ticks <= f + 1e-6 && f > 0
        return <line key={k} x1={x0} y1={y0} x2={x1} y2={y1} stroke={lit ? "#f5f4f2" : "rgba(255,255,255,0.16)"} strokeOpacity={lit ? (major ? 0.95 : 0.7) : 1} strokeWidth={major ? 1.8 : 1.1} strokeLinecap="round" />
      })}
      <path d={arc(1)} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="9" strokeLinecap="round" />
      {f > 0.004 && <>
        <path d={arc(f)} fill="none" stroke="#ff0049" strokeWidth="9" strokeLinecap="round" opacity="0.55" filter={`url(#${id}b)`} />
        <path d={arc(f)} fill="none" stroke={`url(#${id}g)`} strokeWidth="9" strokeLinecap="round" />
        <circle cx={ex} cy={ey} r="7" fill="#ff0049" opacity="0.35" filter={`url(#${id}b)`} />
        <circle cx={ex} cy={ey} r="3.2" fill="#fff" />
      </>}
      <text x="100" y="108" textAnchor="middle" fill="#f5f4f2" style={{ font: "500 54px var(--font-sans)", fontVariantNumeric: "tabular-nums", letterSpacing: "-0.04em" }}>{Math.round(mph)}</text>
      <text x="100" y="130" textAnchor="middle" fill="#a6a29c" style={{ font: "400 13px var(--font-sans)" }}>mph</text>
      {gear !== undefined && <>
        <rect x="80" y="160" width="40" height="22" rx="11" fill="rgba(255,255,255,0.07)" />
        <text x="100" y="175.5" textAnchor="middle" fill="#f5f4f2" style={{ font: "500 12px var(--font-sans)" }}>{gear}</text>
      </>}
    </svg>
  )
}
