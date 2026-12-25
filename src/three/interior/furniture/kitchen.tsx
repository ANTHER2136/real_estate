import type { ReactElement } from 'react'
import { M } from '@/three/materials/materials'
import { Bx, Cyl, G, Sph, num, str, type FurnitureProps } from './kit'

type Item = [string, number]
const WT_Y = 0.9 // worktop top

/**
 * Cabinet run. Local origin = back-left corner of the run at floor level; the run extends along +x,
 * the front faces +z. Base units graphite, uppers oak veneer, stone worktop + splash, steel hood.
 */
export function KitchenRun(p: FurnitureProps) {
  const items = (p.items as Item[]) ?? []
  const uppers = (p.uppers as Item[]) ?? []
  const upperDepth = num(p.upperDepth, 0.34)
  const total = items.reduce((s, [, w]) => s + w, 0)
  const bases: ReactElement[] = []
  let ox = 0
  items.forEach(([kind, w], i) => {
    const cx = ox + w / 2
    ox += w
    bases.push(
      <group key={i} position={[cx, 0, 0]}>
        {/* carcass */}
        <Bx s={[w - 0.004, 0.76, 0.58]} p={[0, 0.48, 0.3]} m={M.graphite()} />
        {kind === 'oven' ? (
          <>
            <Bx s={[w - 0.012, 0.18, 0.02]} p={[0, 0.76, 0.602]} m={M.graphite()} />
            <Bx s={[w - 0.04, 0.5, 0.025]} p={[0, 0.4, 0.605]} m={M.blackSteel()} />
            <Bx s={[w - 0.16, 0.3, 0.01]} p={[0, 0.4, 0.624]} m={M.tv()} />
            <Cyl r={0.008} h={w - 0.14} p={[0, 0.6, 0.642]} rot={[0, 0, Math.PI / 2]} m={M.steel()} seg={8} />
            <Bx s={[w - 0.1, 0.04, 0.01]} p={[0, 0.67, 0.624]} m={M.tv()} />
          </>
        ) : (
          <>
            <Bx s={[w - 0.012, 0.34, 0.02]} p={[0, 0.7, 0.603]} m={M.graphite()} />
            <Bx s={[w - 0.012, 0.37, 0.02]} p={[0, 0.34, 0.603]} m={M.graphite()} />
            <Bx s={[w - 0.2, 0.012, 0.012]} p={[0, 0.87, 0.62]} m={M.steel()} />
          </>
        )}
        {/* plinth */}
        <Bx s={[w, 0.1, 0.5]} p={[0, 0.05, 0.27]} m={M.solid('#1b1c1d', 0.6)} />
        {kind === 'oven' && (
          // induction hob cleanly above the worktop top (WT_Y + 0.02 = 0.92)
          <Bx s={[0.58, 0.008, 0.5]} p={[0, WT_Y + 0.026, 0.3]} m={M.tv()} />
        )}
        {kind === 'sink' && (
          <>
            <Bx s={[Math.min(0.5, w - 0.08), 0.008, 0.4]} p={[0, WT_Y + 0.025, 0.32]} m={M.steel()} />
            <Bx s={[Math.min(0.44, w - 0.14), 0.004, 0.34]} p={[0, WT_Y + 0.032, 0.32]} m={M.solid('#767a7d', 0.3, 0.9)} />
            {/* gooseneck mixer */}
            <Cyl r={0.012} h={0.26} p={[0.1, WT_Y + 0.15, 0.1]} m={M.blackSteel()} seg={10} />
            <mesh position={[0.1, WT_Y + 0.28, 0.17]} rotation={[0, 0, 0]}>
              <torusGeometry args={[0.07, 0.011, 8, 16, Math.PI]} />
              <meshStandardMaterial color="#2a2b2d" metalness={0.85} roughness={0.3} />
            </mesh>
          </>
        )}
      </group>,
    )
  })

  // worktop + splash
  const splashY = WT_Y + 0.3 + 0.03
  const ups: ReactElement[] = []
  let ux = 0
  uppers.forEach(([kind, w], i) => {
    const cx = ux + w / 2
    ux += w
    if (kind === 'hood') {
      ups.push(
        <group key={i} position={[cx, 0, 0]}>
          <Bx s={[w, 0.05, 0.5]} p={[0, 1.48, 0.25]} r={[0.05, 0, 0]} m={M.steel()} />
          <Bx s={[0.3, 0.78, 0.24]} p={[0, 1.9, 0.13]} m={M.steel()} />
          <Bx s={[0.3, 0.02, 0.24]} p={[0, 2.29, 0.13]} m={M.steel()} />
        </group>,
      )
    } else {
      ups.push(
        <group key={i} position={[cx, 0, 0]}>
          <Bx s={[w - 0.006, 0.72, upperDepth]} p={[0, 1.86, upperDepth / 2 + 0.005]} m={M.veneer()} />
          <Bx s={[w - 0.012, 0.01, 0.01]} p={[0, 1.506, upperDepth + 0.011]} m={M.veneer()} />
        </group>,
      )
    }
  })

  return (
    <G>
      {bases}
      {/* stone worktop (2 cm overhang at the front) */}
      <Bx s={[total, 0.04, 0.64]} p={[total / 2, WT_Y, 0.31]} m={M.stone()} />
      {/* splashback (offset clear of wall and worktop) */}
      <Bx s={[total, 0.61, 0.015]} p={[total / 2, WT_Y + 0.33, 0.013]} m={M.stone()} />
      {ups}
      {/* under-cabinet LED strip */}
      <Bx s={[total, 0.008, 0.02]} p={[total / 2, 1.492, upperDepth - 0.04]} m={M.ledGlow()} shadow={false} />
    </G>
  )
}

