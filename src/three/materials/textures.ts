import * as THREE from 'three'

/**
 * Procedural PBR-ish textures painted on canvases. Colours were sampled from the supplied
 * reference renders (see docs/ASSET_AUDIT.md). All textures are cached and shared.
 * Convention: 1 UV unit == `WORLD[key]` metres, so geometry UVs are written in metres / size.
 */
export const WORLD = {
  oak: { w: 2.4, h: 1.2 },
  terrazzo: { w: 1.2, h: 1.2 },
  tileWhite: { w: 0.6, h: 0.6 },
  tileBeige: { w: 0.6, h: 0.6 },
  stone: { w: 1.2, h: 1.2 },
  deck: { w: 1.2, h: 1.2 },
  stucco: { w: 2, h: 2 },
  veneer: { w: 1.2, h: 1.2 },
  tileGrey: { w: 1.2, h: 1.2 },
} as const

const cache = new Map<string, THREE.Texture>()

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return { c, g: c.getContext('2d')! }
}

function finish(c: HTMLCanvasElement, srgb = true, repeat = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c)
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  t.anisotropy = 8
  t.generateMipmaps = true
  t.minFilter = THREE.LinearMipmapLinearFilter
  return t
}

const hex = (r: number, g: number, b: number) => `rgb(${r | 0},${g | 0},${b | 0})`

function memo(key: string, make: () => THREE.Texture) {
  let t = cache.get(key)
  if (!t) { t = make(); cache.set(key, t) }
  return t
}

// ───────────────────────── oak floor (wide planks, 2.4 × 1.2 m tile)
export function oakFloor(): { map: THREE.Texture; bump: THREE.Texture } {
  const map = memo('oak:map', () => {
    const W = 2048, H = 1024, rows = 6, rh = H / rows
    const R = rng(11)
    const { c, g } = canvas(W, H)
    for (let r = 0; r < rows; r++) {
      // each row is made of 1–2 boards with a staggered butt joint
      const joint = R() < 0.8 ? W * (0.25 + R() * 0.5) : W + 10
      const segs: [number, number][] = [[0, Math.min(joint, W)], [joint, W]]
      for (const [x0, x1] of segs) {
        if (x1 <= x0) continue
        const tone = 0.86 + R() * 0.24
        const baseR = 190 * tone, baseG = 142 * tone, baseB = 92 * tone
        g.fillStyle = hex(baseR, baseG, baseB)
        g.fillRect(x0, r * rh, x1 - x0, rh)
        // long grain streaks
        for (let i = 0; i < 90; i++) {
          const y = r * rh + R() * rh
          const len = 200 + R() * 900
          const x = x0 + R() * (x1 - x0 - 50)
          g.strokeStyle = `rgba(${90 + R() * 40},${55 + R() * 30},${25 + R() * 20},${0.05 + R() * 0.1})`
          g.lineWidth = 0.6 + R() * 1.6
          g.beginPath()
          g.moveTo(x, y)
          g.bezierCurveTo(x + len * 0.3, y + (R() - 0.5) * 4, x + len * 0.6, y + (R() - 0.5) * 4, Math.min(x + len, x1), y + (R() - 0.5) * 3)
          g.stroke()
        }
        // light cathedral cathedral streaks
        for (let i = 0; i < 14; i++) {
          g.strokeStyle = `rgba(235,200,150,${0.05 + R() * 0.08})`
          g.lineWidth = 2 + R() * 4
          const y = r * rh + R() * rh
          const x = x0 + R() * (x1 - x0)
          g.beginPath(); g.moveTo(x, y); g.lineTo(Math.min(x + 150 + R() * 300, x1), y + (R() - 0.5) * 6); g.stroke()
        }
        // rare knot
        if (R() < 0.18) {
          const kx = x0 + 60 + R() * (x1 - x0 - 120), ky = r * rh + rh * (0.25 + R() * 0.5)
          const grd = g.createRadialGradient(kx, ky, 1, kx, ky, 16)
          grd.addColorStop(0, 'rgba(70,40,20,.55)'); grd.addColorStop(1, 'rgba(70,40,20,0)')
          g.fillStyle = grd; g.beginPath(); g.ellipse(kx, ky, 26, 11, 0, 0, 7); g.fill()
        }
        // butt-joint + side gap
        g.fillStyle = 'rgba(40,24,12,.55)'
        g.fillRect(x0, r * rh, 2, rh)
      }
      g.fillStyle = 'rgba(40,24,12,.5)'
      g.fillRect(0, r * rh, W, 2.5)
    }
    return finish(c)
  })
  const bump = memo('oak:bump', () => {
    const W = 1024, H = 512, rows = 6, rh = H / rows
    const R = rng(12)
    const { c, g } = canvas(W, H)
    g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, W, H)
    for (let i = 0; i < 600; i++) {
      g.strokeStyle = `rgba(${R() < 0.5 ? 0 : 255},${R() < 0.5 ? 0 : 255},${255},${0.05})`
      g.strokeStyle = `rgba(${R() * 255 | 0},${R() * 255 | 0},${R() * 255 | 0},0.06)`
      g.lineWidth = 1
      const y = R() * H, x = R() * W
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 100 + R() * 250, y + (R() - 0.5) * 2); g.stroke()
    }
    g.fillStyle = '#000'
    for (let r = 0; r < rows; r++) g.fillRect(0, r * rh, W, 2)
    return finish(c, false)
  })
  return { map, bump }
}

