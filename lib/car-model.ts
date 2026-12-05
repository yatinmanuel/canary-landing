"use client"

import * as THREE from "three"
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js"
import type { GLTF } from "three/examples/jsm/loaders/GLTFLoader.js"

/* The car model, downloaded and parsed once per page and shared by every
   section that shows it (each clones the scene, sharing the geometry, so a
   clone is instant).

   On load, every mesh that moves with the same part of the rig (the body, a
   wheel, a rim) and shares a material is merged into one, so the whole car
   draws in about two dozen calls instead of ~80. An empty NOSE object marks the headlights. Merged meshes are named
   `<RIGNODE>__<material code>` (e.g. WHEELLF__MBRB) so the scenes can still
   pick out glass, brakes, paint and so on. */
let cached: Promise<GLTF> | null = null

const RIG = /^(MAINBODY|WHEEL(LF|RF|LR|RR)(_RIM)?)$/

function toFloat(a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) {
  const out = new Float32Array(a.count * a.itemSize)
  // getX/Y/Z/W undo the compression (normalised integers) that the file uses.
  const get = [a.getX, a.getY, a.getZ, a.getW]
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = get[k].call(a, i)
  return new THREE.BufferAttribute(out, a.itemSize)
}

function mergeByRig(root: THREE.Object3D) {
  root.updateMatrixWorld(true)
  // Mark the nose (the headlights' centre) before merging, so scenes can orient the car.
  const nb = new THREE.Box3()
  root.traverse((o) => { if ((o as THREE.Mesh).isMesh && /FRONTLIGHT/.test(o.name)) nb.expandByObject(o) })
  const nose = new THREE.Object3D(); nose.name = "NOSE"
  nose.position.copy(root.worldToLocal(nb.getCenter(new THREE.Vector3())))
  const groups = new Map<string, { parent: THREE.Object3D; material: THREE.Material; geos: THREE.BufferGeometry[]; meshes: THREE.Mesh[] }>()
  root.traverse((o) => {
    const mesh = o as THREE.Mesh
    if (!mesh.isMesh || Array.isArray(mesh.material)) return
    let parent: THREE.Object3D = root
    for (let p = mesh.parent; p; p = p.parent) if (RIG.test(p.name)) { parent = p; break }
    const rel = new THREE.Matrix4().copy(parent.matrixWorld).invert().multiply(mesh.matrixWorld)
    const g = new THREE.BufferGeometry()
    for (const name of ["position", "normal", "uv"]) {
      const a = mesh.geometry.getAttribute(name)
      if (a) g.setAttribute(name, toFloat(a))
    }
    const idx = mesh.geometry.getIndex()
    if (idx) g.setIndex(Array.from(idx.array))
    if (!g.getAttribute("normal")) g.computeVertexNormals()
    if (!g.getAttribute("uv")) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.getAttribute("position").count * 2), 2))
    g.applyMatrix4(rel)
    const key = parent.uuid + mesh.material.uuid
    if (!groups.has(key)) groups.set(key, { parent, material: mesh.material, geos: [], meshes: [] })
    groups.get(key)!.geos.push(g)
    groups.get(key)!.meshes.push(mesh)
  })
  for (const { parent, material, geos, meshes } of groups.values()) {
    const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false)
    if (!merged) continue
    for (const m of meshes) m.removeFromParent()
    const code = (material.name.match(/_(M[A-Z0-9]{3})_/) || [])[1] ?? "MISC"
    const out = new THREE.Mesh(merged, material)
    out.name = `${parent === root ? "BODY" : parent.name}__${code}_${/GLASS|MGL/.test(meshes[0].name) ? "GLASS" : ""}${meshes.some((m) => /STEERING|INT/.test(m.name)) ? "INT" : ""}`
    parent.add(out)
    geos.forEach((g) => g !== merged && g.dispose())
  }
  root.add(nose)
}

export function loadCar(): Promise<GLTF> {
  if (!cached) {
    cached = (async () => {
      const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
        import("three/examples/jsm/loaders/GLTFLoader.js"),
        import("three/examples/jsm/libs/meshopt_decoder.module.js"),
      ])
      const loader = new GLTFLoader()
      loader.setMeshoptDecoder(MeshoptDecoder)
      // Every scene draws the car with its own x-ray shader, so the file's
      // textures (8 PNGs, about 1.4 MB) are never shown: skip decoding them.
      loader.register(() => ({ name: "canary_skip_textures", loadTexture: () => Promise.resolve(null as unknown as THREE.Texture) }))
      const gltf = await loader.loadAsync("/models/car.glb")
      mergeByRig(gltf.scene)
      return gltf
    })()
    cached.catch(() => { cached = null })
  }
  return cached
}
