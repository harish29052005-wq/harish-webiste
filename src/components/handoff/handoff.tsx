import { useCallback, useState, type ComponentProps } from 'react'
import './handoff.css'

/** Already in the browser's cache, a picture is simply there; otherwise it takes over from its skeleton. */
type State = 'loading' | 'cached' | 'ready'

/** An image with a skeleton in its place, which dissolves into the picture once that has arrived. */
export function Picture({ className = '', ...img }: ComponentProps<'img'>) {
  const [state, setState] = useState<State>('loading')
  const onMount = useCallback((el: HTMLImageElement | null) => { if (el?.complete && el.naturalWidth) setState('cached') }, [])
  const onSettled = () => setState((s) => (s === 'loading' ? 'ready' : s))
  return (
    <span className={`handoff ${className}`} data-state={state}>
      <img alt="" {...img} ref={onMount} onLoad={onSettled} onError={onSettled} />
    </span>
  )
}

/** The same for an embedded page, such as a video player. */
export function Frame(props: ComponentProps<'iframe'>) {
  const [isReady, setIsReady] = useState(false)
  return (
    <span className="handoff" data-state={isReady ? 'ready' : 'loading'}>
      <iframe {...props} onLoad={() => setIsReady(true)} />
    </span>
  )
}