// ───────────────────────── terrazzo
export function terrazzo(): { map: THREE.Texture; bump: THREE.Texture } {
  const make = (key: string, bumpOnly: boolean) => memo(key, () => {
    const S = 1024
    const R = rng(21)
    const { c, g } = canvas(S, S)
    g.fillStyle = bumpOnly ? '#9a9a9a' : '#c9c0b2'
    g.fillRect(0, 0, S, S)
    const pal = bumpOnly ? ['#c8c8c8'] : ['#ece6da', '#a89d8d', '#d8c8ac', '#85796b', '#f4f1ea', '#b9ac98', '#6f655a']
    for (let i = 0; i < 1300; i++) {
      const x = R() * S, y = R() * S
      const s = 3 + Math.pow(R(), 2.4) * 22
      g.fillStyle = pal[(R() * pal.length) | 0]
      g.beginPath()
      const n = 5 + ((R() * 3) | 0)
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + R() * 0.7, rr = s * (0.55 + R() * 0.55)
        const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.8
        k ? g.lineTo(px, py) : g.moveTo(px, py)
      }
      g.closePath(); g.fill()
      // wrap to keep the tile seamless
      for (const [dx, dy] of [[S, 0], [-S, 0], [0, S], [0, -S]]) {
        if (x + dx > -30 && x + dx < S + 30 && y + dy > -30 && y + dy < S + 30) {
          g.beginPath()
          for (let k = 0; k < n; k++) {
            const a = (k / n) * Math.PI * 2, rr = s * 0.8
            const px = x + dx + Math.cos(a) * rr, py = y + dy + Math.sin(a) * rr * 0.8
            k ? g.lineTo(px, py) : g.moveTo(px, py)
          }
          g.closePath(); g.fill()
        }
      }
    }
    return finish(c, !bumpOnly)
  })
  return { map: make('terrazzo:map', false), bump: make('terrazzo:bump', true) }
}

// ───────────────────────── tiles
function tileSheet(key: string, base: [number, number, number], cols: number, rows: number, opts: { offset?: boolean; grout: string; vary: number; gloss?: boolean; seed: number }) {
  return memo(key, () => {
    const S = 1024
    const R = rng(opts.seed)
    const { c, g } = canvas(S, S)
    g.fillStyle = opts.grout; g.fillRect(0, 0, S, S)
    const tw = S / cols, th = S / rows, gap = 5
    for (let r = 0; r < rows; r++) {
      for (let q = -1; q < cols + 1; q++) {
        const off = opts.offset && r % 2 ? tw / 2 : 0
        const v = 1 + (R() - 0.5) * opts.vary
        g.fillStyle = hex(base[0] * v, base[1] * v, base[2] * v)
        const x = q * tw + off, y = r * th
        g.fillRect(x + gap / 2, y + gap / 2, tw - gap, th - gap)
        if (opts.gloss) {
          const grd = g.createLinearGradient(x, y, x + tw, y + th)
          grd.addColorStop(0, 'rgba(255,255,255,.22)'); grd.addColorStop(0.5, 'rgba(255,255,255,0)'); grd.addColorStop(1, 'rgba(0,0,0,.05)')
          g.fillStyle = grd; g.fillRect(x + gap / 2, y + gap / 2, tw - gap, th - gap)
        }
      }
    }
    return finish(c)
  })
}
export const tileWhite = () => tileSheet('tile:white', [244, 242, 238], 2, 6, { offset: true, grout: '#cfcac2', vary: 0.03, gloss: true, seed: 31 })
export const tileBeige = () => tileSheet('tile:beige', [212, 200, 180], 2, 4, { offset: false, grout: '#bdb19c', vary: 0.04, seed: 32 })
export const tileGrey = () => tileSheet('tile:grey', [176, 174, 170], 2, 2, { offset: false, grout: '#8e8c88', vary: 0.05, seed: 33 })

// ───────────────────────── speckled stone (worktop & splashback)
export function stone(): THREE.Texture {
  return memo('stone', () => {
    const S = 1024, R = rng(41)
    const { c, g } = canvas(S, S)
    g.fillStyle = '#dcd5c6'; g.fillRect(0, 0, S, S)
    for (let i = 0; i < 7000; i++) {
      const dark = R() < 0.55
      g.fillStyle = dark ? `rgba(${120 + R() * 40},${110 + R() * 35},${95 + R() * 30},${0.35 + R() * 0.45})` : `rgba(250,247,240,${0.4 + R() * 0.4})`
      const s = 0.8 + R() * (dark ? 3.2 : 2.4)
      g.beginPath(); g.ellipse(R() * S, R() * S, s, s * (0.6 + R() * 0.5), R() * 3, 0, 7); g.fill()
    }
    return finish(c)
  })
}

