import { useState } from 'react'
import { fly } from '../fly'
import { currentStreak, totals } from '../logic/streaks'
import { deviceZone, fromInput, toInput } from '../logic/time'
import { beginStreak, startProblem, useNow, useStore } from '../store'
import type { RiskAnswer, Status } from '../types'
import { Advice, Btn, Field, Problem, Title } from '../ui'

export function Choices({ onPick, again }: { onPick: (s: Status) => void; again?: boolean }) {
  return <>
    <Btn onClick={() => onPick('stopped')}>I've already stopped</Btn>
    <Btn onClick={() => onPick('medical')}>I'm stopping with medical advice</Btn>
    <Btn onClick={() => onPick('not_started')}>{again ? 'Not yet' : "I haven't started yet"}</Btn>
  </>
}

/** Safety check, then status, then date. The counter cannot start any other way. */
export function StartFlow({ again, onDone, step }: { again?: boolean; onDone: () => void; step?: string }) {
  const { data, change, set } = useStore()
  const [risk, setRisk] = useState<RiskAnswer | null>(null)
  const [stage, setStage] = useState<'check' | 'status' | 'date'>('check')
  const [status, setStatus] = useState<'stopped' | 'medical'>('stopped')
  const now = useNow(10_000), zone = deviceZone()
  const [value, setValue] = useState(() => toInput(currentStreak(data)?.start ?? Date.now(), zone))
  const [problem, setProblem] = useState<string | null>(null)

  const pick = (s: Status) => {
    if (s === 'not_started') {
      change((d) => ({ ...d, settings: { ...d.settings, status: s }, streaks: d.streaks.filter((x) => x.end !== null) }))
      onDone()
    } else { setStatus(s); setStage('date') }
  }
  const save = () => {
    const at = fromInput(value, zone), p = startProblem(data, at, status, now)
    if (p) return setProblem(p)
    change((d) => beginStreak(d, at!, status))
    if (!again) fly('birds')
    onDone()
  }

  if (stage === 'date') return <div className="pad" key="date">
    <p className="step">{step}</p>
    <Title>{status === 'stopped' ? 'When was your last drink?' : 'When do you stop?'}</Title>
    <p>{status === 'stopped' ? 'Your best guess is fine. You can change it later.' : 'Use the date you agreed with your doctor. The counter starts then.'}</p>
    <Field label="Date and time" type="datetime-local" value={value} onChange={(e) => { setValue(e.target.value); setProblem(null) }} />
    <Problem>{problem}</Problem>
    <Btn kind="fill" onClick={save}>Start my counter</Btn>
    <Btn kind="text" onClick={() => setStage(again ? 'check' : 'status')}>Back</Btn>
  </div>

  if (again) {
    const t = totals(data.streaks, now)
    return <div className="pad" key="again">
      <Title>{t.total > 0 ? `Your ${t.total === 1 ? 'sober day still counts' : `${t.total} sober days still count`}` : 'Your history stays'}</Title>
      <p>A drink doesn't undo that. Everything you've logged is still here.</p>
      <Advice again /><Choices again onPick={pick} />
    </div>
  }

  if (stage === 'status') return <div className="pad" key="status">
    <p className="step">{step}</p>
    <Title>Where are you now?</Title>
    {risk !== 'no' && <Advice />}
    <Choices onPick={pick} />
    <Btn kind="text" onClick={() => setStage('check')}>Back</Btn>
  </div>

  const answer = (r: RiskAnswer) => { setRisk(r); set({ risk: r, riskAt: Date.now() }); setStage('status') }
  return <div className="pad" key="check">
    <p className="step">{step}</p>
    <Title>First, a safety check</Title>
    <p>Do you drink most days, or have you ever been shaky, sweaty or sick after stopping?</p>
    <Btn onClick={() => answer('yes')}>Yes</Btn>
    <Btn onClick={() => answer('unsure')}>I'm not sure</Btn>
    <Btn onClick={() => answer('no')}>No</Btn>
  </div>
}
export function StartScreen() {
  const { go } = useStore()
  return <StartFlow onDone={() => go('home')} />
}
