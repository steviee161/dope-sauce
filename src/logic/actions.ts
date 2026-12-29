import type { ActionId, Slip, Streak } from '../types'

export const TRIGGERS = ['Stress', 'After work', 'Social', 'Lonely', 'Bored', 'Tired', 'Argument', 'Celebration', 'Hungry', 'Payday']
export const TIMES = ['Morning', 'Lunch', 'After work', 'Evening', 'Late night', 'Weekends']
export const ACTIONS: { id: ActionId; label: string; past: string }[] = [
  { id: 'walk', label: 'Walk', past: 'Walking' }, { id: 'eat', label: 'Eat', past: 'Eating something' },
  { id: 'shower', label: 'Shower', past: 'A shower' }, { id: 'leave', label: 'Leave', past: 'Leaving the situation' },
  { id: 'contact', label: 'Contact', past: 'Reaching out' }, { id: 'breathe', label: 'Breathing', past: 'Breathing' },
]
export const QUICK: ActionId[] = ['walk', 'eat', 'shower', 'leave']

/** Ends the streak when drinking began. Everything else in the history stays. A planned start that never came is dropped. */
export function applySlip(streaks: Streak[], slip: Slip): Streak[] {
  return streaks
    .filter((s) => s.id !== slip.streakId || s.start < slip.startedAt)
    .map((s) => s.id === slip.streakId ? { ...s, end: slip.startedAt } : s)
}
/** Earliest time a new streak may start: never overlapping an earlier streak or a drink. */
export const earliestStart = (streaks: Streak[], slips: Slip[], exceptId?: string) =>
  Math.max(0, ...streaks.filter((s) => s.id !== exceptId && s.end !== null).map((s) => s.end!), ...slips.map((s) => s.stoppedAt ?? s.startedAt))
