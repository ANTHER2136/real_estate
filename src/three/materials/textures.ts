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
    const W = 1024, H = 512, rows = 6, rh = H / rows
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
        for (let i = 0; i < 45; i++) {
          const y = r * rh + R() * rh
          const len = 100 + R() * 450
          const x = x0 + R() * Math.max(1, x1 - x0 - 25)
          g.strokeStyle = `rgba(${90 + R() * 40},${55 + R() * 30},${25 + R() * 20},${0.06 + R() * 0.1})`
          g.lineWidth = 0.6 + R() * 1.4
          g.beginPath()
          g.moveTo(x, y)
          g.bezierCurveTo(x + len * 0.3, y + (R() - 0.5) * 3, x + len * 0.6, y + (R() - 0.5) * 3, Math.min(x + len, x1), y + (R() - 0.5) * 2)
          g.stroke()
        }
        // light cathedral streaks
        for (let i = 0; i < 8; i++) {
          g.strokeStyle = `rgba(235,200,150,${0.05 + R() * 0.08})`
          g.lineWidth = 1.5 + R() * 2.5
          const y = r * rh + R() * rh
          const x = x0 + R() * (x1 - x0)
          g.beginPath(); g.moveTo(x, y); g.lineTo(Math.min(x + 80 + R() * 160, x1), y + (R() - 0.5) * 4); g.stroke()
        }
        // rare knot
        if (R() < 0.18) {
          const kx = x0 + 30 + R() * Math.max(1, x1 - x0 - 60), ky = r * rh + rh * (0.25 + R() * 0.5)
          const grd = g.createRadialGradient(kx, ky, 1, kx, ky, 10)
          grd.addColorStop(0, 'rgba(70,40,20,.55)'); grd.addColorStop(1, 'rgba(70,40,20,0)')
          g.fillStyle = grd; g.beginPath(); g.ellipse(kx, ky, 14, 6, 0, 0, 7); g.fill()
        }
        // butt-joint + side gap
        g.fillStyle = 'rgba(40,24,12,.55)'
        g.fillRect(x0, r * rh, 1.5, rh)
      }
      g.fillStyle = 'rgba(40,24,12,.5)'
      g.fillRect(0, r * rh, W, 1.8)
    }
    return finish(c)
  })
  const bump = memo('oak:bump', () => {
    const W = 512, H = 256, rows = 6, rh = H / rows
    const R = rng(12)
    const { c, g } = canvas(W, H)
    g.fillStyle = '#b4b4b4'; g.fillRect(0, 0, W, H)
    for (let i = 0; i < 240; i++) {
      g.strokeStyle = `rgba(${(R() * 255) | 0},${(R() * 255) | 0},${(R() * 255) | 0},0.06)`
      g.lineWidth = 1
      const y = R() * H, x = R() * W
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 60 + R() * 140, y + (R() - 0.5) * 2); g.stroke()
    }
    g.fillStyle = '#000'
    for (let r = 0; r < rows; r++) g.fillRect(0, r * rh, W, 1.5)
    return finish(c, false)
  })
  return { map, bump }
}

