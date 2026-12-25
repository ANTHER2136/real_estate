import { useMemo } from 'react'
import * as THREE from 'three'
import { M, finishMaterial, type FinishKey } from '@/three/materials/materials'
import { worldBox } from '../geometry'
import { Bx, Cyl, G, Sph, num, str, type FurnitureProps } from './kit'
import { Plant } from './living'

// ───────────────────────── Bed: headboard at local −z, foot at +z
export function Bed(p: FurnitureProps) {
  const w = num(p.w, 1.6), l = num(p.l, 2.1)
  const bedding = str(p.bedding, '#d8cfbd'), thr = str(p.throwColor, '#b8a98f'), head = str(p.head, '#d6cebf')
  const hm = M.fabric(head)
  const bm = M.fabric(bedding)
  return (
    <G>
      {/* headboard */}
      <Bx s={[w + 0.28, 0.98, 0.1]} p={[0, 0.58, -l / 2 - 0.02]} m={hm} round={0.04} />
      {/* upholstered base */}
      <Bx s={[w + 0.06, 0.26, l + 0.04]} p={[0, 0.2, 0]} m={hm} round={0.04} />
      {[-1, 1].map((sx) => <Bx key={sx} s={[0.05, 0.1, 0.05]} p={[sx * (w / 2 - 0.04), 0.05, l / 2 - 0.06]} m={M.veneer()} />)}
      {/* mattress */}
      <Bx s={[w, 0.24, l - 0.04]} p={[0, 0.45, 0]} m={M.fabric('#ece6da')} round={0.05} />
      {/* duvet with drape */}
      <Bx s={[w + 0.08, 0.1, l * 0.74]} p={[0, 0.6, l * 0.12]} m={bm} round={0.05} />
      {[-1, 1].map((sx) => <Bx key={sx} s={[0.06, 0.27, l * 0.7]} p={[sx * (w / 2 + 0.036), 0.425, l * 0.12]} m={bm} round={0.03} />)}
      <Bx s={[w + 0.01, 0.28, 0.06]} p={[0, 0.425, l * 0.12 + l * 0.372]} m={bm} round={0.03} />
      {/* pillows */}
      {[-1, 1].map((sx) => <Bx key={sx} s={[0.62, 0.15, 0.4]} p={[sx * 0.36, 0.7, -l / 2 + 0.28]} r={[-0.25, sx * 0.05, 0]} m={M.fabric('#e4dccd')} round={0.06} />)}
      {[-1, 1].map((sx) => <Bx key={sx} s={[0.55, 0.15, 0.38]} p={[sx * 0.3, 0.77, -l / 2 + 0.4]} r={[-0.5, sx * -0.05, 0]} m={M.fabric('#d4c8b4')} round={0.06} />)}
      <Bx s={[0.42, 0.28, 0.12]} p={[0, 0.78, -l / 2 + 0.55]} r={[-0.6, 0, 0.04]} m={M.fabric('#c4ae92')} round={0.05} />
      {/* knitted throw folded over the lower half */}
      <Bx s={[w * 0.9, 0.035, 0.6]} p={[0, 0.668, l * 0.1]} m={M.fabric(thr)} round={0.015} />
      <Bx s={[w * 0.9, 0.12, 0.035]} p={[0.0, 0.585, l * 0.1 + 0.32]} m={M.fabric(thr)} round={0.015} />
      {[...Array(9)].map((_, i) => <Bx key={i} s={[0.006, 0.07, 0.006]} p={[-w * 0.4 + i * (w * 0.8 / 8), 0.5, l * 0.1 + 0.34]} m={M.fabric(thr)} shadow={false} />)}
    </G>
  )
}

