"use client"

import { useEffect, useState, type RefObject } from "react"

/** True while the element is on screen. Sections use it so their animation
    only runs while someone is looking at them, never all at once. */
export function useInView(ref: RefObject<Element | null>, threshold = 0.25) {
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold })
    io.observe(el)
    return () => io.disconnect()
  }, [ref, threshold])
  return inView
}

/** Turns true once the element comes within `margin` of the screen, and stays
    true. For loading heavy media and maps just before they are needed. */
export function useNear(ref: RefObject<Element | null>, margin = "600px") {
  const [near, setNear] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || near) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setNear(true) }, { rootMargin: margin })
    io.observe(el)
    return () => io.disconnect()
  }, [ref, margin, near])
  return near
}

/** Turns true once the page has finished loading and the browser is idle, so
    work started here never competes with the first paint (the hero). */
export function useAfterLoad(timeout = 2000) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    let idle = 0, timer = 0
    const go = () => {
      if (window.requestIdleCallback) idle = window.requestIdleCallback(() => setReady(true), { timeout })
      else timer = window.setTimeout(() => setReady(true), 200)
    }
    if (document.readyState === "complete") go()
    else window.addEventListener("load", go, { once: true })
    return () => {
      window.removeEventListener("load", go)
      if (idle && window.cancelIdleCallback) window.cancelIdleCallback(idle)
      window.clearTimeout(timer)
    }
  }, [timeout])
  return ready
}