// ───────────────────────── balcony deck (warm hardwood)
export function deck(): THREE.Texture {
  return memo('deck', () => {
    const S = 1024, planks = 8, ph = S / planks, R = rng(51)
    const { c, g } = canvas(S, S)
    for (let p = 0; p < planks; p++) {
      const t = 0.85 + R() * 0.3
      g.fillStyle = hex(140 * t, 92 * t, 62 * t)
      g.fillRect(0, p * ph, S, ph)
      for (let i = 0; i < 26; i++) {
        g.strokeStyle = `rgba(${60 + R() * 30},${35 + R() * 20},${20},${0.1 + R() * 0.15})`
        g.lineWidth = 0.7 + R() * 1.4
        const y = p * ph + R() * ph, x = R() * S
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 120 + R() * 400, y + (R() - 0.5) * 3); g.stroke()
      }
      g.fillStyle = 'rgba(25,14,8,.7)'; g.fillRect(0, p * ph, S, 3.2)
      const j = R() * S; g.fillRect(j, p * ph, 2.5, ph)
    }
    return finish(c)
  })
}

// ───────────────────────── oak veneer (vertical grain) for cabinets / wardrobes / furniture
export function veneer(): THREE.Texture {
  return memo('veneer', () => {
    const S = 1024, R = rng(61)
    const { c, g } = canvas(S, S)
    g.fillStyle = '#b3814f'; g.fillRect(0, 0, S, S)
    for (let i = 0; i < 520; i++) {
      const x = R() * S, y = R() * S, len = 120 + R() * 520
      g.strokeStyle = R() < 0.6 ? `rgba(${95 + R() * 40},${60 + R() * 30},${30 + R() * 20},${0.06 + R() * 0.12})` : `rgba(230,190,140,${0.06 + R() * 0.1})`
      g.lineWidth = 0.6 + R() * 2.2
      g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + (R() - 0.5) * 6, y + len * 0.3, x + (R() - 0.5) * 6, y + len * 0.7, x + (R() - 0.5) * 4, y + len); g.stroke()
    }
    return finish(c)
  })
}

// ───────────────────────── exterior stucco (render)
export function stucco(): THREE.Texture {
  return memo('stucco', () => {
    const S = 512, R = rng(71)
    const { c, g } = canvas(S, S)
    g.fillStyle = '#e7e1d6'; g.fillRect(0, 0, S, S)
    for (let i = 0; i < 6000; i++) {
      g.fillStyle = `rgba(${R() < 0.5 ? 90 : 255},${R() < 0.5 ? 80 : 255},${R() < 0.5 ? 70 : 250},${0.03 + R() * 0.05})`
      g.fillRect(R() * S, R() * S, 1 + R() * 3, 1 + R() * 3)
    }
    return finish(c)
  })
}

// ───────────────────────── woven jute rug / textiles (tinted)
export function weave(color: string, coarse = true): THREE.Texture {
  return memo(`weave:${color}:${coarse}`, () => {
    const S = 512, R = rng(81)
    const { c, g } = canvas(S, S)
    g.fillStyle = color; g.fillRect(0, 0, S, S)
    const cell = coarse ? 12 : 4
    for (let y = 0; y < S; y += cell) {
      for (let x = 0; x < S; x += cell) {
        const v = R()
        g.fillStyle = `rgba(${v < 0.5 ? '0,0,0' : '255,255,255'},${0.04 + R() * 0.1})`
        if (((x / cell) + (y / cell)) % 2) g.fillRect(x, y, cell, cell * 0.55)
        else g.fillRect(x, y, cell * 0.55, cell)
      }
    }
    return finish(c)
  })
}

// ───────────────────────── plain grass / asphalt for the site
export function grass(): THREE.Texture {
  return memo('grass', () => {
    const S = 512, R = rng(91)
    const { c, g } = canvas(S, S)
    g.fillStyle = '#3d6b2e'; g.fillRect(0, 0, S, S)
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = `rgba(${40 + R() * 40},${90 + R() * 60},${30 + R() * 30},${0.25})`
      g.fillRect(R() * S, R() * S, 1.5, 3 + R() * 4)
    }
    return finish(c)
  })
}
export function asphalt(): THREE.Texture {
  return memo('asphalt', () => {
    const S = 512, R = rng(92)
    const { c, g } = canvas(S, S)
    g.fillStyle = '#34353a'; g.fillRect(0, 0, S, S)
    for (let i = 0; i < 8000; i++) {
      const v = 40 + R() * 40
      g.fillStyle = `rgba(${v},${v},${v + 4},.35)`
      g.fillRect(R() * S, R() * S, 1.2, 1.2)
    }
    return finish(c)
  })
}

// ───────────────────────── soft radial glow sprite
export function glow(): THREE.Texture {
  return memo('glow', () => {
    const { c, g } = canvas(128, 128)
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    grd.addColorStop(0, 'rgba(255,236,190,1)'); grd.addColorStop(0.25, 'rgba(255,214,140,.55)'); grd.addColorStop(1, 'rgba(255,200,120,0)')
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128)
    return finish(c, true, false)
  })
}