export function Nightstand(p: FurnitureProps) {
  const lamp = str(p.lamp, 'fabric')
  return (
    <G>
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Cyl key={`${sx}${sz}`} r={0.014} rb={0.01} h={0.22} p={[sx * 0.17, 0.11, sz * 0.15]} m={M.veneer()} seg={8} />))}
      <Bx s={[0.4, 0.2, 0.38]} p={[0, 0.34, 0]} m={M.veneer()} />
      <Bx s={[0.36, 0.14, 0.015]} p={[0, 0.36, 0.195]} m={M.veneer()} />
      <Cyl r={0.008} h={0.05} p={[0, 0.36, 0.215]} rot={[Math.PI / 2, 0, 0]} m={M.brass()} seg={6} />
      <Bx s={[0.44, 0.03, 0.42]} p={[0, 0.465, 0]} m={M.veneer()} />
      {lamp === 'brass' ? (
        <G p={[0, 0.48, 0]}>
          <Cyl r={0.07} rb={0.08} h={0.02} p={[0, 0.01, 0]} m={M.brass()} />
          <Cyl r={0.006} h={0.32} p={[-0.02, 0.18, 0]} rot={[0, 0, -0.15]} m={M.brass()} seg={6} />
          <Cyl r={0.006} h={0.3} p={[0.08, 0.38, 0]} rot={[0, 0, 1.1]} m={M.brass()} seg={6} />
          <Cyl r={0.02} rb={0.06} h={0.12} p={[0.19, 0.42, 0]} rot={[0, 0, 1.9]} m={M.brass()} />
          <Sph r={0.02} p={[0.17, 0.38, 0]} m={M.ledGlow()} shadow={false} />
        </G>
      ) : (
        <G p={[0, 0.48, 0]}>
          <Sph r={0.08} p={[0, 0.1, 0]} s={[1, 1.25, 1]} m={M.ceramic()} />
          <Cyl r={0.13} rb={0.16} h={0.2} p={[0, 0.34, 0]} m={M.solidDouble('#f0e6d2', 0.9)} open />
          <Cyl r={0.12} rb={0.15} h={0.19} p={[0, 0.34, 0]} m={M.ledGlow()} shadow={false} />
        </G>
      )}
      <Bx s={[0.2, 0.025, 0.16]} p={[-0.1, 0.495, 0.1]} m={M.solid('#cfc6b6', 0.8)} />
    </G>
  )
}

export function Desk(p: FurnitureProps) {
  const w = num(p.w, 0.95)
  return (
    <G>
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Cyl key={`${sx}${sz}`} r={0.017} rb={0.012} h={0.74} p={[sx * (w / 2 - 0.05), 0.37, sz * 0.19]} m={M.veneer()} seg={8} rot={[sz * 0.03, 0, -sx * 0.03]} />))}
      <Bx s={[w, 0.035, 0.46]} p={[0, 0.755, 0]} m={M.veneer()} />
      <Bx s={[0.36, 0.1, 0.4]} p={[w / 2 - 0.26, 0.68, 0]} m={M.veneer()} />
      <Cyl r={0.008} h={0.04} p={[w / 2 - 0.26, 0.68, 0.215]} rot={[Math.PI / 2, 0, 0]} m={M.brass()} seg={6} />
      {/* vanity bits */}
      <Cyl r={0.03} h={0.1} p={[-w / 2 + 0.12, 0.82, -0.05]} m={M.ceramic()} />
      {[0, 1, 2].map((i) => <Cyl key={i} r={0.003} h={0.2} p={[-w / 2 + 0.12 + (i - 1) * 0.015, 0.97, -0.05]} rot={[0, 0, (i - 1) * 0.2]} m={M.solid('#6f8a5e', 0.8)} seg={4} shadow={false} />)}
      <Cyl r={0.03} h={0.08} p={[0.05, 0.8, -0.1]} m={M.solid('#8a5a3b', 0.5)} />
      <Cyl r={0.015} h={0.11} p={[0.14, 0.82, -0.12]} m={M.solid('#2a2724', 0.4)} />
      <Bx s={[0.1, 0.02, 0.07]} p={[0.2, 0.775, 0.0]} m={M.solid('#cfc6b6', 0.8)} />
    </G>
  )
}

export function Chair(p: FurnitureProps) {
  const c = str(p.color, '#d9d0c1')
  return (
    <G>
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Cyl key={`${sx}${sz}`} r={0.014} rb={0.01} h={0.46} p={[sx * 0.18, 0.23, sz * 0.17]} m={M.veneer()} seg={8} rot={[sz * 0.07, 0, -sx * 0.07]} />))}
      <Bx s={[0.44, 0.05, 0.42]} p={[0, 0.47, 0]} m={M.veneer()} round={0.015} />
      <Bx s={[0.4, 0.05, 0.38]} p={[0, 0.51, 0.005]} m={M.fabric(c)} round={0.02} />
      <Bx s={[0.42, 0.3, 0.05]} p={[0, 0.78, -0.2]} r={[-0.14, 0, 0]} m={M.fabric(c)} round={0.04} />
      <Bx s={[0.03, 0.34, 0.03]} p={[-0.18, 0.72, -0.19]} r={[-0.14, 0, 0]} m={M.veneer()} />
      <Bx s={[0.03, 0.34, 0.03]} p={[0.18, 0.72, -0.19]} r={[-0.14, 0, 0]} m={M.veneer()} />
    </G>
  )
}