/** Breakfast peninsula / island. Origin = back-left; extends +x, front (stool side) at +z. */
export function Peninsula(p: FurnitureProps) {
  const L = num(p.len, 2), island = !!p.island
  return (
    <G>
      <Bx s={[L - 0.04, 0.8, 0.58]} p={[L / 2, 0.46, 0.31]} m={M.graphite()} />
      <Bx s={[L - 0.04, 0.1, 0.5]} p={[L / 2, 0.05, 0.31]} m={M.solid('#1b1c1d', 0.6)} />
      {/* stone top with 30 cm breakfast overhang toward the stools */}
      <Bx s={[L, 0.04, 0.92]} p={[L / 2, WT_Y, 0.4]} m={M.stone()} />
      {/* waterfall ends (trimmed cleanly beneath stone top so faces never z-fight) */}
      <Bx s={[0.04, WT_Y - 0.022, 0.92]} p={[0.02, (WT_Y - 0.022) / 2, 0.4]} m={M.stone()} />
      {island && <Bx s={[0.04, WT_Y - 0.022, 0.92]} p={[L - 0.02, (WT_Y - 0.022) / 2, 0.4]} m={M.stone()} />}
      {/* recessed warm under-counter LED strip beneath breakfast overhang */}
      <Bx s={[L - 0.14, 0.01, 0.018]} p={[L / 2, WT_Y - 0.028, 0.64]} m={M.ledGlow()} shadow={false} />
    </G>
  )
}

export function Fridge() {
  const w = 0.7, h = 1.86, d = 0.68
  return (
    <G>
      <Bx s={[w, h, d]} p={[0, h / 2 + 0.02, 0]} m={M.blackSteel()} round={0.01} />
      {/* door seams */}
      <Bx s={[w - 0.02, 0.006, 0.008]} p={[0, 0.66, d / 2 + 0.006]} m={M.solid('#0e0f10', 0.8)} />
      <Bx s={[w - 0.02, 0.006, 0.008]} p={[0, 1.72, d / 2 + 0.006]} m={M.solid('#0e0f10', 0.8)} />
      {/* handles */}
      <Bx s={[0.018, 0.6, 0.03]} p={[w / 2 - 0.07, 1.2, d / 2 + 0.02]} m={M.steel()} />
      <Bx s={[0.018, 0.35, 0.03]} p={[w / 2 - 0.07, 0.35, d / 2 + 0.02]} m={M.steel()} />
      {/* control panel */}
      <Bx s={[0.1, 0.06, 0.006]} p={[0, 1.45, d / 2 + 0.006]} m={M.tv()} />
    </G>
  )
}

