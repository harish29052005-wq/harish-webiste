import { useLayoutEffect, type RefObject } from 'react'

/**
 * One highlight for a whole row of tabs. Tells CSS where the chosen tab's edges are (--glide-left, -right, -top,
 * -bottom) and which way it is heading (data-glide), so the leading edge can set off before the trailing one.
 * The row must be positioned, and is measured again when `key` changes or its size does.
 */
export function useGlide(rowRef: RefObject<HTMLElement | null>, chosen: string, key: string) {
  useLayoutEffect(() => {
    const el = rowRef.current
    if (!el) return
    const place = () => {
      const tab = el.querySelector<HTMLElement>(chosen)
      if (!tab) return
      const left = tab.offsetLeft, top = tab.offsetTop
      const before = parseFloat(el.style.getPropertyValue('--glide-left'))
      if (left !== before) el.dataset.glide = left < before ? 'back' : 'forward'
      const edges = { left, top, right: el.clientWidth - left - tab.offsetWidth, bottom: el.clientHeight - top - tab.offsetHeight }
      for (const [edge, px] of Object.entries(edges)) el.style.setProperty(`--glide-${edge}`, `${px}px`)
    }
    place()
    const observer = new ResizeObserver(place) // fonts arriving, window resizing
    observer.observe(el)
    return () => observer.disconnect()
  }, [rowRef, chosen, key])
}
