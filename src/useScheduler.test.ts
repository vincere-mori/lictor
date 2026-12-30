import { afterEach, expect, test, vi } from 'vitest'
import { scheduleWeb } from './useScheduler'
import type { Task } from './db'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

test('repeats while open and cancels remaining alarms after completion', () => {
  vi.useFakeTimers()
  vi.stubGlobal('window', { setTimeout, clearTimeout })
  const fire = vi.fn()
  const task = { due: Date.now() + 1000, tier: 'INSTO' } as Task
  const cancel = scheduleWeb(task, fire)
  vi.advanceTimersByTime(1000 + 20 * 60000)
  expect(fire).toHaveBeenCalledTimes(3)
  cancel()
  vi.advanceTimersByTime(3600000)
  expect(fire).toHaveBeenCalledTimes(3)
})

test('alarms beyond the maximum timer delay still fire exactly once', () => {
  vi.useFakeTimers()
  vi.stubGlobal('window', { setTimeout, clearTimeout })
  const fire = vi.fn()
  const delay = 40 * 86400000
  scheduleWeb({ due: Date.now() + delay, tier: 'MONEO' } as Task, fire)
  vi.advanceTimersByTime(delay - 1)
  expect(fire).not.toHaveBeenCalled()
  vi.advanceTimersByTime(2)
  expect(fire).toHaveBeenCalledOnce()
})
