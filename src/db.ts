import Dexie, { type Table } from 'dexie'
import type { Tier } from './lib/time'
import { nextDue, type Repeat } from './lib/calendar'
import { quoteForTask } from './lib/quotes'

export type TaskStatus = 'active' | 'done'

export interface Task {
  id: string
  title: string
  tier: Tier
  due: number
  status: TaskStatus
  createdAt: number
  completedAt?: number
  snoozes: number
  repeat?: Repeat
  anchor?: number
  nextId?: string
  example?: boolean
  quote?: string
  groupId?: string | null
}

export interface Group {
  id: string
  name: string
  example?: boolean
  createdAt: number
}

export interface TaskEvent {
  id?: number
  taskId: string
  type: 'created' | 'done' | 'snoozed' | 'fired'
  tier: Tier
  ts: number
}

// в 1.0.3 у примеров не было отдельного признака
const oldSamples: [string, Tier, number][] = [
  ['Прочитать 20 страниц', 'MONEO', 7 * 3600000],
  ['Позвонить в деканат', 'INSTO', 25 * 60000],
  ['Сдать лабу ИТМО', 'COGO', -744000],
  ['Разминка 15 минут', 'MONEO', 2 * 3600000],
  ['Жим лёжа', 'INSTO', 3 * 3600000]
]

export function markOldSamples(tasks: Task[], events: TaskEvent[]) {
  const own = new Set(events.filter(e => e.type !== 'fired').map(e => e.taskId))
  for (const t of tasks) {
    if (t.status !== 'active' || t.snoozes || t.repeat || own.has(t.id)) continue
    if (oldSamples.some(([title, tier, offset], i) =>
      t.title === title && t.tier === tier && t.due === t.createdAt + offset &&
      t.quote === quoteForTask(tier, t.createdAt + i)
    )) t.example = true
  }
}

class LictorDB extends Dexie {
  tasks!: Table<Task, string>
  events!: Table<TaskEvent, number>
  groups!: Table<Group, string>

  constructor() {
    super('lictor')
    this.version(1).stores({
      tasks: 'id, status, due',
      events: '++id, taskId, type, ts'
    })
    this.version(2).stores({
      tasks: 'id, status, due, groupId',
      groups: 'id, name'
    })
    this.version(3).stores({}).upgrade(async tx => {
      const table = tx.table<Task>('tasks')
      const tasks = await table.where('status').equals('active').toArray()
      markOldSamples(tasks, await tx.table('events').toArray())
      await table.bulkPut(tasks.filter(t => t.example))
    })
  }
}

export const db = new LictorDB()

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

async function ensureGroup(name: string | null | undefined): Promise<string | null> {
  const n = (name ?? '').trim()
  if (!n) return null
  const existing = await db.groups.filter((g) => g.name.toLowerCase() === n.toLowerCase()).first()
  if (existing) {
    if (existing.example) await db.groups.update(existing.id, { example: undefined })
    return existing.id
  }
  const id = uid()
  await db.groups.add({ id, name: n, createdAt: Date.now() })
  return id
}

type Details = Pick<Task, 'title' | 'tier' | 'due' | 'repeat'> & { group: string }

export function saveTask({ group, ...details }: Details, id?: string, now = Date.now()) {
  return db.transaction('rw', db.tasks, db.groups, db.events, async () => {
    const old = id ? await db.tasks.get(id) : undefined
    if (id && old?.status !== 'active') return
    const groupId = await ensureGroup(group)
    const changedTime = !old || details.due !== old.due || details.repeat !== old.repeat
    const task: Task = {
      ...details, groupId, id: id ?? uid(), status: 'active',
      createdAt: old && !old.example ? old.createdAt : now,
      snoozes: changedTime ? 0 : old.snoozes,
      anchor: changedTime ? undefined : old.anchor,
      quote: old?.tier === details.tier ? old.quote : quoteForTask(details.tier, now)
    }
    await db.tasks.put(task)
    if (!old || old.example) {
      await db.events.add({ taskId: task.id, type: 'created', tier: task.tier, ts: now })
    }
    return task
  })
}

