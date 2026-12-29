import { useState } from 'react'
import { factFor } from '../facts'
import { fly } from '../fly'
import { ACTIONS, TRIGGERS } from '../logic/actions'
import { dayState, riskyTimes, topTriggers, trend, whatWorks, type Insight } from '../logic/insights'
import { currentStreak, milestoneAt, milestoneLabel, MILESTONES, milestoneState } from '../logic/streaks'
import { dateKey, deviceZone, diaryDate } from '../logic/time'
import { useStore, type View } from '../store'
import { praise } from './Poster'
import { Back, Btn, Chips, Field, Problem, Score, Title, words } from '../ui'

export const MOODS = ['Rough', 'Low', 'Okay', 'Good', 'Great']
export function CheckIn() {
  const { data, change, go } = useStore(), id = diaryDate(Date.now(), deviceZone()), old = data.checkIns.find((c) => c.id === id)
  const [mood, setMood] = useState(old?.mood ?? 0), [craving, setCraving] = useState<number | null>(old?.craving ?? null), [trigger, setTrigger] = useState(old?.trigger ?? ''), [note, setNote] = useState(old?.note ?? ''), [problem, setProblem] = useState('')
  const save = () => {
    if (!mood || craving === null) return setProblem('Pick a mood and a craving number.')
    change((d) => ({ ...d, checkIns: [...d.checkIns.filter((c) => c.id !== id), { id, at: Date.now(), mood, craving, trigger, note: note.trim() }] })); praise(mood <= 2 ? "Shit day, and you still showed up. That's tough as hell." : 'You checked in. Look who has their shit together.'); fly('whale'); go('home')
  }
  return <div className="pad"><Title>How was today?</Title>
    <Chips label="Mood" options={MOODS.map((label, i) => ({ id: String(i + 1), label }))} value={[String(mood)]} onChange={(m) => setMood(Number(m))} />
    <Score label="Strongest craving today" value={craving} onChange={setCraving} />
    <Chips label="Did anything set it off?" options={words(TRIGGERS)} value={[trigger]} onChange={(t) => setTrigger(trigger === t ? '' : t)} />
    <Field area label="Note" value={note} onChange={(e) => setNote(e.target.value)} /><Problem>{problem}</Problem><Btn kind="fill" onClick={save}>Save check in</Btn>
    <Btn kind="text" onClick={() => go('slip')}>I drank</Btn></div>
}

export function Menu() {
  const { go } = useStore()
  const items: [View, string][] = [['valley', 'Your valley'], ['insights', 'Insights'], ['milestones', 'Milestones'], ['reasons', 'Reasons, plans and contact'], ['checkin', 'Check in'], ['slip', 'I drank'], ['settings', 'Settings'], ['privacy', 'Privacy']]
  return <div className="pad"><Title>Menu</Title>
    <button className="card row" onClick={() => go('help')}><b>Help</b><span>Urgent symptoms, 988, SAMHSA</span></button>
    <ul className="plain list">{items.map(([v, l]) => <li key={v}><button onClick={() => go(v)}>{l}<span aria-hidden="true">›</span></button></li>)}</ul></div>
}

export function Help() {
  return <><div className="card urgent"><h2>After stopping, call 911 for</h2><ul><li>A seizure</li><li>Confusion</li><li>Seeing, hearing or feeling things that aren't there</li></ul><p>Don't wait to see if it passes, and don't drive yourself.</p><a className="btn fill" href="tel:911">Call 911</a></div>
    <div className="card"><h2>988 crisis support</h2><p>If you might hurt yourself, or just need someone now. Free, day and night.</p><div className="pair"><a className="btn out" href="tel:988">Call 988</a><a className="btn out" href="sms:988">Text 988</a></div></div>
    <div className="card"><h2>SAMHSA National Helpline</h2><p>Free, confidential help finding treatment, day and night. English and Spanish.</p><a className="btn out" href="tel:18006624357">Call 1-800-662-4357</a></div>
    <p>This app is not medical care. It can't tell whether stopping is safe for you. A doctor can. These numbers work in the United States.</p></>
}

