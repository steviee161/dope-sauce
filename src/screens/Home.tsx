import { useEffect, useState } from 'react'
import { factFor } from '../facts'
import { fly } from '../fly'
import { currentStreak, milestoneAt, milestoneLabel, milestoneState, moneySaved, streakSpan, totals } from '../logic/streaks'
import { DAY, deviceZone, diaryDate } from '../logic/time'
import { Poster } from './Poster'
import { newId, useNow, useStore } from '../store'
import { Btn, Field, Sky, Title, when } from '../ui'
import { ROUND } from './Craving'

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`
const money = (n: number) => '$' + Math.floor(n).toLocaleString()
function hard(times: string[], d: Date) {
  const h = d.getHours(), wk = d.getDay() % 6 === 0
  const on: Record<string, boolean> = { Morning: h >= 6 && h < 11, Lunch: h >= 11 && h < 14, 'After work': !wk && h >= 16 && h < 19, Evening: h >= 18 && h < 22, 'Late night': h >= 22 || h < 4, Weekends: wk }
  return times.find((t) => on[t])
}

export function Home() {
  const { data, go, change } = useStore(), now = useNow(), zone = deviceZone()
  const streak = currentStreak(data), t = totals(data.streaks, now), hour = new Date(now).getHours()
  const today = diaryDate(now, zone), pledged = data.pledges.some((p) => p.id === today), checked = data.checkIns.some((c) => c.id === today)
  const ms = streak && milestoneState(streak, now), top = ms?.reached.at(-1)
  if (streak && top && !data.milestones.some((m) => m.streakId === streak.id && m.days === top)) return <Celebrate key={top} days={top} />

  const open = data.cravings.filter((c) => !c.outcome && now - c.startedAt < DAY).sort((a, b) => b.startedAt - a.startedAt)[0]
  const evening = hour >= 16 || hour < 4, tough = hard(data.settings.triggerTimes, new Date(now))
  const saved = moneySaved(data.settings.weeklySpend, t.exact)
  const firstUse = Math.min(...data.streaks.map((s) => s.start), ...data.pledges.map((p) => p.at), now)
  const backup = data.settings.lastExportAt === null ? now - firstUse > 14 * DAY : now - data.settings.lastExportAt > 30 * DAY
  const x = streak && streakSpan(streak, now), h = x ? Math.floor(x.rest / 3_600_000) : 0, m = x ? Math.floor(x.rest / 60_000) % 60 : 0

  const goal = data.settings.goal, reach = now - (open?.startedAt ?? 0) < ROUND
  const pledge = () => { change((d) => ({ ...d, pledges: [...d.pledges, { id: today, at: Date.now() }] })); fly('birds') }
  const act = open ? <><p>You had a craving {when(open.startedAt)}</p><Btn kind="fill" onClick={() => go(reach ? 'craving' : 'log')}>{reach ? 'Go back to it' : 'Say how it went'}</Btn></>
    : !streak ? <Btn kind="fill" onClick={() => go('start')}>Start my counter</Btn>
    : evening ? checked ? <Btn onClick={() => go('checkin')}>Change today's check in</Btn> : <Btn kind="fill" onClick={() => go('checkin')}>Do the evening check in</Btn>
    : pledged ? <p className="done">You pledged today. That's you keeping your word.</p> : <Btn kind="fill" onClick={pledge}>Make {hour < 12 ? "this morning's" : "today's"} pledge</Btn>

  return <><Poster hour={hour} total={t.total} progress={ms?.progress ?? 0.1}>
    {!streak ? <><h1 className="idle" tabIndex={-1}>Whenever you're ready</h1><p>Your counter hasn't started. Everything else works now.</p></>
      : streak.start > now ? <><h1 className="idle" tabIndex={-1}>Your counter starts {when(streak.start)}</h1><p>Until then, follow your doctor's plan.</p></>
      : <h1 className="count" tabIndex={-1}><span className="big" style={{ fontSize: x!.days > 999 ? '5rem' : undefined }}>{x!.days}<small> {x!.days === 1 ? 'day' : 'days'}</small></span><span className="sub">{plural(h, 'hour')} {plural(m, 'minute')}</span></h1>}
    <dl className="two"><div><dt>Total sober days</dt><dd>{t.total}</dd></div><div><dt>Longest streak</dt><dd>{plural(t.longest, 'day')}</dd></div></dl>
    {act}
    </Poster>
    <div className="pad under">
      {tough && <p className="note">You said {tough.toLowerCase() === 'weekends' ? 'weekends are' : `${tough.toLowerCase()} is`} often harder. The craving button is right below.</p>}
      <dl className="tiles"><div className="lime"><dt>Money saved</dt><dd>{saved === null ? <Btn kind="text" className="inline" onClick={() => go('settings')}>Add spend</Btn> : <>{money(saved)}{goal && <small>of {money(goal.cost)} for {goal.name}</small>}</>}</dd></div>
        <div className="hot"><dt>Next milestone</dt><dd>{ms ? milestoneLabel(ms.next) : milestoneLabel(1)}</dd></div></dl>
      <Btn onClick={() => go('valley')}>See your valley</Btn>
      {backup && <Btn kind="text" onClick={() => go('settings')}>Back up your data</Btn>}
    </div></>
}

function Celebrate({ days }: { days: number }) {
  const { data, change } = useStore(), [text, setText] = useState('')
  const streak = currentStreak(data)!, { reached, next } = milestoneState(streak, Date.now()), fact = factFor(days)
  const due = data.notes.filter((n) => !n.openedAt && n.forDays <= days)
  useEffect(() => fly('balloons'), [])
  const finish = () => change((d) => ({
    ...d,
    milestones: [...d.milestones, ...reached.filter((r) => !d.milestones.some((m) => m.streakId === streak.id && m.days === r)).map((r) => ({ id: `${streak.id}:${r}`, streakId: streak.id, days: r, seenAt: Date.now() }))],
    notes: [...d.notes.map((n) => due.includes(n) ? { ...n, openedAt: Date.now() } : n), ...(text.trim() ? [{ id: newId(), text: text.trim(), writtenAt: Date.now(), forDays: next, openedAt: null }] : [])],
  }))
  return <><Sky progress={1} total={totals(data.streaks, Date.now()).total} /><div className="pad home party">
    <Title>{milestoneLabel(days)}</Title>
    <p className="lead">You got here on {new Date(milestoneAt(streak, days)).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}. That was all you. Be proud of it.</p>
    {due.map((n) => <blockquote className="card" key={n.id}><h2>From you, {new Date(n.writtenAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}</h2><p>{n.text}</p></blockquote>)}
    {fact && <p className="fact">{fact.text} <a href={fact.source.url} target="_blank" rel="noreferrer">{fact.source.name}</a></p>}
    <Field area label="A note to your future self" hint={`You'll see it at ${milestoneLabel(next)}. Optional.`} value={text} onChange={(e) => setText(e.target.value)} />
    <Btn kind="fill" onClick={finish}>{text.trim() ? 'Save note and continue' : 'Continue'}</Btn>
  </div></>
}
