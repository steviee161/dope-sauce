import type { ActionId, Craving, Data } from '../types'
import { ACTIONS } from './actions'
import { DAY, dateKey, hourOf } from './time'

export type Insight = { ready: false; need: string } | { ready: true; text: string }
const logged = (d: Data) => d.cravings.filter((c) => c.outcome !== null).sort((a, b) => a.startedAt - b.startedAt)
const more = (n: number, one: string, many = one + 's') => `${n} more ${n === 1 ? one : many}`
const spread = (c: Craving[]) => c.length ? (c[c.length - 1].startedAt - c[0].startedAt) / DAY : 0
const avg = (n: number[]) => n.reduce((a, b) => a + b, 0) / n.length
const clock = (h: number) => `${h % 12 || 12} ${h % 24 < 12 ? 'am' : 'pm'}`

export function topTriggers(d: Data): Insight & { rows?: [string, number][] } {
  const all = [...d.cravings.filter((c) => c.outcome), ...d.checkIns, ...d.slips].map((x) => x.trigger).filter(Boolean)
  if (all.length < 8) return { ready: false, need: `${more(8 - all.length, 'entry', 'entries')} with a trigger` }
  const m = new Map<string, number>()
  for (const t of all) m.set(t, (m.get(t) ?? 0) + 1)
  const rows = [...m].sort((a, b) => b[1] - a[1]).slice(0, 4)
  const ties = rows.filter((r) => r[1] === rows[0][1])
  const text = ties.length > 1
    ? `${ties.map((r) => r[0]).join(' and ')} come up most, ${rows[0][1]} times each in ${all.length} entries.`
    : `${rows[0][0]} comes up most, in ${rows[0][1]} of ${all.length} entries.`
  return { ready: true, text, rows }
}

export function riskyTimes(d: Data): Insight {
  const c = logged(d)
  if (c.length < 10) return { ready: false, need: more(10 - c.length, 'logged craving') }
  if (spread(c) < 7) return { ready: false, need: 'cravings logged over at least 7 days' }
  const hours = Array(24).fill(0)
  for (const x of c) hours[hourOf(x.startedAt, x.zone)]++
  let best = 0, at = 0
  for (let h = 0; h < 24; h++) {
    if (!hours[h]) continue // start the window where cravings do
    const n = hours[h] + hours[(h + 1) % 24] + hours[(h + 2) % 24]
    if (n > best) { best = n; at = h }
  }
  if (best / c.length < 0.3) return { ready: true, text: `Your ${c.length} cravings are spread through the day. No time stands out.` }
  return { ready: true, text: `${best} of your ${c.length} cravings started between ${clock(at)} and ${clock(at + 3)}.` }
}

export function actionStats(d: Data) {
  const c = logged(d)
  return ACTIONS.map((a) => {
    const used = c.filter((x) => x.actions.includes(a.id))
    return { ...a, used: used.length, passed: used.filter((x) => x.outcome === 'passed').length, helped: used.filter((x) => x.helped.includes(a.id)).length }
  })
}
export function whatWorks(d: Data): Insight {
  const s = actionStats(d).filter((a) => a.used >= 4).sort((a, b) => b.passed / b.used - a.passed / a.used || b.used - a.used)
  if (s.length < 2) return { ready: false, need: `${2 - s.length} ${s.length ? 'more action' : 'actions'} tried at least 4 times` }
  const [a, b] = s
  if (a.passed === 0) return { ready: true, text: 'Nothing you have tried stands out yet. Your contact or a doctor may have other ideas.' }
  return { ready: true, text: `${a.past} came before ${a.passed} of ${a.used} cravings passing. ${b.past}: ${b.passed} of ${b.used}.${a.helped ? ` You marked ${a.past.toLowerCase()} as helpful ${a.helped} ${a.helped === 1 ? 'time' : 'times'}.` : ''}` }
}
/** Quick actions, best record first once there is enough of one. */
export function rankActions(d: Data, ids: ActionId[]) {
  const s = new Map(actionStats(d).map((a) => [a.id, a]))
  const rate = (id: ActionId) => { const a = s.get(id)!; return a.used >= 4 ? a.passed / a.used : -1 }
  return [...ids].sort((a, b) => rate(b) - rate(a)).map((id) => s.get(id)!)
}

export function trend(d: Data): Insight & { weeks?: { label: string; value: number | null }[] } {
  const c = logged(d).filter((x) => x.strength !== null)
  if (c.length < 6) return { ready: false, need: more(6 - c.length, 'craving with a strength', 'cravings with a strength') }
  if (spread(c) < 14) return { ready: false, need: 'cravings logged over at least 14 days' }
  const t0 = c[0].startedAt, last = Math.floor((c[c.length - 1].startedAt - t0) / (7 * DAY))
  const weeks = []
  for (let w = Math.max(0, last - 5); w <= last; w++) {
    const v = c.filter((x) => Math.floor((x.startedAt - t0) / (7 * DAY)) === w).map((x) => x.strength!)
    weeks.push({ label: `Wk ${w + 1}`, value: v.length ? Math.round(avg(v) * 10) / 10 : null })
  }
  const half = Math.floor(c.length / 2)
  const a = avg(c.slice(0, half).map((x) => x.strength!)).toFixed(1), b = avg(c.slice(-half).map((x) => x.strength!)).toFixed(1)
  const text = a === b ? `Your cravings have averaged ${b} out of 10 throughout.`
    : `Your first ${half} cravings averaged ${a} out of 10. Your latest ${half} averaged ${b}.`
  return { ready: true, text, weeks }
}

export type DayState = 'sober' | 'drank' | 'none'
export function dayState(d: Data, key: string, now: number, zone: string): DayState {
  if (key > dateKey(now, zone)) return 'none'
  for (const s of d.slips) if (key >= dateKey(s.startedAt, s.zone) && key <= dateKey(s.stoppedAt ?? s.startedAt, s.zone)) return 'drank'
  for (const s of d.streaks) if (s.start <= now && key >= dateKey(s.start, s.zone) && key <= dateKey(s.end ?? now, zone)) return 'sober'
  return 'none'
}
