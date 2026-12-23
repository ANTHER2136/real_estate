import { useEffect } from 'react'
import { useAppStore } from '@/store/useAppStore'
import CinemaExterior from './CinemaExterior'
import CinemaInterior from './CinemaInterior'

/**
 * Photorealistic Interactive Architectural Experience (Reel-grade).
 * Uses pixel-aligned perspective floor selection on the architectural exterior render
 * and seamless directional transitions between photorealistic interior room renders.
 */
export default function CinemaExperience() {
  const stage = useAppStore((s) => s.stage)
  const st = useAppStore.getState

  // Cinema mode doesn't need to wait on WebGL shader compilation — dismiss loading immediately
  useEffect(() => {
    st().set({ loading: { active: false, progress: 1, label: 'Ready' } })
  }, [st])

  if (stage === 'interior') {
    return (
      <CinemaInterior
        onExitToExterior={() => {
          st().set({ stage: 'floor', stationId: null, roomId: null, guidedPlaying: false })
        }}
      />
    )
  }

  return (
    <CinemaExterior
      onEnterResidence={() => {
        st().set({ stage: 'interior', panel: 'none' })
      }}
    />
  )
}
