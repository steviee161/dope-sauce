import { useEffect, useRef, useState, type ReactNode } from 'react'
import { fly, spark, type Flight } from '../fly'
import { affirm } from '../logic/affirm'
import { deviceZone, diaryDate } from '../logic/time'
import { useStore } from '../store'
import { Hills } from '../ui'

export type Mood = 'dawn' | 'day' | 'dusk' | 'night'
const TOP: Record<Mood, string> = { dawn: '#FFE14D', day: '#C6F542', dusk: '#2B0A5E', night: '#0B0633' }
export const moodFor = (hour: number, dark: boolean): Mood => hour < 5 || hour >= 21 ? 'night' : hour >= 17 ? 'dusk' : dark ? (hour < 11 ? 'dusk' : 'night') : hour < 11 ? 'dawn' : 'day'

/** Colors the strip behind the phone's status bar to match the screen. */
let top: string | null = null
export function paintBar(next: string | null | undefined = top) {
  top = next
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()
  document.documentElement.style.backgroundColor = top ?? bg
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', top ?? bg)
}

let last = '', opened = false
/** Something kind, straight after something was saved. */
let queued: string | null = null
export const praise = (text: string) => { queued = text }

export function Poster({ hour, total, progress, children }: { hour: number; total: number; progress: number; children: ReactNode }) {
  const { data } = useStore(), mood = moodFor(hour, document.documentElement.classList.contains('dark')), latest = useRef(data)
  latest.current = data
  const next = () => (last = affirm(latest.current, Date.now(), diaryDate(Date.now(), deviceZone()), last))
  const [line, setLine] = useState(() => { const q = queued; queued = null; return q ? (last = q) : next() })
  useEffect(() => { paintBar(TOP[mood]); return () => paintBar(null) }, [mood, data.settings.theme])
  useEffect(() => { window.scrollTo(0, 0) }, [])
  useEffect(() => {
    const hello = () => fly((['birds', 'comet', 'whale', 'plane', 'balloons'] as Flight[])[Math.floor(Math.random() * 5)])
    let away = 0, t: ReturnType<typeof setTimeout> | undefined
    if (!opened) { opened = true; t = setTimeout(hello, 900) }
    const back = () => {
      if (document.hidden) away = Date.now()
      else if (away && Date.now() - away > 60_000) { setLine(next()); hello() }
    }
    document.addEventListener('visibilitychange', back)
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', back) }
  }, [])
  return <section className={`poster ${mood}`}>
    <i className="glow a" /><i className="glow b" /><i className="glow c" />
    <button className="affirm" onClick={(e) => { spark(e.currentTarget); setLine(next()) }}>
      <span className="sr" aria-live="polite">{line}</span>
      <span aria-hidden="true" key={line} className={line.length > 58 ? 'long' : ''}>{line.split(' ').map((w, i) => <span key={i}><b style={{ animationDelay: `${i * 70}ms` }}>{w}</b> </span>)}</span>
      <small>Tap for another</small>
    </button>
    <div className="inner">{children}</div>
    <Hills progress={progress} total={total} />
  </section>
}
