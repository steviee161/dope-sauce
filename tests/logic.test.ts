import { describe, expect, it } from 'vitest'
import { emptyData, type ActionId, type Craving, type Slip, type Streak } from '../src/types'
import { addDays, dateKey, DAY, diaryDate, fromInput, toInput } from '../src/logic/time'
import { milestoneAt, milestoneState, moneySaved, span, totals } from '../src/logic/streaks'
import { applySlip, earliestStart } from '../src/logic/actions'
import { dayState, rankActions, riskyTimes, topTriggers, trend, whatWorks } from '../src/logic/insights'
import { affirm, COUNTING, personal } from '../src/logic/affirm'
import { nextLandmark, treeCount } from '../src/logic/valley'
import { exportJson, parseBackup } from '../src/logic/backup'

const NY = 'America/New_York', H = 3_600_000
const t = (s: string) => Date.parse(s)
const streak = (start: number, end: number | null = null, zone = NY, id = 's' + start): Streak => ({ id, start, end, zone })
const slip = (o: Partial<Slip> = {}): Slip => ({ id: 'x', streakId: null, startedAt: 0, stoppedAt: null, zone: NY, what: '', trigger: '', plan: '', ...o })

describe('streaks', () => {
  it('turns over exactly at the clock time of the start', () => {
    const s = t('2026-01-05T20:00:00-05:00')
    expect(span(s, s + DAY - 1, NY).days).toBe(0)
    expect(span(s, s + DAY, NY)).toEqual({ days: 1, rest: 0 })
    expect(span(s, s + 2 * DAY + 7 * H, NY)).toEqual({ days: 2, rest: 7 * H })
  })
  it('is zero before a planned start', () => expect(span(1000, 500, NY)).toEqual({ days: 0, rest: 0 }))
  it('total and streak agree on a first streak at every hour of a year', () => {
    const s = t('2026-02-10T01:30:00-05:00')
    for (let h = 0; h < 366 * 24; h++) {
      const now = s + h * H, x = totals([streak(s)], now)
      if (x.total !== span(s, now, NY).days || x.longest !== x.total) throw new Error(`differs at hour ${h}`)
    }
  })
  it('adds part days across streaks', () => {
    const a = t('2026-01-01T12:00:00Z'), b = t('2026-01-10T12:00:00Z')
    const x = totals([streak(a, a + 1.5 * DAY), streak(b)], b + 2.5 * DAY)
    expect(x).toMatchObject({ total: 4, longest: 2 })
    expect(moneySaved(70, x.exact)).toBeCloseTo(40)
    expect(moneySaved(null, 4)).toBeNull()
  })
})

describe('daylight saving', () => {
  it('counts a 23 hour day as one day', () => {
    const s = t('2026-03-07T20:00:00-05:00'), e = t('2026-03-08T20:00:00-04:00')
    expect((e - s) / H).toBe(23)
    expect(span(s, e, NY)).toEqual({ days: 1, rest: 0 })
    expect(span(s, e - 1, NY).days).toBe(0)
  })
  it('counts a 25 hour day as one day', () => {
    const s = t('2026-10-31T20:00:00-04:00'), e = t('2026-11-01T20:00:00-05:00')
    expect((e - s) / H).toBe(25)
    expect(span(s, e - 1, NY).days).toBe(0)
    expect(span(s, e, NY)).toEqual({ days: 1, rest: 0 })
  })
  it('moves a skipped time forward', () =>
    expect(addDays(t('2026-03-07T02:30:00-05:00'), 1, NY)).toBe(t('2026-03-08T03:30:00-04:00')))
  it('uses the first pass of a repeated time', () =>
    expect(addDays(t('2026-10-31T01:30:00-04:00'), 1, NY)).toBe(t('2026-11-01T01:30:00-04:00')))
  it('handles a start in the second pass of a repeated hour', () => {
    const s = t('2026-11-01T01:30:00-05:00')
    expect(span(s, s, NY)).toEqual({ days: 0, rest: 0 })
    expect(span(s, s + DAY, NY).days).toBe(1)
  })
  it('handles southern and half hour shifts', () => {
    const LH = 'Australia/Lord_Howe', s = fromInput('2026-10-03T12:00', LH)!, e = fromInput('2026-10-04T12:00', LH)!
    expect((e - s) / H).toBe(23.5)
    expect(span(s, e, LH).days).toBe(1)
  })
})

describe('time zones', () => {
  it('does not change when the phone travels', () => {
    const s = streak(t('2026-06-01T20:00:00-04:00'))
    const now = t('2026-06-05T12:00:00+09:00')
    expect(totals([s], now).total).toBe(3)
  })
  it('round trips inputs, including Kathmandu', () => {
    for (const z of [NY, 'Asia/Kathmandu', 'UTC', 'Pacific/Auckland']) expect(toInput(fromInput('2026-07-04T18:45', z)!, z)).toBe('2026-07-04T18:45')
    expect(fromInput('', NY)).toBeNull()
  })
  it('puts dates in the local day and late nights in the day before', () => {
    expect(dateKey(t('2026-01-02T03:00:00Z'), NY)).toBe('2026-01-01')
    expect(diaryDate(t('2026-01-02T01:00:00-05:00'), NY)).toBe('2026-01-01')
    expect(diaryDate(t('2026-01-02T04:00:00-05:00'), NY)).toBe('2026-01-02')
  })
})

