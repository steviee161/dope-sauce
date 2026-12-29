/** Shown with milestones. Each is worded as an experience some people have, never a promise. */
const NHS = { name: 'NHS, Tips on cutting down', url: 'https://www.nhs.uk/live-well/alcohol-advice/tips-on-cutting-down-alcohol/' }
const facts: Record<number, { text: string; source: { name: string; url: string } }> = {
  1: { text: 'Alcohol can keep you from sleeping deeply. Many people notice they feel more rested as they drink less, though the first nights can be rough.', source: NHS },
  3: { text: 'Many people notice withdrawal symptoms easing within about five days. Some last longer. If yours are getting worse, call a doctor today.', source: { name: 'Harvard Health, Alcohol withdrawal', url: 'https://www.health.harvard.edu/a-to-z/alcohol-withdrawal-a-to-z' } },
  7: { text: 'Many people notice that mornings feel better.', source: NHS },
  14: { text: 'Many people notice they are less tired during the day.', source: NHS },
  30: { text: 'Many people notice their mood lifting three to six weeks after quitting. If yours stays low, a doctor can help.', source: { name: 'WebMD, What to expect when you quit drinking', url: 'https://www.webmd.com/mental-health/addiction/what-to-expect-when-you-quit-drinking' } },
  60: { text: 'Many people notice they have more energy, and some notice their skin looks better.', source: NHS },
  90: { text: 'Many people notice better sleep over the longer term.', source: NHS },
  180: { text: 'Many people notice their blood pressure is lower over the longer term. A doctor can check yours.', source: NHS },
  365: { text: 'Many people notice better mood and memory over the longer term.', source: NHS },
}
export const factFor = (days: number) => facts[days]
