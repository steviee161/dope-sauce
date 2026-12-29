/** Instants are epoch milliseconds. Dates are local 'YYYY-MM-DD'. Zones are IANA names. */
export type Status = 'not_started' | 'stopped' | 'medical'
export type RiskAnswer = 'yes' | 'unsure' | 'no'
export type ActionId = 'walk' | 'eat' | 'shower' | 'leave' | 'contact' | 'breathe'
export type Outcome = 'passed' | 'still_strong' | 'drank'

export interface Lock { salt: string; hash: string }
export interface Settings {
  id: 'app'
  status: Status
  risk: RiskAnswer | null
  riskAt: number | null
  weeklySpend: number | null
  triggerTimes: string[]
  theme: 'auto' | 'light' | 'dark'
  /** Next onboarding step to show, or 'done'. */
  onboarding: number | 'done'
  lastExportAt: number | null
  lock: Lock | null
  goal: { name: string; cost: number } | null
  /** "If `when`, I'll `then`." Kept here so older installs need no database upgrade. */
  plans: Plan[]
}
export interface Plan { id: string; when: string; then: string }
export interface Streak { id: string; start: number; zone: string; end: number | null }
export interface Slip { id: string; streakId: string | null; startedAt: number; stoppedAt: number | null; zone: string; what: string; trigger: string; plan: string }
export interface Craving {
  id: string; startedAt: number; endedAt: number | null; zone: string
  strength: number | null; trigger: string; actions: ActionId[]; helped: ActionId[]
  outcome: Outcome | null; note: string
}
export interface CheckIn { id: string; at: number; mood: number; craving: number; trigger: string; note: string }
export interface Pledge { id: string; at: number }
export interface Reason { id: string; text: string; photo: string | null; order: number }
export interface Contact { id: 'contact'; name: string; phone: string; message: string }
export interface MilestoneSeen { id: string; streakId: string; days: number; seenAt: number }
export interface FutureNote { id: string; text: string; writtenAt: number; forDays: number; openedAt: number | null }

export interface Data {
  settings: Settings
  streaks: Streak[]; slips: Slip[]; cravings: Craving[]; checkIns: CheckIn[]; pledges: Pledge[]
  reasons: Reason[]; contact: Contact | null; milestones: MilestoneSeen[]; notes: FutureNote[]
}
export const defaultSettings: Settings = {
  id: 'app', status: 'not_started', risk: null, riskAt: null, weeklySpend: null, triggerTimes: [],
  theme: 'auto', onboarding: 0, lastExportAt: null, lock: null, goal: null, plans: [],
}
export const emptyData = (): Data => ({
  settings: { ...defaultSettings }, streaks: [], slips: [], cravings: [], checkIns: [], pledges: [],
  reasons: [], contact: null, milestones: [], notes: [],
})
