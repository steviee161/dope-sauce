import { defaultSettings, emptyData, type Data } from './types'

const TABLES = ['streaks', 'slips', 'cravings', 'checkIns', 'pledges', 'reasons', 'milestones', 'notes'] as const
const ONES = ['settings', 'contact'] as const
const ALL = [...TABLES, ...ONES]
let db: IDBDatabase | null = null

const open = () => new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open('dope-sauce', 1)
  r.onupgradeneeded = () => ALL.forEach((t) => r.result.createObjectStore(t, { keyPath: 'id' }))
  r.onsuccess = () => ok(r.result)
  r.onerror = () => no(r.error)
})

export async function load(): Promise<Data> {
  db = await open()
  const tx = db.transaction(ALL), d = emptyData() as unknown as Record<string, unknown>
  await Promise.all(ALL.map((t) => new Promise<void>((ok, no) => {
    const r = tx.objectStore(t).getAll()
    r.onsuccess = () => {
      if (t === 'settings') d.settings = { ...defaultSettings, ...r.result[0] }
      else if (t === 'contact') d.contact = r.result[0] ?? null
      else d[t] = r.result
      ok()
    }
    r.onerror = () => no(r.error)
  })))
  return d as unknown as Data
}

const done = (tx: IDBTransaction) => new Promise<void>((ok, no) => { tx.oncomplete = () => ok(); tx.onabort = tx.onerror = () => no(tx.error) })

/** Writes only the records that changed, all in one transaction. */
export async function persist(prev: Data, next: Data) {
  if (!db) throw new Error('no database')
  const changed = ALL.filter((t) => prev[t] !== next[t])
  if (!changed.length) return
  const tx = db.transaction(changed, 'readwrite')
  for (const t of changed) {
    const rows = (x: Data) => { const v = x[t]; return (Array.isArray(v) ? v : v ? [v] : []) as { id: string }[] }
    const old = new Map(rows(prev).map((r) => [r.id, r])), store = tx.objectStore(t)
    for (const r of rows(next)) { if (old.get(r.id) !== r) store.put(r); old.delete(r.id) }
    for (const id of old.keys()) store.delete(id)
  }
  tx.commit?.() // don't wait for the next tick: the app may be closing
  await done(tx)
}