/** Wall-mounted oval brass mirror. Wall at local z=0, faces +z. */
export function OvalMirror(p: FurnitureProps) {
  const y = num(p.y, 1.4)
  return (
    <G p={[0, y, 0]}>
      <mesh position={[0, 0, 0.02]} scale={[0.34, 0.55, 1]} castShadow>
        <torusGeometry args={[1, 0.035, 8, 40]} />
        <meshStandardMaterial color="#b99a5a" metalness={0.95} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0, 0.015]} scale={[0.34, 0.55, 1]} material={M.mirror()}>
        <circleGeometry args={[1, 40]} />
      </mesh>
    </G>
  )
}

/**
 * Sliding wardrobe. Back at local −z, doors front (+z). panels: 'frost' | 'clear' | 'oak'.
 * The interior (shelves, hanging rail, clothes) is modelled and visible behind clear glass.
 */
export function Wardrobe(p: FurnitureProps) {
  const w = num(p.w, 2.4), d = num(p.d, 0.62), h = num(p.h, 2.45)
  const panels = (p.panels as string[]) ?? ['frost', 'clear', 'frost']
  const n = panels.length
  const pw = w / n + 0.03
  const oak = M.veneer()
  return (
    <G>
      {/* carcass (non-overlapping panels to eliminate edge z-fighting) */}
      <Bx s={[w, h, 0.02]} p={[0, h / 2, -d / 2 + 0.01]} m={M.solid('#cdbfa8', 0.8)} />
      <Bx s={[0.03, h - 0.092, d - 0.022]} p={[-w / 2 + 0.015, 0.061 + (h - 0.092) / 2, 0.011]} m={oak} />
      <Bx s={[0.03, h - 0.092, d - 0.022]} p={[w / 2 - 0.015, 0.061 + (h - 0.092) / 2, 0.011]} m={oak} />
      <Bx s={[w, 0.03, d - 0.022]} p={[0, h - 0.015, 0.011]} m={oak} />
      <Bx s={[w, 0.06, d - 0.022]} p={[0, 0.03, 0.011]} m={oak} />
      {/* interior: shelves, rail, hanging clothes, drawers */}
      <Bx s={[w - 0.06, 0.02, d - 0.05]} p={[0, h - 0.55, -0.01]} m={oak} />
      <Cyl r={0.012} h={w / 2 - 0.06} p={[-w / 4, h - 0.7, -0.05]} rot={[0, 0, Math.PI / 2]} m={M.steel()} seg={8} />
      {Array.from({ length: 9 }, (_, i) => (
        <Bx key={i} s={[0.05, 0.85, 0.34]} p={[-w / 2 + 0.2 + i * 0.1, h - 1.18, -0.05]} r={[0, 0.25, 0]} m={M.fabric(['#e8e1d3', '#9a9a8e', '#c9b99f', '#5e6b73', '#d5ccbb'][i % 5])} round={0.012} />
      ))}
      <Bx s={[w / 2 - 0.1, 0.02, d - 0.05]} p={[w / 4, h - 0.9, -0.01]} m={oak} />
      <Bx s={[w / 2 - 0.1, 0.02, d - 0.05]} p={[w / 4, h - 1.35, -0.01]} m={oak} />
      {[0, 1, 2].map((i) => <Bx key={i} s={[0.38, 0.12, 0.3]} p={[w / 4 - 0.2 + (i % 2) * 0.4, h - 0.82 - Math.floor(i / 2) * 0.0, -0.03]} m={M.fabric(['#e7dfd0', '#cfc6b3', '#bfb8a8'][i])} round={0.02} />)}
      <Bx s={[w / 2 - 0.1, 0.5, d - 0.07]} p={[w / 4, 0.4, 0.0]} m={oak} />
      <Bx s={[w / 2 - 0.12, 0.012, 0.012]} p={[w / 4, 0.55, d / 2 - 0.04]} m={M.brass()} />
      {/* sliding doors on two tracks */}
      {panels.map((kind, i) => {
        const x = -w / 2 + (i + 0.5) * (w / n)
        const z = d / 2 - 0.02 + (i % 2) * 0.034
        const pH = h - 0.1
        return (
          <G key={i} p={[x, 0.06 + pH / 2, z]}>
            {kind === 'oak' ? (
              <Bx s={[pw, pH, 0.025]} m={oak} />
            ) : (
              <>
                <mesh material={kind === 'frost' ? M.frostedGlass() : M.glass()}>
                  <boxGeometry args={[pw - 0.098, pH - 0.098, 0.008]} />
                </mesh>
                <Bx s={[pw, 0.05, 0.026]} p={[0, pH / 2 - 0.025, 0]} m={oak} />
                <Bx s={[pw, 0.05, 0.026]} p={[0, -pH / 2 + 0.025, 0]} m={oak} />
                <Bx s={[0.05, pH - 0.102, 0.026]} p={[-pw / 2 + 0.025, 0, 0]} m={oak} />
                <Bx s={[0.05, pH - 0.102, 0.026]} p={[pw / 2 - 0.025, 0, 0]} m={oak} />
                <Bx s={[pw - 0.102, 0.03, 0.018]} p={[0, 0.1, 0]} m={oak} />
              </>
            )}
            <Bx s={[0.012, 0.28, 0.02]} p={[i === 0 ? pw / 2 - 0.06 : -pw / 2 + 0.06, 0, 0.02]} m={M.steel()} />
          </G>
        )
      })}
      {/* top & bottom tracks */}
      <Bx s={[w, 0.02, 0.07]} p={[0, h - 0.04, d / 2 - 0.02]} m={M.steel()} />
      <Bx s={[w, 0.015, 0.07]} p={[0, 0.06, d / 2 - 0.02]} m={M.steel()} />
    </G>
  )
}

