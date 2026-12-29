import { useRef, useState } from 'react'
import { exportJson, parseBackup } from '../logic/backup'
import { currentStreak } from '../logic/streaks'
import { dateKey, deviceZone, fromInput, toInput } from '../logic/time'
import { beginStreak, startProblem, useStore } from '../store'
import { emptyData, type Data, type Settings as S } from '../types'
import { Back, Btn, Chips, Field, Problem, Title } from '../ui'
import { PinEditor, PinTruth, SpendEditor } from './Personal'

export function Settings() {
  const { data, set, change, replace, go } = useStore(), s = data.settings, streak = currentStreak(data)
  const [start, setStart] = useState(() => toInput(streak?.start ?? Date.now(), deviceZone())), [startMsg, setStartMsg] = useState(''), [startBad, setStartBad] = useState('')
  const [pin, setPin] = useState(false), [msg, setMsg] = useState(''), [bad, setBad] = useState('')
  const [incoming, setIncoming] = useState<Data | null>(null), [erase, setErase] = useState(false), file = useRef<HTMLInputElement>(null)

  const saveStart = () => {
    const at = fromInput(start, deviceZone()), status = s.status === 'medical' ? 'medical' : 'stopped', p = startProblem(data, at, status, Date.now())
    setStartMsg(''); setStartBad(p ?? '')
    if (!p) { change((d) => beginStreak(d, at!, status)); setStartMsg('Start time changed.') }
  }
  const save = async () => {
    const now = Date.now(), name = `dope-sauce-${dateKey(now, deviceZone())}.json`, f = new File([exportJson(data, now)], name, { type: 'application/json' })
    setBad('')
    try {
      if (/iP(hone|ad|od)/.test(navigator.userAgent) && navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f] })
      else {
        const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
      }
      set({ lastExportAt: now }); setMsg('Backup exported. Anyone who has the file can read it.')
    } catch (e) { if ((e as Error).name !== 'AbortError') setBad("The backup couldn't be exported. Try again.") }
  }
  return <div className="pad"><Back /><Title>Settings</Title>
    {streak && <><h2>Current streak</h2><Field label="Started" type="datetime-local" value={start} onChange={(e) => { setStart(e.target.value); setStartMsg(''); setStartBad('') }} /><Problem>{startBad}</Problem><Btn onClick={saveStart}>Change start time</Btn><p role="status">{startMsg}</p></>}
    <h2 className="gap">Spend and harder times</h2><SpendEditor />
    <h2 className="gap">Appearance</h2><Chips label="Theme" options={[{ id: 'auto', label: 'Match phone' }, { id: 'light', label: 'Light' }, { id: 'dark', label: 'Dark' }]} value={[s.theme]} onChange={(t) => set({ theme: t as S['theme'] })} />
    <h2 className="gap">PIN</h2><PinTruth />
    {pin ? <><PinEditor onSaved={() => setPin(false)} /><Btn kind="text" onClick={() => setPin(false)}>Cancel</Btn></> : <><Btn onClick={() => setPin(true)}>{s.lock ? 'Change PIN' : 'Set a PIN'}</Btn>{s.lock && <Btn kind="text" onClick={() => set({ lock: null })}>Turn off PIN</Btn>}</>}
    <h2 className="gap">Backup</h2><p>Deleting the app deletes your data. A backup is the only way to get it back.{s.lastExportAt && ` Last exported ${new Date(s.lastExportAt).toLocaleDateString()}.`}</p>
    <div className="pair"><Btn onClick={save}>Export</Btn><Btn onClick={() => file.current!.click()}>Import</Btn></div>
    <input ref={file} hidden type="file" accept=".json,application/json" aria-label="Backup file" onChange={async (e) => {
      const f = e.target.files?.[0]; e.target.value = ''; setMsg(''); setBad(''); setIncoming(null)
      if (f) try { setIncoming(parseBackup(await f.text())) } catch (x) { setBad((x as Error).message) }
    }} />
    <Problem>{bad}</Problem><p role="status">{msg}</p>
    {incoming && <div className="card"><h2>Replace everything on this phone?</h2><p>The backup has {incoming.streaks.length} {incoming.streaks.length === 1 ? 'streak' : 'streaks'}, {incoming.cravings.length} {incoming.cravings.length === 1 ? 'craving' : 'cravings'} and {incoming.checkIns.length} {incoming.checkIns.length === 1 ? 'check in' : 'check ins'}. Your PIN stays the same.</p>
      <Btn kind="fill" onClick={async () => { try { await replace((d) => ({ ...incoming, settings: { ...incoming.settings, lock: d.settings.lock } })); setIncoming(null); go('home') } catch { setBad("The backup couldn't be saved. Nothing was changed.") } }}>Replace my data</Btn><Btn kind="text" onClick={() => setIncoming(null)}>Cancel</Btn></div>}
    <h2 className="gap">Delete all data</h2><Eraser open={erase} setOpen={setErase} /></div>
}
export function Eraser({ open, setOpen }: { open: boolean; setOpen: (b: boolean) => void }) {
  const { replace, go } = useStore(), [bad, setBad] = useState('')
  if (!open) return <Btn onClick={() => setOpen(true)}>Delete all data</Btn>
  return <div className="card"><h2>Delete everything on this phone?</h2><p>This removes your streaks, history, reasons, photos, contact and PIN. It can't be undone. Backups you exported aren't affected.</p>
    <Btn kind="fill" onClick={async () => {
      try { await replace(emptyData) } catch { return setBad("Your data couldn't be deleted. Close the app and try again.") }
      try { localStorage.clear() } catch { /* storage is off */ }
      go('home')
    }}>Delete everything</Btn><Problem>{bad}</Problem><Btn kind="text" onClick={() => setOpen(false)}>Cancel</Btn></div>
}
export function Privacy() {
  return <div className="pad"><Back /><Title>Privacy</Title>
    <p>Your data stays in this phone's storage. There's no account, no ads, no analytics and no tracking. After it's installed, the app only goes online to check for its own updates.</p>
    <h2>What the PIN does</h2><ul><li>Hides your data from someone who picks up your unlocked phone.</li><li>Locks when you open the app, and after a minute away.</li></ul>
    <h2>What it can't do</h2><ul><li>It doesn't encrypt anything. Someone with technical skills and your unlocked phone could get past it.</li><li>The app switcher may still show the last screen you had open.</li><li>The craving timer and Help open without it, on purpose. Your reasons, photos and contact stay hidden there.</li></ul>
    <h2>Things that leave the phone</h2><ul><li>Calls and texts you send. They show up in your call and message history as usual.</li><li>Backups you export. They aren't encrypted, so keep them somewhere private.</li><li>Source links under health notes open in your browser.</li></ul>
    <p>Your phone's own passcode is the strongest protection you have.</p></div>
}
