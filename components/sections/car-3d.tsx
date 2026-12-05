"use client"

import { useEffect, useRef, useState } from "react"
import * as THREE from "three"
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js"

import { loadCar } from "@/lib/car-model"

/* The car in 3D as an x-ray: the same model file as the replay, drawn with a
   see-through shader that brightens where the surface turns away from the
   eye, so the outline and panel shapes read without computing any edges. A ghosted body, with the two
   CAN networks Canary taps, the modules on them, the harness spliced into
   both, and the Core under the passenger side of the dash. Positions are given
   in car space: u from the rear (0) to the nose (1), w across the car with the
   driver's side positive, h from the floor (0) to the roof (1). */

export type Spot = { name: string; bus: "Powertrain CAN" | "Chassis CAN"; at: [number, number, number] }
type V = [number, number, number]

// Both units sit tucked up under the dash: the Harness on the driver's side,
// spliced into both CAN networks, and the Core on the passenger side, joined
// to it by one cable that hangs behind the dash.
const DASH_U = 0.645
const HARNESS_AT: V = [DASH_U, 0.42, 0.3]
const CORE: V = [DASH_U, -0.42, 0.3]

/* The wiring, routed the way a real loom runs: along the tunnel and the floor,
   up the footwell, through the firewall into the engine bay, never straight
   through the cabin. Each CAN network is a twisted pair that runs from module
   to module (the end modules terminate it), with splices where a branch
   leaves. Points are named; "@Engine" and so on are the modules themselves. */
const P: Record<string, V> = {
  // Powertrain CAN: gearbox, up the front of the tunnel, through the firewall to the engine.
  pt1: [0.6, 0, 0.21], pt2: [0.635, 0, 0.25], PS: [0.648, 0.02, 0.33], pt3: [0.665, -0.02, 0.43], pt4: [0.74, -0.05, 0.5],
  ph1: [0.642, 0.22, 0.34],
  // Chassis CAN: yaw sensor in the centre, along the driver's side of the tunnel,
  // up the footwell through the Harness, then through the firewall to the ABS unit.
  c1: [0.45, 0.1, 0.11], c2: [0.58, 0.3, 0.1], c3: [0.63, 0.39, 0.17], CS: [0.66, 0.47, 0.37], c5: [0.7, 0.56, 0.42], c6: [0.82, 0.62, 0.46],
  st1: [0.68, 0.47, 0.48],
  H: HARNESS_AT,
  // The Core cable hangs in a shallow loop behind the dash.
  k1: [0.638, 0.32, 0.36], k2: [0.635, 0.1, 0.395], k3: [0.635, -0.1, 0.395], k4: [0.638, -0.32, 0.36],
  C: CORE,
}
type Wire = { pts: string[]; kind: "can" | "cable"; mods: string[] }
const WIRES: Wire[] = [
  { pts: ["@Engine", "pt4", "pt3", "PS"], kind: "can", mods: ["Engine"] },
  { pts: ["@Transmission", "pt1", "pt2", "PS"], kind: "can", mods: ["Transmission"] },
  { pts: ["PS", "ph1", "H"], kind: "can", mods: ["Engine", "Transmission"] },
  { pts: ["@Stability control", "c1", "c2", "c3", "H"], kind: "can", mods: ["Stability control"] },
  { pts: ["H", "CS"], kind: "can", mods: ["Brakes and ABS", "Steering"] },
  { pts: ["CS", "c5", "c6", "@Brakes and ABS"], kind: "can", mods: ["Brakes and ABS"] },
  { pts: ["CS", "st1", "@Steering"], kind: "can", mods: ["Steering"] },
  { pts: ["H", "k1", "k2", "k3", "k4", "C"], kind: "cable", mods: [] },
]
const CABLE_PTS = WIRES[WIRES.length - 1].pts
/** The way a module's readings travel: along its wires to the Harness, then the cable to the Core. */
const ROUTE: Record<string, string[]> = {
  Engine: ["@Engine", "pt4", "pt3", "PS", "ph1", "H"],
  Transmission: ["@Transmission", "pt1", "pt2", "PS", "ph1", "H"],
  "Stability control": ["@Stability control", "c1", "c2", "c3", "H"],
  "Brakes and ABS": ["@Brakes and ABS", "c6", "c5", "CS", "H"],
  Steering: ["@Steering", "st1", "CS", "H"],
}
const SPLICES = ["PS", "CS"]
/* The side each stop is seen from: [along the car, across (driver +), up]. */
// Alternating sides (and front/rear) so each step turns the car round.
const VIEWS: V[] = [
  [1.3, 1.0, 1.1],    // Engine: driver's side, from the front
  [0.2, -1.5, 1.3],   // Transmission: passenger side
  [1.5, 0.6, 0.9],    // Brakes and ABS: driver's side, nose on
  [-1.2, -1.2, 1.2],  // Stability control: passenger side, from behind
  [1.0, 1.4, 1.1],    // Steering: driver's side, from the front
  [-0.6, 1.5, 1.0],   // Harness: driver's side, from behind
  [0.5, -1.6, 0.9],   // Core: passenger side
]
const PINK = 0xff0049, LIGHT_PINK = 0xff8fb0

