"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useId } from "react"

import { WORDMARK_PATH } from "@/components/branding/canary-wordmark-text"

/* The footer's oversized wordmark, as a real link home. On the home page it
   scrolls back to the top instead (smoothly, unless reduced motion is on);
   elsewhere it navigates to "/".

   Drawn as an inline SVG: the word is wider than the page so its first and last
   letters run off both sides, the frame shows the top three quarters of the
   letters, and they're filled with a fine line pattern (1 unit lines on a 2.2
   unit pitch in a 1800-wide frame on desktop, coarser on phones) at half
   opacity. The wrapper fades the whole band out from top to bottom. */

const K = 0.7 // wordmark units -> frame units: the word spans about -100..1900
const FRAME_H = 294 // 9.5 top margin + three quarters of the 369-unit letters

function Mark({ pitch, className }: { pitch: number; className: string }) {
  const id = useId().replace(/:/g, "")
  return (
    <svg viewBox={`0 0 1800 ${FRAME_H}`} className={className} aria-hidden>
      <defs>
        <clipPath id={`${id}c`}><rect width="1800" height={FRAME_H} /></clipPath>
        {/* The pattern lives in the path's own (scaled) space, so its pitch is divided by K. */}
        <pattern id={`${id}l`} patternUnits="userSpaceOnUse" width="4200" height={pitch / K}>
          <rect width="4200" height={pitch / 2 / K} fill="currentColor" />
        </pattern>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <path transform={`translate(-100 9.5) scale(${K}) translate(-19 527)`} fill={`url(#${id}l)`} d={WORDMARK_PATH} />
      </g>
    </svg>
  )
}

export function Signature({ label }: { label: string }) {
  const path = usePathname()
  return (
    <Link
      href="/"
      aria-label={label}
      onClick={(e) => {
        if (path !== "/" || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return
        e.preventDefault()
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" })
        if (window.location.hash) history.replaceState(null, "", "/")
      }}
      // active:transform-none: the global press effect (a:active scale) would resize a mark this large.
      className="canary-signature block text-[var(--canary-pink)] opacity-50 transition-opacity hover:opacity-70 active:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
    >
      <Mark pitch={2.2} className="hidden h-auto w-full sm:block" />
      <Mark pitch={4} className="block h-auto w-full sm:hidden" />
    </Link>
  )
}
