import { useEffect, useRef, useState } from 'react'
import { Picture } from '@/components/handoff/handoff'
import { prefersReducedMotion, runWhileVisible } from '@/lib/motion'

/** The 3D bust at the heart of the sphere. The photo stands in until it is ready, or if 3D is unavailable. */
export function Portrait({ photo }: { photo: string | null }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    const el = canvas.current
    if (!el) return
    let isGone = false
    let stop = () => {}
    const pointer = { x: 0, y: 0, at: -Infinity }
    const onMove = (e: PointerEvent) => {
      const box = el.getBoundingClientRect()
      pointer.x = (e.clientX - box.left - box.width / 2) / window.innerWidth
      pointer.y = (e.clientY - box.top - box.height / 2) / window.innerHeight
      pointer.at = performance.now()
    }
    const start = async () => {
      const { createPortrait } = await import('./portrait-model')
      const portrait = await createPortrait(el)
      if (isGone) return portrait.dispose()
      setIsReady(true)
      if (prefersReducedMotion()) {
        stop = portrait.dispose
        return
      }
      window.addEventListener('pointermove', onMove, { passive: true })
      const stopFrames = runWhileVisible(el, (dt, t) => {
        // With no pointer to follow (phones, or a resting hand) the head looks around by itself.
        const isIdle = performance.now() - pointer.at > 4000
        if (isIdle) portrait.turnTo(Math.sin(t * 0.7) * 0.36, Math.sin(t * 0.45) * 0.05, dt * 0.4)
        else portrait.turnTo(pointer.x * 1.3, pointer.y * 0.5, dt)
      })
      stop = () => {
        stopFrames()
        window.removeEventListener('pointermove', onMove)
        portrait.dispose()
      }
    }
    // Downloaded when the section is about a screen away.
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      near.disconnect()
      start().catch((e: unknown) => console.warn('3D portrait unavailable:', e))
    }, { rootMargin: '100%' })
    near.observe(el)
    return () => {
      isGone = true
      near.disconnect()
      stop()
    }
  }, [])

  return (
    <>
      {photo && <span className="sphere__photo" data-gone={isReady}><Picture src={photo} draggable={false} /></span>}
      <canvas ref={canvas} className="sphere__portrait" data-ready={isReady} />
    </>
  )
}
