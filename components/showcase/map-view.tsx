"use client"

import "maplibre-gl/dist/maplibre-gl.css"
import { useEffect, useRef, useState } from "react"
import type { GeoJSONSource, Map as MlMap, Marker, PaddingOptions, StyleSpecification } from "maplibre-gl"

import type { LngLat } from "@/lib/route"

/* The two apps' maps, drawn with MapLibre:
   - "osm": the web app's Leaflet map, i.e. OpenStreetMap's standard raster
     tiles with Leaflet-style circle markers.
   - "apple": the iOS app's Apple Maps (dark), approximated by recolouring
     OpenFreeMap's vector tiles to Apple's dark palette, with the app's
     numbered markers. */

export type MapPin = { n: number; at: LngLat; color: string; text?: string }

const OSM: StyleSpecification = {
  version: 8,
  sources: { osm: { type: "raster", tiles: ["a", "b", "c"].map((s) => `https://${s}.tile.openstreetmap.org/{z}/{x}/{y}.png`), tileSize: 256, maxzoom: 19 } },
  layers: [{ id: "osm", type: "raster", source: "osm" }],
}

// Apple Maps, dark appearance, sampled from the iOS app's own screenshots.
const APPLE = { land: "#35475e", road: "#445d7c", major: "#64768d", park: "#005654", water: "#1d3550", building: "#3b4f68", label: "#c3ccd8", halo: "#2b3a4d" }

function recolour(m: MlMap) {
  for (const l of m.getStyle().layers ?? []) {
    const id = l.id.toLowerCase()
    try {
      if (l.type === "background") m.setPaintProperty(l.id, "background-color", APPLE.land)
      else if (l.type === "fill") {
        const c = /water|ocean|lake|river/.test(id) ? APPLE.water : /park|grass|wood|forest|green|nature|scrub|wetland|cemetery|golf|pitch/.test(id) ? APPLE.park : /building/.test(id) ? APPLE.building : APPLE.land
        m.setPaintProperty(l.id, "fill-color", c)
        if (/building/.test(id)) m.setPaintProperty(l.id, "fill-opacity", 0.9)
      } else if (l.type === "fill-extrusion") m.setLayoutProperty(l.id, "visibility", "none")
      else if (l.type === "line") {
        const c = /water|river|stream|canal/.test(id) ? APPLE.water : /boundary|admin/.test(id) ? "#5a6b80" : /motorway|trunk|primary|major/.test(id) ? APPLE.major : APPLE.road
        m.setPaintProperty(l.id, "line-color", c)
      } else if (l.type === "symbol") {
        if (/poi|transit|airport|housenum/.test(id)) m.setLayoutProperty(l.id, "visibility", "none")
        else { m.setPaintProperty(l.id, "text-color", APPLE.label); m.setPaintProperty(l.id, "text-halo-color", APPLE.halo) }
      }
    } catch { /* a layer without that property */ }
  }
}

const line = (c: LngLat[]) => ({ type: "Feature" as const, properties: {}, geometry: { type: "LineString" as const, coordinates: c } })
const pts = (p: { c: LngLat; color?: string }[]) => ({ type: "FeatureCollection" as const, features: p.map(({ c, color }) => ({ type: "Feature" as const, properties: { color: color ?? "#fff" }, geometry: { type: "Point" as const, coordinates: c } })) })

