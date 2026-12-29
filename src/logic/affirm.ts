import type { Data } from '../types'
import { currentStreak, milestoneLabel, milestoneState, moneySaved, streakSpan, totals } from './streaks'
import { DAY } from './time'

/** Only shown while a streak is running, so they are always true. */
const COUNTING = [
  "Look at you. You're actually doing this.", "You're stronger than you give yourself credit for.", 'You keep choosing yourself. It shows.', 'This is hard, and you are doing it anyway.',
  'Be proud of this. Seriously.', "You didn't get lucky. You did the work.", 'You are allowed to feel good about today.', 'You showed up again. That is who you are now.',
  'Not everyone can do what you are doing right now.', 'You are keeping a promise to yourself.', 'The person you wanted to be? Already here.', "You've got this. You've had it the whole time.",
  'You said no to the easy thing. That takes guts.', 'Someday someone will ask how you did it.', 'You are worth every bit of this effort.', "Nobody handed you this. You're earning it.",
  "You're making it look easier than it is.", 'Every hour you hold is an hour you won.', 'You deserve the life you are building.', 'Quiet wins are still wins. This is a big one.',
  "You're braver than the version of you that was scared to start.", 'You are not behind. You are right on time.', 'Your word to yourself means something.', "Damn right you're still going.",
]
const PAUSED = [
  "You're here. That's the part that matters.", 'You are not starting from nothing. You know things now.', 'You are bigger than one bad night.', 'You came back. That takes guts.',
  'Nothing about you is broken.', 'You are worth another try. And another after that.', "You've done hard things before. You can do this one.", 'You still get to choose what happens next.',
]
const ROUGH = ["Rough day, and you're still here. That's strength.", 'You got through a hard one. Be kind to yourself tonight.', 'You carried a lot today. You can put it down now.']
export const CRAVING = [
  "You don't have to fight it. Just let the next minute go by.", 'You are in charge here, not the craving.', 'You are doing the hard part right now.', 'Look, another minute gone. That was you.', 'You are stronger than this feeling.', 'You can want it and still not have it.',
]

/** Lines built from the person's own record. */
export function personal(d: Data, now: number): string[] {
  const s = currentStreak(d), out: string[] = [], t = totals(d.streaks, now), passed = d.cravings.filter((c) => c.outcome === 'passed').length
  if (passed > 0) out.push(passed === 1 ? "You've outlasted a craving. You can outlast the next one." : `You've outlasted ${passed} cravings. You can outlast the next one.`)
  if (!s || s.start > now) {
    if (t.total > 0) out.push(`${t.total} sober ${t.total === 1 ? 'day' : 'days'}. Still yours. Always will be.`)
    return out
  }
  const x = streakSpan(s, now), hours = Math.floor((now - s.start) / 3_600_000), m = milestoneState(s, now), saved = moneySaved(d.settings.weeklySpend, t.exact)
  if (hours >= 1) out.push(hours === 1 ? 'One hour without a drink. That was you.' : `${hours.toLocaleString('en-US')} hours without a drink. Every one of them was you.`)
  if (x.days === 0) out.push('You started. Most people never get this far.')
  if (x.days >= 1) out.push(`${x.days} ${x.days === 1 ? 'day' : 'days'}. You did that. Nobody else.`)
  if (d.slips.length && x.days >= 1) out.push('You got back up. That says everything about you.')
  if (d.streaks.length > 1 && x.days >= 2 && x.days === t.longest && d.streaks.every((o) => o === s || streakSpan(o, now).days < x.days)) out.push('This is your longest streak ever. You just beat yourself.')
  if (m.nextAt - now < DAY) out.push(`${milestoneLabel(m.next)} is almost yours. Look at you go.`)
  if (saved !== null && saved >= 5) out.push(`$${Math.floor(saved).toLocaleString('en-US')} still in your pocket. You kept that.`)
  for (const r of d.reasons) if (r.text && r.text.length <= 60) out.push(`“${r.text}” That's why you're here, and you're doing it.`)
  return out
}

/** Leans on the person's own record about half the time. Never repeats the last one. */
export function affirm(d: Data, now: number, today: string, last: string, random = Math.random): string {
  const s = currentStreak(d), mine = personal(d, now), low = (d.checkIns.find((c) => c.id === today)?.mood ?? 5) <= 2
  const general = low ? ROUGH : s && s.start <= now ? COUNTING : PAUSED
  const pick = (x: string[]) => { const y = x.filter((l) => l !== last); return y[Math.floor(random() * y.length)] }
  return (random() < 0.5 ? pick(mine) : undefined) ?? pick(general)
}
