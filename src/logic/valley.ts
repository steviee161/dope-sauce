/** The valley grows from total sober days, so a drink never takes any of it away. */
export const LANDMARKS = [
  { days: 7, name: 'a tent' }, { days: 14, name: 'a campfire' }, { days: 30, name: 'a cabin' }, { days: 60, name: 'a windmill' },
  { days: 90, name: 'a sailboat' }, { days: 180, name: 'a lighthouse' }, { days: 365, name: 'an observatory' },
] as const
/** One tree a day to 45, then one a week, so it never turns into a wall. */
export const treeCount = (total: number) => total <= 45 ? total : Math.min(90, 45 + Math.floor((total - 45) / 7))
export const nextLandmark = (total: number) => LANDMARKS.find((l) => l.days > total) ?? null
