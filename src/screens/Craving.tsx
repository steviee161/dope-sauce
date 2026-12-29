import { useEffect, useRef, useState } from 'react'
import { CRAVING } from '../logic/affirm'
import { praise } from './Poster'
import { fly, land } from '../fly'
import { ACTIONS, QUICK, TRIGGERS } from '../logic/actions'
import { rankActions } from '../logic/insights'
import { deviceZone } from '../logic/time'
import { newId, useNow, useStore } from '../store'
import type { ActionId, Craving as Row, Outcome } from '../types'
import { Btn, callLink, Chips, Field, Score, textLink, Title, toggle, words } from '../ui'

export const ROUND = 600_000
const TIPS: Partial<Record<ActionId, string>> = {
  walk: 'Go out the door and turn around in five minutes. Bring your phone.', eat: 'Have something now, even if it is small. Hunger can feel like a craving.',
  shower: 'Go now. Warm or cold, stay in until this eases.', leave: 'You can go without explaining. Step outside first, then decide where.',
}
const waveY = (x: number) => 110 - 78 * Math.exp(-(((x - 165) / 80) ** 2))
const WAVE = 'M' + Array.from({ length: 61 }, (_, i) => `${(i * 6.5).toFixed(1)} ${waveY(i * 6.5).toFixed(1)}`).join(' L')

