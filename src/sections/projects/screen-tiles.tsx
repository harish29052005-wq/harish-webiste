import type { CSSProperties } from 'react'

const RADIUS = '18px'

/** The picture cut into pieces, shown only while it assembles. */
export function ScreenTiles({ src, cols, rows }: { src: string; cols: number; rows: number }) {
  return (
    <span className="scene__tiles" style={{ gridTemplate: `repeat(${rows}, 1fr) / repeat(${cols}, 1fr)` }} aria-hidden="true">
      {Array.from({ length: cols * rows }, (_, i) => {
        const x = i % cols, y = Math.floor(i / cols)
        const isLeft = x === 0, isRight = x === cols - 1, isTop = y === 0, isBottom = y === rows - 1
        const style: CSSProperties = {
          backgroundImage: `url(${src})`,
          backgroundSize: `${cols * 100}% ${rows * 100}%`,
          backgroundPosition: `${cols > 1 ? (x / (cols - 1)) * 100 : 0}% ${rows > 1 ? (y / (rows - 1)) * 100 : 0}%`,
          borderRadius: [isTop && isLeft, isTop && isRight, isBottom && isRight, isBottom && isLeft].map((is) => (is ? RADIUS : 0)).join(' '),
        }
        return <span key={i} style={style} />
      })}
    </span>
  )
}
