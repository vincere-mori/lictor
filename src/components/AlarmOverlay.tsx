import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useRef, useState } from 'react'
import { completeTask, db, snoozeTask, type Task } from '../db'
import { overdueClock } from '../lib/time'
import { pickLine } from '../lib/quotes'
import { haptic } from '../lib/haptics'
import { useNow } from '../clock'
import { Dialog } from './Dialog'

export function AlarmOverlay() {
  const now = useNow()
  const alarms = useLiveQuery(() => db.tasks.where('status').equals('active')
    .filter(t => t.tier === 'COGO' && !t.example).sortBy('due'), [], [])
  const task = alarms[0]
  return task && task.due <= now ? <Alarm key={task.id} task={task} now={now} /> : null
}

function Alarm({ task, now }: { task: Task; now: number }) {
  const [hold, setHold] = useState(0)
  const timer = useRef<number | undefined>()
  useEffect(() => () => window.clearInterval(timer.current), [])

  function stop() {
    window.clearInterval(timer.current)
    timer.current = undefined
    setHold(0)
  }

  function start() {
    if (timer.current !== undefined) return
    const at = Date.now()
    timer.current = window.setInterval(() => {
      const p = Math.min(1, (Date.now() - at) / 1200)
      setHold(p)
      if (p >= 1) {
        stop()
        snoozeTask(task.id)
      }
    }, 30)
  }

  return (
    <Dialog title={task.title}>
      <p>{task.quote ?? pickLine('alarm', task.due).text}</p>
      <div className="alarm-clock">{overdueClock(task.due - now)}</div>
      <button className="btn" onClick={() => { haptic('medium'); completeTask(task.id) }}>Выполнено</button>
      <button className="outline hold" onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
        onKeyDown={e => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) start() }}
        onBlur={stop} onKeyUp={stop}>
        <span style={{ width: hold * 100 + '%' }} />Удерживай, чтобы отложить на 10 минут
      </button>
    </Dialog>
  )
}
