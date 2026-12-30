import { Capacitor } from '@capacitor/core'
import { useEffect, useState } from 'react'
import { useUI, type Theme } from '../store'
import { enablePush, pushConfigured, pushEnabled } from '../push'
import { Backup } from '../components/Backup'

const THEMES: { id: Theme; name: string; bg: string; accent: string }[] = [
  { id: 'ink', name: 'Чернила', bg: '#16130d', accent: '#F2B23E' },
  { id: 'slate', name: 'Гранит', bg: '#0f1318', accent: '#56B7C3' },
  { id: 'paper', name: 'Пергамент', bg: '#faf8f3', accent: '#B53723' },
  { id: 'marble', name: 'Мрамор', bg: '#F1F3F6', accent: '#2C6A8C' }
]

function currentPerm(): NotificationPermission {
  return typeof Notification !== 'undefined' ? Notification.permission : 'denied'
}

export function Mode() {
  const theme = useUI((s) => s.theme)
  const setTheme = useUI((s) => s.setTheme)
  const setOnboarding = useUI((s) => s.setOnboarding)
  const [perm, setPerm] = useState<NotificationPermission>(currentPerm)
  const [pushOn, setPushOn] = useState(pushEnabled())
  const [pushNote, setPushNote] = useState('')
  const standalone = typeof window !== 'undefined' && window.matchMedia('(display-mode: standalone)').matches

  const native = Capacitor.isNativePlatform()
  useEffect(() => {
    if (native) import('@capacitor/local-notifications').then(async ({ LocalNotifications }) => {
      const state = await LocalNotifications.checkPermissions()
      setPerm(state.display === 'granted' ? 'granted' : 'default')
    })
  }, [native])

  async function ask() {
    if (native) {
      const { LocalNotifications } = await import('@capacitor/local-notifications')
      const state = await LocalNotifications.requestPermissions()
      setPerm(state.display === 'granted' ? 'granted' : 'denied')
      window.dispatchEvent(new Event('lictor-permission'))
      return
    }
    if (typeof Notification === 'undefined') return
    setPerm(await Notification.requestPermission())
    window.dispatchEvent(new Event('lictor-permission'))
  }

  async function onEnablePush() {
    const r = await enablePush()
    if (r === 'ok') {
      setPushOn(true)
      setPerm('granted')
      window.dispatchEvent(new Event('lictor-permission'))
      setPushNote('')
    } else {
      setPushNote(
        r === 'denied'
          ? 'нет разрешения'
          : r === 'unsupported'
            ? 'не поддерживается браузером'
            : r === 'no-api'
              ? 'бэкенд не настроен'
              : 'ошибка подключения'
      )
    }
  }

  const unsupported = !native && typeof Notification === 'undefined'
  const permText = unsupported ? 'Недоступны в этом браузере' : perm === 'granted' ? 'Включены' :
    perm === 'denied' ? 'Разреши уведомления в настройках устройства или сайта' : 'Выключены'

  return (
    <div className="screen">
      <h1>Настройки</h1>
      <h2>Тема</h2>
      <div className="swatches">
        {THEMES.map(t => (
          <button key={t.id} aria-pressed={theme === t.id} onClick={() => setTheme(t.id)}>
            <span style={{ background: t.bg, color: t.accent }}>Aa</span>
            {t.name}
          </button>
        ))}
      </div>
      <div className="set-row">
        <div>
          <h2>Уведомления</h2>
          <p>{permText}</p>
          <small>{native ? 'Локальные напоминания Android' : 'В веб-версии оставляй вкладку открытой. Браузер может задерживать напоминания в фоне.'}</small>
        </div>
        {!unsupported && perm === 'default' && <button className="outline" onClick={ask}>Разрешить</button>}
      </div>
      {pushConfigured() && !native && <div className="set-row">
        <div>
          <h2>Фоновые уведомления</h2>
          <p>{pushOn ? 'Включены' : pushNote || 'Выключены'}</p>
          <small>При включении сервер получает подписку браузера, идентификатор устройства, названия задач, уровни и время напоминаний.</small>
        </div>
        {!pushOn && <button className="outline" onClick={onEnablePush}>Включить</button>}
      </div>}
      <Backup />
      <div className="set-row">
        <div>
          <h2>О Lictor</h2>
          <p>{native ? 'Android' : standalone ? 'Установлено как приложение' : 'Для быстрого доступа добавь сайт на главный экран'}</p>
          <a href="./privacy.html" target="_blank" rel="noreferrer">Конфиденциальность</a>
        </div>
        <button className="outline" onClick={() => setOnboarding(true)}>Справка</button>
      </div>
    </div>
  )
}
