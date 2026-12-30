import { useEffect, useReducer } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Capacitor } from '@capacitor/core'
import { db, type Task } from './db'
import { nextFire, occurrences } from './lib/escalation'
import { pushConfigured, pushEnabled, syncPush, type PushOcc } from './push'

const title = { MONEO: 'Напоминаю', INSTO: 'Пора. Не тяни', COGO: 'Делай. Сейчас' }

async function notify(t: Task) {
  if (Notification.permission !== 'granted') return
  const options = { body: t.title, tag: t.id }
  const registration = await navigator.serviceWorker?.getRegistration()
  if (registration?.active) await registration.showNotification(title[t.tier], options)
  else new Notification(title[t.tier], options)
  await db.events.add({ taskId: t.id, type: 'fired', tier: t.tier, ts: Date.now() })
}

export function scheduleWeb(t: Task, fire: (task: Task) => void) {
  let timer: number
  function schedule() {
    const now = Date.now()
    const at = nextFire(t.due, t.tier, now)
    if (at === null) return
    timer = window.setTimeout(() => {
      if (Date.now() >= at) fire(t)
      schedule()
    }, Math.min(at - now, 2147000000))
  }
  schedule()
  return () => window.clearTimeout(timer)
}

export function useScheduler() {
  const tasks = useLiveQuery(() => db.tasks.where('status').equals('active').filter(t => !t.example).toArray())
  const [revision, refresh] = useReducer(n => n + 1, 0)
  useEffect(() => {
    window.addEventListener('lictor-permission', refresh)
    window.addEventListener('online', refresh)
    return () => {
      window.removeEventListener('lictor-permission', refresh)
      window.removeEventListener('online', refresh)
    }
  }, [])

  useEffect(() => {
    if (!tasks) return
    if (Capacitor.isNativePlatform()) {
      let cancelled = false
      import('./schedulers/native').then(m => {
        if (!cancelled) m.rescheduleNative(tasks)
      })
      return () => { cancelled = true }
    }

    if (pushConfigured() && pushEnabled()) {
      const now = Date.now()
      const list: PushOcc[] = []
      for (const t of tasks) {
        for (const fireAt of occurrences(t.due, t.tier)) {
          if (fireAt > now) list.push({ fireAt, title: t.title, tier: t.tier })
        }
      }
      syncPush(list)
      return
    }

    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    const cancel = tasks.map(t => scheduleWeb(t, task => notify(task).catch(console.error)))
    return () => cancel.forEach(stop => stop())
  }, [tasks, revision])
}