/** A run of straight wire with rounded bends at each corner, as a loom is laid. */
function laid(pts: THREE.Vector3[], bend: number) {
  const path = new THREE.CurvePath<THREE.Vector3>()
  let cur = pts[0].clone()
  for (let i = 1; i < pts.length - 1; i++) {
    const c = pts[i], din = c.clone().sub(pts[i - 1]), dout = pts[i + 1].clone().sub(c)
    const d = Math.min(bend, din.length() / 2, dout.length() / 2)
    const a = c.clone().addScaledVector(din.normalize(), -d), b = c.clone().addScaledVector(dout.normalize(), d)
    if (cur.distanceTo(a) > 1e-4) path.add(new THREE.LineCurve3(cur, a))
    path.add(new THREE.QuadraticBezierCurve3(a, c.clone(), b))
    cur = b
  }
  path.add(new THREE.LineCurve3(cur, pts[pts.length - 1].clone()))
  return path
}

/** Pixels of the frame covered by overlays on the right and at the bottom; the focus centres in the rest. */
export type Inset = { r: number; b: number }

export function Car3D({ spots, active, setActive, still, labels, inset, onFail, onReady }: {
  spots: Spot[]; active: number | null; setActive: (i: number | null) => void; still: boolean; labels: boolean; inset: Inset; onFail: () => void; onReady: () => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const tags = useRef<(HTMLElement | null)[]>([])
  const state = useRef({ active, still, setActive, inset })
  const [ready, setReady] = useState(false)
  const kickRef = useRef<() => void>(() => {})
  // Hand the latest props to the render loop, then redraw once.
  useEffect(() => { state.current = { active, still, setActive, inset }; kickRef.current() }, [active, still, setActive, inset])

  useEffect(() => {
    const el = host.current
    if (!el) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" })
    } catch { onFail(); return }
    renderer.setPixelRatio(1)
    renderer.domElement.className = "absolute inset-0 h-full w-full"
    el.prepend(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(32, 2, 0.1, 100)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableZoom = false
    controls.enablePan = false
    controls.enableDamping = true
    controls.minPolarAngle = 0.55
    controls.maxPolarAngle = 1.38
    controls.autoRotateSpeed = 0.55
    // On phones a drag should scroll the page, not turn the car.
    const touch = window.matchMedia("(pointer: coarse)").matches
    controls.enabled = !touch

    const fg = new THREE.Color().setStyle(getComputedStyle(el).color)
    // Light theme: a dark skeleton on the light card. Additive light can't darken anything
    // (it drew the car as a solid black silhouette), so there the x-ray and glows blend
    // normally, with the line strength as opacity.
    const light = fg.getHSL({ h: 0, s: 0, l: 0 }).l < 0.5

    let disposed = false
    let toWorld: (p: V) => THREE.Vector3 = () => new THREE.Vector3()
    const modules: THREE.Mesh[] = []
    // One material per CAN wire (both strands share it), with the modules it carries.
    const wires: { mat: THREE.MeshBasicMaterial; mods: number[] }[] = []
    let cable: THREE.MeshBasicMaterial | null = null
    let harnessMesh: THREE.Mesh | null = null, coreMesh: THREE.Mesh | null = null
    // Camera: the overview pose, and where it is easing towards.
    const home = { target: new THREE.Vector3(), pos: new THREE.Vector3() }
    // A timed move: the target slides, and the camera orbits on a sphere around it
    // (never cutting through the car), eased in and out.
    const move = { t0: 0, dur: 1.7, fromT: new THREE.Vector3(), toT: new THREE.Vector3(), from: new THREE.Spherical(), to: new THREE.Spherical(), moving: false }
    const sph = new THREE.Spherical(), off = new THREE.Vector3()
    // The view is shifted (not the canvas resized) so the focus sits in the middle of
    // the part of the frame the panel and tab bar leave open. Eased with each move.
    const shift = { x: 0, y: 0, fx: 0, fy: 0, tx: 0, ty: 0 }
    const applyShift = () => {
      const w = el.clientWidth, h = el.clientHeight
      if (w && h) camera.setViewOffset(w, h, shift.x, shift.y, w, h)
      camera.updateProjectionMatrix()
    }
    let lastFocus: number | null = null
    const pulses: { mesh: THREE.Mesh; curve: THREE.CurvePath<THREE.Vector3>; speed: number; offset: number; i: number }[] = []
    let anchors: THREE.Vector3[] = []

    // A soft additive glow, drawn once on a canvas and shared.
    const glowTex = (() => {
      const cv = document.createElement("canvas"); cv.width = cv.height = 64
      const c = cv.getContext("2d")!, g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
      g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,0.45)"); g.addColorStop(1, "rgba(255,255,255,0)")
      c.fillStyle = g; c.fillRect(0, 0, 64, 64)
      return new THREE.CanvasTexture(cv)
    })()
    const halo = (color: THREE.ColorRepresentation, size: number, opacity: number) => {
      const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: light ? opacity * 0.6 : opacity, depthTest: false, depthWrite: false, blending: light ? THREE.NormalBlending : THREE.AdditiveBlending }))
      h.scale.setScalar(size); h.renderOrder = 11
      return h
    }
    let coreGlow: THREE.Sprite | null = null
    // A CAN wire is a twisted pair: two thin strands wound round the run.
    const PITCH = 0.075, TWIST = 0.0062
    const twisted = (path: THREE.CurvePath<THREE.Vector3>, mat: THREE.Material) => {
      const len = path.getLength(), n = Math.max(24, Math.ceil((len / PITCH) * 10))
      const fr = path.computeFrenetFrames(n, false)
      for (const phase of [0, Math.PI]) {
        const pts: THREE.Vector3[] = []
        for (let i = 0; i <= n; i++) {
          const u = i / n, th = (u * len / PITCH) * Math.PI * 2 + phase
          // Taper the twist to nothing at each end, where the pair goes into a connector.
          const k = Math.min(1, u * len / 0.03, (1 - u) * len / 0.03) * TWIST
          pts.push(path.getPointAt(u).addScaledVector(fr.normals[i], Math.cos(th) * k).addScaledVector(fr.binormals[i], Math.sin(th) * k))
        }
        const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, 0.0036, 5, false), mat)
        m.renderOrder = 10; scene.add(m)
      }
    }
    const pt = (name: string, at: Record<string, V>) => toWorld(name.startsWith("@") ? at[name.slice(1)] : P[name])

    // Car space: x along the car (nose +), y up from the floor; w (driver +) maps to -z,
    // because the model is left-hand drive and, facing +x, left is -z.
    const L = 4.6, W = 1.86, H = 1.39
    toWorld = ([u, w, h]) => new THREE.Vector3((u - 0.5) * L, h * H, -w * (W / 2))
    // The same model file as the replay (cached after the first load), drawn as an
    // x-ray: see-through, brighter where the surface turns away from the eye.
    const xray = (strength: number) => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: light ? THREE.NormalBlending : THREE.AdditiveBlending, side: THREE.FrontSide,
      uniforms: { color: { value: fg }, strength: { value: strength } },
      vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
      fragmentShader: light
        ? "uniform vec3 color; uniform float strength; varying vec3 vN; varying vec3 vV; void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(color, clamp(pow(f, 2.2) * strength * 2.4 + 0.01, 0.0, 1.0)); }"
        : "uniform vec3 color; uniform float strength; varying vec3 vN; varying vec3 vV; void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(color * (pow(f, 3.0) * strength + 0.004), 1.0); }",
    })
    loadCar().then(async (gltf) => {
      if (disposed) return
      const model = gltf.scene.clone(true)
      const orient = new THREE.Group(); orient.add(model); scene.add(orient)
      const size = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3())
      model.scale.setScalar(L / Math.max(size.x, size.z))
      model.updateMatrixWorld(true)
      const mid = new THREE.Box3().setFromObject(model).getCenter(new THREE.Vector3())
      const nose = model.getObjectByName("NOSE")!.getWorldPosition(new THREE.Vector3()).sub(mid)
      orient.rotation.y = -Math.atan2(-nose.z, nose.x)
      orient.updateMatrixWorld(true)
      const bb = new THREE.Box3().setFromObject(model), c = bb.getCenter(new THREE.Vector3())
      orient.position.set(-c.x, -bb.min.y, -c.z)
      const M = { body: xray(0.32), glass: xray(0.08), wheel: xray(0.45), inside: xray(0.14) }
      model.traverse((o) => {
        const mesh = o as THREE.Mesh
        if (!mesh.isMesh) return
        const n = o.name
        if (!mesh.geometry.getAttribute("normal")) mesh.geometry.computeVertexNormals()
        mesh.material = /GLASS|MGL/.test(n) ? M.glass : /WHEEL/.test(n) ? M.wheel : /INT|STEERING|MIN/.test(n) ? M.inside : M.body
        mesh.renderOrder = 1
      })

      // The wiring: twisted pairs for the two CAN networks, a sleeved cable to the Core.
      const at: Record<string, V> = Object.fromEntries(spots.map((s) => [s.name, s.at]))
      const idx = (name: string) => spots.findIndex((s) => s.name === name)
      for (const w of WIRES) {
        const path = laid(w.pts.map((n) => pt(n, at)), 0.07)
        if (w.kind === "can") {
          const mat = new THREE.MeshBasicMaterial({ color: fg, transparent: true, opacity: 0.5, depthTest: false })
          twisted(path, mat)
          wires.push({ mat, mods: w.mods.map(idx) })
        } else {
          cable = new THREE.MeshBasicMaterial({ color: PINK, transparent: true, opacity: 0.95, depthTest: false })
          const m = new THREE.Mesh(new THREE.TubeGeometry(path, 120, 0.011, 8, false), cable)
          m.renderOrder = 10; scene.add(m)
          // Clipped to the back of the dash in three places.
          const clipGeo = new THREE.TorusGeometry(0.016, 0.004, 5, 14)
          const clipMat = new THREE.MeshBasicMaterial({ color: fg, transparent: true, opacity: 0.35, depthTest: false })
          for (const u of [0.25, 0.5, 0.75]) {
            const clip = new THREE.Mesh(clipGeo, clipMat)
            clip.position.copy(path.getPointAt(u))
            clip.lookAt(clip.position.clone().add(path.getTangentAt(u)))
            clip.renderOrder = 11; scene.add(clip)
          }
        }
      }
      // Splices: where a branch leaves a network, the wire is joined and taped.
      const spliceGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.035, 8)
      for (const n of SPLICES) {
        const sp = new THREE.Mesh(spliceGeo, new THREE.MeshBasicMaterial({ color: fg, transparent: true, opacity: 0.7, depthTest: false }))
        sp.position.copy(pt(n, at)); sp.renderOrder = 11; scene.add(sp)
      }
      spots.forEach((s, i) => {
        const mod = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.035, 0.065), new THREE.MeshBasicMaterial({ color: fg, depthTest: false, transparent: true, opacity: 0.9 }))
        mod.add(halo(fg, 0.32, 0.35))
        mod.position.copy(toWorld(s.at))
        mod.renderOrder = 12
        mod.userData.i = i
        scene.add(mod)
        modules[i] = mod
      })
      // The Harness: hand-sized like the Core, light pink.
      const harness = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.07), new THREE.MeshBasicMaterial({ color: LIGHT_PINK, depthTest: false }))
      harness.add(halo(LIGHT_PINK, 0.34, 0.75))
      harness.position.copy(toWorld(HARNESS_AT)); harness.renderOrder = 13; scene.add(harness); harnessMesh = harness
      // Hand-sized, like the real unit: about 10 × 3 × 7 cm, with a soft glow.
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.07), new THREE.MeshBasicMaterial({ color: PINK, depthTest: false }))
      coreGlow = halo(PINK, 0.4, 0.9); core.add(coreGlow)
      core.position.copy(toWorld(CORE)); core.renderOrder = 13; scene.add(core); coreMesh = core

      // A stream of readings on every route: five dots per module,
      // sharing one geometry and material per kind so they stay cheap.
      const PER_ROUTE = 5
      const dotGeo = new THREE.SphereGeometry(0.011, 8, 6)
      spots.forEach((s, i) => {
        const path = laid([...(ROUTE[s.name] ?? []), ...CABLE_PTS.slice(1)].map((n) => pt(n, at)), 0.07)
        const speed = 0.62 + (i % 3) * 0.08
        for (let k = 0; k < PER_ROUTE; k++) {
          const p = new THREE.Mesh(dotGeo, new THREE.MeshBasicMaterial({ color: fg, depthTest: false }))
          p.add(halo(fg, 0.11, 0.65))
          p.renderOrder = 14; scene.add(p)
          pulses.push({ mesh: p, curve: path, speed, offset: i * 0.13 + k / PER_ROUTE, i })
        }
      })
      // Label anchors: modules, then the Core, the harness, the two networks, and Canary.
      anchors = [
        ...spots.map((s) => toWorld(s.at)),
        toWorld(CORE),
        toWorld(HARNESS_AT),
      ]

      // Start from the front quarter on the driver's side, a little above.
      const target = new THREE.Vector3(0, H * 0.38, 0)
      controls.target.copy(target)
      // A side three-quarter view from the driver's side, slightly above.
      camera.position.copy(toWorld([0.95, 3.4, 1.9]))
      camera.position.sub(target).setLength(6.3).add(target)
      controls.update()
      home.target.copy(target); home.pos.copy(camera.position)
      await renderer.compileAsync(scene, camera).catch(() => undefined)
      if (disposed) return
      setReady(true)
      onReady()
      drawNow()
    }).catch(() => { if (!disposed) onFail() })


    const resize = () => {
      const w = el.clientWidth, h = el.clientHeight
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      applyShift()
    }
    const ro = new ResizeObserver(() => { resize(); drawNow() })
    ro.observe(el)
    resize()

    // One loop only: everything asks for the next frame through schedule(), which
    // does nothing if a frame is already pending (camera "change" events fire
    // mid-frame and used to start a second loop each time).
    let raf = 0, last = 0
    const schedule = () => { if (!raf) raf = requestAnimationFrame(frame) }
    const drawNow = () => { cancelAnimationFrame(raf); raf = 0; frame(performance.now()) }
    const v = new THREE.Vector3()
    function frame(now: number) {
      raf = 0
      const { active: a, still: s } = state.current
      // 30 frames a second is plenty for a slow turn and a few moving dots.
      if (!s && !move.moving && now - last < 32) { schedule(); return }
      const dt = Math.min(0.05, (now - last) / 1000 || 0)
      last = now
      // Start a move whenever the focus changes.
      if (a !== lastFocus && anchors.length) {
        lastFocus = a
        controls.autoRotate = false
        move.fromT.copy(controls.target)
        move.from.setFromVector3(off.copy(camera.position).sub(controls.target))
        if (a === null) { move.toT.copy(home.target); move.to.setFromVector3(off.copy(home.pos).sub(home.target)) }
        else {
          const p = a < spots.length ? anchors[a] : a === spots.length ? anchors[spots.length + 1] : anchors[spots.length]
          const [du, w, h] = VIEWS[a] ?? VIEWS[0]
          const dir = new THREE.Vector3(du, h, -w).normalize()
          const r = a < spots.length ? 5.4 : 5.2
          move.toT.copy(p)
          move.to.setFromVector3(dir.multiplyScalar(r))
        }
        // Take the short way round.
        let dt2 = move.to.theta - move.from.theta
        while (dt2 > Math.PI) dt2 -= 2 * Math.PI
        while (dt2 < -Math.PI) dt2 += 2 * Math.PI
        move.to.theta = move.from.theta + dt2
        const ins = state.current.inset
        shift.fx = shift.x; shift.fy = shift.y; shift.tx = ins.r / 2; shift.ty = ins.b / 2
        move.t0 = now; move.moving = true
      }
      if (move.moving) {
        const x = s ? 1 : Math.min(1, (now - move.t0) / 1000 / move.dur)
        const e = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
        controls.target.lerpVectors(move.fromT, move.toT, e)
        sph.set(move.from.radius + (move.to.radius - move.from.radius) * e, move.from.phi + (move.to.phi - move.from.phi) * e, move.from.theta + (move.to.theta - move.from.theta) * e)
        camera.position.copy(controls.target).add(off.setFromSpherical(sph))
        shift.x = shift.fx + (shift.tx - shift.fx) * e; shift.y = shift.fy + (shift.ty - shift.fy) * e
        applyShift()
        if (x >= 1) move.moving = false
      } else {
        // The overlays changed without a move (the window crossed a breakpoint): follow at once.
        const ins = state.current.inset
        if (shift.x !== ins.r / 2 || shift.y !== ins.b / 2) { shift.x = ins.r / 2; shift.y = ins.b / 2; applyShift() }
      }
      // In the overview the car turns slowly on its own; focused, it holds still.
      controls.autoRotate = !s && !move.moving && a === null
      controls.update(dt)
      const t = now / 1000
      const mod = a !== null && a < spots.length
      const sys = a !== null && a >= spots.length
      // Focused on a module, only the wires its readings travel along light up.
      for (const w of wires) {
        const on = mod && w.mods.includes(a!)
        w.mat.color.set(on ? PINK : fg)
        w.mat.opacity = on ? 0.95 : mod ? 0.1 : 0.5
      }
      if (cable) cable.opacity = 0.95
      if (harnessMesh) harnessMesh.scale.setScalar(a === spots.length ? 1.5 : 1)
      if (coreMesh) coreMesh.scale.setScalar(a === spots.length + 1 ? 1.5 : 1)
      modules.forEach((m, i) => {
        const on = a === null || a === i || sys
        ;(m.material as THREE.MeshBasicMaterial).color.set(a === i ? PINK : fg)
        ;(m.material as THREE.MeshBasicMaterial).opacity = on ? 1 : 0.25
      })
      if (coreGlow) (coreGlow.material as THREE.SpriteMaterial).opacity = s ? 0.85 : 0.7 + 0.25 * Math.sin(t * 2.4)
      for (const p of pulses) {
        const on = a === null || a === p.i || sys
        p.mesh.visible = !s && on
        if (p.mesh.visible) {
          // Ease in and out along the route: slow off the module, fast in the middle, slow into the Core.
          const x = ((t * p.speed + p.offset) % 1 + 1) % 1
          const e = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
          p.mesh.position.copy(p.curve.getPointAt(e))
          ;(p.mesh.material as THREE.MeshBasicMaterial).color.set(a === p.i ? PINK : fg)
        }
      }
      renderer.render(scene, camera)
      // Pin the HTML labels to their points in the scene.
      const w = el!.clientWidth, h = el!.clientHeight
      anchors.forEach((p, i) => {
        const tag = tags.current[i]
        if (!tag) return
        v.copy(p).project(camera)
        tag.style.transform = `translate(${((v.x + 1) / 2) * w}px, ${((1 - v.y) / 2) * h}px)`
        tag.style.opacity = i < spots.length && mod && a !== i ? "0.15" : "1"
      })
      if (!s || move.moving) schedule()
    }
    const kick = schedule
    controls.addEventListener("change", kick)
    controls.addEventListener("start", () => { move.moving = false })
    kickRef.current = kick

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      kickRef.current = () => {}
      ro.disconnect()
      controls.dispose()
      scene.traverse((o) => {
        const m = o as THREE.Mesh
        m.geometry?.dispose?.()
        const mm = m.material as THREE.Material | THREE.Material[] | undefined
        if (Array.isArray(mm)) mm.forEach((x) => x.dispose()); else mm?.dispose?.()
      })
      glowTex.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      renderer.domElement.remove()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const tag = "pointer-events-none absolute left-0 top-0 whitespace-nowrap transition-opacity will-change-transform"
  const extra = [
    { text: "Core", cls: "rounded-md bg-primary px-2 py-0.5 text-[12.5px] font-medium text-primary-foreground", dx: "-50%", dy: "-170%" },
    { text: "Harness", cls: "rounded-md bg-harness px-2 py-0.5 text-[12.5px] font-medium text-ghost", dx: "-50%", dy: "-170%" },
  ]
  return (
    <div ref={host} className={`absolute inset-0 overflow-hidden text-foreground transition-opacity duration-500 ${ready ? "opacity-100" : "opacity-0"}`}>
      {labels && spots.map((s, i) => (
        <span key={s.name} ref={(n) => { tags.current[i] = n }} className={tag}
>
          <span onClick={() => setActive(i)} className={`pointer-events-auto block -translate-x-1/2 -translate-y-[170%] cursor-pointer rounded-md border px-2 py-0.5 text-left transition-colors hover:border-foreground/40 ${active === i ? "border-primary bg-card text-foreground" : "border-border bg-card/90 text-foreground/85"}`}>
            <span className="block text-[13px] leading-tight">{s.name}</span>
          </span>
        </span>
      ))}
      {labels && extra.map((x, k) => (
        <span key={x.text} ref={(n) => { tags.current[spots.length + k] = n }} aria-hidden className="pointer-events-none absolute left-0 top-0 whitespace-nowrap will-change-transform">
          <span onClick={() => setActive(spots.length + (x.text === "Core" ? 1 : 0))} className={`pointer-events-auto block cursor-pointer ${x.cls}`} style={{ transform: `translate(${x.dx}, ${x.dy})` }}>{x.text}</span>
        </span>
      ))}
      {!labels && extra.slice(0, 1).map((x) => (
        <span key={x.text} ref={(n) => { tags.current[spots.length] = n }} aria-hidden className="pointer-events-none absolute left-0 top-0 will-change-transform">
          <span className={`block ${x.cls}`} style={{ transform: `translate(${x.dx}, ${x.dy})` }}>{x.text}</span>
        </span>
      ))}
    </div>
  )
}
