import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import { useNowMinute } from '../clock'
import { bestHour, dailyDone, hourlyResponse, streak, todayDone } from '../lib/brain'
import { TaskGraph } from '../components/TaskGraph'

export function Brain() {
  const now = useNowMinute()
  const events = useLiveQuery(() => db.events.where('type').equals('done').toArray(), [], [])
  const days = dailyDone(events, 7, now)
  const week = days.reduce((a, d) => a + d.count, 0)
  const maxDay = Math.max(1, ...days.map(d => d.count))
  const best = bestHour(hourlyResponse(events))

  return (
    <section className="screen">
      <h1>Статистика</h1>
      <div className="stats">
        <div><strong>{todayDone(events, now)}</strong>Сегодня</div>
        <div><strong>{week}</strong>За 7 дней</div>
        <div><strong>{streak(events, now)}</strong>Дней подряд</div>
      </div>
      <div className="charts">
        <section>
          <h2>Выполненные задачи</h2>
          <div className="days">
            {days.map(d => (
              <div className="day" key={d.label}>
                <div className="day-track">
                  <b>{d.count}</b>
                  <div className="bar" style={{ height: (d.count / maxDay) * 80 + '%' }} />
                </div>
                {d.label}
              </div>
            ))}
          </div>
        </section>
        <section>
          <h2>Связи в группах</h2>
          <div className="graph"><TaskGraph /></div>
        </section>
      </div>
      <div className="note">
        <h2>Время для дел</h2>
        {events.length ? <p>Чаще всего ты завершаешь задачи в {best}:00-{best}:59. Если указать день без времени, Lictor предложит {best}:00.</p> :
          <p>Пока нет истории, задачи на другой день без точного времени ставятся на 9:00. Затем Lictor выберет час, в который ты чаще всего завершаешь дела.</p>}
      </div>
    </section>
  )
}
