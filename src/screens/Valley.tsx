import { useState } from 'react'
import { fly } from '../fly'
import { moneySaved, totals } from '../logic/streaks'
import { LANDMARKS, nextLandmark, treeCount } from '../logic/valley'
import { newId, useNow, useStore } from '../store'
import { Back, Btn, Field, Problem, Sky, Title } from '../ui'

const count = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`
const list = (x: string[]) => x.length > 1 ? `${x.slice(0, -1).join(', ')} and ${x.at(-1)}` : x[0]
const dollars = (n: number) => '$' + Math.floor(n).toLocaleString()

export function Valley() {
  const { data } = useStore(), now = useNow(60_000), t = totals(data.streaks, now), next = nextLandmark(t.total), trees = treeCount(t.total)
  const passed = data.cravings.filter((c) => c.outcome === 'passed').length, have = LANDMARKS.filter((l) => l.days <= t.total)
  return <><Sky tall progress={0.8} total={t.total} /><div className="pad home"><Back /><Title>Your valley</Title>
    <p>{t.total ? `${count(t.total, 'sober day')}, ${count(trees, 'tree')}${have.length ? `, plus ${list(have.map((l) => l.name))}` : ''}. A drink never takes any of it away.` : 'Your first sober day plants the first tree. A drink never takes one away.'}</p>
    {next && <p><b>Next: {next.name}, at {next.days} total sober days.</b> {count(next.days - t.total, 'day')} to go.</p>}
    <dl className="two"><div><dt>Cravings that passed</dt><dd>{passed}</dd></div><div><dt>Pledges made</dt><dd>{data.pledges.length}</dd></div></dl>
    <h2 className="gap">Saving for something</h2><Goal exact={t.exact} /></div></>
}

function Goal({ exact }: { exact: number }) {
  const { data, set, go } = useStore(), s = data.settings, g = s.goal, saved = moneySaved(s.weeklySpend, exact)
  const [edit, setEdit] = useState(!g), [name, setName] = useState(g?.name ?? ''), [cost, setCost] = useState(g?.cost.toString() ?? ''), [problem, setProblem] = useState('')
  if (saved === null) return <><p>Add what you used to spend on alcohol, and you can put the savings toward something you want.</p><Btn onClick={() => go('settings')}>Add weekly spend</Btn></>
  if (g && !edit) { const part = Math.min(1, saved / g.cost)
    return <div className="card"><h2>{g.name}</h2><div className="meter" role="img" aria-label={`${Math.floor(part * 100)}% saved`}><i style={{ width: `${part * 100}%` }} /></div>
      <p>{part >= 1 ? `You've saved enough: ${dollars(saved)}. Go get it.` : `${dollars(saved)} of ${dollars(g.cost)}`}</p><Btn kind="text" onClick={() => setEdit(true)}>Change goal</Btn></div> }
  const save = () => {
    const n = parseFloat(cost)
    if (!name.trim() || !(n >= 1)) return setProblem('Enter a name and a price of $1 or more.')
    set({ goal: { name: name.trim(), cost: n } }); setProblem(''); setEdit(false); fly('plane')
  }
  return <><Field label="What would you like?" value={name} placeholder="Weekend at the coast" onChange={(e) => setName(e.target.value)} />
    <Field label="About how much, in dollars" inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value.replace(/[^\d.]/g, ''))} /><Problem>{problem}</Problem><Btn onClick={save}>Save goal</Btn>
    {g && <Btn kind="text" onClick={() => { set({ goal: null }); setName(''); setCost('') }}>Remove goal</Btn>}</>
}

export function PlansEditor() {
  const { data, set } = useStore(), plans = data.settings.plans, [when, setWhen] = useState(''), [then, setThen] = useState(''), [problem, setProblem] = useState('')
  const add = () => {
    if (!when.trim() || !then.trim()) return setProblem('Fill in both parts.')
    set({ plans: [...plans, { id: newId(), when: when.trim(), then: then.trim() }] }); setWhen(''); setThen(''); setProblem(''); fly('plane')
  }
  return <><p>Decide now, so you don't have to later. These show up during a craving.</p>
    {plans.length > 0 && <ul className="plain">{plans.map((p) => <li className="reason" key={p.id}><span>If {p.when}, I'll {p.then}</span><Btn kind="text" aria-label={`Remove plan: ${p.when}`} onClick={() => set({ plans: plans.filter((x) => x.id !== p.id) })}>Remove</Btn></li>)}</ul>}
    <Field label="If" value={when} placeholder="someone offers me a drink" onChange={(e) => setWhen(e.target.value)} /><Field label="I'll" value={then} placeholder="ask for a soda with lime" onChange={(e) => setThen(e.target.value)} />
    <Problem>{problem}</Problem><Btn onClick={add}>Add plan</Btn></>
}
