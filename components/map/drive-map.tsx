"use client"

import "maplibre-gl/dist/maplibre-gl.css"
import { useEffect, useRef, useState } from "react"
import { useTheme } from "next-themes"
import type { GeoJSONSource, Map as MlMap, Marker } from "maplibre-gl"

import type { Drive, LngLat } from "@/lib/route"

/* A real map (OpenStreetMap data, OpenFreeMap tiles: free, no key) with one
   example drive on it: the road, the part already driven, event pins, GPS
   tracker pings and the car. Shared by the comparison and the replay. */

const STYLE = { dark: "https://tiles.openfreemap.org/styles/dark", light: "https://tiles.openfreemap.org/styles/positron" }

export type Pin = { at: LngLat; color: string; n: string; id: number }

const line = (coords: LngLat[]) => ({ type: "Feature" as const, properties: {}, geometry: { type: "LineString" as const, coordinates: coords } })
const points = (pts: { c: LngLat; p: Record<string, string | number> }[]) => ({ type: "FeatureCollection" as const, features: pts.map(({ c, p }) => ({ type: "Feature" as const, properties: p, geometry: { type: "Point" as const, coordinates: c } })) })

export function DriveMap({ drive, car, driven, pins, pings = [], hover, onPin, label, className = "" }: {
  drive: Drive
  /** Where the car marker is. */
  car: LngLat
  /** The road driven so far; empty to hide the line. */
  driven: LngLat[]
  pins: Pin[]
  /** GPS tracker reports. */
  pings?: LngLat[]
  /** A ghost marker for a hovered moment. */
  hover?: LngLat | null
  onPin?: (id: number) => void
  label: string
  className?: string
}) {
  const { resolvedTheme } = useTheme()
  const theme = resolvedTheme === "light" ? "light" : "dark"
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<MlMap | null>(null)
  const carM = useRef<Marker | null>(null)
  const hoverM = useRef<Marker | null>(null)
  const pinCb = useRef(onPin)
  const [ready, setReady] = useState(false)
  useEffect(() => { pinCb.current = onPin }, [onPin])

  // Built once per theme: the base style's colours differ.
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const ml = await import("maplibre-gl")
      if (cancelled || !el.current) return
      // The worker is served from /public (copied on install), not bundled.
      ml.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs")
      const m = new ml.Map({
        container: el.current, style: STYLE[theme], bounds: drive.bounds, fitBoundsOptions: { padding: { top: 70, bottom: 40, left: 40, right: 40 } },
        attributionControl: { compact: true }, cooperativeGestures: true, dragRotate: false, pitchWithRotate: false,
      })
      m.addControl(new ml.NavigationControl({ showCompass: false }), "bottom-right")
      const dot = document.createElement("div")
      dot.className = "size-4 rounded-full border-[3px] border-white bg-[#ff0049]"
      carM.current = new ml.Marker({ element: dot }).setLngLat(drive.pointAt(0)).addTo(m)
      const ghost = document.createElement("div")
      ghost.className = "size-3 rounded-full border-2 border-white/80 bg-transparent"
      hoverM.current = new ml.Marker({ element: ghost }).setLngLat(drive.pointAt(0))
      const stroke = theme === "dark" ? "#0c0a09" : "#ffffff"
      m.on("style.load", () => {
        m.addSource("road", { type: "geojson", data: line(drive.coords) })
        m.addSource("done", { type: "geojson", data: line([]) })
        m.addSource("pins", { type: "geojson", data: points([]) })
        m.addSource("pings", { type: "geojson", data: points([]) })
        m.addLayer({ id: "road", type: "line", source: "road", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": theme === "dark" ? "#ffffff" : "#0c0a09", "line-opacity": 0.14, "line-width": 9 } })
        m.addLayer({ id: "done", type: "line", source: "done", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#ff0049", "line-width": 4 } })
        m.addLayer({ id: "pings", type: "circle", source: "pings", paint: { "circle-radius": 6, "circle-color": "#a6a29c", "circle-stroke-color": stroke, "circle-stroke-width": 2 } })
        m.addLayer({ id: "pins", type: "circle", source: "pins", paint: { "circle-radius": 9, "circle-color": ["get", "color"], "circle-stroke-color": stroke, "circle-stroke-width": 2.5 } })
        m.addLayer({ id: "pin-n", type: "symbol", source: "pins", layout: { "text-field": ["get", "n"], "text-size": 11, "text-font": ["Noto Sans Bold"], "text-allow-overlap": true }, paint: { "text-color": "#ffffff" } })
        m.on("click", "pins", (e) => { const id = e.features?.[0]?.properties?.id; if (typeof id === "number") pinCb.current?.(id) })
        m.on("mouseenter", "pins", () => { m.getCanvas().style.cursor = "pointer" })
        m.on("mouseleave", "pins", () => { m.getCanvas().style.cursor = "" })
        setReady(true)
      })
      map.current = m
    })()
    return () => { cancelled = true; map.current?.remove(); map.current = null; setReady(false) }
  }, [theme, drive])

  useEffect(() => {
    const m = map.current
    if (!m || !ready) return
    carM.current?.setLngLat(car)
    ;(m.getSource("done") as GeoJSONSource | undefined)?.setData(line(driven))
  }, [ready, car, driven])

  // Pins and pings change rarely; re-upload them only when they do.
  const pinKey = pins.map((p) => p.color).join()
  useEffect(() => {
    const m = map.current
    if (!m || !ready) return
    ;(m.getSource("pins") as GeoJSONSource | undefined)?.setData(points(pins.map((p) => ({ c: p.at, p: { color: p.color, n: p.n, id: p.id } }))))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, pinKey])
  useEffect(() => {
    const m = map.current
    if (!m || !ready) return
    ;(m.getSource("pings") as GeoJSONSource | undefined)?.setData(points(pings.map((c) => ({ c, p: {} }))))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, pings.length])

  useEffect(() => {
    const m = map.current, h = hoverM.current
    if (!m || !ready || !h) return
    if (hover) h.setLngLat(hover).addTo(m)
    else h.remove()
  }, [ready, hover])

  return (
    <div className={`absolute inset-0 ${className}`}>
      {/* MapLibre sets position:relative on its container, so it gets its own full-size box. */}
      <div ref={el} className="h-full w-full" role="region" aria-label={label} />
    </div>
  )
}
