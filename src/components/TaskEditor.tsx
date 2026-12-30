import { useState, type FormEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, saveTask, type Group, type Task } from '../db'
import { useUI } from '../store'
import { bestHour, hourlyResponse } from '../lib/brain'
import { addDays, dateInput, repeats, startOfDay, type Repeat } from '../lib/calendar'
import { parseInput } from '../lib/parse'
import { haptic } from '../lib/haptics'
import { hints, TierLabel } from './TierLabel'
import { Dialog } from './Dialog'
import { Icon } from './icons'

export function TaskEditor() {
  const id = useUI(s => s.editingId)
  const data = useLiveQuery(async () => ({
    task: id ? await db.tasks.get(id) : undefined,
    groups: await db.groups.toArray(),
    hour: bestHour(hourlyResponse(await db.events.where('type').equals('done').toArray()))
  }), [id])
  if (!data) return null
  if (id && data.task?.status !== 'active') {
    return <Dialog title="Задача закрыта" close={close}><p>Этой задачи уже нет в активных.</p></Dialog>
  }
  return <Form {...data} />
}

function close() {
  useUI.setState({ editingId: null, adding: false })
}

function Form({ task, groups, hour }: { task?: Task; groups: Group[]; hour: number }) {
  const [now] = useState(Date.now)
  const today = startOfDay(now)
  const selected = useUI(s => s.screen === 'registry' ? s.day : null) ?? today
  const [text, setText] = useState(task?.title ?? '')
  const [manual, setManual] = useState<string | undefined>(task && dateInput(task.due))
  const [level, setLevel] = useState(task?.tier)
  const [repeat, setRepeat] = useState<Repeat>(task?.repeat ?? 'none')
  const [group, setGroup] = useState(groups.find(g => g.id === task?.groupId)?.name ?? '')
  const [deleting, setDeleting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const parsed = task ? null : parseInput(text, now, selected, hour)
  const title = parsed?.title ?? text.trim()
  const tier = level ?? parsed?.tier ?? 'INSTO'
  const defaultDue = selected === today ? now + 3600000 : new Date(selected).setHours(hour)
  const inferred = parsed?.due ?? defaultDue
  const when = manual ?? (Number.isFinite(inferred) ? dateInput(inferred) : '')
  const due = task && when === dateInput(task.due) ? task.due : new Date(when).getTime()

  async function save(event: FormEvent) {
    event.preventDefault()
    if (saving || !title || !when) return
    setSaving(true)
    try {
      const saved = await saveTask({ title, due, tier, repeat, group }, task?.id)
      if (!saved) throw Error()
      haptic('medium')
      const day = startOfDay(due)
      if (task && day === startOfDay(task.due)) close()
      else {
        useUI.getState().openPlan(day === today ? null : day)
        window.scrollTo(0, 0)
      }
    } catch {
      setError('Не удалось сохранить задачу. Проверь свободное место и попробуй снова.')
      setSaving(false)
    }
  }

  return (
    <Dialog title={task ? 'Изменить задачу' : 'Новая задача'} close={close}>
      {deleting && task ? (
        <>
          <p>Удалить «{task.title}» вместе с будущими повторами?</p>
          <div className="form-actions">
            <button className="outline" onClick={() => setDeleting(false)}>Отмена</button>
            <button className="btn" onClick={async () => { await db.tasks.delete(task.id); close() }}>Удалить</button>
          </div>
        </>
      ) : (
        <form onSubmit={save}>
          <label>Что сделать
            <input required data-focus autoComplete="off" placeholder="Например, тренировка завтра в 18:00"
              value={text} onChange={e => setText(e.target.value)} />
          </label>
          {parsed && text.trim() !== title && <small aria-live="polite">{title ? 'В списке будет «' + title + '»' : 'Введи название задачи'}</small>}
          <label>Когда напомнить
            <input type="datetime-local" required value={when} onChange={e => setManual(e.target.value)} />
          </label>
          <div className="shortcuts">
            <button type="button" onClick={() => setManual(dateInput(Date.now() + 3600000))}>Через час</button>
            <button type="button" onClick={() => setManual(dateInput(new Date(addDays(today, 1)).setHours(9)))}>Завтра в 9:00</button>
            {!task && manual !== undefined && <button type="button" onClick={() => setManual(undefined)}>Из текста</button>}
          </div>
          {!when && <small className="warning">Укажи корректные дату и время</small>}
          {due < Date.now() && <small className="warning">Это время уже прошло{tier === 'COGO' ? '. Сигнал откроется сразу' : ''}</small>}
          <div className="form-pair">
            <label>Повтор задачи
              <select value={repeat} onChange={e => setRepeat(e.target.value as Repeat)}>
                {Object.entries(repeats).map(([id, name]) => <option value={id} key={id}>{name}</option>)}
              </select>
            </label>
            <label>Группа
              <input list="groups" placeholder="Без группы" value={group} onChange={e => setGroup(e.target.value)} />
              <datalist id="groups">{groups.map(g => <option key={g.id} value={g.name} />)}</datalist>
            </label>
          </div>
          <fieldset>
            <legend>Напоминание</legend>
            <div className="tiers">
              {(['MONEO', 'INSTO', 'COGO'] as const).map(t => (
                <button key={t} type="button" aria-pressed={tier === t} onClick={() => setLevel(t)}>
                  <TierLabel tier={t} />
                </button>
              ))}
            </div>
            <small>{hints[tier]}</small>
          </fieldset>
          {error && <small role="alert" className="warning">{error}</small>}
          <div className="form-actions">
            {task && <button className="icon warning" type="button" aria-label="Удалить задачу" onClick={() => setDeleting(true)}><Icon name="trash" /></button>}
            <button type="submit" disabled={!title || !when || saving} className="btn">{task?.example ? 'Сохранить как свою' : task ? 'Сохранить' : 'Добавить задачу'}</button>
          </div>
        </form>
      )}
    </Dialog>
  )
}
