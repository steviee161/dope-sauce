import { useEffect, useRef, useState } from 'react'
import { checkPin } from './lock'
import { useNow, useStore } from './store'
import { Btn, Dock, Field, Problem, Sky, Title } from './ui'
import { Craving, LateLog } from './screens/Craving'
import { Home } from './screens/Home'
import { CheckIn, Help, Insights, Menu, Milestones } from './screens/More'
import { Onboarding } from './screens/Onboarding'
import { Reasons } from './screens/Personal'
import { Eraser, Privacy, Settings } from './screens/Settings'
import { Slip } from './screens/Slip'
import { StartScreen } from './screens/Start'
import { Valley } from './screens/Valley'
import { Back } from './ui'

export function App() {
  const { data, view, go, saving } = useStore(), s = data.settings
  const [locked, setLocked] = useState(!!s.lock), away = useRef<number | null>(null)
  const [quick, setQuick] = useState<'none' | 'craving' | 'help'>('none') // opened from onboarding or the lock screen
  useEffect(() => {
    const f = () => {
      if (document.hidden) away.current = Date.now()
      else if (s.lock && away.current && Date.now() - away.current > 60_000) setLocked(true)
    }
    document.addEventListener('visibilitychange', f)
    return () => document.removeEventListener('visibilitychange', f)
  }, [s.lock])
  useEffect(() => {
    const root = document.documentElement, mq = matchMedia('(prefers-color-scheme: dark)')
    const f = () => {
      const dark = s.theme === 'dark' || (s.theme === 'auto' && mq.matches)
      root.className = dark ? 'dark' : 'light'
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#1C1124' : '#FFF3EC')
    }
    f(); mq.addEventListener('change', f)
    return () => mq.removeEventListener('change', f)
  }, [s.theme])

  const shut = !!s.lock && locked, setup = s.onboarding !== 'done'
  const leave = (o: 'done' | 'drank') => { setQuick('none'); go(o === 'drank' ? 'slip' : 'home') }
  // One instance across lock changes, so the timer never restarts.
  if (quick === 'craving' || (view === 'craving' && !setup)) return <Craving locked={shut} onExit={leave} />

  const warn = saving === 'off' && <p className="warn" role="alert">This browser isn't saving your entries. Export a backup before you close it, or use the app from your Home Screen.</p>
  if (quick === 'help') return <main>{warn}<div className="pad"><Btn kind="text" className="back" onClick={() => setQuick('none')}>‹ Back</Btn><Title>Help</Title><Help /></div></main>
  const bar = <div className="bar"><Btn kind="text" onClick={() => setQuick('help')}>Help</Btn><Btn kind="text" onClick={() => setQuick('craving')}>I'm having a craving</Btn></div>
  if (shut) return <LockScreen onOpen={() => { setLocked(false); away.current = null }} onHelp={() => setQuick('help')} onCraving={() => setQuick('craving')} />
  if (setup && view === 'slip') return <main>{warn}<Slip /></main>
  if (setup) return <main>{warn}{bar}<Onboarding /></main>
  return <><main key={view}>{warn}{
    view === 'menu' ? <Menu /> : view === 'insights' ? <Insights /> : view === 'milestones' ? <Milestones /> : view === 'reasons' ? <Reasons /> : view === 'valley' ? <Valley />
      : view === 'help' ? <div className="pad"><Back /><Title>Help</Title><Help /></div> : view === 'settings' ? <Settings /> : view === 'privacy' ? <Privacy />
      : view === 'checkin' ? <CheckIn /> : view === 'log' ? <LateLog onExit={leave} /> : view === 'slip' ? <Slip /> : view === 'start' ? <StartScreen /> : <Home />
  }</main><Dock /></>
}

const tries = () => { try { return JSON.parse(localStorage.getItem('tries') ?? '') as { n: number; at: number } } catch { return { n: 0, at: 0 } } }
function LockScreen({ onOpen, onHelp, onCraving }: { onOpen: () => void; onHelp: () => void; onCraving: () => void }) {
  const { data } = useStore(), [pin, setPin] = useState(''), [problem, setProblem] = useState(''), [forgot, setForgot] = useState(false), [t, setT] = useState(tries), now = useNow()
  const wait = t.n >= 5 ? Math.ceil((t.at + 30_000 - now) / 1000) : 0
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (wait > 0) return
    if (await checkPin(pin, data.settings.lock!)) { try { localStorage.removeItem('tries') } catch { /* storage is off */ } return onOpen() }
    const x = { n: t.n + 1, at: Date.now() }
    try { localStorage.setItem('tries', JSON.stringify(x)) } catch { /* storage is off */ }
    setT(x); setPin(''); setProblem("That PIN isn't right.")
  }
  return <><main><Sky progress={0.2} /><div className="pad home"><Title>Enter your PIN</Title>
    <form onSubmit={submit}><Field label="PIN" type="password" inputMode="numeric" maxLength={8} autoComplete="off" value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, '')); setProblem('') }} />
      <Problem>{wait > 0 ? `Too many tries. Wait ${wait} seconds.` : problem}</Problem><Btn kind="out" type="submit" disabled={wait > 0 || pin.length < 4}>Unlock</Btn></form>
    <Btn kind="text" onClick={onHelp}>Help</Btn>
    {forgot ? <><p>A PIN can't be recovered. You can erase the app and import a backup.</p><Eraser open setOpen={() => setForgot(false)} /></> : <Btn kind="text" onClick={() => setForgot(true)}>I forgot my PIN</Btn>}
  </div></main><div className="dock one"><button className="crave" onClick={onCraving}>I'm having a craving</button></div></>
}
