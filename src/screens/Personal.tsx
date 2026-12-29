import { useRef, useState } from 'react'
import { fly } from '../fly'
import { canLock, makeLock } from '../lock'
import { TIMES } from '../logic/actions'
import { newId, useStore } from '../store'
import { Back, Btn, Chips, Field, Problem, Title, toggle, words } from '../ui'

import { PlansEditor } from './Valley'

/** Redrawing the photo shrinks it and drops location data. */
async function shrink(file: File): Promise<string> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas')
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k))
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
    return c.toDataURL('image/jpeg', 0.82)
  } finally { URL.revokeObjectURL(url) }
}

/** With onNext, moving on also keeps anything typed but not yet added. */
export function ReasonsEditor({ onNext }: { onNext?: () => void }) {
  const { data, change } = useStore()
  const [text, setText] = useState(''), [photo, setPhoto] = useState<string | null>(null), [problem, setProblem] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const add = () => {
    if (!text.trim() && !photo) return setProblem('Write a reason or choose a photo.')
    change((d) => ({ ...d, reasons: [...d.reasons, { id: newId(), text: text.trim(), photo, order: Date.now() }] }))
    fly('plane')
    setText(''); setPhoto(null); setProblem('')
  }
  return <>
    {data.reasons.length > 0 && <ul className="plain">{[...data.reasons].sort((a, b) => a.order - b.order).map((r) => <li key={r.id} className="reason">
      {r.photo && <img src={r.photo} alt="" />}<span>{r.text || 'Photo'}</span>
      <Btn kind="text" aria-label={`Remove ${r.text || 'photo'}`} onClick={() => change((d) => ({ ...d, reasons: d.reasons.filter((x) => x.id !== r.id) }))}>Remove</Btn>
    </li>)}</ul>}
    <Field label="A reason" area value={text} onChange={(e) => { setText(e.target.value); setProblem('') }} placeholder="Clear mornings" />
    {photo && <div className="reason"><img src={photo} alt="Chosen photo" /><span>Photo ready</span></div>}
    <input ref={file} hidden type="file" accept="image/*" aria-label="Photo" onChange={async (e) => {
      const f = e.target.files?.[0]; e.target.value = ''
      if (f) try { setPhoto(await shrink(f)); setProblem('') } catch { setProblem("That photo couldn't be opened. Try another one.") }
    }} />
    <Problem>{problem}</Problem>
    <div className="pair"><Btn onClick={() => file.current!.click()}>{photo ? 'Change photo' : 'Choose photo'}</Btn><Btn onClick={add}>Add reason</Btn></div>
    {onNext && (data.reasons.length || text.trim() || photo
      ? <Btn kind="fill" className="gap" onClick={() => { if (text.trim() || photo) add(); onNext() }}>Continue</Btn>
      : <Btn kind="text" onClick={onNext}>Skip for now</Btn>)}
  </>
}

export function ContactEditor({ onSaved, button = 'Save contact' }: { onSaved?: () => void; button?: string }) {
  const { data, change } = useStore(), c = data.contact
  const [name, setName] = useState(c?.name ?? ''), [phone, setPhone] = useState(c?.phone ?? '')
  const [message, setMessage] = useState(c?.message ?? "Hey, I'm having a craving. Can you talk for a few minutes?")
  const [problem, setProblem] = useState(''), [saved, setSaved] = useState(false)
  const save = () => {
    if (!name.trim() || (phone.match(/\d/g)?.length ?? 0) < 3) return setProblem('Enter a name and a phone number.')
    change((d) => ({ ...d, contact: { id: 'contact', name: name.trim(), phone: phone.trim(), message: message.trim() } }))
    fly('plane')
    setProblem(''); setSaved(true); onSaved?.()
  }
  return <>
    <Field label="Name" value={name} autoComplete="off" onChange={(e) => { setName(e.target.value); setSaved(false) }} />
    <Field label="Phone number" type="tel" value={phone} autoComplete="off" onChange={(e) => { setPhone(e.target.value); setSaved(false) }} />
    <Field label="Text to send" area value={message} hint="The app fills this in. You tap Send." onChange={(e) => { setMessage(e.target.value); setSaved(false) }} />
    <Problem>{problem}</Problem>
    <Btn kind="fill" onClick={save}>{button}</Btn>
    {saved && <p role="status">Contact saved.</p>}
    {c && !onSaved && <Btn kind="text" onClick={() => { change((d) => ({ ...d, contact: null })); setName(''); setPhone(''); setSaved(false) }}>Remove contact</Btn>}
  </>
}

export function SpendEditor() {
  const { data, set } = useStore(), s = data.settings
  const [spend, setSpend] = useState(s.weeklySpend?.toString() ?? '')
  return <>
    <Field label="Typical weekly spend on alcohol, in dollars" inputMode="decimal" value={spend} onChange={(e) => {
      const v = e.target.value.replace(/[^\d.]/g, ''); setSpend(v)
      const n = parseFloat(v); set({ weeklySpend: Number.isFinite(n) ? n : null })
    }} />
    <Chips label="When do you usually want a drink?" options={words(TIMES)} value={s.triggerTimes} onChange={(t) => set({ triggerTimes: toggle(s.triggerTimes, t) })} />
  </>
}

export function PinEditor({ onSaved, button = 'Set PIN' }: { onSaved?: () => void; button?: string }) {
  const { set } = useStore()
  const [a, setA] = useState(''), [b, setB] = useState(''), [problem, setProblem] = useState(''), [busy, setBusy] = useState(false)
  if (!canLock()) return <p>This browser can't set a PIN. It works once the app is on your Home Screen.</p>
  const save = async () => {
    if (!/^\d{4,8}$/.test(a)) return setProblem('Use 4 to 8 digits.')
    if (a !== b) return setProblem("The two PINs don't match.")
    setBusy(true)
    set({ lock: await makeLock(a) }); setA(''); setB(''); setProblem(''); setBusy(false); onSaved?.()
  }
  const p = { type: 'password', inputMode: 'numeric' as const, maxLength: 8, autoComplete: 'off' }
  return <>
    <Field label="New PIN, 4 to 8 digits" {...p} value={a} onChange={(e) => setA(e.target.value.replace(/\D/g, ''))} />
    <Field label="Same PIN again" {...p} value={b} onChange={(e) => setB(e.target.value.replace(/\D/g, ''))} />
    <Problem>{problem}</Problem>
    <Btn kind="fill" disabled={busy} onClick={save}>{button}</Btn>
  </>
}
export const PinTruth = () => <p>A PIN hides the app from someone holding your phone. It doesn't encrypt your data, and it can't be recovered. If you forget it, you'll have to erase the app and import a backup.</p>

export function Reasons() {
  return <div className="pad"><Back /><Title>Reasons, plans and contact</Title>
    <h2>My reasons</h2><ReasonsEditor /><h2 className="gap">My plans</h2><PlansEditor /><h2 className="gap">Trusted contact</h2><ContactEditor /></div>
}
