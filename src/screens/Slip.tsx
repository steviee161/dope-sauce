import { useEffect, useState } from 'react'
import { land } from '../fly'
import { applySlip, earliestStart, TRIGGERS } from '../logic/actions'
import { currentStreak } from '../logic/streaks'
import { deviceZone, fromInput, toInput } from '../logic/time'
import { newId, useStore } from '../store'
import type { Slip as Row } from '../types'
import { Btn, Chips, Field, Problem, Title, words } from '../ui'
import { StartFlow } from './Start'

const PHRASE: Record<string, string> = { Social: 'a social night', Lonely: 'loneliness', Bored: 'boredom', Tired: 'tiredness', Argument: 'an argument', Celebration: 'a celebration', Hungry: 'hunger' }

export function Slip() {
  const { data, change, go } = useStore(), zone = deviceZone()
  const [step, setStep] = useState(0), [time, setTime] = useState(() => toInput(Date.now(), zone)), [problem, setProblem] = useState('')
  const [what, setWhat] = useState(''), [trigger, setTrigger] = useState(''), [plan, setPlan] = useState('')
  useEffect(land, [])
  const checkTime = () => {
    const at = fromInput(time, zone), cur = currentStreak(data), now = Date.now()
    if (at === null) return setProblem('Enter a date and time.')
    if (at > now + 60_000) return setProblem('That time is in the future.')
    if (cur && cur.start <= now && at < Math.floor(cur.start / 60_000) * 60_000) return setProblem("That's before this streak began. To change when it began, go to Settings.")
    if (at < Math.floor(earliestStart(data.streaks, data.slips) / 60_000) * 60_000) return setProblem('That overlaps an earlier streak or a drink you logged. Choose a later time.')
    setProblem(''); setStep(1)
  }
  const save = () => {
    const cur = currentStreak(data)
    // The input has minute precision, so never land just before the streak's own start.
    const startedAt = Math.max(fromInput(time, zone)!, cur && cur.start <= Date.now() ? cur.start : 0, earliestStart(data.streaks, data.slips))
    const slip: Row = { id: newId(), streakId: cur?.id ?? null, startedAt, stoppedAt: null, zone, what: what.trim(), trigger, plan: plan.trim() }
    change((d) => ({ ...d, slips: [...d.slips, slip], streaks: applySlip(d.streaks, slip), settings: { ...d.settings, status: 'not_started', plans: slip.plan ? [...d.settings.plans, { id: slip.id, when: trigger ? `it's ${PHRASE[trigger] ?? trigger.toLowerCase()} again` : 'I want a drink', then: slip.plan }] : d.settings.plans } }))
    setStep(3)
  }
  if (step === 3) return <StartFlow again onDone={() => go('home')} />
  if (step === 0) return <div className="pad" key="0"><p className="step">1 of 3</p><Title>Thanks for being honest</Title><p>This happens to a lot of people who go on to stop. It takes a minute to log.</p>
    <Field label="When did you start drinking?" type="datetime-local" value={time} onChange={(e) => { setTime(e.target.value); setProblem('') }} /><Problem>{problem}</Problem>
    <Field area label="What happened?" hint="Optional" value={what} onChange={(e) => setWhat(e.target.value)} />
    <Btn kind="fill" onClick={checkTime}>Continue</Btn><Btn kind="text" onClick={() => go('home')}>Cancel</Btn></div>
  if (step === 1) return <div className="pad" key="1"><p className="step">2 of 3</p><Title>What set it off?</Title>
    <Chips quiet label="Pick the closest" options={words(TRIGGERS)} value={[trigger]} onChange={(t) => setTrigger(trigger === t ? '' : t)} />
    <Btn kind="fill" onClick={() => setStep(2)}>{trigger ? 'Continue' : "I'm not sure"}</Btn><Btn kind="text" onClick={() => setStep(0)}>Back</Btn></div>
  return <div className="pad" key="2"><p className="step">3 of 3</p><Title>What's the plan next time?</Title><p>One small thing is enough. It'll show up during your next craving.</p>
    <Field area label="Next time, I'll" value={plan} onChange={(e) => setPlan(e.target.value)} placeholder="call Sam before I go home" />
    <Btn kind="fill" onClick={save}>Save</Btn><Btn kind="text" onClick={() => setStep(1)}>Back</Btn></div>
}
