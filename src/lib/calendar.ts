export const repeats = {
  none: 'Без повтора',
  daily: 'Каждый день',
  weekdays: 'По будням',
  weekly: 'Каждую неделю'
}
export type Repeat = keyof typeof repeats

export function startOfDay(time: number) {
  const date = new Date(time)
  return date.setHours(0, 0, 0, 0)
}

export function addDays(time: number, days: number) {
  const date = new Date(time)
  return date.setDate(date.getDate() + days)
}

export function dateInput(time: number) {
  const d = new Date(time)
  return new Date(time - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

export function nextDue(due: number, repeat: Repeat, now: number) {
  if (repeat === 'none') return null
  const step = repeat === 'weekly' ? 7 : 1
  const anchor = new Date(due)
  const next = new Date(Math.max(due, now))
  if (step === 7) next.setDate(next.getDate() + (anchor.getDay() - next.getDay() + 7) % 7)
  next.setHours(anchor.getHours(), anchor.getMinutes(), 0, 0)
  if (next.getTime() <= Math.max(due, now)) next.setDate(next.getDate() + step)
  if (repeat === 'weekdays') {
    while (next.getDay() === 0 || next.getDay() === 6) next.setDate(next.getDate() + 1)
  }
  return next.getTime()
}

export const clockTime = (ts: number) => new Date(ts).toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })
export const shortDate = (ts: number) => new Date(ts).toLocaleDateString('ru', { day: 'numeric', month: 'short' })
export const fullDate = (ts: number) => new Date(ts).toLocaleDateString('ru', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
