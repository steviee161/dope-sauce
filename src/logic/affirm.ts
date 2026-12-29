import type { Data } from '../types'
import { currentStreak, milestoneLabel, milestoneState, moneySaved, streakSpan, totals } from './streaks'
import { DAY } from './time'

/** Only shown while a streak is running, so they are always true. */
export const COUNTING = [
  "Holy shit, look at you go.",
  "You're a goddamn machine.",
  "Booze can kiss your ass.",
  "Not drinking? In this economy? Badass.",
  "You're sober as hell and it looks good on you.",
  "Some people climb Everest. You skipped happy hour. Harder.",
  "Zero drunk texts sent. You're fucking welcome, everyone.",
  "Your liver would like to buy you dinner.",
  "You told alcohol to fuck off and it's still crying.",
  "Damn right you're still going.",
  "You're the main character and the bar is closed.",
  "This shit is hard. You're harder.",
  "Tomorrow-morning you is going to be so goddamn smug.",
  "You remember last night. All of it. Fancy.",
  "Nobody's peeling you off a floor today. Growth.",
  "You stubborn, beautiful bastard. Keep it up.",
  "Wine is just grape juice with an attitude problem.",
  "Alcohol had a good run. You had a better idea.",
  "You're doing the hard thing without even being an asshole about it.",
  "Be proud of this. I'm not fucking around.",
  "Whoever said you couldn't do this can eat shit.",
  "You could teach a class in not giving in.",
  "Hangovers hate this one weird trick: you.",
  "You didn't get lucky. You did the damn work.",
  "Beer called. You let that fucker ring.",
  "Quiet night, clear head, zero bullshit. Nice.",
  "You're so much tougher than a fermented potato.",
  "Somebody get this legend a sparkling water.",
]
export const PAUSED = [
  "So shit happened. You're still here. Good.",
  "One bad night doesn't get to run the damn show.",
  "You came back. That takes some serious guts.",
  "You're not back at zero. You know way too much now.",
  "Nothing about you is broken. Some nights just suck.",
  "You're worth another shot. The non-tequila kind.",
  "Fuck perfect. Just keep showing up.",
  "You've done harder shit than this.",
  "You still get to decide what happens next. Hell yes.",
]
const ROUGH = [
  "Today was a bastard. You're still standing.",
  "That day can go straight to hell. You did fine.",
  "Shit day. You got through it anyway. Go easy on yourself.",
  "You carried a lot today. Put that crap down for the night.",
]
export const CRAVING = [
  "Let it bitch and moan. It'll wear itself out.",
  "You're in charge here. Not this little shit.",
  "This is the hard part, and you're fucking doing it.",
  "Look at that, another minute gone. Suck it, craving.",
  "It's a feeling. It doesn't get a damn vote.",
  "You can want it and still tell it to piss off.",
  "Breathe. You've got this bastard outnumbered.",
]

/** Lines built from the person's own record. */
export function personal(d: Data, now: number): string[] {
  const s = currentStreak(d), out: string[] = [], t = totals(d.streaks, now), passed = d.cravings.filter((c) => c.outcome === 'passed').length
  if (passed > 0) out.push(passed === 1 ? "One craving came for you. You kicked its ass." : `${passed} cravings came for you. You kicked all their asses.`)
  if (!s || s.start > now) {
    if (t.total > 0) out.push(`${t.total} sober ${t.total === 1 ? 'day' : 'days'}. Still yours. Nobody can take that shit back.`)
    return out
  }
  const x = streakSpan(s, now), hours = Math.floor((now - s.start) / 3_600_000), m = milestoneState(s, now), saved = moneySaved(d.settings.weeklySpend, t.exact)
  if (hours >= 1) out.push(hours === 1 ? 'One hour without a drink. Hell of a start.' : `${hours.toLocaleString('en-US')} hours without a drink. Every damn one was you.`)
  if (x.days === 0) out.push("You fucking started. That's the scary part done.")
  if (x.days >= 1) out.push(`${x.days} ${x.days === 1 ? 'day' : 'days'}. You did that shit.`)
  if (d.slips.length && x.days >= 1) out.push('You got knocked on your ass and got back up. Legend.')
  if (d.streaks.length > 1 && x.days >= 2 && x.days === t.longest && d.streaks.every((o) => o === s || streakSpan(o, now).days < x.days)) out.push('Longest streak ever. Past you is pissed.')
  if (m.nextAt - now < DAY) out.push(`${milestoneLabel(m.next)} is right there. Go get that bastard.`)
  if (saved !== null && saved >= 5) out.push(`$${Math.floor(saved).toLocaleString('en-US')} the bar didn't get. Suckers.`)
  for (const r of d.reasons) if (r.text && r.text.length <= 60) out.push(`“${r.text}” That's why. And you're fucking doing it.`)
  return out
}

/** Leans on the person's own record about half the time. Never repeats the last one. */
export function affirm(d: Data, now: number, today: string, last: string, random = Math.random): string {
  const s = currentStreak(d), mine = personal(d, now), low = (d.checkIns.find((c) => c.id === today)?.mood ?? 5) <= 2
  const general = low ? ROUGH : s && s.start <= now ? COUNTING : PAUSED
  const pick = (x: string[]) => { const y = x.filter((l) => l !== last); return y[Math.floor(random() * y.length)] }
  return (random() < 0.5 ? pick(mine) : undefined) ?? pick(general)
}