/** Private details stay hidden while the app is locked. */
export function Craving({ locked, onExit }: { locked?: boolean; onExit: (o: 'done' | 'drank') => void }) {
  const { data, change } = useStore()
  const [id] = useState(() => data.cravings.find((c) => !c.outcome && Date.now() - c.startedAt < ROUND)?.id ?? newId())
  const row = data.cravings.find((c) => c.id === id)
  const [round, setRound] = useState(() => row?.startedAt ?? Date.now())
  const [stage, setStage] = useState<'wave' | 'end' | 'strong' | 'log'>('wave')
  const [tip, setTip] = useState<ActionId | null>(null)
  const now = useNow(250), left = Math.max(0, ROUND - (now - round)), breath = ((now - round) / 1000) % 10
  const over = left === 0, begun = useRef(false)

  useEffect(() => {
    if (begun.current) return
    begun.current = true
    land()
    change((d) => d.cravings.some((c) => c.id === id) ? d : { ...d, cravings: [...d.cravings, { id, startedAt: Date.now(), endedAt: null, zone: deviceZone(), strength: null, trigger: '', actions: [], helped: [], outcome: null, note: '' }] })
  }, [change, id])
  useEffect(() => {
    let w: { release(): Promise<void> } | undefined, off = false
    ;(navigator as any).wakeLock?.request('screen').then((x: any) => { if (off) x.release(); else w = x }).catch(() => {})
    return () => { off = true; w?.release().catch(() => {}) }
  }, [])

  const patch = (p: Partial<Row>) => change((d) => ({ ...d, cravings: d.cravings.map((c) => c.id === id ? { ...c, ...p } : c) }))
  const act = (a: ActionId) => { setTip(a); if (row) patch({ actions: row.actions.includes(a) ? row.actions : [...row.actions, a] }) }
  const finish = (o: Outcome) => {
    patch({ outcome: o, endedAt: Date.now() })
    if (o === 'drank') onExit('drank'); else setStage(o === 'passed' ? 'log' : 'strong')
  }
  const c = locked ? null : data.contact
  const reach = c && <div className="pair"><a className="btn fill" href={callLink(c)} onClick={() => act('contact')}>Call {c.name}</a><a className="btn out" href={textLink(c)} onClick={() => act('contact')}>Text {c.name}</a></div>

  if (stage === 'log') return <Shell><LogForm id={id} locked={locked} onDone={() => onExit('done')} /></Shell>
  if (stage === 'strong') return <Shell><div className="pad grow"><Title>Okay. Stay with this one.</Title>
    <p>Still strong doesn't mean it's winning. Change where you are, or bring someone in.</p>
    {reach}
    <Btn kind={c ? 'out' : 'fill'} onClick={() => { setRound(Date.now()); setStage('wave') }}>Another 10 minutes</Btn>
    <div className="card"><h2>Want to talk to someone trained?</h2><p>988 is for any crisis, including cravings. Free, day and night.</p><div className="pair"><a className="btn out" href="tel:988">Call 988</a><a className="btn out" href="sms:988">Text 988</a></div></div>
    <Btn kind="text" onClick={() => setStage('log')}>I'm done for now</Btn></div></Shell>
  if (stage === 'end' || over) return <Shell><div className="pad grow"><Title>{over ? 'Ten minutes, done' : 'How is it now?'}</Title><p>Whatever the answer is, it helps to know.</p>
    <Btn onClick={() => finish('passed')}>It passed</Btn><Btn onClick={() => finish('still_strong')}>Still strong</Btn><Btn onClick={() => finish('drank')}>I drank</Btn>
    {!over && <Btn kind="text" onClick={() => setStage('wave')}>Back to breathing</Btn>}
    <Btn kind="text" onClick={() => { change((d) => ({ ...d, cravings: d.cravings.filter((x) => x.id !== id) })); onExit('done') }}>I opened this by mistake</Btn></div></Shell>

  const x = 390 * (1 - left / ROUND), secs = Math.ceil(left / 1000), into = breath < 4
  const reasons = locked ? [] : [...data.reasons].sort((a, b) => a.order - b.order)
  const plans = locked ? [] : data.settings.plans
  const best = rankActions(data, QUICK)
  return <Shell><div className="pad grow center">
    <h1 className="step" tabIndex={-1}>{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')} left</h1>
    <svg className="wave" viewBox="0 0 390 124" aria-hidden="true"><path d={WAVE} fill="none" stroke="var(--ctl)" strokeWidth="3" /><circle cx={x} cy={waveY(x)} r="10" fill="var(--sun)" /></svg>
    <Breath key={round} from={round} into={into} />
    <p className="cheer">{tip && TIPS[tip] ? TIPS[tip] : CRAVING[Math.floor(Math.max(0, now - round) / 20_000) % CRAVING.length]}</p>
    <div className="acts" role="group" aria-label="Things to try">{best.map((a) => <button key={a.id} className="chip" aria-pressed={!!row?.actions.includes(a.id)} onClick={() => act(a.id)}>{a.label}</button>)}</div>
    {!locked && best[0].used >= 4 && best[0].passed > 0 && <p className="hint">{best[0].past} came before {best[0].passed} of {best[0].used} cravings passing.</p>}
    {plans.length > 0 && <ul className="plain" aria-label="My plans">{plans.map((p) => <li className="reason" key={p.id}><span>If {p.when}, I'll {p.then}</span></li>)}</ul>}
    {reasons.length > 0 && <ul className="plain" aria-label="My reasons">{reasons.map((r) => <li className="reason big-photo" key={r.id}>{r.photo && <img src={r.photo} alt={r.text ? '' : 'One of my reasons'} />}{r.text && <span>{r.text}</span>}</li>)}</ul>}
    <a className="btn text" href="tel:988">Crisis support: call 988</a>
  </div><div className="foot">{reach}<Btn kind={c ? 'text' : 'out'} onClick={() => setStage('end')}>I'm ready to finish</Btn></div></Shell>
}
/** The delay is fixed on mount so the circle stays in step with the words. */
function Breath({ from, into }: { from: number; into: boolean }) {
  const [delay] = useState(() => `-${(Date.now() - from) % 10_000}ms`)
  return <div className="breath" style={{ animationDelay: delay }}><span>Breathe {into ? 'in' : 'out'}</span></div>
}
const Shell = ({ children }: { children: React.ReactNode }) => <main className="dark craving">{children}</main>

export function LogForm({ id, locked, onDone }: { id: string; locked?: boolean; onDone: () => void }) {
  const { data, change } = useStore(), c = data.cravings.find((x) => x.id === id)
  const [r, setR] = useState(() => ({ strength: c?.strength ?? null, trigger: c?.trigger ?? '', actions: c?.actions ?? [], helped: c?.helped ?? [], note: c?.note ?? '' }))
  if (!c) return null
  const save = () => { change((d) => ({ ...d, cravings: d.cravings.map((x) => x.id === id ? { ...x, ...r, helped: r.helped.filter((h) => r.actions.includes(h)) } : x) })); if (c.outcome === 'passed') { praise('You just beat a craving. Feel that? That was you.'); fly('comet') } onDone() }
  return <div className="pad grow"><Title>{c.outcome === 'passed' ? 'You got through it' : 'What was this one like?'}</Title><p>Fill in what you like. It's how the app learns what helps you.</p>
    <Score label="How strong did it get?" value={r.strength} onChange={(strength) => setR({ ...r, strength })} />
    <Chips label="What set it off?" options={words(TRIGGERS)} value={[r.trigger]} onChange={(t) => setR({ ...r, trigger: r.trigger === t ? '' : t })} />
    <Chips label="What did you try?" options={ACTIONS} value={r.actions} onChange={(a) => setR({ ...r, actions: toggle(r.actions, a as ActionId) })} />
    {r.actions.length > 0 && <Chips label="What helped?" options={ACTIONS.filter((a) => r.actions.includes(a.id))} value={r.helped} onChange={(a) => setR({ ...r, helped: toggle(r.helped, a as ActionId) })} />}
    {!locked && <Field area label="Note" value={r.note} onChange={(e) => setR({ ...r, note: e.target.value })} />}
    <Btn kind="fill" onClick={save}>Save</Btn></div>
}

/** For a craving that was left open when the app closed. */
export function LateLog({ onExit }: { onExit: (o: 'done' | 'drank') => void }) {
  const { data, change } = useStore()
  const [id] = useState(() => data.cravings.filter((c) => !c.outcome).sort((a, b) => b.startedAt - a.startedAt)[0]?.id)
  const c = data.cravings.find((x) => x.id === id)
  if (!c) return null
  if (c.outcome && c.outcome !== 'drank') return <LogForm id={c.id} onDone={() => onExit('done')} />
  const pick = (outcome: Outcome) => { change((d) => ({ ...d, cravings: d.cravings.map((x) => x.id === c.id ? { ...x, outcome, endedAt: Date.now() } : x) })); if (outcome === 'drank') onExit('drank') }
  return <div className="pad"><Title>How did that craving go?</Title><Btn onClick={() => pick('passed')}>It passed</Btn><Btn onClick={() => pick('still_strong')}>It stayed strong</Btn><Btn onClick={() => pick('drank')}>I drank</Btn>
    <Btn kind="text" onClick={() => { change((d) => ({ ...d, cravings: d.cravings.filter((x) => x.id !== c.id) })); onExit('done') }}>I opened it by mistake</Btn></div>
}