function Line({ title, x, children }: { title: string; x: Insight; children?: React.ReactNode }) {
  return <section className="card"><h2>{title}</h2>{x.ready ? <><p>{x.text}</p>{children}</> : <p className="quiet">Needs {x.need}.</p>}</section>
}
export function Insights() {
  const { data } = useStore(), zone = deviceZone(), now = Date.now(), today = dateKey(now, zone)
  const [month, setMonth] = useState(today.slice(0, 7)), [day, setDay] = useState<string | null>(null)
  const [y, m] = month.split('-').map(Number), first = new Date(Date.UTC(y, m - 1, 1)), count = new Date(Date.UTC(y, m, 0)).getUTCDate()
  const move = (n: number) => { setMonth(new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7)); setDay(null) }
  const tr = trend(data), tt = topTriggers(data)
  const long = (k: string) => new Date(k + 'T00:00Z').toLocaleDateString(undefined, { timeZone: 'UTC', month: 'long', day: 'numeric' })
  const states = { sober: 'sober', drank: 'drank', none: 'no record' }
  return <div className="pad"><Back /><Title>What you're learning</Title>
    <div className="month"><Btn kind="text" aria-label="Previous month" onClick={() => move(-1)}>‹</Btn><h2 aria-live="polite">{first.toLocaleDateString(undefined, { timeZone: 'UTC', month: 'long', year: 'numeric' })}</h2><Btn kind="text" aria-label="Next month" disabled={month >= today.slice(0, 7)} onClick={() => move(1)}>›</Btn></div>
    <div className="cal"><>{['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i} aria-hidden="true">{d}</span>)}</>
      {Array.from({ length: count }, (_, i) => { const k = `${month}-${String(i + 1).padStart(2, '0')}`, s = dayState(data, k, now, zone)
        return <button key={k} className={s} style={i ? undefined : { gridColumnStart: first.getUTCDay() + 1 }} disabled={k > today} aria-pressed={day === k} aria-label={`${long(k)}, ${states[s]}`} onClick={() => setDay(day === k ? null : k)}>{i + 1}</button> })}</div>
    <p className="key"><i className="sober" />Sober<i className="drank" />Drank</p>
    {day && <Day k={day} title={long(day)} />}
    <Line title="Craving strength by week" x={tr}>{tr.weeks && <ul className="bars">{tr.weeks.map((w) => <li key={w.label}><b>{w.value ?? '–'}</b><i style={{ height: (w.value ?? 0) * 8 }} /><span>{w.label}</span></li>)}</ul>}</Line>
    <Line title="Top triggers" x={tt}>{tt.rows && <ul className="hbars">{tt.rows.map(([n, c]) => <li key={n}><span>{n}</span><i style={{ width: `${(c / tt.rows![0][1]) * 45}%` }} /><b>{c}</b></li>)}</ul>}</Line>
    <Line title="Riskiest times" x={riskyTimes(data)} /><Line title="What works best" x={whatWorks(data)} /></div>
}
function Day({ k, title }: { k: string; title: string }) {
  const { data } = useStore()
  const out = { passed: 'passed', still_strong: 'stayed strong', drank: 'ended in a drink' }, clock = (at: number, zone: string) => new Date(at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', timeZone: zone })
  const list: string[] = []
  if (data.pledges.some((p) => p.id === k)) list.push('Pledge made')
  for (const c of data.cravings) if (c.outcome && dateKey(c.startedAt, c.zone) === k) list.push([`Craving at ${clock(c.startedAt, c.zone)}, ${out[c.outcome]}`, c.strength !== null && `strength ${c.strength}`, c.trigger, c.actions.map((a) => ACTIONS.find((x) => x.id === a)!.label.toLowerCase()).join(', '), c.note].filter(Boolean).join('. '))
  for (const s of data.slips) if (dateKey(s.startedAt, s.zone) === k) list.push([`Drank from ${clock(s.startedAt, s.zone)}`, s.trigger, s.what, s.plan && `Plan: ${s.plan}`].filter(Boolean).join('. '))
  for (const c of data.checkIns) if (c.id === k) list.push([`Check in: ${MOODS[c.mood - 1].toLowerCase()} mood, craving ${c.craving}`, c.trigger, c.note].filter(Boolean).join('. '))
  return <section className="card" role="status"><h2>{title}</h2>{list.length ? <ul>{list.map((l, i) => <li key={i}>{l}</li>)}</ul> : <p>Nothing logged.</p>}</section>
}

export function Milestones() {
  const { data } = useStore(), s = currentStreak(data), now = Date.now(), st = s && milestoneState(s, now)
  const show = s && st ? [...st.reached, ...MILESTONES.filter((d) => d > st.next - 1), ...(st.next > 365 ? [st.next] : [])] : MILESTONES
  const before = [...new Set(data.milestones.filter((m) => m.streakId !== s?.id).map((m) => m.days))].sort((a, b) => a - b)
  const day = (at: number) => new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  return <div className="pad"><Back /><Title>Milestones</Title>
    <ol className="plain miles">{show.map((d) => { const done = !!st?.reached.includes(d), f = factFor(d)
      return <li key={d} className={done ? 'done' : ''}><b>{milestoneLabel(d)}</b><span>{s ? `${done ? 'Reached' : 'Coming'} ${day(milestoneAt(s, d))}` : before.includes(d) ? 'Reached before' : ''}</span>
        {done && f && <p>{f.text} <a href={f.source.url} target="_blank" rel="noreferrer">{f.source.name}</a></p>}</li> })}</ol>
    {before.length > 0 && <p>In earlier streaks you reached {before.map(milestoneLabel).join(', ')}. Those still count.</p>}
    {data.notes.length > 0 && <><h2>Notes to myself</h2>{data.notes.map((n) => <blockquote className="card" key={n.id}>{n.openedAt ? <p>{n.text}</p> : <p className="quiet">Sealed until {milestoneLabel(n.forDays)}.</p>}</blockquote>)}</>}</div>
}