export function MapView({ kind, route, driven, pins, car, start, end, bounds, follow, zoom = 15.2, padding = 30, onReady }: {
  kind: "osm" | "apple" | "dark"
  /** The whole route (web draws it in full; iOS draws the driven part). */
  route: LngLat[]
  driven?: LngLat[]
  pins: MapPin[]
  car?: LngLat | null
  start?: LngLat
  end?: LngLat
  bounds: [LngLat, LngLat]
  /** Keep the camera on the car (the iOS replay). */
  follow?: boolean
  zoom?: number
  padding?: number | PaddingOptions
  onReady?: (m: MlMap) => void
}) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<MlMap | null>(null)
  const markers = useRef<Marker[]>([])
  const [ready, setReady] = useState(false)
  const readyCb = useRef(onReady)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const ml = await import("maplibre-gl")
      if (cancelled || !el.current) return
      ml.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs")
      const m = new ml.Map({
        container: el.current,
        style: kind === "osm" ? OSM : "https://tiles.openfreemap.org/styles/dark",
        bounds, fitBoundsOptions: { padding },
        attributionControl: false, interactive: false, fadeDuration: 0,
      })
      m.on("style.load", () => {
        if (kind === "apple") recolour(m)
        if (kind === "dark") {
          for (const l of m.getStyle().layers ?? []) if (l.type === "symbol" && /poi|transit|airport|housenum/.test(l.id)) m.setLayoutProperty(l.id, "visibility", "none")
          m.addSource("full", { type: "geojson", data: line(route) })
          m.addLayer({ id: "full", type: "line", source: "full", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#f5f4f2", "line-width": 3, "line-opacity": 0.22 } })
        }
        m.addSource("route", { type: "geojson", data: line(kind === "osm" ? route : driven ?? []) })
        if (kind !== "osm") m.addLayer({ id: "glow", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#ff0049", "line-width": 12, "line-blur": 8, "line-opacity": 0.55 } })
        m.addLayer({ id: "route", type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: kind === "osm" ? { "line-color": "#ff0049", "line-width": 4, "line-opacity": 0.9 } : { "line-color": "#ff0049", "line-width": kind === "dark" ? 3.5 : 4.5 } })
        if (kind === "dark") {
          m.addSource("pos", { type: "geojson", data: pts([]) })
          m.addLayer({ id: "halo", type: "circle", source: "pos", paint: { "circle-radius": 16, "circle-color": "#ff0049", "circle-opacity": 0.22, "circle-blur": 0.4 } })
          m.addLayer({ id: "pos", type: "circle", source: "pos", paint: { "circle-radius": 6.5, "circle-color": "#fff", "circle-stroke-color": "#ff0049", "circle-stroke-width": 3 } })
        }
        if (kind === "osm") {
          // Leaflet CircleMarkers: radius is to the stroke's centre line.
          m.addSource("ends", { type: "geojson", data: pts([]) })
          m.addSource("ev", { type: "geojson", data: pts([]) })
          m.addSource("pos", { type: "geojson", data: pts([]) })
          m.addLayer({ id: "start", type: "circle", source: "ends", filter: ["==", ["get", "color"], "start"], paint: { "circle-radius": 5, "circle-color": "#0c0a09", "circle-stroke-color": "#fff", "circle-stroke-width": 2 } })
          m.addLayer({ id: "end", type: "circle", source: "ends", filter: ["==", ["get", "color"], "end"], paint: { "circle-radius": 5, "circle-color": "#fff", "circle-stroke-color": "#0c0a09", "circle-stroke-width": 2 } })
          m.addLayer({ id: "ev", type: "circle", source: "ev", paint: { "circle-radius": 7, "circle-color": ["get", "color"], "circle-stroke-color": "#fff", "circle-stroke-width": 2 } })
          m.addLayer({ id: "pos", type: "circle", source: "pos", paint: { "circle-radius": 7.5, "circle-color": "#fff", "circle-stroke-color": "#ff0049", "circle-stroke-width": 3 } })
        }
        setReady(true)
        readyCb.current?.(m)
      })
      map.current = m
    })()
    return () => { cancelled = true; markers.current.forEach((x) => x.remove()); markers.current = []; map.current?.remove(); map.current = null; setReady(false) }
    // Built once; the data effects below keep it current.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind])

  // Pins and route ends.
  const pinKey = pins.map((p) => p.n + p.color).join()
  useEffect(() => {
    const m = map.current
    if (!m || !ready) return
    if (kind === "osm") {
      ;(m.getSource("ev") as GeoJSONSource).setData(pts(pins.map((p) => ({ c: p.at, color: p.color }))))
      ;(m.getSource("ends") as GeoJSONSource).setData(pts([...(start ? [{ c: start, color: "start" }] : []), ...(end ? [{ c: end, color: "end" }] : [])]))
      return
    }
    ;(async () => {
      const ml = await import("maplibre-gl")
      markers.current.forEach((x) => x.remove())
      markers.current = []
      if (start) {
        const s = document.createElement("div")
        s.className = "ios-start"
        s.innerHTML = '<span class="ios-start-dot"></span><span class="ios-start-label">Start</span>'
        markers.current.push(new ml.Marker({ element: s, anchor: "top", offset: [0, -7] }).setLngLat(start).addTo(m))
      }
      for (const p of pins) {
        const d = document.createElement("div")
        d.className = "ios-pin"
        d.style.background = p.color
        d.style.color = p.text ?? "#0c0a09"
        d.textContent = String(p.n)
        markers.current.push(new ml.Marker({ element: d }).setLngLat(p.at).addTo(m))
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, pinKey, kind])

  // The moving parts.
  useEffect(() => {
    const m = map.current
    if (!m || !ready) return
    if (kind === "osm") (m.getSource("pos") as GeoJSONSource).setData(pts(car ? [{ c: car }] : []))
    else (m.getSource("route") as GeoJSONSource).setData(line(driven ?? []))
    if (kind === "dark") (m.getSource("pos") as GeoJSONSource).setData(pts(car ? [{ c: car }] : []))
    if (follow && car) m.jumpTo({ center: car, zoom })
  }, [ready, car, driven, follow, zoom, kind])

  // Leaving follow mode shows the whole drive again.
  useEffect(() => {
    const m = map.current
    if (m && ready && follow === false) m.fitBounds(bounds, { padding, duration: 600 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [follow, ready])

  // MapLibre puts position: relative on its container, so size it from a wrapper.
  return <div className="absolute inset-0" aria-hidden><div ref={el} className="h-full w-full" /></div>
}
