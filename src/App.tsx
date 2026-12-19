import { useState } from 'react'
import HomeSelector, { type AppView } from './components/HomeSelector'
import SecureMode from './components/SecureMode'
import WaveLab, { ChangelogPage, TermsPage } from './components/WaveLab'

function App() {
  const [view, setView] = useState<AppView>('home')
  const path = window.location.pathname.replace(/\/$/, '')

  if (path === '/terms') return <TermsPage/>
  if (path === '/changelog') return <ChangelogPage/>
  if (view === 'wave-lab') return <WaveLab onBack={() => setView('home')}/>
  if (view === 'secure') return <SecureMode onBack={() => setView('home')}/>
  return <HomeSelector onSelect={setView}/>
}

export default App
