import { useState } from 'react'
import { addDays, fullDate } from '../lib/calendar'
import { Icon } from './icons'

function monday(day: number) {
  return addDays(day, -(new Date(day).getDay() + 6) % 7)
}

function monthStart(day: number, delta = 0) {
  const date = new Date(day)
  return date.setMonth(date.getMonth() + delta, 1)
}

interface Props {
  today: number
  selected: number
  dates: Set<number>
  choose: (day: number) => void
}

export function Calendar({ today, selected, dates, choose }: Props) {
  const [month, setMonth] = useState(monthStart(selected))
  const [expanded, setExpanded] = useState(false)
  const start = monday(month)
  const end = monthStart(month, 1)
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i)).filter((_, i, list) => list[i - i % 7] < end)
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday(selected), i))
  const monthName = new Date(month).toLocaleDateString('ru', { month: 'long' })
  const dow = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

  function dayButton(date: number, label?: string) {
    const off = !label && (date < month || date >= end)
    return (
      <button key={date} aria-label={fullDate(date) + (dates.has(date) ? ', есть задачи' : '')}
        aria-pressed={date === selected} aria-current={date === today ? 'date' : undefined}
        className={(off ? 'outside ' : '') + (dates.has(date) ? 'has-tasks' : '')}
        onClick={() => { choose(date); setMonth(monthStart(date)); setExpanded(false) }}>
        {label && <span>{label}</span>}
        <b>{new Date(date).getDate()}</b>
      </button>
    )
  }

  return (
    <section className="calendar" aria-label="Календарь">
      <div className="week">
        {week.map((date, i) => dayButton(date, dow[i]))}
        <button className="icon" aria-label="Весь месяц" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
          <Icon name={expanded ? 'close' : 'calendar'} size={18} />
        </button>
      </div>
      <div className={'month' + (expanded ? ' expanded' : '')}>
        <div className="month-head">
          <h2>{monthName} {new Date(month).getFullYear()}</h2>
          <button className="icon" aria-label="Предыдущий месяц" onClick={() => setMonth(monthStart(month, -1))}><Icon name="prev" size={17} /></button>
          <button className="icon" aria-label="Следующий месяц" onClick={() => setMonth(end)}><Icon name="next" size={17} /></button>
        </div>
        <div className="month-grid">
          {dow.map(day => <span key={day}>{day}</span>)}
          {days.map(date => dayButton(date))}
        </div>
        {month !== monthStart(today) && <button className="text-link" onClick={() => { setMonth(monthStart(today)); choose(today); setExpanded(false) }}>К сегодняшнему дню</button>}
      </div>
    </section>
  )
}
