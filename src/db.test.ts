import 'fake-indexeddb/auto'
import Dexie from 'dexie'
import { quoteForTask } from './lib/quotes'
import { beforeEach, expect, test } from 'vitest'
import { clearExamples, completeTask, db, restoreTask, saveTask, snoozeTask } from './db'
import { parseBackup, restoreBackup } from './backup'

const due = new Date(2026, 11, 31, 15, 30).getTime()
const next = new Date(2027, 0, 7, 15, 30).getTime()
const input = { title: 'Встреча', tier: 'INSTO', group: 'Учёба', due, repeat: 'weekly' } as const

beforeEach(async () => {
  await db.delete()
  await db.open()
})

test('examples are removable without losing a shared group or real tasks', async () => {
  const sample = await db.tasks.toCollection().first()
  await completeTask(sample!.id)
  expect(await db.events.count()).toBe(0)
  const task = await saveTask(input)
  await clearExamples()
  expect(await db.tasks.toArray()).toEqual([task])
  expect(await db.groups.count()).toBe(1)
  expect((await db.groups.get(task!.groupId!))?.name).toBe('Учёба')
})

test('upgrade silences the old alarm but preserves personal tasks and edits', async () => {
  await db.delete()
  const old = new Dexie('lictor')
  old.version(2).stores({
    tasks: 'id, status, due, groupId', events: '++id, taskId, type, ts', groups: 'id, name'
  })
  const sample = {
    id: 'alarm', title: 'Сдать лабу ИТМО', tier: 'COGO', due: due - 744000, createdAt: due,
    quote: quoteForTask('COGO', due + 2), snoozes: 0, status: 'active'
  }
  await old.table('tasks').bulkAdd([sample, { ...sample, id: 'mine' }, { ...sample, id: 'edited', due }])
  await old.table('events').add({ taskId: 'mine', type: 'created', ts: due, tier: 'COGO' })
  old.close()
  await db.open()
  expect((await db.tasks.get('alarm'))?.example).toBe(true)
  await clearExamples()
  expect(await db.tasks.toCollection().primaryKeys()).toEqual(['edited', 'mine'])
  expect(await db.events.count()).toBe(1)
})

test('completion is atomic, does not shift the weekly schedule and can be undone', async () => {
  await clearExamples()
  const id = (await saveTask(input))!.id
  await snoozeTask(id, 10, due)
  await Promise.all([completeTask(id, due + 600000), completeTask(id, due + 600000)])
  expect(await db.tasks.count()).toBe(2)
  expect(await db.tasks.where('status').equals('active').first()).toMatchObject({ due: next, snoozes: 0 })
  expect(await db.events.where('type').equals('done').count()).toBe(1)
  await restoreTask(id)
  expect(await db.tasks.count()).toBe(1)
  expect(await db.tasks.get(id)).toMatchObject({ status: 'active', repeat: 'weekly', due: due + 600000 })
  expect(await db.events.where('type').equals('done').count()).toBe(0)
})

test('restoring a past occurrence preserves edits to its successor', async () => {
  await clearExamples()
  const id = (await saveTask(input))!.id
  await completeTask(id, due)
  const nextId = (await db.tasks.get(id))!.nextId!
  await saveTask({ ...input, title: 'Обсуждение', due: next }, nextId)
  await restoreTask(id)
  expect(await db.tasks.get(id)).toMatchObject({ repeat: 'none' })
  expect(await db.tasks.get(nextId)).toMatchObject({ title: 'Обсуждение', repeat: 'weekly' })
})

test('v1 backup import supports old tasks and validates optional fields', async () => {
  const task = { id: '1', title: 'Звонок', due, createdAt: due, status: 'active', tier: 'MONEO', snoozes: 0 }
  const backup = (extra = {}) => parseBackup(JSON.stringify({
    app: 'lictor', version: 1, tasks: [{ ...task, ...extra }], groups: [], events: []
  }))
  await restoreBackup(backup())
  expect(await db.tasks.toArray()).toEqual([task])
  await restoreBackup(backup({ repeat: 'daily', anchor: due }))
  expect(await db.tasks.get('1')).toMatchObject({ repeat: 'daily' })
  expect(() => backup({ repeat: 'unknown' })).toThrow()
  expect(() => backup({ due: 1e40 })).toThrow()
  expect(() => backup({ anchor: 'today' })).toThrow()
})