describe('slips', () => {
  const s = streak(t('2026-01-01T12:00:00Z'))
  it('keeps every sober day and starts the next streak at zero', () => {
    const drank = s.start + 10 * DAY, stopped = drank + 2 * DAY
    const after = applySlip([s], slip({ streakId: s.id, startedAt: drank, stoppedAt: stopped }))
    expect(totals(after, stopped)).toMatchObject({ total: 10, longest: 10 })
    const both = [...after, streak(stopped)]
    expect(span(stopped, stopped, NY).days).toBe(0)
    expect(totals(both, stopped + 3 * DAY)).toMatchObject({ total: 13, longest: 10 })
    expect(earliestStart(after, [slip({ startedAt: drank, stoppedAt: stopped })])).toBe(stopped)
  })
  it('drops a planned streak that never began', () => expect(applySlip([s], slip({ streakId: s.id, startedAt: s.start - DAY }))).toEqual([]))
  it('marks days on the calendar', () => {
    const drank = t('2026-01-05T18:00:00Z')
    const x = slip({ streakId: s.id, startedAt: drank, stoppedAt: drank + DAY })
    const d = { ...emptyData(), slips: [x], streaks: applySlip([s], x) }, now = t('2026-01-20T12:00:00Z')
    expect(['2025-12-31', '2026-01-04', '2026-01-05', '2026-01-06', '2026-01-07', '2026-01-30'].map((k) => dayState(d, k, now, NY)))
      .toEqual(['none', 'sober', 'drank', 'drank', 'none', 'none'])
  })
})

describe('milestones', () => {
  const s = streak(t('2024-02-29T12:00:00Z'), null, 'UTC')
  it('follows the list', () => {
    expect(milestoneState(s, s.start)).toMatchObject({ reached: [], next: 1, progress: 0 })
    expect(milestoneState(s, s.start + 12 * DAY)).toMatchObject({ reached: [1, 3, 7], next: 14 })
  })
  it('then falls on yearly anniversaries', () => {
    expect(milestoneState(s, s.start + 400 * DAY).next).toBe(730)
    expect(milestoneAt(s, 730)).toBe(t('2026-03-01T12:00:00Z'))
    expect(milestoneAt(s, 1460)).toBe(t('2028-02-29T12:00:00Z'))
  })
})

const crave = (i: number, startedAt: number, o: Partial<Craving> = {}): Craving => ({ id: 'c' + i, startedAt, endedAt: startedAt + 1, zone: 'UTC', strength: 5, trigger: 'Stress', actions: [], helped: [], outcome: 'passed', note: '', ...o })
describe('insights', () => {
  const t0 = t('2026-05-01T17:30:00Z')
  it('says nothing without enough data', () => {
    const d = { ...emptyData(), cravings: Array.from({ length: 5 }, (_, i) => crave(i, t0 + i * DAY)) }
    for (const f of [topTriggers, riskyTimes, whatWorks, trend]) expect(f(d).ready).toBe(false)
    expect(topTriggers(d)).toMatchObject({ need: '3 more entries with a trigger' })
  })
  it('needs time as well as entries', () => {
    const d = { ...emptyData(), cravings: Array.from({ length: 12 }, (_, i) => crave(i, t0 + i * H)) }
    expect(riskyTimes(d).ready).toBe(false); expect(trend(d).ready).toBe(false)
  })
  it('uses real numbers', () => {
    const acts = (i: number): ActionId[] => [i % 2 ? 'walk' : 'eat']
    const d = { ...emptyData(), cravings: Array.from({ length: 16 }, (_, i) => crave(i, t0 + i * DAY + (i < 4 ? 8 * H : 0), { strength: i < 8 ? 8 : 4, actions: acts(i), outcome: i % 2 ? 'passed' : 'still_strong', trigger: i < 10 ? 'Stress' : 'Bored' })) }
    expect(riskyTimes(d)).toEqual({ ready: true, text: '12 of your 16 cravings started between 5 pm and 8 pm.' })
    expect(topTriggers(d)).toMatchObject({ text: 'Stress comes up most, in 10 of 16 entries.' })
    expect(whatWorks(d)).toMatchObject({ text: 'Walking came before 8 of 8 cravings passing. Eating something: 0 of 8.' })
    expect(trend(d)).toMatchObject({ text: 'Your first 8 cravings averaged 8.0 out of 10. Your latest 8 averaged 4.0.' })
    expect(rankActions(d, ['eat', 'shower', 'walk'])[0].id).toBe('walk')
  })
})

