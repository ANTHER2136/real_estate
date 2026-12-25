import * as THREE from 'three'
import * as T from './textures'

const cache = new Map<string, THREE.Material>()
const mk = (k: string, f: () => THREE.Material) => {
  let m = cache.get(k)
  if (!m) { m = f(); cache.set(k, m) }
  return m
}
const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p)

/** Shared PBR material library. Keys are referenced by the interior/building engines. */
export const M = {
  paint: () => mk('paint', () => std({ color: '#efeae2', roughness: 0.88, bumpMap: T.plasterBump(), bumpScale: 0.008 })),
  ceiling: () => mk('ceiling', () => std({ color: '#f7f4ee', roughness: 0.94, bumpMap: T.plasterBump(), bumpScale: 0.005 })),
  trim: () => mk('trim', () => std({ color: '#f6f3ee', roughness: 0.42 })),
  stucco: () => mk('stucco', () => std({ color: '#ded6c8', roughness: 0.92, map: T.stucco(), bumpMap: T.plasterBump(), bumpScale: 0.02 })),
  oak: () => mk('oak', () => { const t = T.oakFloor(); return new THREE.MeshPhysicalMaterial({ map: t.map, bumpMap: t.bump, bumpScale: 0.022, roughness: 0.38, clearcoat: 0.32, clearcoatRoughness: 0.32, envMapIntensity: 1.15 }) }),
  terrazzo: () => mk('terrazzo', () => { const t = T.terrazzo(); return new THREE.MeshPhysicalMaterial({ map: t.map, bumpMap: t.bump, bumpScale: 0.012, roughness: 0.24, clearcoat: 0.58, clearcoatRoughness: 0.18, envMapIntensity: 1.3 }) }),
  tileWhite: () => mk('tileWhite', () => new THREE.MeshPhysicalMaterial({ map: T.tileWhite(), roughness: 0.14, clearcoat: 0.85, clearcoatRoughness: 0.1, envMapIntensity: 1.4 })),
  tileBeige: () => mk('tileBeige', () => new THREE.MeshPhysicalMaterial({ map: T.tileBeige(), roughness: 0.28, clearcoat: 0.35, clearcoatRoughness: 0.25, envMapIntensity: 1.1 })),
  tileGrey: () => mk('tileGrey', () => new THREE.MeshPhysicalMaterial({ map: T.tileGrey(), roughness: 0.32, clearcoat: 0.25, clearcoatRoughness: 0.3, envMapIntensity: 0.95 })),
  deck: () => mk('deck', () => std({ map: T.deck(), bumpMap: T.oakFloor().bump, bumpScale: 0.02, roughness: 0.66 })),
  stone: () => mk('stone', () => new THREE.MeshPhysicalMaterial({ map: T.stone(), bumpMap: T.plasterBump(), bumpScale: 0.005, roughness: 0.22, clearcoat: 0.65, clearcoatRoughness: 0.16, envMapIntensity: 1.3 })),
  veneer: () => mk('veneer', () => new THREE.MeshPhysicalMaterial({ map: T.veneer(), bumpMap: T.oakFloor().bump, bumpScale: 0.008, roughness: 0.42, clearcoat: 0.2, clearcoatRoughness: 0.38, envMapIntensity: 0.95 })),
  graphite: () => mk('graphite', () => std({ color: '#383a3d', roughness: 0.42, metalness: 0.08 })),
  charcoal: () => mk('charcoal', () => std({ color: '#222426', roughness: 0.32, metalness: 0.72, envMapIntensity: 1.2 })),
  blackSteel: () => mk('blackSteel', () => std({ color: '#2b2c2e', roughness: 0.28, metalness: 0.82, envMapIntensity: 1.2 })),
  steel: () => mk('steel', () => std({ color: '#b9bcbe', roughness: 0.24, metalness: 0.95, envMapIntensity: 1.3 })),
  chrome: () => mk('chrome', () => std({ color: '#e5e7e8', roughness: 0.1, metalness: 1, envMapIntensity: 1.4 })),
  brass: () => mk('brass', () => std({ color: '#b99a5a', roughness: 0.24, metalness: 0.95, envMapIntensity: 1.3 })),
  white: () => mk('white', () => std({ color: '#f8f7f4', roughness: 0.28 })),
  porcelain: () => mk('porcelain', () => new THREE.MeshPhysicalMaterial({ color: '#fbfaf8', roughness: 0.12, clearcoat: 0.8, clearcoatRoughness: 0.1 })),
  glass: () => mk('glass', () => new THREE.MeshPhysicalMaterial({ color: '#cfe4ea', roughness: 0.02, metalness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.14, side: THREE.FrontSide, depthWrite: false, envMapIntensity: 1.5 })),
  frostedGlass: () => mk('frost', () => new THREE.MeshPhysicalMaterial({ color: '#f2efe8', roughness: 0.48, transparent: true, opacity: 0.86, side: THREE.FrontSide, envMapIntensity: 0.9 })),
  mirror: () => mk('mirror', () => new THREE.MeshPhysicalMaterial({ map: T.mirrorReflection(), color: '#ffffff', roughness: 0.05, metalness: 0.28, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.55 })),
  ledGlow: () => mk('led', () => new THREE.MeshBasicMaterial({ color: '#fff4dc', toneMapped: false })),
  leafA: () => mk('leafA', () => std({ color: '#3f6a3a', roughness: 0.52, side: THREE.DoubleSide })),
  leafB: () => mk('leafB', () => std({ color: '#2f5a33', roughness: 0.54, side: THREE.DoubleSide })),
  leafC: () => mk('leafC', () => std({ color: '#557a3f', roughness: 0.56, side: THREE.DoubleSide })),
  trunk: () => mk('trunk', () => std({ color: '#6b5238', roughness: 0.9 })),
  soil: () => mk('soil', () => std({ color: '#3a2c20', roughness: 1 })),
  ceramic: () => mk('ceramic', () => new THREE.MeshPhysicalMaterial({ color: '#e4dccd', roughness: 0.34, clearcoat: 0.4 })),
  terracotta: () => mk('terracotta', () => std({ color: '#b06a45', roughness: 0.85, bumpMap: T.plasterBump(), bumpScale: 0.015 })),
  linenCream: () => mk('linenCream', () => std({ color: '#d9d0c1', roughness: 0.94, map: T.weave('#d9d0c1', false), bumpMap: T.weaveBump(false), bumpScale: 0.015 })),
  rattan: () => mk('rattan', () => std({ color: '#b79b73', roughness: 0.78, map: T.weave('#b79b73', true), bumpMap: T.weaveBump(true), bumpScale: 0.025, side: THREE.DoubleSide })),
  black: () => mk('black', () => std({ color: '#161718', roughness: 0.45 })),
  tv: () => mk('tv', () => new THREE.MeshPhysicalMaterial({ color: '#0b0c0d', roughness: 0.08, metalness: 0.4, clearcoat: 0.9, clearcoatRoughness: 0.06 })),
  fabric: (c: string) => mk(`fab:${c}`, () => std({ color: c, roughness: 0.94, map: T.weave(c, false), bumpMap: T.weaveBump(false), bumpScale: 0.016 })),
  fabricDouble: (c: string) => mk(`fab2:${c}`, () => std({ color: c, roughness: 0.94, map: T.weave(c, false), bumpMap: T.weaveBump(false), bumpScale: 0.016, side: THREE.DoubleSide })),
  solid: (c: string, r = 0.7, m = 0) => mk(`solid:${c}:${r}:${m}`, () => std({ color: c, roughness: r, metalness: m })),
  solidDouble: (c: string, r = 0.7, m = 0) => mk(`solid2:${c}:${r}:${m}`, () => std({ color: c, roughness: r, metalness: m, side: THREE.DoubleSide })),
  rug: (c: string) => mk(`rug:${c}`, () => std({ color: '#ffffff', roughness: 0.98, map: T.weave(c, true), bumpMap: T.weaveBump(true), bumpScale: 0.03 })),
  grass: () => mk('grass', () => { const t = T.grass(); t.repeat.set(1, 1); return std({ map: t, roughness: 0.98 }) }),
  asphalt: () => mk('asphalt', () => std({ map: T.asphalt(), bumpMap: T.plasterBump(), bumpScale: 0.018, roughness: 0.9 })),
}