/** Roman blind hung inside a window reveal. Wall at local z=0 (faces +z into the room). */
export function RomanBlind(p: FurnitureProps) {
  const w = num(p.w, 1.9), h = num(p.h, 1.2), y = num(p.y, 2.2)
  const folds = 5
  return (
    <G p={[0, y, 0]}>
      <Bx s={[w + 0.06, 0.05, 0.07]} p={[0, 0.0, 0.05]} m={M.fabric('#ddd5c6')} round={0.01} />
      {Array.from({ length: folds }, (_, i) => (
        <Bx key={i} s={[w, h / folds - 0.01, 0.025]} p={[0, -0.05 - (i + 0.5) * (h / folds), 0.04 + (i % 2) * 0.014]} m={M.fabric('#e3dccd')} round={0.008} />
      ))}
    </G>
  )
}

// ───────────────────────── Bathroom
export function FinishPanel(p: FurnitureProps) {
  const w = num(p.w, 1), h = num(p.h, 2.5)
  const mat = str(p.mat, 'terrazzo')
  const geo = useMemo(() => worldBox(w, h, 0.012, [0, h / 2, 0], [mat, mat, mat, mat, mat, mat]), [w, h, mat])
  // wall plane at local z=0, panel proud of the wall surface toward +z with 5 mm clearance
  return <mesh geometry={geo} material={finishMaterial(mat as FinishKey)} position={[0, h / 2, 0.011]} receiveShadow />
}

