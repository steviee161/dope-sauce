import { useEffect, useId, useRef, type ReactNode } from 'react'
import { spark } from './fly'
import { Growth } from './scene'
import { useStore } from './store'
import type { Contact } from './types'

export function Title({ children }: { children: ReactNode }) {
  const r = useRef<HTMLHeadingElement>(null)
  useEffect(() => { window.scrollTo(0, 0); r.current?.focus({ preventScroll: true }) }, [])
  return <h1 ref={r} tabIndex={-1}>{children}</h1>
}
export function Btn({ kind = 'out', ...p }: { kind?: 'fill' | 'out' | 'text' } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" {...p} className={`btn ${kind} ${p.className ?? ''}`} />
}
/** `quiet` turns off the sparks, for moments that aren't a win. */
export function Chips({ label, options, value, onChange, quiet }: { quiet?: boolean; label: string; options: readonly { id: string; label: string }[]; value: string[]; onChange: (id: string) => void }) {
  const id = useId()
  return <div className="field"><p className="label" id={id}>{label}</p><div role="group" aria-labelledby={id} className="chips">
    {options.map((o) => <button type="button" key={o.id} className="chip" aria-pressed={value.includes(o.id)} onClick={(e) => { if (!quiet && !value.includes(o.id)) spark(e.currentTarget); onChange(o.id) }}>{o.label}</button>)}
  </div></div>
}
export const words = (w: readonly string[]) => w.map((x) => ({ id: x, label: x }))
export const toggle = <T,>(list: T[], x: T) => list.includes(x) ? list.filter((y) => y !== x) : [...list, x]
export function Score({ label, value, onChange }: { label: string; value: number | null; onChange: (n: number) => void }) {
  const id = useId()
  return <div className="field"><p className="label" id={id}>{label}</p><div role="group" aria-labelledby={id} className="score">
    {Array.from({ length: 11 }, (_, n) => <button type="button" key={n} className="chip" aria-pressed={value === n} onClick={(e) => { if (value !== n) spark(e.currentTarget); onChange(n) }}>{n}</button>)}
  </div><p className="ends"><span>0 is none</span><span>10 is the strongest</span></p></div>
}
export function Field({ label, hint, area, ...p }: { label: string; hint?: string; area?: boolean } & React.InputHTMLAttributes<HTMLInputElement> & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId()
  return <div className="field"><label className="label" htmlFor={id}>{label}</label>
    {area ? <textarea id={id} rows={3} aria-describedby={hint ? id + 'h' : undefined} {...p} /> : <input id={id} aria-describedby={hint ? id + 'h' : undefined} {...p} />}
    {hint && <p className="hint" id={id + 'h'}>{hint}</p>}</div>
}
export const Problem = ({ children }: { children: ReactNode }) => children ? <p className="problem" role="alert">{children}</p> : null

export const Advice = ({ again }: { again?: boolean }) => <div className="card">
  <h2>{again ? 'Before you stop again' : 'Talk to a doctor before you stop'}</h2>
  <p>{again
    ? "Withdrawal can be serious, even if last time was fine. If you've been drinking most days, or have felt shaky, sweaty or sick after stopping, talk to a doctor first."
    : 'If your body is used to alcohol, stopping suddenly can be dangerous. A doctor can make it safer and more comfortable. If you already stopped, call one today.'}</p>
  <p><b>Seizure, confusion or seeing things that aren't there? <a href="tel:911">Call 911.</a></b></p>
</div>

const clean = (p: string) => p.replace(/[^\d+*#,;]/g, '')
export const callLink = (c: Contact) => `tel:${clean(c.phone)}`
export const textLink = (c: Contact) => `sms:${clean(c.phone)}?&body=${encodeURIComponent(c.message)}`

export function Hills({ progress = 0.5, total = 0 }: { progress?: number; total?: number }) {
  const g = Growth({ total })
  return <div className="hills" aria-hidden="true"><i className="sunrise" style={{ top: `${58 - 46 * progress}%` }} /><svg viewBox="0 0 390 230" preserveAspectRatio="none">
    <path d="M0 158C70 118 130 140 200 150S330 116 390 146V230H0Z" fill="var(--r1)" />
    {g.far}
    <path d="M0 192C80 160 150 196 230 182S340 170 390 186V230H0Z" fill="var(--r2)" />
    {g.near}{g.water}
    <path d="M0 214C110 198 260 220 390 206V231H0Z" fill="var(--bg)" />
  </svg></div>
}
export function Sky({ tall, ...p }: { progress?: number; total?: number; tall?: boolean }) {
  return <div className={tall ? 'sky tall' : 'sky'}><Hills {...p} /></div>
}
export function Dock() {
  const { go, view } = useStore()
  return <nav className="dock" aria-label="Main">
    <button className="ib" onClick={() => go('home')} aria-current={view === 'home' ? 'page' : undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17h18M6 17a6 6 0 0 1 12 0M12 5v3M4.5 9.5l2 1.5M19.5 9.5l-2 1.5" /></svg>Today</button>
    <button className="crave" onClick={() => go('craving')}>I'm having a craving</button>
    <button className="ib" onClick={() => go('menu')} aria-current={view === 'menu' ? 'page' : undefined}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>Menu</button>
  </nav>
}
export const Back = () => { const { go } = useStore(); return <Btn kind="text" className="back" onClick={() => go('menu')}>‹ Menu</Btn> }
export const when = (at: number) => new Date(at).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
