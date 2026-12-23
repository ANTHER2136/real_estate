import { Environment, Lightformer } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useAppStore } from '@/store/useAppStore'

const PALETTE = {
  dusk: { top: '#17426f', mid: '#5f86b3', hor: '#f4b27c', low: '#6b6a5a', fog: '#c9a58a', sun: '#ffb06b', sunI: 2.4, hemiSky: '#7d9cc4', hemiGnd: '#54463a', hemiI: 0.95, exposure: 1.0 },
  day: { top: '#3b82d4', mid: '#8bbdec', hor: '#dbe8f3', low: '#8a9a80', fog: '#cfdeea', sun: '#fff1d8', sunI: 3.4, hemiSky: '#bcd6f0', hemiGnd: '#7d745f', hemiI: 1.15, exposure: 0.95 },
}

/** Sky dome, fog and the key/fill lights for the exterior. Cross-fades between dusk and day. */
export default function SkyLights() {
  const { scene, gl } = useThree()
  const sun = useRef<THREE.DirectionalLight>(null)
  const hemi = useRef<THREE.HemisphereLight>(null)
  const target = useMemo(() => new THREE.Object3D(), [])
  const cur = useRef({ top: new THREE.Color(PALETTE.dusk.top), mid: new THREE.Color(PALETTE.dusk.mid), hor: new THREE.Color(PALETTE.dusk.hor), low: new THREE.Color(PALETTE.dusk.low), fog: new THREE.Color(PALETTE.dusk.fog), sun: new THREE.Color(PALETTE.dusk.sun), sunI: PALETTE.dusk.sunI, hemiI: PALETTE.dusk.hemiI, exposure: 1 })
  const hemiSky = useRef(new THREE.Color(PALETTE.dusk.hemiSky))
  const hemiGnd = useRef(new THREE.Color(PALETTE.dusk.hemiGnd))

  const dome = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(-0.5, 0.12, 0.85).normalize() } },
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 hor; uniform vec3 low; uniform vec3 sunDir; varying vec3 vP;
void main(){
  float h = vP.y;
  vec3 c = h>0.0 ? mix(hor, mix(mid, top, smoothstep(0.18,0.85,h)), smoothstep(0.0,0.3,h)) : mix(hor, low, smoothstep(0.0,-0.2,h));
  float s = max(dot(normalize(vP), sunDir), 0.0);
  c += vec3(1.0,0.62,0.32) * pow(s, 24.0) * 0.55 * (1.0 - smoothstep(0.0, 0.5, h));
  gl_FragColor = vec4(c,1.0);
#include <colorspace_fragment>
}`,
  }), [])

  useFrame((_, dt) => {
    const day = useAppStore.getState().timeOfDay === 'day'
    const P = day ? PALETTE.day : PALETTE.dusk
    const k = 1 - Math.pow(0.02, dt)
    const c = cur.current
    c.top.lerp(new THREE.Color(P.top), k); c.mid.lerp(new THREE.Color(P.mid), k); c.hor.lerp(new THREE.Color(P.hor), k); c.low.lerp(new THREE.Color(P.low), k)
    c.fog.lerp(new THREE.Color(P.fog), k); c.sun.lerp(new THREE.Color(P.sun), k)
    c.sunI += (P.sunI - c.sunI) * k; c.hemiI += (P.hemiI - c.hemiI) * k; c.exposure += (P.exposure - c.exposure) * k
    hemiSky.current.lerp(new THREE.Color(P.hemiSky), k); hemiGnd.current.lerp(new THREE.Color(P.hemiGnd), k)
    dome.uniforms.top.value.copy(c.top); dome.uniforms.mid.value.copy(c.mid); dome.uniforms.hor.value.copy(c.hor); dome.uniforms.low.value.copy(c.low)
    const fog = scene.fog as THREE.Fog | null
    if (fog) fog.color.copy(c.fog)
    if (sun.current) { sun.current.color.copy(c.sun); sun.current.intensity = c.sunI; sun.current.position.set(day ? 40 : -55, day ? 80 : 26, day ? 70 : 85) }
    if (hemi.current) { hemi.current.intensity = c.hemiI; hemi.current.color.copy(hemiSky.current); hemi.current.groundColor.copy(hemiGnd.current) }
    gl.toneMappingExposure = c.exposure
    dome.uniforms.sunDir.value.set(day ? 0.3 : -0.5, day ? 0.8 : 0.12, 0.85).normalize()
  })

  return (
    <>
      <fog attach="fog" args={['#c9a58a', 140, 520]} />
      <mesh material={dome} renderOrder={-10} frustumCulled={false}><sphereGeometry args={[700, 32, 20]} /></mesh>
      <hemisphereLight ref={hemi} args={['#7d9cc4', '#54463a', 0.95]} />
      <primitive object={target} position={[0, 20, 0]} />
      <directionalLight
        ref={sun}
        target={target}
        position={[-55, 26, 85]}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-70} shadow-camera-right={70} shadow-camera-top={70} shadow-camera-bottom={-30}
        shadow-camera-near={10} shadow-camera-far={260}
        shadow-bias={-0.0004} shadow-normalBias={0.06}
      />
      {/* procedural IBL — no network fetch */}
      <Environment resolution={128} environmentIntensity={0.45}>
        <Lightformer form="rect" intensity={2.2} color="#9ec1e8" position={[0, 8, -6]} scale={[30, 10, 1]} />
        <Lightformer form="rect" intensity={2.6} color="#ffd2a1" position={[-8, 3, 8]} scale={[18, 5, 1]} />
        <Lightformer form="rect" intensity={1} color="#ffffff" position={[0, 12, 0]} rotation-x={Math.PI / 2} scale={[30, 30, 1]} />
      </Environment>
    </>
  )
}
