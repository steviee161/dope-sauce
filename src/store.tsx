import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import * as db from './db'
import { earliestStart } from './logic/actions'
import { currentStreak } from './logic/streaks'
import { deviceZone } from './logic/time'
import { emptyData, type Data, type Settings } from './types'

export type View = 'home' | 'menu' | 'insights' | 'milestones' | 'reasons' | 'valley' | 'help' | 'settings' | 'privacy' | 'checkin' | 'craving' | 'log' | 'slip' | 'start'
interface Store {
  data: Data; view: View; saving: 'ok' | 'off'
  go: (v: View) => void
  change: (f: (d: Data) => Data) => void
  /** For delete and import: shows the result only once it's safely stored. Rejects if it couldn't be. */
  replace: (f: (d: Data) => Data) => Promise<void>
  set: (s: Partial<Settings>) => void
}
const Ctx = createContext<Store>(null!)
export const useStore = () => useContext(Ctx)
export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('')

export function Provider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data | null>(null)
  const [view, setView] = useState<View>('home')
  const [saving, setSaving] = useState<'ok' | 'off'>('ok')
  const latest = useRef<Data | null>(null)
  useEffect(() => {
    const use = (d: Data) => { latest.current = d; setData(d) }
    db.load().then(use, () => { setSaving('off'); use(emptyData()) })
  }, [])
  const change = useCallback((f: (d: Data) => Data) => {
    const prev = latest.current!, next = f(prev)
    latest.current = next
    setData(next)
    db.persist(prev, next).catch(() => setSaving('off'))
  }, [])
  const replace = useCallback(async (f: (d: Data) => Data) => {
    const prev = latest.current!, next = f(prev)
    if (saving === 'ok') await db.persist(prev, next)
    latest.current = next
    setData(next)
  }, [saving])
  const set = useCallback((s: Partial<Settings>) => change((d) => ({ ...d, settings: { ...d.settings, ...s } })), [change])
  if (!data) return null
  return <Ctx.Provider value={{ data, view, saving, go: setView, change, replace, set }}>{children}</Ctx.Provider>
}

export function useNow(every = 1000) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const tick = () => setNow(Date.now()), t = setInterval(tick, every)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', tick) }
  }, [every])
  return now
}

/** Starts a streak, or moves the current one. Closes any drink left open. */
export const beginStreak = (d: Data, start: number, status: 'stopped' | 'medical'): Data => {
  const cur = currentStreak(d), zone = deviceZone()
  return {
    ...d,
    settings: { ...d.settings, status },
    streaks: cur ? d.streaks.map((s) => s === cur ? { ...s, start, zone } : s) : [...d.streaks, { id: newId(), start, zone, end: null }],
    slips: d.slips.map((s) => s.stoppedAt === null ? { ...s, stoppedAt: start } : s),
  }
}
export function startProblem(d: Data, start: number | null, status: 'stopped' | 'medical', now: number): string | null {
  if (start === null) return 'Enter a date and time.'
  if (status === 'stopped' && start > now + 60_000) return 'That time is in the future. Enter when you had your last drink.'
  if (start > now + 90 * 86_400_000) return 'Choose a date in the next 90 days.'
  if (start < now - 80 * 366 * 86_400_000) return 'Check the year.'
  if (start < earliestStart(d.streaks, d.slips)) return 'That overlaps an earlier streak or a drink you logged. Choose a later time.'
  return null
}