export function completeTask(id: string, now = Date.now()) {
  return db.transaction('rw', db.tasks, db.events, async () => {
    const t = await db.tasks.get(id)
    if (!t || t.status === 'done') return
    const due = nextDue(t.anchor ?? t.due, t.repeat ?? 'none', now)
    let nextId: string | undefined
    if (due !== null) {
      nextId = uid()
      await db.tasks.add({
        ...t, id: nextId, due, anchor: undefined, snoozes: 0, createdAt: now, completedAt: undefined
      })
    }
    await db.tasks.update(id, { status: 'done', completedAt: now, nextId })
    if (!t.example) await db.events.add({ taskId: id, type: 'done', tier: t.tier, ts: now })
    return t
  })
}

export function restoreTask(id: string) {
  return db.transaction('rw', db.tasks, db.events, async () => {
    const t = await db.tasks.get(id)
    if (!t || t.status !== 'done') return
    let repeat = t.repeat
    if (t.nextId) {
      const next = await db.tasks.get(t.nextId)
      // не удаляем следующий повтор, если его уже меняли
      if (next && next.id !== id && next.status === 'active' && next.createdAt === t.completedAt &&
        next.title === t.title && next.tier === t.tier && next.groupId === t.groupId &&
        next.repeat === t.repeat && next.example === t.example && !next.snoozes &&
        next.due === nextDue(t.anchor ?? t.due, repeat ?? 'none', next.createdAt)) {
        await db.tasks.delete(next.id)
      } else {
        repeat = 'none'
      }
    }
    await db.tasks.update(id, { status: 'active', completedAt: undefined, nextId: undefined, repeat })
    await db.events.where('taskId').equals(id).filter(e => e.type === 'done').delete()
  })
}

export function snoozeTask(id: string, minutes = 10, now = Date.now()) {
  return db.transaction('rw', db.tasks, db.events, async () => {
    const t = await db.tasks.get(id)
    if (t?.status !== 'active') return
    const due = Math.max(t.due, now) + minutes * 60000
    await db.tasks.update(id, { due, anchor: t.anchor ?? t.due, snoozes: t.snoozes + 1 })
    if (!t.example) await db.events.add({ taskId: id, type: 'snoozed', tier: t.tier, ts: now })
  })
}

export function clearExamples() {
  return db.transaction('rw', db.tasks, db.groups, async () => {
    await db.tasks.filter(t => !!t.example).delete()
    await db.groups.filter(g => !!g.example).delete()
  })
}

db.on('populate', async () => {
  const now = Date.now()
  const groups = ['Работа', 'Личное', 'Учёба', 'Спорт'].map(name => ({ id: uid(), name, createdAt: now, example: true }))
  await db.groups.bulkAdd(groups)
  const sample = (title: string, time: string, group: number, tier: Tier, done = false, repeat: Repeat = 'none'): Task => {
    const [h, m] = time.split(':').map(Number)
    const due = new Date(now).setHours(h, m, 0, 0)
    return {
      id: uid(), title, tier, due, repeat, groupId: groups[group].id, example: true,
      status: done ? 'done' : 'active', completedAt: done ? due : undefined, createdAt: now, snoozes: 0
    }
  }
  await db.tasks.bulkAdd([
    sample('Утренняя разминка', '08:00', 3, 'MONEO', true),
    sample('Разобрать почту', '09:30', 0, 'INSTO', true),
    sample('Согласовать макет с командой', '12:30', 0, 'INSTO'),
    sample('Сдать курсовую работу', '18:30', 2, 'COGO'),
    sample('Забрать заказ из пункта выдачи', '19:00', 1, 'MONEO'),
    sample('Вечерняя пробежка', '20:30', 3, 'INSTO', false, 'weekdays'),
    sample('Прочитать 20 страниц', '22:00', 1, 'MONEO', false, 'daily')
  ])
})
