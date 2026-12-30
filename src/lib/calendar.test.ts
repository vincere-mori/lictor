import { expect, test } from 'vitest'
import { nextDue } from './calendar'
import { parseInput } from './parse'

const fri = new Date(2026, 4, 1, 16, 30).getTime()
const at = (day: number, hour = 16) => new Date(2026, 4, day, hour, 30).getTime()

test('skip weekends, without moving the next alarm to completion time', () => {
  expect(nextDue(fri, 'weekdays', fri)).toBe(at(4))
  expect(nextDue(fri, 'daily', at(4, 15))).toBe(at(4))
  expect(nextDue(fri, 'weekly', at(15, 17))).toBe(at(22))
  expect(nextDue(fri, 'none', fri)).toBeNull()
})

test('early completion still advances past the scheduled day', () => {
  expect(nextDue(fri, 'weekly', at(-3))).toBe(at(8))
  expect(nextDue(fri, 'daily', at(1, 15))).toBe(at(2))
})

test('time parsing respects Russian word boundaries, days and the suggested hour', () => {
  expect(parseInput('Встреча завтра в 15', fri)).toMatchObject({
    title: 'Встреча', due: new Date(2026, 4, 2, 15).getTime()
  })
  expect(parseInput('Сдать важное задание через 2 часа', fri)?.title).toBe('Сдать важное задание')
  expect(parseInput('Купить через 2 остановки', fri)?.title).toBe('Купить через 2 остановки')
  expect(parseInput('Плавание послезавтра', fri, fri, 11)?.due).toBe(new Date(2026, 4, 3, 11).getTime())
  expect(parseInput('Отчёт 26:70', fri)?.due).toBeNaN()
  expect(parseInput('завтра в 12', fri)?.title).toBe('')
})
