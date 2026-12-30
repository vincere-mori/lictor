import { repeats } from './lib/calendar'
import { Capacitor } from '@capacitor/core'
import { db, markOldSamples, type Group, type Task, type TaskEvent } from './db'

export async function exportBackup() {
  const data = await db.transaction('r', db.tasks, db.groups, db.events, async () => ({
    tasks: await db.tasks.filter(t => !t.example).toArray(),
    groups: await db.groups.filter(g => !g.example).toArray(),
    events: await db.events.toArray(),
  }))
  await saveBackup('lictor', JSON.stringify({ app: 'lictor', version: 1, ...data }))
}

function readRows<T>(value: unknown, valid: (row: Record<string, unknown>) => boolean): T[] {
  if (!Array.isArray(value) || !value.every(row => row && typeof row === 'object' && valid(row))) {
    throw new Error('Invalid backup records')
  }
  if (new Set(value.map(row => row.id)).size !== value.length) throw new Error('Duplicate record ID')
  return value
}

const text = (value: unknown) => typeof value === 'string' && value.length > 0
const time = (value: unknown) => typeof value === 'number' && Number.isFinite(new Date(value).getTime())
const integer = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value)
const tier = (value: unknown) => ['MONEO', 'INSTO', 'COGO'].includes(value as string)

export function parseBackup(json: string) {
  const backup = JSON.parse(json)
  if (backup?.app !== 'lictor' || backup.version !== 1) throw new Error('Unsupported backup')
  const groups = readRows<Group>(backup.groups, row => row.example === undefined && text(row.id) && text(row.name) && time(row.createdAt))
  const groupIds = new Set(groups.map(group => group.id))
  const tasks = readRows<Task>(backup.tasks, row =>
    row.example === undefined &&
    (row.repeat === undefined || (typeof row.repeat === 'string' && Object.hasOwn(repeats, row.repeat))) &&
    (row.anchor === undefined || time(row.anchor)) &&
    (row.nextId === undefined || text(row.nextId)) &&
    text(row.id) && text(row.title) && tier(row.tier) &&
    (row.status === 'active' || row.status === 'done') &&
    time(row.due) && time(row.createdAt) && (row.completedAt === undefined || time(row.completedAt)) &&
    integer(row.snoozes) && (row.snoozes as number) >= 0 &&
    (row.quote === undefined || typeof row.quote === 'string') &&
    (row.groupId == null || groupIds.has(row.groupId as string)),
  )
  // удалённые задачи могут оставаться в истории событий
  const events = readRows<TaskEvent>(backup.events, row =>
    integer(row.id) && (row.id as number) > 0 && text(row.taskId) && tier(row.tier) && time(row.ts) &&
    ['created', 'done', 'snoozed', 'fired'].includes(row.type as string),
  )
  markOldSamples(tasks, events)
  return { tasks, groups, events }
}

export async function restoreBackup(data: ReturnType<typeof parseBackup>) {
  await db.transaction('rw', db.tasks, db.groups, db.events, async () => {
    await db.tasks.clear()
    await db.groups.clear()
    await db.events.clear()
    await db.groups.bulkAdd(data.groups)
    await db.tasks.bulkAdd(data.tasks)
    await db.events.bulkAdd(data.events)
  })
}

export async function saveBackup(app: string, json: string) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const name = `${app}-backup-${stamp}.json`
  if (Capacitor.isNativePlatform()) {
    const [{ Directory, Encoding, Filesystem }, { Share }] = await Promise.all([
      import('@capacitor/filesystem'),
      import('@capacitor/share'),
    ])
    const { uri } = await Filesystem.writeFile({
      path: name, directory: Directory.Cache, data: json, encoding: Encoding.UTF8,
    })
    await Share.share({ title: 'Резервная копия', files: [uri] })
    return
  }

  const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
