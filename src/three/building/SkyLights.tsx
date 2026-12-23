import { Environment, Lightformer, useTexture } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useAppStore } from '@/store/useAppStore'

useTexture.preload('/assets/pano/sky-dusk-360.webp')

const PALETTE = {
  dusk: {
    top: new THREE.Color('#102e52'),
    mid: new THREE.Color('#4a729e'),
    hor: new THREE.Color('#f2b47c'),
    low: new THREE.Color('#5a5347'),
    cloudLight: new THREE.Color('#ffd3a1'),
    cloudDark: new THREE.Color('#5a6a82'),
    fog: new THREE.Color('#c7a48a'),
    sun: new THREE.Color('#ffad66'),
    sunI: 2.6,
    fillI: 0.65,
    hemiSky: new THREE.Color('#80a3cc'),
    hemiGnd: new THREE.Color('#5c4938'),
    hemiI: 1.0,
    exposure: 1.02,
  },
  day: {
    top: new THREE.Color('#2a72c9'),
    mid: new THREE.Color('#82b8ea'),
    hor: new THREE.Color('#dce9f5'),
    low: new THREE.Color('#8a9882'),
    cloudLight: new THREE.Color('#ffffff'),
    cloudDark: new THREE.Color('#b6cce0'),
    fog: new THREE.Color('#cddde9'),
    sun: new THREE.Color('#fff2dc'),
    sunI: 3.5,
    fillI: 0.75,
    hemiSky: new THREE.Color('#c2dbf5'),
    hemiGnd: new THREE.Color('#827762'),
    hemiI: 1.2,
    exposure: 0.96,
  },
}

