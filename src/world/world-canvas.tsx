import { useEffect, useRef } from 'react'
import type { ModelType } from './models'
import './world.css'

/** The page-wide 3D layer. Three.js loads after first paint. */
export function WorldCanvas() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    let disposed = false
    let world: { dispose(): void } | null = null
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    import('./world').then(({ createWorld }) => {
      if (!disposed && canvas.current) world = createWorld(canvas.current, reduced)
    }).catch((e: unknown) => console.warn('3D models unavailable:', e))
    return () => {
      disposed = true
      world?.dispose()
    }
  }, [])
  return <canvas ref={canvas} className="world" aria-hidden="true" />
}

/** The page-wide 3D world behind every section (skipped for reduced motion). */
export function Backdrop() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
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
  }, [])
  return <canvas ref={canvas} className="backdrop" aria-hidden="true" />
}

/** Reserves a box on the page where a 3D model floats. Models draw over the page, so give each its own space, clear of text. */
export function ModelAnchor({ type, seed = 1, className = '' }: { type: ModelType; seed?: number; className?: string }) {
  return <div className={`model-anchor ${className}`} data-model={type} data-seed={seed} aria-hidden="true" />
}

/** A stretch between two sections where a few models drift past. */
export function ModelRow({ types }: { types: ModelType[] }) {
  return (
    <div className="model-row" aria-hidden="true">
      {types.map((type, i) => <ModelAnchor key={type} type={type} seed={i + 1} />)}
    </div>
  )
}
