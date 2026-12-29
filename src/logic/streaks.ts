import type { Data, Streak } from '../types'
import { DAY, addDays, addYears, wall } from './time'

export interface Span { days: number; rest: number }

/** Whole days turn over at the clock time of the start, in the zone where it started. */
export function span(start: number, end: number, zone: string): Span {
  if (end <= start) return { days: 0, rest: 0 }
  let days = Math.max(0, Math.floor((wall(end, zone) - wall(start, zone)) / DAY) + 1)
  while (days > 0 && addDays(start, days, zone) > end) days--
  return { days, rest: end - addDays(start, days, zone) }
}
export const streakSpan = (s: Streak, now: number) => span(s.start, Math.min(s.end ?? now, now), s.zone)
export const currentStreak = (d: Pick<Data, 'streaks'>) => d.streaks.find((s) => s.end === null) ?? null

export function totals(streaks: Streak[], now: number) {
  let days = 0, rest = 0, longest = 0
  for (const s of streaks) {
    const x = streakSpan(s, now)
    days += x.days
    rest += Math.min(x.rest, DAY - 1) // a 25 hour day must not tip the total ahead of the streak
    longest = Math.max(longest, x.days)
  }
  const exact = days + rest / DAY
  return { total: days + Math.floor(rest / DAY), exact, longest }
}
export const moneySaved = (weekly: number | null, exactDays: number) => weekly === null ? null : (weekly / 7) * exactDays

export const MILESTONES = [1, 3, 7, 14, 30, 60, 90, 180, 365]
export const milestoneLabel = (d: number) => d < 365 ? `${d} ${d === 1 ? 'day' : 'days'}` : d === 365 ? '365 days' : `${d / 365} years`
export const milestoneAt = (s: Streak, d: number) => d <= 365 ? addDays(s.start, d, s.zone) : addYears(s.start, d / 365, s.zone)

export function milestoneState(s: Streak, now: number) {
  const reached: number[] = []
  for (let i = 0; ; i++) {
    const d = i < MILESTONES.length ? MILESTONES[i] : 365 * (i - MILESTONES.length + 2)
    const at = milestoneAt(s, d)
    if (at > now) {
      const from = reached.length ? milestoneAt(s, reached[reached.length - 1]) : s.start
      return { reached, next: d, nextAt: at, progress: Math.min(1, Math.max(0, (now - from) / (at - from))) }
    }
    reached.push(d)
  }
}