export function Stool(p: FurnitureProps) {
  const seat = str(p.seat, 'rattan')
  const rattan = seat === 'rattan'
  const m = rattan ? M.rattan() : M.fabric('#d6cab6')
  const mBack = rattan ? M.rattan() : M.fabricDouble('#d6cab6')
  return (
    <G>
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4
        return <Cyl key={i} r={0.0125} rb={0.011} h={0.66} p={[Math.cos(a) * 0.16, 0.33, Math.sin(a) * 0.16]} rot={[Math.sin(a) * 0.1, 0, -Math.cos(a) * 0.1]} m={M.charcoal()} seg={8} />
      })}
      <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.17, 0.008, 6, 24]} />
        <meshStandardMaterial color="#222426" metalness={0.65} roughness={0.4} />
      </mesh>
      <Cyl r={0.19} rb={0.17} h={0.06} p={[0, 0.68, 0]} m={m} seg={28} />
      {/* curved back shell (DoubleSide so inner & outer surfaces render cleanly from every angle) */}
      <mesh position={[0, 0.92, 0]} castShadow receiveShadow material={mBack}>
        <cylinderGeometry args={[0.19, 0.19, 0.3, 24, 1, true, Math.PI * 0.62, Math.PI * 0.76]} />
      </mesh>
    </G>
  )
}

/** Small props on the worktop & peninsula. Origin matches the run origin it is placed with. */
export function KitchenDecor(p: FurnitureProps) {
  const pen = (p.pen as [number, number]) ?? [1.4, 1.78]
  return (
    <G>
      {/* stand mixer */}
      <Cyl r={0.085} rb={0.09} h={0.02} p={[0.18, WT_Y + 0.03, 0.2]} m={M.steel()} />
      <Bx s={[0.12, 0.22, 0.16]} p={[0.18, WT_Y + 0.14, 0.15]} m={M.solid('#d8d2c6', 0.4, 0.3)} round={0.04} />
      <Sph r={0.07} p={[0.18, WT_Y + 0.12, 0.27]} s={[1, 0.8, 1]} m={M.steel()} />
      {/* chopping boards leaning on the splash */}
      <Bx s={[0.26, 0.34, 0.02]} p={[0.62, WT_Y + 0.2, 0.06]} r={[-0.16, 0.1, 0]} m={M.veneer()} />
      <Bx s={[0.2, 0.3, 0.018]} p={[0.88, WT_Y + 0.18, 0.05]} r={[-0.2, -0.08, 0]} m={M.solid('#b08a5e', 0.6)} />
      {/* utensil crock */}
      <Cyl r={0.05} h={0.13} p={[1.12, WT_Y + 0.085, 0.14]} m={M.ceramic()} />
      {[-0.02, 0, 0.02].map((o, i) => <Cyl key={i} r={0.006} h={0.2} p={[1.12 + o, WT_Y + 0.22, 0.14]} rot={[o * 3, 0, o * 4]} m={M.veneer()} seg={5} />)}
      {/* kettle */}
      <Cyl r={0.06} rb={0.07} h={0.16} p={[0.45, WT_Y + 0.1, 0.1]} m={M.steel()} />
      {/* fruit bowl + vase + cup on the peninsula */}
      <G p={[pen[0], WT_Y + 0.02, pen[1]]}>
        <Sph r={0.14} p={[0, 0.02, 0]} s={[1, 0.38, 1]} m={M.white()} />
        <Sph r={0.04} p={[-0.04, 0.07, 0.01]} m={M.solid('#cf3b2a', 0.4)} />
        <Sph r={0.04} p={[0.04, 0.07, -0.02]} m={M.solid('#e1a62f', 0.4)} />
        <Sph r={0.035} p={[0.0, 0.09, 0.04]} m={M.solid('#9bb046', 0.4)} />
      </G>
      <G p={[pen[0] - 0.55, WT_Y + 0.02, pen[1] - 0.05]}>
        <Sph r={0.08} p={[0, 0.1, 0]} s={[1, 1.35, 1]} m={M.ceramic()} />
        {[0, 1, 2, 3, 4].map((i) => <Cyl key={i} r={0.003} h={0.3} p={[(i - 2) * 0.03, 0.34, 0]} rot={[0, 0, (i - 2) * 0.18]} m={M.solid('#8a6f4c', 0.9)} seg={4} shadow={false} />)}
      </G>
    </G>
  )
}