/** Walk-in shower enclosure: glass screens, linear drain, rain head and handset rail. */
export function Shower(p: FurnitureProps) {
  const cx = num(p.cornerX, 0), cz = num(p.cornerZ, 0), gx = num(p.glassX, 1), gz = num(p.glassZ, 1.5)
  const sx = Math.sign(gx - cx) || 1
  const x0 = Math.min(cx, gx), x1 = Math.max(cx, gx)
  const fx0 = sx > 0 ? x0 + 0.02 : x0
  const fx1 = sx < 0 ? x1 - 0.02 : x1
  const glassH = 2.0
  return (
    // ABSOLUTE component: positions below are plan coordinates (the engine renders it at the origin)
    <G>
      <G>
        {/* fixed screen along z = glassZ (inset clear of wall terrazzo panel) */}
        <mesh position={[(fx0 + fx1) / 2, glassH / 2 + 0.02, gz]} material={M.glass()}>
          <boxGeometry args={[Math.max(0.1, fx1 - fx0), glassH, 0.01]} />
        </mesh>
        {/* return screen along x = glassX (leaves a doorway at the far end) */}
        <mesh position={[gx, glassH / 2 + 0.02, cz + 0.46]} material={M.glass()}>
          <boxGeometry args={[0.01, glassH, 0.88]} />
        </mesh>
        {[fx0 + 0.03, fx1 - 0.03].map((x, i) => <Bx key={i} s={[0.03, 0.03, 0.03]} p={[x, 1.7, gz]} m={M.chrome()} />)}
        <Bx s={[0.014, glassH, 0.014]} p={[gx, glassH / 2 + 0.02, cz + 0.908]} m={M.chrome()} />
        {/* tray + linear drain */}
        <Bx s={[x1 - x0 - 0.02, 0.012, 0.012]} p={[(x0 + x1) / 2, 0.012, gz - 0.14]} m={M.chrome()} shadow={false} />
        {/* rain head */}
        <Cyl r={0.12} h={0.012} p={[(cx + gx) / 2, 2.12, cz + 0.4]} m={M.chrome()} />
        <Cyl r={0.008} h={0.45} p={[(cx + gx) / 2 + sx * 0.02, 2.04, cz + 0.17]} rot={[Math.PI / 2, 0, 0]} m={M.chrome()} seg={8} />
        {/* handset rail + mixer (offset clear of tiled wall surface) */}
        <Cyl r={0.008} h={0.9} p={[cx + sx * 0.055, 1.3, cz + 0.85]} m={M.chrome()} seg={8} />
        <Bx s={[0.06, 0.07, 0.07]} p={[cx + sx * 0.05, 1.05, cz + 0.85]} m={M.chrome()} round={0.01} />
        <Cyl r={0.018} h={0.12} p={[cx + sx * 0.075, 1.38, cz + 0.85]} m={M.chrome()} seg={10} />
        {/* shower caddy shelf oriented cleanly along the wall (Z) so it never clips through the wall */}
        <Bx s={[0.1, 0.012, 0.3]} p={[cx + sx * 0.075, 1.25, cz + 0.35]} m={M.chrome()} />
        {[0, 1, 2].map((i) => <Cyl key={i} r={0.016} h={0.11} p={[cx + sx * 0.075, 1.312, cz + 0.27 + i * 0.065]} m={M.solid(i === 1 ? '#d9d3c5' : '#7a4a22', 0.35)} seg={10} />)}
      </G>
    </G>
  )
}

export function Vanity(p: FurnitureProps) {
  const w = num(p.w, 0.85), d = 0.46
  return (
    <G>
      <Bx s={[w, 0.4, d]} p={[0, 0.58, 0]} m={M.veneer()} />
      <Bx s={[w - 0.02, 0.005, 0.008]} p={[0, 0.58, d / 2 + 0.006]} m={M.solid('#4a3320', 0.8)} />
      <Bx s={[w - 0.02, 0.005, 0.008]} p={[0, 0.42, d / 2 + 0.006]} m={M.solid('#4a3320', 0.8)} />
      {/* top + vessel basin */}
      <Bx s={[w + 0.03, 0.035, d + 0.04]} p={[0, 0.795, 0.0]} m={M.porcelain()} />
      <Bx s={[0.56, 0.13, 0.38]} p={[0.0, 0.88, 0.02]} m={M.porcelain()} round={0.035} />
      <Bx s={[0.46, 0.006, 0.28]} p={[0, 0.949, 0.02]} m={M.solid('#cfd2d3', 0.1)} />
      {/* tap */}
      <Cyl r={0.012} h={0.18} p={[0, 0.92, -0.17]} m={M.chrome()} seg={10} />
      <Cyl r={0.01} h={0.1} p={[0, 1.0, -0.12]} rot={[Math.PI / 2, 0, 0]} m={M.chrome()} seg={10} />
      {/* soap, brush holder, plant */}
      <Cyl r={0.02} h={0.1} p={[-w / 2 + 0.1, 0.862, -0.12]} m={M.solid('#e9e4da', 0.5)} seg={10} />
      <Cyl r={0.032} h={0.1} p={[w / 2 - 0.08, 0.862, -0.1]} m={M.solid('#cbb58f', 0.7)} seg={12} />
    </G>
  )
}

