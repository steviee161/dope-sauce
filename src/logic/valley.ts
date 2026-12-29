/** The valley grows from total sober days, so a drink never takes any of it away. */
export const LANDMARKS = [
  { days: 7, name: 'a tent' }, { days: 14, name: 'a campfire' }, { days: 30, name: 'a cabin' }, { days: 60, name: 'a windmill' },
  { days: 90, name: 'a sailboat' }, { days: 180, name: 'a lighthouse' }, { days: 365, name: 'an observatory' },
] as const
/** One tree a day to 45, then one a week, so it never turns into a wall. */
export const treeCount = (total: number) => total <= 45 ? total : Math.min(90, 45 + Math.floor((total - 45) / 7))
export const nextLandmark = (total: number) => LANDMARKS.find((l) => l.days > total) ?? null

const LINES = [
  'You only have to do today.', 'Eat something before the hard hour.', 'A craving is a feeling, not an instruction.', 'Boring evenings count too.',
  "You don't owe anyone an explanation for not drinking.", 'Make tonight easy on tomorrow.', 'Put something good to drink in the fridge.', 'Leaving early is a perfectly good plan.',
  'Small and repeated beats big and once.', 'Text someone before you need to.', "Tired isn't the same as wanting a drink.", 'Notice one thing that was easier than last week.',
  'You can want a drink and not have one.', 'Take the route home that skips the store.', 'Nobody has to know how hard today was. You can tell someone anyway.', 'Change the room, change the mood.',
  'Have your answer ready for "What are you drinking?"', 'Go to bed early. It still counts as winning.', 'The first ten minutes are the job.', "Do the next small thing.", 'Spend a little of what you saved.',
]
/** Alternates the person's own reasons with short lines. Stays the same all day. */
export function dailyLine(date: string, reasons: string[]): { own: boolean; text: string } {
  const n = Math.floor(Date.parse(date + 'T00:00Z') / 86_400_000)
  if (reasons.length && n % 2 === 0) return { own: true, text: reasons[(n / 2) % reasons.length] }
  return { own: false, text: LINES[(reasons.length ? (n - 1) / 2 : n) % LINES.length] }
}