// ───────────────────────── terrazzo
export function terrazzo(): { map: THREE.Texture; bump: THREE.Texture } {
  const make = (key: string, bumpOnly: boolean) => memo(key, () => {
    const S = 512
    const R = rng(21)
    const { c, g } = canvas(S, S)
    g.fillStyle = bumpOnly ? '#9a9a9a' : '#c9c0b2'
    g.fillRect(0, 0, S, S)
    const pal = bumpOnly ? ['#c8c8c8'] : ['#ece6da', '#a89d8d', '#d8c8ac', '#85796b', '#f4f1ea', '#b9ac98', '#6f655a']
    for (let i = 0; i < 450; i++) {
      const x = R() * S, y = R() * S
      const s = 1.8 + Math.pow(R(), 2.4) * 12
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
        if (x + dx > -16 && x + dx < S + 16 && y + dy > -16 && y + dy < S + 16) {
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
    const S = 512
    const R = rng(opts.seed)
    const { c, g } = canvas(S, S)
    g.fillStyle = opts.grout; g.fillRect(0, 0, S, S)
    const tw = S / cols, th = S / rows, gap = 3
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
    const S = 512, R = rng(41)
    const { c, g } = canvas(S, S)
    g.fillStyle = '#dcd5c6'; g.fillRect(0, 0, S, S)
    const darkPal = ['rgba(128,118,102,0.45)', 'rgba(148,136,118,0.55)', 'rgba(115,105,92,0.5)']
    const lightPal = ['rgba(250,247,240,0.55)', 'rgba(244,240,232,0.7)']
    for (let i = 0; i < 1500; i++) {
      const dark = R() < 0.55
      g.fillStyle = dark ? darkPal[(R() * darkPal.length) | 0] : lightPal[(R() * lightPal.length) | 0]
      const w = 1 + R() * (dark ? 2.8 : 2.2), h = 1 + R() * (dark ? 2.4 : 1.8)
      g.fillRect(R() * S, R() * S, w, h)
    }
    return finish(c)
  })
}

// ───────────────────────── balcony deck (warm hardwood)
export function deck(): THREE.Texture {
  return memo('deck', () => {
    const S = 512, planks = 8, ph = S / planks, R = rng(51)
    const { c, g } = canvas(S, S)
    for (let p = 0; p < planks; p++) {
      const t = 0.85 + R() * 0.3
      g.fillStyle = hex(140 * t, 92 * t, 62 * t)
      g.fillRect(0, p * ph, S, ph)
      for (let i = 0; i < 16; i++) {
        g.strokeStyle = `rgba(${60 + R() * 30},${35 + R() * 20},20,${0.1 + R() * 0.15})`
        g.lineWidth = 0.7 + R() * 1.2
        const y = p * ph + R() * ph, x = R() * S
        g.beginPath(); g.moveTo(x, y); g.lineTo(x + 60 + R() * 200, y + (R() - 0.5) * 2); g.stroke()
      }
      g.fillStyle = 'rgba(25,14,8,.7)'; g.fillRect(0, p * ph, S, 2)
      const j = R() * S; g.fillRect(j, p * ph, 1.8, ph)
    }
    return finish(c)
  })
}

// ───────────────────────── oak veneer (vertical grain) for cabinets / wardrobes / furniture
export function veneer(): THREE.Texture {
  return memo('veneer', () => {
    const S = 512, R = rng(61)
    const { c, g } = canvas(S, S)
    g.fillStyle = '#b3814f'; g.fillRect(0, 0, S, S)
    for (let i = 0; i < 220; i++) {
      const x = R() * S, y = R() * S, len = 60 + R() * 260
      g.strokeStyle = R() < 0.6 ? `rgba(${95 + R() * 40},${60 + R() * 30},${30 + R() * 20},${0.07 + R() * 0.12})` : `rgba(230,190,140,${0.06 + R() * 0.1})`
      g.lineWidth = 0.6 + R() * 1.6
      g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + (R() - 0.5) * 4, y + len * 0.3, x + (R() - 0.5) * 4, y + len * 0.7, x + (R() - 0.5) * 3, y + len); g.stroke()
    }
    return finish(c)
  })
}

// ───────────────────────── exterior stucco (render)
export function stucco(): THREE.Texture {
  return memo('stucco', () => {
    const S = 256, R = rng(71)
    const { c, g } = canvas(S, S)
    g.fillStyle = '#e7e1d6'; g.fillRect(0, 0, S, S)
    const dark = 'rgba(90,80,70,0.055)', light = 'rgba(255,255,250,0.06)'
    for (let i = 0; i < 1600; i++) {
      g.fillStyle = R() < 0.5 ? dark : light
      g.fillRect(R() * S, R() * S, 1 + R() * 2, 1 + R() * 2)
    }
    return finish(c)
  })
}

// ───────────────────────── fine woven linen / bouclé / jute textiles (512px smooth grain)
export function weave(color: string, coarse = true): THREE.Texture {
  return memo(`weave:${color}:${coarse}`, () => {
    const S = 512, R = rng(81)
    const { c, g } = canvas(S, S)
    g.fillStyle = color; g.fillRect(0, 0, S, S)
    const step = coarse ? 5 : 3
    for (let y = 0; y < S; y += step) {
      const alpha = 0.02 + R() * 0.035
      g.fillStyle = R() < 0.5 ? `rgba(0,0,0,${alpha})` : `rgba(255,252,245,${alpha})`
      g.fillRect(0, y, S, step * 0.5)
    }
    for (let x = 0; x < S; x += step) {
      const alpha = 0.02 + R() * 0.03
      g.fillStyle = R() < 0.5 ? `rgba(0,0,0,${alpha})` : `rgba(255,252,245,${alpha})`
      g.fillRect(x, 0, step * 0.45, S)
    }
    // subtle organic thread slubs (eliminates blocky tiling)
    for (let i = 0; i < 1800; i++) {
      g.fillStyle = R() < 0.5 ? 'rgba(0,0,0,0.035)' : 'rgba(255,250,242,0.045)'
      const w = coarse ? 3 + R() * 14 : 2 + R() * 8
      g.fillRect(R() * S, R() * S, w, 1.5)
    }
    return finish(c)
  })
}

// ───────────────────────── warm sunlit interior room reflection map for mirrors (prevents black mirrors!)
export function mirrorReflection(): THREE.Texture {
  return memo('interior:mirror:refl', () => {
    const W = 256, H = 256
    const { c, g } = canvas(W, H)
    const bg = g.createLinearGradient(0, 0, W * 0.4, H)
    bg.addColorStop(0, '#f4efe6')
    bg.addColorStop(0.28, '#e3dad0')
    bg.addColorStop(0.62, '#c8bfb3')
    bg.addColorStop(1, '#a99e90')
    g.fillStyle = bg; g.fillRect(0, 0, W, H)
    // soft reflected window & ceiling highlight
    const win = g.createLinearGradient(0, 0, W, H * 0.75)
    win.addColorStop(0, 'rgba(255,255,255,0.62)')
    win.addColorStop(0.32, 'rgba(235,244,252,0.32)')
    win.addColorStop(0.55, 'rgba(255,248,236,0.08)')
    win.addColorStop(1, 'rgba(255,255,255,0.22)')
    g.fillStyle = win; g.fillRect(0, 0, W, H)
    // diagonal silvered glass glint
    g.fillStyle = 'rgba(255,255,255,0.28)'
    g.beginPath(); g.moveTo(0, H * 0.15); g.lineTo(W * 0.45, 0); g.lineTo(W * 0.65, 0); g.lineTo(0, H * 0.38); g.closePath(); g.fill()
    return finish(c, true, false)
  })
}

// ───────────────────────── plain grass / asphalt for the site
export function grass(): THREE.Texture {
  return memo('grass', () => {
    const S = 256, R = rng(91)
    const { c, g } = canvas(S, S)
    g.fillStyle = '#284722'; g.fillRect(0, 0, S, S)
    const pal = ['rgba(26,56,22,0.35)', 'rgba(48,86,34,0.28)', 'rgba(34,68,28,0.32)', 'rgba(65,94,38,0.18)']
    for (let i = 0; i < 3200; i++) {
      g.fillStyle = pal[(R() * pal.length) | 0]
      g.fillRect(R() * S, R() * S, 1.5, 2.5 + R() * 3.5)
    }
    return finish(c)
  })
}
export function asphalt(): THREE.Texture {
  return memo('asphalt', () => {
    const S = 256, R = rng(92)
    const { c, g } = canvas(S, S)
    g.fillStyle = '#25262b'; g.fillRect(0, 0, S, S)
    const pal = ['rgba(32,33,38,0.45)', 'rgba(48,50,56,0.38)', 'rgba(68,70,76,0.28)', 'rgba(18,19,22,0.4)']
    for (let i = 0; i < 3600; i++) {
      g.fillStyle = pal[(R() * pal.length) | 0]
      g.fillRect(R() * S, R() * S, 1.2 + R() * 1.4, 1.2 + R() * 1.4)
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

// ───────────────────────── architectural facade plaster + panel seams (world-tiled)
export function facadePlaster(): { map: THREE.Texture; bump: THREE.Texture } {
  const map = memo('facade:plaster:map', () => {
    const S = 512, R = rng(101)
    const { c, g } = canvas(S, S)
    g.fillStyle = '#f2eee7'; g.fillRect(0, 0, S, S)
    // subtle weathered tonal variation
    for (let i = 0; i < 40; i++) {
      const x = R() * S, y = R() * S, rad = 40 + R() * 90
      const grd = g.createRadialGradient(x, y, 2, x, y, rad)
      grd.addColorStop(0, R() < 0.5 ? 'rgba(130,112,92,0.055)' : 'rgba(255,252,246,0.06)')
      grd.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = grd; g.fillRect(0, 0, S, S)
    }
    // fine stucco mineral grain
    for (let i = 0; i < 6500; i++) {
      g.fillStyle = R() < 0.5 ? 'rgba(75,62,48,0.065)' : 'rgba(255,252,245,0.075)'
      g.fillRect(R() * S, R() * S, 1.5, 1.5)
    }
    // architectural groove lines (subtle reveal joints)
    g.strokeStyle = 'rgba(72,58,44,0.14)'; g.lineWidth = 1.5
    for (let y = 0; y < S; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke() }
    g.strokeStyle = 'rgba(72,58,44,0.08)'; g.lineWidth = 1
    for (let x = 0; x < S; x += 256) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, S); g.stroke() }
    return finish(c)
  })
  const bump = memo('facade:plaster:bump', () => {
    const S = 512, R = rng(102)
    const { c, g } = canvas(S, S)
    g.fillStyle = '#808080'; g.fillRect(0, 0, S, S)
    for (let i = 0; i < 7000; i++) {
      const v = (100 + R() * 56) | 0
      g.fillStyle = `rgb(${v},${v},${v})`
      g.fillRect(R() * S, R() * S, 2, 2)
    }
    g.strokeStyle = '#383838'; g.lineWidth = 2
    for (let y = 0; y < S; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke() }
    return finish(c, false)
  })
  return { map, bump }
}

// ───────────────────────── terracotta roof tiles (Mangalore / clay barrel tiles)
export function terracottaRoof(): { map: THREE.Texture; bump: THREE.Texture } {
  const map = memo('facade:roof:map', () => {
    const S = 512, cols = 12, rows = 14, cw = S / cols, rh = S / rows
    const R = rng(111)
    const { c, g } = canvas(S, S)
    g.fillStyle = '#7b3322'; g.fillRect(0, 0, S, S)
    for (let r = 0; r < rows; r++) {
      for (let q = 0; q < cols; q++) {
        const x = q * cw, y = r * rh
        const tone = 0.84 + R() * 0.28
        const grd = g.createLinearGradient(x, y, x + cw, y)
        grd.addColorStop(0, hex(125 * tone, 52 * tone, 36 * tone))
        grd.addColorStop(0.45, hex(195 * tone, 88 * tone, 58 * tone))
        grd.addColorStop(0.75, hex(175 * tone, 74 * tone, 48 * tone))
        grd.addColorStop(1, hex(95 * tone, 38 * tone, 25 * tone))
        g.fillStyle = grd
        g.fillRect(x, y, cw, rh)
        // horizontal overlap shadow at bottom of each tile course
        const sh = g.createLinearGradient(0, y + rh - 9, 0, y + rh)
        sh.addColorStop(0, 'rgba(35,12,6,0)')
        sh.addColorStop(1, 'rgba(35,12,6,0.58)')
        g.fillStyle = sh; g.fillRect(x, y + rh - 9, cw, 9)
        // warm highlight lip at top of course
        g.fillStyle = 'rgba(255,215,180,0.12)'; g.fillRect(x + 2, y + 1, cw - 4, 2)
      }
    }
    return finish(c)
  })
  const bump = memo('facade:roof:bump', () => {
    const S = 512, cols = 12, rows = 14, cw = S / cols, rh = S / rows
    const { c, g } = canvas(S, S)
    g.fillStyle = '#404040'; g.fillRect(0, 0, S, S)
    for (let r = 0; r < rows; r++) {
      for (let q = 0; q < cols; q++) {
        const x = q * cw, y = r * rh
        const grd = g.createLinearGradient(x, y, x + cw, y)
        grd.addColorStop(0, '#303030'); grd.addColorStop(0.5, '#e8e8e8'); grd.addColorStop(1, '#282828')
        g.fillStyle = grd; g.fillRect(x, y, cw, rh - 3)
        g.fillStyle = '#181818'; g.fillRect(x, y + rh - 3, cw, 3)
      }
    }
    return finish(c, false)
  })
  return { map, bump }
}

// ───────────────────────── 4x4 atlas of 16 unique photorealistic interior-depth apartment windows
export function facadeWindowAtlas(): { map: THREE.Texture; emissive: THREE.Texture } {
  const build = (key: string, emissiveOnly: boolean) => memo(key, () => {
    const S = 1024, grid = 4, cell = S / grid
    const R = rng(209)
    const { c, g } = canvas(S, S)
    g.fillStyle = '#0e131a'; g.fillRect(0, 0, S, S)

    for (let gy = 0; gy < grid; gy++) {
      for (let gx = 0; gx < grid; gx++) {
        const ox = gx * cell, oy = gy * cell
        const idx = gy * grid + gx
        // 12 warm-lit varied rooms + 4 subtle dusk/semi-dark reflective rooms
        const isLit = idx < 12
        const warmShift = R()
        const hasBlinds = R() < 0.35
        const blindDrop = hasBlinds ? 0.16 + R() * 0.24 : 0
        const hasCurtains = R() < 0.65

        g.save()
        g.beginPath(); g.rect(ox, oy, cell, cell); g.clip()

        if (isLit) {
          const bright = 0.78 + R() * 0.28
          // interior ceiling-to-floor perspective glow
          const bg = g.createLinearGradient(ox, oy, ox, oy + cell)
          if (warmShift < 0.45) {
            bg.addColorStop(0, `rgba(${(255 * bright) | 0},${(240 * bright) | 0},${(195 * bright) | 0},1)`)
            bg.addColorStop(0.28, `rgba(${(252 * bright) | 0},${(205 * bright) | 0},${(122 * bright) | 0},1)`)
            bg.addColorStop(0.68, `rgba(${(198 * bright) | 0},${(138 * bright) | 0},${(72 * bright) | 0},1)`)
            bg.addColorStop(1, '#59391f')
          } else {
            bg.addColorStop(0, `rgba(${(255 * bright) | 0},${(246 * bright) | 0},${(222 * bright) | 0},1)`)
            bg.addColorStop(0.32, `rgba(${(244 * bright) | 0},${(206 * bright) | 0},${(142 * bright) | 0},1)`)
            bg.addColorStop(0.72, `rgba(${(172 * bright) | 0},${(124 * bright) | 0},${(76 * bright) | 0},1)`)
            bg.addColorStop(1, '#4a311e')
          }
          g.fillStyle = bg; g.fillRect(ox, oy, cell, cell)

          // interior ceiling recessed light pools (1 or 2 ceiling fixtures per room)
          const lamps = R() < 0.5 ? [0.5] : [0.3, 0.7]
          for (const lx of lamps) {
            const rad = g.createRadialGradient(ox + cell * lx, oy + cell * 0.18, 4, ox + cell * lx, oy + cell * 0.24, cell * 0.42)
            rad.addColorStop(0, 'rgba(255,253,240,0.92)')
            rad.addColorStop(0.45, 'rgba(255,224,155,0.4)')
            rad.addColorStop(1, 'rgba(255,190,95,0)')
            g.fillStyle = rad; g.fillRect(ox, oy, cell, cell)
          }

          // subtle interior room perspective lines (recessed back wall & ceiling edge)
          g.fillStyle = 'rgba(72,44,22,0.16)'
          g.fillRect(ox + cell * 0.12, oy + cell * 0.26, cell * 0.76, cell * 0.48)

          // furniture / plant silhouettes near floor
          g.fillStyle = 'rgba(48,28,14,0.44)'
          const furnX = ox + cell * (0.1 + R() * 0.25)
          g.fillRect(furnX, oy + cell * 0.72, cell * (0.28 + R() * 0.25), cell * 0.28)
          if (R() < 0.6) {
            g.fillRect(ox + cell * (0.65 + R() * 0.12), oy + cell * 0.62, cell * 0.12, cell * 0.38)
          }

          // sheer draped curtains on edges
          if (hasCurtains) {
            const cw = cell * (0.16 + R() * 0.12)
            const cL = g.createLinearGradient(ox, oy, ox + cw, oy)
            cL.addColorStop(0, 'rgba(74,48,28,0.62)'); cL.addColorStop(0.65, 'rgba(195,152,102,0.24)'); cL.addColorStop(1, 'rgba(0,0,0,0)')
            g.fillStyle = cL; g.fillRect(ox, oy, cw, cell)
            const cR = g.createLinearGradient(ox + cell, oy, ox + cell - cw, oy)
            cR.addColorStop(0, 'rgba(74,48,28,0.62)'); cR.addColorStop(0.65, 'rgba(195,152,102,0.24)'); cR.addColorStop(1, 'rgba(0,0,0,0)')
            g.fillStyle = cR; g.fillRect(ox + cell - cw, oy, cw, cell)
          }

          // partial Roman / roller blind at top
          if (blindDrop > 0) {
            g.fillStyle = 'rgba(145,112,76,0.58)'
            g.fillRect(ox, oy, cell, cell * blindDrop)
            g.fillStyle = 'rgba(60,38,20,0.45)'
            g.fillRect(ox, oy + cell * blindDrop - 2, cell, 3)
          }
        } else {
          // unlit dusk/reflective sky-glass window
          if (emissiveOnly) {
            g.fillStyle = '#06080c'; g.fillRect(ox, oy, cell, cell)
          } else {
            const bg = g.createLinearGradient(ox, oy, ox + cell * 0.4, oy + cell)
            bg.addColorStop(0, '#5a7899')
            bg.addColorStop(0.38, '#2d4157')
            bg.addColorStop(0.75, '#192534')
            bg.addColorStop(1, '#101822')
            g.fillStyle = bg; g.fillRect(ox, oy, cell, cell)
            // subtle warm dusk horizon reflection streak across glass
            const ref = g.createLinearGradient(ox, oy, ox + cell, oy + cell * 0.75)
            ref.addColorStop(0, 'rgba(244,205,165,0.24)')
            ref.addColorStop(0.45, 'rgba(165,200,235,0.12)')
            ref.addColorStop(1, 'rgba(0,0,0,0)')
            g.fillStyle = ref; g.fillRect(ox, oy, cell, cell)
          }
        }

        // diagonal glass sheen (albedo only)
        if (!emissiveOnly) {
          const sheen = g.createLinearGradient(ox, oy, ox + cell * 0.85, oy + cell * 0.65)
          sheen.addColorStop(0, 'rgba(255,244,225,0.16)')
          sheen.addColorStop(0.35, 'rgba(200,225,250,0.06)')
          sheen.addColorStop(1, 'rgba(0,0,0,0)')
          g.fillStyle = sheen; g.fillRect(ox, oy, cell, cell)
        }

        // crisp recessed dark-bronze aluminum 3-pane sliding / casement mullions (dark in both albedo & emissive!)
        g.fillStyle = emissiveOnly ? '#000000' : '#1d1916'
        const b = 8
        g.fillRect(ox, oy, cell, b)
        g.fillRect(ox, oy + cell - b, cell, b)
        g.fillRect(ox, oy, b, cell)
        g.fillRect(ox + cell - b, oy, b, cell)
        // 2 vertical mullions (3-track sliding rhythm matching ddsr-heights.webp)
        g.fillRect(ox + cell * 0.33 - 2.5, oy, 5, cell)
        g.fillRect(ox + cell * 0.67 - 2.5, oy, 5, cell)
        // upper transom mullion
        g.fillRect(ox, oy + cell * 0.26 - 2, cell, 4)

        // deep upper soffit reveal shadow inside each window opening
        const topSh = g.createLinearGradient(ox, oy + b, ox, oy + b + 32)
        topSh.addColorStop(0, 'rgba(0,0,0,0.58)'); topSh.addColorStop(1, 'rgba(0,0,0,0)')
        g.fillStyle = topSh; g.fillRect(ox + b, oy + b, cell - 2 * b, 32)

        g.restore()
      }
    }
    return finish(c, true, false)
  })
  return { map: build('facade:atlas:map', false), emissive: build('facade:atlas:emissive', true) }
}

// ───────────────────────── realistic interior-depth facade windows (single tile fallback)
export function facadeWindow(lit: boolean): THREE.Texture {
  return memo(`facade:win:${lit ? 'lit' : 'dark'}`, () => {
    const W = 256, H = 256
    const { c, g } = canvas(W, H)
    if (lit) {
      // warm lit apartment room interior: bright ceiling glow, warm wall gradient, dark floor furniture band
      const bg = g.createLinearGradient(0, 0, 0, H)
      bg.addColorStop(0, '#fff2c2')
      bg.addColorStop(0.18, '#ffd478')
      bg.addColorStop(0.55, '#e5a44d')
      bg.addColorStop(0.82, '#8b5a2d')
      bg.addColorStop(1, '#4d321c')
      g.fillStyle = bg; g.fillRect(0, 0, W, H)
      // warm ceiling downlight halo
      const lamp = g.createRadialGradient(W * 0.5, H * 0.16, 4, W * 0.5, H * 0.2, W * 0.48)
      lamp.addColorStop(0, 'rgba(255,250,232,0.95)')
      lamp.addColorStop(0.5, 'rgba(255,222,140,0.45)')
      lamp.addColorStop(1, 'rgba(255,190,90,0)')
      g.fillStyle = lamp; g.fillRect(0, 0, W, H)
      // sheer curtain folds along left & right edges
      const cL = g.createLinearGradient(0, 0, W * 0.24, 0)
      cL.addColorStop(0, 'rgba(90,58,34,0.52)'); cL.addColorStop(0.6, 'rgba(210,165,110,0.22)'); cL.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = cL; g.fillRect(0, 0, W * 0.24, H)
      const cR = g.createLinearGradient(W, 0, W * 0.76, 0)
      cR.addColorStop(0, 'rgba(90,58,34,0.52)'); cR.addColorStop(0.6, 'rgba(210,165,110,0.22)'); cR.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = cR; g.fillRect(W * 0.76, 0, W * 0.24, H)
      // subtle room depth silhouettes near bottom
      g.fillStyle = 'rgba(54,32,16,0.42)'
      g.fillRect(W * 0.18, H * 0.74, W * 0.42, H * 0.26)
      g.fillRect(W * 0.68, H * 0.68, W * 0.14, H * 0.32)
    } else {
      // dusk/day reflective dark architectural glazing with sky reflection gradient
      const bg = g.createLinearGradient(0, 0, W * 0.35, H)
      bg.addColorStop(0, '#5a7694')
      bg.addColorStop(0.35, '#304358')
      bg.addColorStop(0.7, '#1d2a39')
      bg.addColorStop(1, '#141d28')
      g.fillStyle = bg; g.fillRect(0, 0, W, H)
      // diagonal sky glint
      const glint = g.createLinearGradient(0, 0, W, H * 0.7)
      glint.addColorStop(0, 'rgba(230,205,175,0.22)')
      glint.addColorStop(0.4, 'rgba(180,210,240,0.10)')
      glint.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = glint; g.fillRect(0, 0, W, H)
    }
    // dark bronze/charcoal window frame + multi-pane mullions (matches ddsr-heights.webp 3-pane sliding/casement rhythm)
    g.fillStyle = '#241f1b'
    const b = 9
    g.fillRect(0, 0, W, b); g.fillRect(0, H - b, W, b); g.fillRect(0, 0, b, H); g.fillRect(W - b, 0, b, H)
    // vertical mullions
    g.fillRect(W * 0.33 - 3, 0, 6, H)
    g.fillRect(W * 0.67 - 3, 0, 6, H)
    // upper transom bar
    g.fillRect(0, H * 0.28 - 2.5, W, 5)
    // top reveal shadow
    const topSh = g.createLinearGradient(0, b, 0, b + 24)
    topSh.addColorStop(0, 'rgba(0,0,0,0.45)'); topSh.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = topSh; g.fillRect(b, b, W - 2 * b, 24)
    return finish(c)
  })
}

// ───────────────────────── ground-floor luxury retail shopfront texture
export function shopfrontWindow(): THREE.Texture {
  return memo('facade:shopfront', () => {
    const W = 512, H = 256
    const { c, g } = canvas(W, H)
    const bg = g.createLinearGradient(0, 0, 0, H)
    bg.addColorStop(0, '#fff4cf')
    bg.addColorStop(0.22, '#ffda8c')
    bg.addColorStop(0.65, '#c98e4c')
    bg.addColorStop(1, '#5d3e24')
    g.fillStyle = bg; g.fillRect(0, 0, W, H)
    // warm interior pendant spotlights
    for (let i = 0; i < 4; i++) {
      const lx = (i + 0.5) * (W / 4)
      const grd = g.createRadialGradient(lx, 36, 4, lx, 52, 85)
      grd.addColorStop(0, 'rgba(255,252,238,0.95)')
      grd.addColorStop(0.5, 'rgba(255,224,150,0.35)')
      grd.addColorStop(1, 'rgba(255,200,120,0)')
      g.fillStyle = grd; g.fillRect(lx - 90, 0, 180, H)
    }
    // subtle boutique display shelving & counter silhouettes
    g.fillStyle = 'rgba(55,34,18,0.35)'
    g.fillRect(24, 155, 110, 100); g.fillRect(190, 140, 130, 116); g.fillRect(370, 150, 115, 106)
    g.fillStyle = 'rgba(255,244,218,0.16)'
    g.fillRect(0, 0, W, H * 0.45)
    // dark bronze storefront mullions
    g.fillStyle = '#25201c'
    g.fillRect(0, 0, W, 10); g.fillRect(0, H - 14, W, 14)
    for (let i = 0; i <= 4; i++) g.fillRect(i * (W / 4) - 4, 0, 8, H)
    g.fillRect(0, H * 0.24, W, 6)
    return finish(c)
  })
}

// ───────────────────────── fine interior plaster micro-bump
export function plasterBump(): THREE.Texture {
  return memo('interior:plaster:bump', () => {
    const S = 256, R = rng(121)
    const { c, g } = canvas(S, S)
    g.fillStyle = '#808080'; g.fillRect(0, 0, S, S)
    for (let i = 0; i < 5000; i++) {
      const v = (114 + R() * 28) | 0
      g.fillStyle = `rgb(${v},${v},${v})`
      g.fillRect(R() * S, R() * S, 1.5, 1.5)
    }
    return finish(c, false)
  })
}

// ───────────────────────── woven fabric bump for sofas, linen, rugs
export function weaveBump(coarse = false): THREE.Texture {
  return memo(`weave:bump:${coarse}`, () => {
    const S = 128, cell = coarse ? 6 : 4, R = rng(131)
    const { c, g } = canvas(S, S)
    g.fillStyle = '#707070'; g.fillRect(0, 0, S, S)
    for (let y = 0; y < S; y += cell) {
      for (let x = 0; x < S; x += cell) {
        const v = (135 + R() * 40) | 0
        g.fillStyle = `rgb(${v},${v},${v})`
        if (((x / cell) + (y / cell)) % 2) g.fillRect(x + 1, y + 1, cell - 2, cell * 0.55)
        else g.fillRect(x + 1, y + 1, cell * 0.55, cell - 2)
      }
    }
    return finish(c, false)
  })
}
