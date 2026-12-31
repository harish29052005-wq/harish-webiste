import { useEffect, useState } from 'react'
import './mood.css'

/** Sections with light of their own, in page order. */
const ROOMS = ['home', 'about', 'skills', 'projects', 'experience', 'achievements', 'focus', 'education', 'contact']

/** The light in the room: it changes colour as the reader moves from section to section. */
export function Mood({ lang }: { lang: string }) {
  const [room, setRoom] = useState(ROOMS[0])
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) if (entry.isIntersecting) setRoom(entry.target.id)
    }, { rootMargin: '-50% 0px -49% 0px' })
    for (const id of ROOMS) {
      const section = document.getElementById(id)
      if (section) observer.observe(section)
    }
    return () => observer.disconnect()
  }, [lang]) // sections remount when the language changes
  return (
    <div className="mood" aria-hidden="true">
      {ROOMS.map((id) => <span key={id} className={`mood__light mood__light--${id}`} data-on={id === room} />)}
    </div>
  )
}
