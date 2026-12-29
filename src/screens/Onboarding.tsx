import { useState } from 'react'
import { useStore } from '../store'
import { Btn, Title } from '../ui'
import { ContactEditor, PinEditor, PinTruth, ReasonsEditor, SpendEditor } from './Personal'
import { StartFlow } from './Start'

const standalone = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

export function Onboarding() {
  const { data, set } = useStore(), step = data.settings.onboarding as number
  const [browser, setBrowser] = useState(() => standalone() || step > 0)
  const next = () => set({ onboarding: step >= 5 ? 'done' : step + 1 })
  if (!browser) return <div className="pad">
    <Title>Welcome to Dope Sauce</Title>
    <p>A private place to stop drinking, one day at a time. Everything stays on this phone.</p>
    <div className="card"><h2>Add it to your Home Screen first</h2>
      <ol><li>Open this page in Safari.</li><li>Tap Share.</li><li>Tap Add to Home Screen.</li><li>Open Dope Sauce from its lime green icon.</li></ol>
      <p>Safari and the Home Screen app keep separate data, so what you enter here won't move over.</p></div>
    <Btn onClick={() => setBrowser(true)}>Continue in this browser</Btn>
  </div>
  if (step === 0) return <StartFlow key="0" step="1 of 6" onDone={next} />
  const label = <p className="step">{step + 1} of 6</p>, skip = <Btn kind="text" onClick={next}>Skip for now</Btn>
  if (step === 1) return <div className="pad" key="1">{label}<Title>Why are you doing this?</Title><p>These show up during a craving. A few words is plenty.</p><ReasonsEditor onNext={next} /></div>
  if (step === 2) return <div className="pad" key="2">{label}<Title>What does drinking cost you?</Title><SpendEditor />
    {data.settings.weeklySpend !== null || data.settings.triggerTimes.length ? <Btn kind="fill" onClick={next}>Continue</Btn> : skip}</div>
  if (step === 3) return <div className="pad" key="3">{label}<Title>Who can you reach out to?</Title><p>One person who would pick up. Nothing is sent to them now.</p><ContactEditor onSaved={next} button="Save and continue" />{skip}</div>
  if (step === 4) return <div className="pad" key="4">{label}<Title>Set a PIN</Title><PinTruth /><PinEditor onSaved={next} button="Set PIN and continue" />{skip}</div>
  return <div className="pad" key="5">{label}<Title>You're set</Title>
    <p>The button at the bottom is for cravings. It works offline, and it opens without your PIN.</p>
    <p>This app is not medical care. Help is always in the menu.</p>
    <Btn kind="fill" onClick={next}>Open the app</Btn></div>
}