export function LEDMirror(p: FurnitureProps) {
  const w = num(p.w, 0.75), h = num(p.h, 0.85), y = num(p.y, 1.1)
  return (
    <G p={[0, y + h / 2, 0]}>
      <Bx s={[w + 0.05, h + 0.05, 0.02]} p={[0, 0, 0.012]} m={M.ledGlow()} round={0.05} shadow={false} />
      <Bx s={[w, h, 0.012]} p={[0, 0, 0.03]} m={M.mirror()} round={0.04} shadow={false} />
    </G>
  )
}

export function WC() {
  return (
    <G>
      <Bx s={[0.38, 0.34, 0.56]} p={[0, 0.34, 0.0]} m={M.porcelain()} round={0.12} />
      <Bx s={[0.4, 0.04, 0.5]} p={[0, 0.535, 0.02]} m={M.porcelain()} round={0.05} />
      <Bx s={[0.37, 0.5, 0.2]} p={[0, 0.7, -0.27]} m={M.porcelain()} round={0.03} />
      <Bx s={[0.4, 0.04, 0.2]} p={[0, 0.96, -0.27]} m={M.porcelain()} round={0.015} />
      <Cyl r={0.012} h={0.5} p={[0.28, 0.25, -0.22]} m={M.chrome()} seg={8} />
      <Bx s={[0.08, 0.1, 0.08]} p={[0.28, 0.26, -0.22]} m={M.chrome()} round={0.01} />
    </G>
  )
}

export function FlushPlate() {
  return (
    <G p={[0, 1.0, 0]}>
      <Bx s={[0.22, 0.16, 0.014]} p={[0, 0, 0.011]} m={M.chrome()} round={0.01} />
      <Cyl r={0.025} h={0.006} p={[-0.04, 0, 0.022]} rot={[Math.PI / 2, 0, 0]} m={M.solid('#cfd2d3', 0.1, 1)} seg={20} />
      <Cyl r={0.018} h={0.006} p={[0.045, 0, 0.022]} rot={[Math.PI / 2, 0, 0]} m={M.solid('#cfd2d3', 0.1, 1)} seg={20} />
    </G>
  )
}

export function TowelRadiator(p: FurnitureProps) {
  const h = num(p.h, 1.2), w = num(p.w, 0.5)
  const bars = 9
  return (
    <G>
      {[-1, 1].map((sx) => <Cyl key={sx} r={0.013} h={h} p={[sx * (w / 2), h / 2 + 0.3, 0.04]} m={M.chrome()} seg={8} />)}
      {Array.from({ length: bars }, (_, i) => <Cyl key={i} r={0.009} h={w} p={[0, 0.34 + (i * (h - 0.08)) / (bars - 1), 0.04]} rot={[0, 0, Math.PI / 2]} m={M.chrome()} seg={8} />)}
      {/* towels */}
      <Bx s={[w - 0.04, 0.5, 0.05]} p={[0.0, h - 0.0, 0.085]} m={M.fabric('#c9bda8')} round={0.02} />
      <Bx s={[w - 0.1, 0.45, 0.05]} p={[0.0, h - 0.2, 0.135]} m={M.fabric('#d6ccb8')} round={0.02} />
    </G>
  )
}

export function Towels() {
  return (
    <G p={[0, 1.02, 0]}>
      {[0, 1, 2].map((i) => <Bx key={i} s={[0.3, 0.055, 0.2]} p={[0, 0.03 + i * 0.058, 0]} m={M.fabric(['#c3b59d', '#cdbfa8', '#d3c8b3'][i])} round={0.015} />)}
      {[0, 1].map((i) => <Cyl key={i} r={0.026} h={0.14} p={[-0.28 - i * 0.07, 0.07, 0.02]} m={M.solid(i ? '#c98a3b' : '#8a4a1c', 0.3)} seg={10} />)}
      <G p={[0.35, 0, 0]}>
        <Plant kind="small" h={0.25} pot="#e2d9ca" />
      </G>
    </G>
  )
}
