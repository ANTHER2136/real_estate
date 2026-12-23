import { lazy, Suspense, useEffect, useState } from 'react'
import { Route, Routes, useParams } from 'react-router-dom'
import ApartmentPanel from './components/ApartmentPanel'
import BuildingHud from './components/BuildingHud'
import CinemaExperience from './components/CinemaExperience'
import { ErrorBoundary } from './components/ErrorBoundary'
import Fallback2D from './components/Fallback2D'
import Hero from './components/Hero'
import Panels from './components/InfoPanels'
import InteriorHud from './components/InteriorHud'
import Loading from './components/Loading'
import { projects } from './data/projects'
import { captureUtm } from './lib/utm'
import { useAppStore } from './store/useAppStore'

const Scene = lazy(() => import('./three/Scene'))

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(c.getContext('webgl2') || c.getContext('webgl'))
  } catch { return false }
}

function Experience() {
  const { slug } = useParams()
  const fade = useAppStore((s) => s.fade)
  const viewMode = useAppStore((s) => s.viewMode)
  const [gl] = useState(hasWebGL)

  useEffect(() => {
    captureUtm()
    const p = slug ? projects[slug] : undefined
    if (p) useAppStore.getState().set({ project: p })
  }, [slug])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => useAppStore.getState().set({ reducedMotion: mq.matches })
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  useEffect(() => { if (!gl) useAppStore.getState().set({ webgl: false, loading: { active: false, progress: 1, label: '' } }) }, [gl])

  if (slug && !projects[slug]) return <div className="flex h-full items-center justify-center text-white/70">Project not found.</div>
  const fb = (reason: string) => { useAppStore.getState().set({ loading: { active: false, progress: 1, label: '' } }); return <><Fallback2D reason={reason} /><Panels /></> }

  return (
    <main className="relative h-full w-full overflow-hidden">
      {viewMode === 'cinema' ? (
        <>
          <CinemaExperience />
          <Panels />
        </>
      ) : gl ? (
        <ErrorBoundary fallback={(e) => fb(e.message.slice(0, 80))}>
          <Suspense fallback={null}><Scene /></Suspense>
          <Hero /><BuildingHud /><ApartmentPanel /><InteriorHud /><Panels />
        </ErrorBoundary>
      ) : fb('WebGL is not supported on this device')}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-30 bg-[#14110e]" style={{ opacity: fade }} />
      {viewMode === '3d' && <Loading />}
    </main>
  )
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Experience />} />
      <Route path="/project/:slug" element={<Experience />} />
      <Route path="*" element={<Experience />} />
    </Routes>
  )
}
