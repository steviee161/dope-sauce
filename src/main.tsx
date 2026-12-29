import '@fontsource-variable/figtree/wght.css'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { Provider } from './store'
import './style.css'

// Ask the browser not to clear storage when space runs low.
navigator.storage?.persist?.().catch(() => {})
createRoot(document.getElementById('root')!).render(<Provider><App /></Provider>)

// An installed app can stay open for days, so look for an update whenever it comes back. It shows on the next launch.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) navigator.serviceWorker?.getRegistration().then((r) => r?.update()).catch(() => {})
})
