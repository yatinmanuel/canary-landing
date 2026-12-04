"use client"

import posthog from "posthog-js"
import { useEffect } from "react"

/* Cookieless analytics (PostHog): nothing is stored on the visitor's device,
   no session recordings, no autocaptured form values, IP not kept. Events go
   to getcanary.co/ingest (rewritten to PostHog in next.config.ts) so ad
   blockers don't hide most visits. Off unless NEXT_PUBLIC_POSTHOG_KEY is set. */
const KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY

export function Analytics() {
  useEffect(() => {
    if (!KEY || posthog.__loaded) return
    posthog.init(KEY, {
      api_host: "/ingest",
      ui_host: "https://us.posthog.com",
      persistence: "memory",
      disable_persistence: true,
      disable_session_recording: true,
      mask_all_text: false,
      mask_all_element_attributes: true,
      autocapture: { dom_event_allowlist: ["click"], element_allowlist: ["a", "button"] },
      capture_pageview: "history_change",
      capture_pageleave: true,
      ip: false,
      respect_dnt: true,
      person_profiles: "never",
    })
    // Named events for marked elements: <a data-track="event" data-track-label="…">.
    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element | null)?.closest<HTMLElement>("[data-track]")
      if (el?.dataset.track) track(el.dataset.track, el.dataset.trackLabel ? { label: el.dataset.trackLabel } : undefined)
    }
    document.addEventListener("click", onClick, { capture: true })
    return () => document.removeEventListener("click", onClick, { capture: true })
  }, [])
  return null
}

/** A named event; never pass emails or other personal details. */
export function track(event: string, props?: Record<string, string | number | boolean>) {
  if (KEY && posthog.__loaded) posthog.capture(event, props)
}
