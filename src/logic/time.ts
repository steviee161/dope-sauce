export const DAY = 86_400_000
const formats = new Map<string, Intl.DateTimeFormat>()
const format = (zone: string) => {
  let f = formats.get(zone)
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
    formats.set(zone, f)
  }
  return f
}
export const deviceZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'

/** The wall clock in `zone`, encoded as if it were UTC. */
export function wall(at: number, zone: string): number {
  const p: Record<string, number> = {}
  for (const x of format(zone).formatToParts(at)) if (x.type !== 'literal') p[x.type] = Number(x.value)
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) + (((at % 1000) + 1000) % 1000)
}

/** Wall clock to instant. A repeated hour uses its first pass; a skipped hour moves forward. */
export function fromWall(w: number, zone: string): number {
  const offset = (t: number) => wall(t, zone) - t
  const before = offset(w - DAY), after = offset(w + DAY)
  const valid = [w - before, w - after].filter((t) => wall(t, zone) === w)
  return valid.length ? Math.min(...valid) : w - before
}

export const addDays = (at: number, days: number, zone: string) =>
  days === 0 ? at : fromWall(wall(at, zone) + days * DAY, zone)

export function addYears(at: number, years: number, zone: string) {
  const d = new Date(wall(at, zone))
  d.setUTCFullYear(d.getUTCFullYear() + years)
  return fromWall(d.getTime(), zone)
}

export const dateKey = (at: number, zone: string) => new Date(wall(at, zone)).toISOString().slice(0, 10)
export const hourOf = (at: number, zone: string) => new Date(wall(at, zone)).getUTCHours()
/** Pledges and check ins made before 4 am belong to the day before. */
export const diaryDate = (at: number, zone: string) => new Date(wall(at, zone) - 4 * 3_600_000).toISOString().slice(0, 10)

/** Value for <input type="datetime-local">. */
export const toInput = (at: number, zone: string) => new Date(wall(at, zone)).toISOString().slice(0, 16)
export function fromInput(value: string, zone: string): number | null {
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(value)) return null
  const w = Date.parse(value.slice(0, 16) + ':00Z')
  return Number.isNaN(w) ? null : fromWall(w, zone)
}
