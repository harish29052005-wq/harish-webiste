import { useEffect, useRef } from 'react'
import type { ModelType } from './models'
import './world.css'

/** The page-wide 3D layer. Reports when the first screens' models are made (or can't be). */
export function WorldCanvas({ onReady }: { onReady: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let disposed = false
    let world: { dispose(): void } | null = null
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    import('./world').then(({ createWorld }) => {
      if (disposed || !canvas.current) return
      const created = createWorld(canvas.current, reduced)
      world = created
      return created.ready.then(onReady)
    }).catch((e: unknown) => {
      console.warn('3D models unavailable:', e)
      onReady()
    })
    return () => {
      disposed = true
      world?.dispose()
    }
  }, [onReady])
  return <div className="world-layer" aria-hidden="true"><canvas ref={canvas} className="world" /></div>
}

/** The page-wide 3D world behind every section (skipped for reduced motion). Its turn comes once the page's own models are made. */
export function Backdrop({ isTurn }: { isTurn: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!isTurn || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let disposed = false
    let world: { dispose(): void } | null = null
    Promise.all([import('./backdrop'), document.fonts.ready]).then(async ([{ createBackdrop }]) => {
      if (disposed || !canvas.current) return
      const backdrop = createBackdrop(canvas.current)
      world = backdrop
      await backdrop.ready
      if (canvas.current) canvas.current.dataset.ready = 'true'
    }).catch((e: unknown) => console.warn('3D backdrop unavailable:', e))
    return () => {
      disposed = true
      world?.dispose()
    }
  }, [isTurn])
  return <canvas ref={canvas} className="backdrop" aria-hidden="true" />
}

/** Reserves a box on the page where a 3D model floats. Models draw over the page, so give each its own space, clear of text. */
export function ModelAnchor({ type, seed = 1, className = '' }: { type: ModelType; seed?: number; className?: string }) {
  return <div className={`model-anchor ${className}`} data-model={type} data-seed={seed} aria-hidden="true" />
}
