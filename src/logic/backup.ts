import { defaultSettings, type Data } from '../types'

export const VERSION = 1
/** The PIN stays on this phone, so a backup never carries it. */
export const exportJson = (d: Data, now: number) =>
  JSON.stringify({ app: 'dope-sauce', version: VERSION, exportedAt: now, data: { ...d, settings: { ...d.settings, lock: null } } })

type Check = (v: unknown) => boolean
const str: Check = (v) => typeof v === 'string'
const num: Check = (v) => typeof v === 'number' && Number.isFinite(v)
const at: Check = (v) => num(v) && Math.abs(v as number) < 8.64e15
const or = (c: Check): Check => (v) => v === null || c(v)
const oneOf = (...x: unknown[]): Check => (v) => x.includes(v)
const list = (c: Check): Check => (v) => Array.isArray(v) && v.every(c)
const score: Check = (v) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 10
const photo: Check = (v) => str(v) && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v as string)
const zone: Check = (v) => { try { new Intl.DateTimeFormat('en-US', { timeZone: v as string }); return str(v) } catch { return false } }
const date: Check = (v) => str(v) && /^\d{4}-\d\d-\d\d$/.test(v as string)
const action = oneOf('walk', 'eat', 'shower', 'leave', 'contact', 'breathe')

const shapes = {
  streaks: { id: str, start: at, zone, end: or(at) },
  slips: { id: str, streakId: or(str), startedAt: at, stoppedAt: or(at), zone, what: str, trigger: str, plan: str },
  cravings: { id: str, startedAt: at, endedAt: or(at), zone, strength: or(score), trigger: str, actions: list(action), helped: list(action), outcome: oneOf(null, 'passed', 'still_strong', 'drank'), note: str },
  checkIns: { id: date, at, mood: oneOf(1, 2, 3, 4, 5), craving: score, trigger: str, note: str },
  pledges: { id: date, at },
  reasons: { id: str, text: str, photo: or(photo), order: num },
  milestones: { id: str, streakId: str, days: num, seenAt: at },
  notes: { id: str, text: str, writtenAt: at, forDays: num, openedAt: or(at) },
} satisfies Record<string, Record<string, Check>>
const settingsShape: Record<string, Check> = {
  status: oneOf('not_started', 'stopped', 'medical'), risk: oneOf(null, 'yes', 'unsure', 'no'), riskAt: or(at),
  weeklySpend: or((v) => num(v) && (v as number) >= 0), triggerTimes: list(str), theme: oneOf('auto', 'light', 'dark'),
  onboarding: (v) => v === 'done' || Number.isInteger(v), lastExportAt: or(at),
  goal: or((v) => isObj(v) && str(v.name) && num(v.cost) && (v.cost as number) > 0),
  plans: list((v) => isObj(v) && str(v.id) && str(v.when) && str(v.then)),
}
const contactShape: Record<string, Check> = { name: str, phone: str, message: str }

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
function pick(v: unknown, shape: Record<string, Check>, where: string) {
  if (!isObj(v)) throw new Error(`This backup is damaged (${where}). Nothing was changed.`)
  const out: Record<string, unknown> = {}
  for (const k in shape) {
    if (!shape[k](v[k])) throw new Error(`This backup is damaged (${where}: ${k}). Nothing was changed.`)
    out[k] = v[k]
  }
  return out
}

/** Checks the whole file before returning anything. Throws a message fit to show. */
export function parseBackup(text: string): Data {
  let f: unknown
  try { f = JSON.parse(text) } catch { throw new Error("This file isn't a backup. Nothing was changed.") }
  if (!isObj(f) || f.app !== 'dope-sauce' || !isObj(f.data)) throw new Error("This file isn't a Dope Sauce backup. Nothing was changed.")
  if (f.version !== VERSION) throw new Error('This backup is from a different version of the app. Nothing was changed.')
  const d = f.data
  const out: Record<string, unknown> = {
    settings: { ...defaultSettings, // Backups from before goals and plans simply don't have them.
      ...pick(isObj(d.settings) ? { goal: null, plans: [], ...d.settings } : null, settingsShape, 'settings'), id: 'app', lock: null },
    contact: d.contact === null ? null : { ...pick(d.contact, contactShape, 'contact'), id: 'contact' },
  }
  for (const [name, shape] of Object.entries(shapes)) {
    const rows = d[name]
    if (!Array.isArray(rows)) throw new Error(`This backup is damaged (${name}). Nothing was changed.`)
    const clean = rows.map((r) => pick(r, shape, name))
    if (new Set(clean.map((r) => r.id)).size !== clean.length) throw new Error(`This backup is damaged (${name}: repeated entries). Nothing was changed.`)
    out[name] = clean
  }
  const data = out as unknown as Data
  const runs = [...data.streaks].sort((a, b) => a.start - b.start)
  if (runs.some((s, i) => (s.end !== null && s.end < s.start) || (i > 0 && (runs[i - 1].end === null || runs[i - 1].end! > s.start))))
    throw new Error('This backup is damaged (streaks overlap). Nothing was changed.')
  return data
}
