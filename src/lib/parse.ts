import type { Tier } from './time'
import { addDays, startOfDay } from './calendar'

const days = ['сегодня', 'завтра', 'послезавтра']
const units: Record<string, number> = {
  мин: 1, минут: 1, минуту: 1, минуты: 1,
  ч: 60, час: 60, часа: 60, часов: 60,
  д: 1440, день: 1440, дня: 1440, дней: 1440
}

export function parseInput(text: string, now = Date.now(), selected = startOfDay(now), hour = 9) {
  if (!text.trim()) return null
  let tier: Tier = 'INSTO'
  let title = text.trim().replace(/(^|\s)(жёстко|жестко|важно|критично|срочно|мягко|тихо|спокойно|потом)(?=\s|$)/i, (_, _space, word) => {
    tier = /мягко|тихо|спокойно|потом/i.test(word) ? 'MONEO' : 'COGO'
    return ' '
  })

  const relative = title.match(/(?:^|\s)через\s+(\d+)\s*([а-яё]+)(?=\s|$)/i)
  const unit = relative && units[relative[2].toLowerCase()]
  const day = title.match(/(?:^|\s)(послезавтра|завтра|сегодня)(?=\s|$)/i)
  const clock = title.match(/(?:^|\s)(?:в\s*)?(\d{1,2})[:.](\d{2})(?=\s|$)/i)
    ?? title.match(/(?:^|\s)в\s+(\d{1,2})(?:\s*(?:ч|час|часа|часов))?(?=\s|$)/i)

  const today = startOfDay(now)
  const date = new Date(day ? addDays(today, days.indexOf(day[1].toLowerCase())) : selected)
  let due = now + 3600000
  if (relative && unit) {
    const n = Number(relative[1])
    due = unit === 1440 ? addDays(now, n) : now + n * unit * 60000
    title = title.replace(relative[0], ' ')
  } else {
    if (day) title = title.replace(day[0], ' ')
    if (clock) {
      const h = Number(clock[1])
      const m = Number(clock[2] ?? 0)
      due = h <= 23 && m <= 59 ? date.setHours(h, m) : NaN
      if (!day && selected === today && due <= now) due = addDays(due, 1)
      title = title.replace(clock[0], ' ')
    } else if (day || selected !== today) {
      due = date.setHours(hour, 0)
      if (date.getTime() <= now && startOfDay(date.getTime()) === today) due = now + 3600000
    }
  }
  return {
    title: title.replace(/\s+/g, ' ').trim(),
    due: new Date(due).getTime(),
    tier: tier as Tier,
    daySet: !!day,
    explicitTime: !!(clock || unit)
  }
}
