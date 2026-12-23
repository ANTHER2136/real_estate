import * as THREE from 'three'
import { SURFACE_SIZE } from '@/three/materials/materials'

export type FaceKeys = [string, string, string, string, string, string] // +x −x +y −y +z −z

const defaultKey = 'paint'

/**
 * A box whose UVs are written in WORLD METRES divided by each face's surface size, so a shared tiled
 * texture lines up across every wall segment / panel regardless of how the box is cut.
 * `origin` is the box centre in the coordinate space used for UV continuity.
 */
export function worldBox(w: number, h: number, d: number, origin: [number, number, number], faces: FaceKeys): THREE.BoxGeometry {
  const g = new THREE.BoxGeometry(w, h, d)
  const pos = g.attributes.position as THREE.BufferAttribute
  const uv = g.attributes.uv as THREE.BufferAttribute
  for (let f = 0; f < 6; f++) {
    const size = SURFACE_SIZE[faces[f] ?? defaultKey] ?? SURFACE_SIZE[defaultKey]
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k
      const x = pos.getX(i) + origin[0], y = pos.getY(i) + origin[1], z = pos.getZ(i) + origin[2]
      let u = 0, v = 0
      if (f < 2) { u = z; v = y } else if (f < 4) { u = x; v = z } else { u = x; v = y }
      uv.setXY(i, u / size.w, v / size.h)
    }
  }
  uv.needsUpdate = true
  return g
}

/** Flat horizontal rectangle with world-metre UVs. facing: 'up' for floors, 'down' for ceilings. */
export function worldPlane(w: number, d: number, cx: number, cz: number, y: number, key: string, facing: 'up' | 'down'): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(w, d)
  g.rotateX(facing === 'up' ? -Math.PI / 2 : Math.PI / 2)
  g.translate(cx, y, cz)
  const pos = g.attributes.position as THREE.BufferAttribute
  const uv = g.attributes.uv as THREE.BufferAttribute
  const size = SURFACE_SIZE[key] ?? SURFACE_SIZE[defaultKey]
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / size.w, pos.getZ(i) / size.h)
  uv.needsUpdate = true
  return g
}

export function scaleUV(g: THREE.BufferGeometry, su: number, sv: number) {
  const uv = g.attributes.uv as THREE.BufferAttribute
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv)
  uv.needsUpdate = true
  return g
}