describe('valley', () => {
  it('never shrinks as days add up', () => {
    for (let n = 1; n < 2000; n++) expect(treeCount(n)).toBeGreaterThanOrEqual(treeCount(n - 1))
    expect([0, 1, 45, 52].map(treeCount)).toEqual([0, 1, 45, 46])
    expect(nextLandmark(7)?.days).toBe(14); expect(nextLandmark(365)).toBeNull()
  })
})

describe('affirmations', () => {
  const a = t('2026-01-01T12:00:00Z'), run = (d: ReturnType<typeof emptyData>, now: number) => { let last = ''; return Array.from({ length: 400 }, () => { const x = affirm(d, now, '2026-01-03', last); expect(x).toBeTruthy(); expect(x).not.toBe(last); return (last = x) }) }
  it('uses real numbers', () => {
    const d = { ...emptyData(), streaks: [streak(a)], cravings: [crave(1, a), crave(2, a)] }; d.settings = { ...d.settings, weeklySpend: 70 }
    const p = personal(d, a + 2 * DAY + H)
    expect(p).toContain('49 hours without a drink. Every damn one was you.'); expect(p).toContain('2 cravings came for you. You kicked all their asses.'); expect(p).toContain("$20 the bar didn't get. Suckers."); expect(p).toContain('3 days is right there. Go get that bastard.')
    expect(p.join()).not.toContain('Longest')
  })
  it('never claims a streak that is not running', () => {
    const lines = [...run({ ...emptyData(), streaks: [streak(a, a + 5 * DAY)] }, a + 9 * DAY), ...run({ ...emptyData(), streaks: [streak(a + 9 * DAY)] }, a)]
    for (const l of lines) { expect(COUNTING).not.toContain(l); expect(l).not.toMatch(/without a drink|You did that/) }
    expect(lines).toContain('5 sober days. Still yours. Nobody can take that shit back.')
  })
  it('is gentle after a rough check in', () => {
    const d = { ...emptyData(), streaks: [streak(a)], checkIns: [{ id: '2026-01-03', at: a, mood: 1, craving: 5, trigger: '', note: '' }] }
    expect(run(d, a + 2 * DAY).some((l) => COUNTING.includes(l))).toBe(false)
  })
})

describe('export and import', () => {
  const full = () => {
    const d = emptyData(), a = t('2026-01-01T12:00:00Z')
    d.settings = { ...d.settings, onboarding: 'done', status: 'stopped', weeklySpend: 90, lock: { salt: 'a', hash: 'b' } }
    d.settings.goal = { name: 'Trip', cost: 500 }; d.settings.plans = [{ id: 'p', when: 'offered', then: 'say no' }]
    d.streaks = [streak(a, a + DAY), streak(a + 2 * DAY)]
    d.slips = [slip({ startedAt: a + DAY, stoppedAt: a + 2 * DAY, what: 'Party ünïcode 🌅' })]
    d.cravings = [crave(1, a)]; d.checkIns = [{ id: '2026-01-01', at: a, mood: 3, craving: 0, trigger: '', note: '' }]
    d.pledges = [{ id: '2026-01-01', at: a }]
    d.reasons = [{ id: 'r', text: 'Me', photo: 'data:image/jpeg;base64,/9j/4A==', order: 0 }]
    d.contact = { id: 'contact', name: 'Sam', phone: '+15550100', message: 'Hi' }
    d.milestones = [{ id: 'm', streakId: 's', days: 1, seenAt: a }]
    d.notes = [{ id: 'n', text: 'Hey', writtenAt: a, forDays: 7, openedAt: null }]
    return d
  }
  const edit = (f: (x: any) => void) => { const x = JSON.parse(exportJson(full(), 1)); f(x); return JSON.stringify(x) }
  it('round trips everything except the PIN', () => {
    const d = full(), back = parseBackup(exportJson(d, 1))
    expect(back).toEqual({ ...d, settings: { ...d.settings, lock: null } })
    expect(exportJson(d, 1)).not.toContain('"salt"')
  })
  it('accepts a backup from before goals and plans', () => {
    const back = parseBackup(edit((x) => { delete x.data.settings.goal; delete x.data.settings.plans }))
    expect(back.settings).toMatchObject({ goal: null, plans: [], weeklySpend: 90 })
  })
  it.each([
    ['a broken plan', edit((x) => { x.data.settings.plans = [{ id: 1 }] })],
    ['not JSON', 'nope'], ['another file', '{"a":1}'], ['another version', edit((x) => { x.version = 9 })],
    ['a missing table', edit((x) => { delete x.data.slips })], ['a bad date', edit((x) => { x.data.streaks[0].start = 'x' })],
    ['a bad zone', edit((x) => { x.data.streaks[0].zone = 'Mars/One' })], ['a remote photo', edit((x) => { x.data.reasons[0].photo = 'https://evil.example/x.png' })],
    ['two open streaks', edit((x) => { x.data.streaks[0].end = null })], ['repeated entries', edit((x) => { x.data.pledges.push(x.data.pledges[0]) })],
  ])('rejects %s', (_, text) => expect(() => parseBackup(text)).toThrow(/Nothing was changed/))
})