export type FinishKey = 'paint' | 'tile-white' | 'tile-beige' | 'terrazzo' | 'stucco'
export type FloorKey = 'oak' | 'terrazzo' | 'deck' | 'tile-grey'

/** Metres per UV unit for each surface so box UVs can be written in world metres. */
export const SURFACE_SIZE: Record<string, { w: number; h: number }> = {
  paint: { w: 1, h: 1 },
  'tile-white': T.WORLD.tileWhite,
  'tile-beige': T.WORLD.tileBeige,
  terrazzo: T.WORLD.terrazzo,
  stucco: T.WORLD.stucco,
  oak: T.WORLD.oak,
  deck: T.WORLD.deck,
  'tile-grey': T.WORLD.tileGrey,
  stone: T.WORLD.stone,
  veneer: T.WORLD.veneer,
}

export const finishMaterial = (k: FinishKey | FloorKey | 'ceiling' | 'trim'): THREE.Material => {
  switch (k) {
    case 'paint': return M.paint()
    case 'tile-white': return M.tileWhite()
    case 'tile-beige': return M.tileBeige()
    case 'terrazzo': return M.terrazzo()
    case 'stucco': return M.stucco()
    case 'oak': return M.oak()
    case 'deck': return M.deck()
    case 'tile-grey': return M.tileGrey()
    case 'ceiling': return M.ceiling()
    case 'trim': return M.trim()
  }
}
