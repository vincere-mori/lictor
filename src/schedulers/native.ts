import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications'
import type { Task } from '../db'
import type { Tier } from '../lib/time'
import { occurrences } from '../lib/escalation'

const TITLE: Record<Tier, string> = {
  MONEO: 'Напоминаю',
  INSTO: 'Пора. Не тяни',
  COGO: 'Делай. Сейчас'
}

async function ensureChannels() {
  await LocalNotifications.createChannel({ id: 'moneo', name: 'MONEO', description: 'Тихие напоминания', importance: 3, visibility: 1 })
  await LocalNotifications.createChannel({ id: 'insto', name: 'INSTO', description: 'Настойчивые', importance: 4, vibration: true, visibility: 1 })
  await LocalNotifications.createChannel({ id: 'cogo', name: 'COGO', description: 'Беспощадные', importance: 5, vibration: true, visibility: 1 })
}

// пересобрать все локальные уведомления под текущие активные задачи
let pendingUpdate = Promise.resolve()

export function rescheduleNative(tasks: Task[]) {
  pendingUpdate = pendingUpdate.then(() => schedule(tasks)).catch(console.error)
}

async function schedule(tasks: Task[]) {
  const perm = await LocalNotifications.checkPermissions()
  if (perm.display !== 'granted') {
    if (!tasks.length) return
    const req = await LocalNotifications.requestPermissions()
    if (req.display !== 'granted') return
  }

  await ensureChannels()

  const pending = await LocalNotifications.getPending()
  if (pending.notifications.length) {
    await LocalNotifications.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) })
  }

  const now = Date.now()
  const notifications: LocalNotificationSchema[] = []
  for (const t of tasks) {
    const occ = occurrences(t.due, t.tier).filter((x) => x > now)
    occ.forEach(at => {
      notifications.push({
        id: notifications.length + 1,
        title: TITLE[t.tier],
        body: t.title,
        channelId: t.tier.toLowerCase(),
        schedule: { at: new Date(at), allowWhileIdle: true }
      })
    })
  }

  if (notifications.length) await LocalNotifications.schedule({ notifications })
}
