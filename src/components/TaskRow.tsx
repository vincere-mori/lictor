import { motion, useMotionValue, useReducedMotion } from 'framer-motion'
import { restoreTask, snoozeTask, type Task } from '../db'
import { clockTime, repeats, shortDate } from '../lib/calendar'
import { useUI } from '../store'
import { Icon } from './icons'
import { TierLabel } from './TierLabel'

export function groupColor(name: string) {
  let index = 0
  for (const letter of name) index = index * 43 + letter.charCodeAt(0) | 0
  return 'var(--group-' + (Math.abs(index) % 6) + ')'
}

interface Props {
  task: Task
  group?: string
  now: number
  withDate: boolean
  finish: () => void
}

export function TaskRow({ task, group, now, withDate, finish }: Props) {
  const x = useMotionValue(0)
  const reduce = useReducedMotion()
  const edit = useUI(s => s.setEditing)
  const done = task.status === 'done'
  const late = !done && task.due < now
  const snooze = () => snoozeTask(task.id)
  const repeat = task.repeat && task.repeat !== 'none' ? repeats[task.repeat] : null

  return (
    <div className="rowwrap">
      <div className="swipe" aria-hidden="true"><Icon name="check" /><Icon name="later" /></div>
      <motion.div className={'task' + (done ? ' completed' : '')} style={{ x, touchAction: 'pan-y' }}
        drag={done ? false : 'x'} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.42}
        dragMomentum={false} dragTransition={reduce ? { bounceStiffness: 1000, bounceDamping: 70 } : undefined}
        onDragEnd={(_, { offset }) => {
          if (offset.x > 90) finish()
          if (offset.x < -90) snooze()
        }}>
        <button className="check" aria-label={(done ? 'Вернуть ' : 'Выполнить ') + task.title}
          onClick={() => done ? restoreTask(task.id) : finish()}>
          <span><Icon name="check" size={14} /></span>
        </button>
        <button className="task-info" onClick={() => done ? restoreTask(task.id) : edit(task.id)}
          title={done ? 'Вернуть задачу' : 'Изменить задачу'}>
          <span className="task-copy">
            <span className="task-title">{task.title}</span>
            <span className="meta">
              {group && <span className="group"><i style={{ background: groupColor(group) }} />{group}</span>}
              {repeat && <span title={repeat}><Icon name="repeat" size={14} />{repeat}</span>}
              {!!task.snoozes && <span><Icon name="later" size={14} />{task.snoozes}</span>}
            </span>
          </span>
          {!done && <TierLabel tier={task.tier} />}
          <span className={'time' + (late ? ' warning' : '')}>
            <span><Icon name="clock" size={15} />{clockTime(task.due)}</span>
            {withDate && <small>{shortDate(task.due)}</small>}
            {late && !withDate && <small>Просрочено</small>}
          </span>
        </button>
        {done ? <button className="text-link restore" onClick={() => restoreTask(task.id)}>Вернуть</button> :
          <button className="icon delay" title="Отложить на 10 минут" aria-label={'Отложить на 10 минут ' + task.title} onClick={snooze}><Icon name="later" size={19} /></button>}
      </motion.div>
    </div>
  )
}