/** Atmospheric sky dome with procedural FBM clouds, horizon glow, and dusk/day lighting. */
export default function SkyLights() {
  const { scene, gl } = useThree()
  const isInterior = useAppStore((s) => s.stage === 'interior')
  const duskSkyTex = useTexture('/assets/pano/sky-dusk-360.webp')
  duskSkyTex.colorSpace = THREE.SRGBColorSpace
  const duskDomeMat = useRef<THREE.MeshBasicMaterial>(null)
  const sun = useRef<THREE.DirectionalLight>(null)
  const fill = useRef<THREE.DirectionalLight>(null)
  const hemi = useRef<THREE.HemisphereLight>(null)
  const target = useMemo(() => new THREE.Object3D(), [])

  const cur = useRef({
    top: PALETTE.dusk.top.clone(),
    mid: PALETTE.dusk.mid.clone(),
    hor: PALETTE.dusk.hor.clone(),
    low: PALETTE.dusk.low.clone(),
    cloudLight: PALETTE.dusk.cloudLight.clone(),
    cloudDark: PALETTE.dusk.cloudDark.clone(),
    fog: PALETTE.dusk.fog.clone(),
    sun: PALETTE.dusk.sun.clone(),
    sunI: PALETTE.dusk.sunI,
    fillI: PALETTE.dusk.fillI,
    hemiI: PALETTE.dusk.hemiI,
    exposure: PALETTE.dusk.exposure,
  })
  const hemiSky = useRef(PALETTE.dusk.hemiSky.clone())
  const hemiGnd = useRef(PALETTE.dusk.hemiGnd.clone())

  const dome = useMemo(() => new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color() },
      mid: { value: new THREE.Color() },
      hor: { value: new THREE.Color() },
      low: { value: new THREE.Color() },
      cloudLight: { value: new THREE.Color() },
      cloudDark: { value: new THREE.Color() },
      sunDir: { value: new THREE.Vector3(-0.52, 0.14, 0.84).normalize() },
      time: { value: 0 },
    },
    vertexShader: `varying vec3 vP;
void main(){
  vP = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 hor; uniform vec3 low;
uniform vec3 cloudLight; uniform vec3 cloudDark; uniform vec3 sunDir; uniform float time;
varying vec3 vP;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for(int i = 0; i < 4; i++){ v += a * noise(p); p *= 2.06; a *= 0.5; }
  return v;
}

void main(){
  vec3 dir = normalize(vP);
  float h = dir.y;
  vec3 c = h > 0.0
    ? mix(hor, mix(mid, top, smoothstep(0.16, 0.82, h)), smoothstep(0.0, 0.28, h))
    : mix(hor, low, smoothstep(0.0, -0.18, h));

  // soft sunset / sun halo near horizon
  float s = max(dot(dir, sunDir), 0.0);
  c += vec3(1.0, 0.64, 0.34) * pow(s, 18.0) * 0.45 * (1.0 - smoothstep(0.0, 0.55, h));
  c += vec3(1.0, 0.82, 0.55) * pow(s, 96.0) * 0.35;

  // layered drifting sky clouds above horizon
  if (h > 0.02) {
    vec2 uv = dir.xz / (h + 0.24) * 1.15 + vec2(time * 0.004, -time * 0.0015);
    float n1 = fbm(uv);
    float n2 = fbm(uv * 2.1 + vec2(4.2, 1.7));
    float density = smoothstep(0.42, 0.78, n1 * 0.75 + n2 * 0.35);
    float fade = smoothstep(0.02, 0.14, h) * (1.0 - smoothstep(0.55, 0.92, h));
    vec3 cCol = mix(cloudDark, cloudLight, smoothstep(0.25, 0.85, n2 + pow(s, 4.0) * 0.35));
    c = mix(c, cCol, density * fade * 0.68);
  }

  gl_FragColor = vec4(c, 1.0);
#include <colorspace_fragment>
}`,
  }), [])

  useFrame((_, dt) => {
    const state = useAppStore.getState()
    if (state.stage === 'interior') return
    const day = state.timeOfDay === 'day'
    const P = day ? PALETTE.day : PALETTE.dusk
    const k = 1 - Math.pow(0.02, dt)
    const c = cur.current
    c.top.lerp(P.top, k); c.mid.lerp(P.mid, k); c.hor.lerp(P.hor, k); c.low.lerp(P.low, k)
    c.cloudLight.lerp(P.cloudLight, k); c.cloudDark.lerp(P.cloudDark, k)
    c.fog.lerp(P.fog, k); c.sun.lerp(P.sun, k)
    c.sunI += (P.sunI - c.sunI) * k; c.fillI += (P.fillI - c.fillI) * k; c.hemiI += (P.hemiI - c.hemiI) * k; c.exposure += (P.exposure - c.exposure) * k
    hemiSky.current.lerp(P.hemiSky, k); hemiGnd.current.lerp(P.hemiGnd, k)

    dome.uniforms.top.value.copy(c.top); dome.uniforms.mid.value.copy(c.mid); dome.uniforms.hor.value.copy(c.hor); dome.uniforms.low.value.copy(c.low)
    dome.uniforms.cloudLight.value.copy(c.cloudLight); dome.uniforms.cloudDark.value.copy(c.cloudDark)
    if (!state.reducedMotion) dome.uniforms.time.value += dt

    const fog = scene.fog as THREE.Fog | null
    if (fog) fog.color.copy(c.fog)
    if (sun.current) {
      sun.current.color.copy(c.sun); sun.current.intensity = c.sunI
      sun.current.position.set(day ? 45 : -58, day ? 82 : 28, day ? 72 : 86)
    }
    if (fill.current) fill.current.intensity = c.fillI
    if (hemi.current) { hemi.current.intensity = c.hemiI; hemi.current.color.copy(hemiSky.current); hemi.current.groundColor.copy(hemiGnd.current) }
    gl.toneMappingExposure = c.exposure
    dome.uniforms.sunDir.value.set(day ? 0.32 : -0.52, day ? 0.78 : 0.14, 0.84).normalize()
    if (duskDomeMat.current) {
      const targetOp = day ? 0 : 1
      duskDomeMat.current.opacity += (targetOp - duskDomeMat.current.opacity) * k
      duskDomeMat.current.visible = duskDomeMat.current.opacity > 0.01
    }
  })

  return (
    <>
      <fog attach="fog" args={['#c7a48a', 98, 380]} />
      {/* Procedural daylight cloud dome (active in day mode & cross-fade) */}
      <mesh material={dome} renderOrder={-11} frustumCulled={false}><sphereGeometry args={[720, 36, 24]} /></mesh>
      {/* Photorealistic 360° golden-hour twilight sky dome (active in dusk mode) */}
      <mesh renderOrder={-10} frustumCulled={false} scale={[-1, 1, 1]} rotation-y={-0.6}>
        <sphereGeometry args={[700, 48, 32]} />
        <meshBasicMaterial ref={duskDomeMat} map={duskSkyTex} side={THREE.BackSide} depthWrite={false} fog={false} transparent opacity={1} toneMapped={false} />
      </mesh>
      <hemisphereLight ref={hemi} args={['#80a3cc', '#5c4938', 1.0]} />
      <primitive object={target} position={[0, 22, 0]} />
      {/* primary architectural key sun */}
      <directionalLight
        ref={sun}
        target={target}
        position={[-58, 28, 86]}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-65} shadow-camera-right={65} shadow-camera-top={78} shadow-camera-bottom={-25}
        shadow-camera-near={10} shadow-camera-far={260}
        shadow-bias={-0.00035} shadow-normalBias={0.05}
      />
      {/* cool twilight bounce fill on shadow side */}
      <directionalLight ref={fill} position={[65, 36, -40]} intensity={0.65} color="#8ab2dc" />
      {/* high-detail procedural IBL for realistic window/metal/railing reflections (unmounted in interior so InteriorLights owns IBL) */}
      {!isInterior && (
        <Environment resolution={256} environmentIntensity={0.6}>
          <Lightformer form="rect" intensity={2.6} color="#8fb8e6" position={[0, 12, -10]} scale={[42, 14, 1]} />
          <Lightformer form="rect" intensity={3.2} color="#ffcf98" position={[-12, 3, 12]} scale={[26, 6, 1]} />
          <Lightformer form="rect" intensity={1.6} color="#ffe7c8" position={[14, 4, 10]} scale={[18, 5, 1]} />
          <Lightformer form="ring" intensity={1.2} color="#ffffff" position={[0, 18, 0]} rotation-x={Math.PI / 2} scale={28} />
          <Lightformer form="rect" intensity={0.8} color="#6b5845" position={[0, -6, 0]} rotation-x={-Math.PI / 2} scale={[40, 40, 1]} />
        </Environment>
      )}
    </>
  )
}
