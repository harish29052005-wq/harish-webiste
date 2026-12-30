import { useEffect, useState, type CSSProperties } from 'react'
import { useI18n } from '@/i18n/i18n'
import './intro.css'

/** Typed between "</" and ">". intro.css times each character. */
const TYPED = [...'Harish Huded/']
const TYPED_BY_MS = 1650
const HOLD_UNTIL_MS = 2250

interface IntroProps {
  /** The page behind has its data and can be shown. */
  isReady: boolean
  /** The name is complete and held still: the time for heavy work, as nothing is moving. */
  onWritten: () => void
  /** The name starts to zoom away: put the page behind it. */
  onLeave: () => void
  onEnd: () => void
}

/** The opening, about three seconds: `</>` appears, opens to write the name, then zooms out into the page. */
export function Intro({ isReady, onWritten, onLeave, onEnd }: IntroProps) {
  const { t } = useI18n()
  const [isStarted, setIsStarted] = useState(false)
  const [isWritten, setIsWritten] = useState(false)
  const isLeaving = isWritten && isReady

  // Wait briefly for the typeface, so the letters never change shape while they are being typed.
  useEffect(() => {
    let isCurrent = true
    const start = () => { if (isCurrent) setIsStarted(true) }
    document.fonts.load('600 1em "Geist Mono Variable"').then(start, start)
    const timer = setTimeout(start, 400)
    return () => {
      isCurrent = false
      clearTimeout(timer)
    }
  }, [])

  useEffect(() => {
    if (!isStarted) return
    const finish = () => setIsWritten(true)
    const written = setTimeout(onWritten, TYPED_BY_MS)
    const timer = setTimeout(finish, HOLD_UNTIL_MS)
    window.addEventListener('pointerdown', finish)
    window.addEventListener('keydown', finish)
    return () => {
      clearTimeout(written)
      clearTimeout(timer)
      window.removeEventListener('pointerdown', finish)
      window.removeEventListener('keydown', finish)
    }
  }, [isStarted, onWritten])

  useEffect(() => { if (isLeaving) onLeave() }, [isLeaving, onLeave])

  return (
    <div className="intro" role="status" data-started={isStarted} data-leaving={isLeaving}
      onAnimationEnd={(e) => { if (e.animationName === 'intro-away') onEnd() }}>
      <span className="visually-hidden">{t('loading')}</span>
      <p className="intro__code" aria-hidden="true">
        <span>&lt;/</span>
        {TYPED.map((char, i) => <span key={i} className="intro__char" style={{ '--i': i } as CSSProperties}>{char}</span>)}
        <span className="intro__close">&gt;</span>
      </p>
    </div>
  )
}
