import { useEffect } from 'react'
import { MotionConfig } from 'framer-motion'
import { Registry } from './screens/Registry'
import { Brain } from './screens/Brain'
import { Mode } from './screens/Mode'
import { Icon } from './components/icons'
import { useUI } from './store'
import { useScheduler } from './useScheduler'
import { AlarmOverlay } from './components/AlarmOverlay'
import { TaskEditor } from './components/TaskEditor'
import { BrandMark } from './components/BrandMark'
import { Onboarding } from './components/Onboarding'

const navigation = [
  { id: 'registry', label: 'Задачи', icon: 'plan' },
  { id: 'brain', label: 'Статистика', icon: 'chart' },
  { id: 'mode', label: 'Настройки', icon: 'settings' }
] as const

export default function App() {
  const { screen, setScreen, theme, setAdding, adding, editingId, setOnboarding, onboarding, openPlan, planVersion } = useUI()
  useScheduler()
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--bg').trim())
  }, [theme])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || document.querySelector('dialog[open]') ||
          (e.target instanceof HTMLElement && e.target.matches('input,select,textarea'))) return
      if (e.code === 'KeyN') {
        e.preventDefault()
        setAdding(true)
      } else if (e.key === '?') setOnboarding(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setAdding, setOnboarding])

  return (
    <MotionConfig reducedMotion="user">
      <header className="masthead">
        <div className="wrap topbar">
          <button className="brand" onClick={() => openPlan(null)} aria-label="Lictor, сегодня">
            <BrandMark />Lictor
          </button>
          <nav aria-label="Разделы">
            {navigation.map(item => (
              <button key={item.id} aria-current={screen === item.id ? 'page' : undefined}
                onClick={() => { setScreen(item.id); window.scrollTo(0, 0) }}>
                <Icon name={item.icon} />{item.label}
              </button>
            ))}
          </nav>
          <div className="actions">
            <button className="icon help" aria-label="Как пользоваться" title="Как пользоваться (?)" onClick={() => setOnboarding(true)}><Icon name="help" /></button>
            <button className="btn create" onClick={() => setAdding(true)} title="Новая задача (N)">
              <Icon name="plus" />Новая задача
            </button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {screen === 'registry' && <Registry key={planVersion} />}
        {screen === 'brain' && <Brain />}
        {screen === 'mode' && <Mode />}
      </main>
      {(adding || editingId) && <TaskEditor />}
      {onboarding && <Onboarding />}
      <AlarmOverlay />
    </MotionConfig>
  )
}
