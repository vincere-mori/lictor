import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { clearExamples, completeTask, db, restoreTask, type Task } from '../db'
import { useUI } from '../store'
import { useNowMinute } from '../clock'
import { addDays, startOfDay } from '../lib/calendar'
import { haptic } from '../lib/haptics'
import { Calendar } from '../components/Calendar'
import { groupColor, TaskRow } from '../components/TaskRow'
import { Icon } from '../components/icons'

const views = { day: 'На день', all: 'Все задачи', done: 'Выполненные' }
type View = keyof typeof views
const priority = { COGO: 0, INSTO: 1, MONEO: 2 }

export function Registry() {
  const now = useNowMinute()
  const today = startOfDay(now)
  const selected = useUI(s => s.day) ?? today
  const setDay = useUI(s => s.setDay)
  const setAdding = useUI(s => s.setAdding)
  const [view, setView] = useState<View>('day')
  const [query, setQuery] = useState<string | null>(null)
  const [filter, setFilter] = useState('')
  const [byTier, setByTier] = useState(false)
  const [undo, setUndo] = useState<Task>()
  const tasks = useLiveQuery(() => db.tasks.orderBy('due').toArray(), [], [])
  const groups = useLiveQuery(() => db.groups.orderBy('name').toArray(), [], [])
  const names = new Map(groups.map(g => [g.id, g.name]))
  const active = tasks.filter(t => t.status === 'active')
  const tomorrow = addDays(selected, 1)
  const onDay = (t: Task) => t.due >= selected && t.due < tomorrow
  const dayTasks = tasks.filter(onDay)
  const finished = dayTasks.filter(t => t.status === 'done').length
  const total = dayTasks.length
  const day = new Date(selected)
  const label = selected === today ? 'Сегодня' : selected === addDays(today, 1) ? 'Завтра' :
    selected === addDays(today, -1) ? 'Вчера' : day.toLocaleDateString('ru', { day: 'numeric', month: 'long' })
  const date = day.toLocaleDateString('ru', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).replace(/ г\.$/, '')
  const search = query?.trim().toLowerCase()
  const showDate = view !== 'day' || !!search
  const visible = tasks.filter(t => {
    if (filter && t.groupId !== filter) return false
    if (search && ![t.title, names.get(t.groupId ?? ''), t.tier].some(s => s?.toLowerCase().includes(search))) return false
    if (view === 'done') return t.status === 'done'
    if (t.status === 'done') return false
    return showDate || onDay(t) || (selected === today && t.due < today)
  })
  if (view === 'done') visible.sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0))
  else if (byTier) visible.sort((a, b) => priority[a.tier] - priority[b.tier])

  useEffect(() => {
    if (!undo) return
    const timer = setTimeout(() => setUndo(undefined), 5000)
    return () => clearTimeout(timer)
  }, [undo])

  useEffect(() => {
    function open(e: KeyboardEvent) {
      if (e.key !== '/' || e.ctrlKey || e.altKey || e.metaKey || document.querySelector('dialog[open]') || e.target instanceof HTMLInputElement) return
      e.preventDefault()
      setQuery('')
    }
    window.addEventListener('keydown', open)
    return () => window.removeEventListener('keydown', open)
  }, [])

  function choose(ts: number) {
    setDay(ts === today ? null : ts)
    setView('day')
    setQuery(null)
    setFilter('')
  }

  async function finish(id: string) {
    haptic('medium')
    setUndo(await completeTask(id))
  }

  return (
    <>
      <section className="hero">
        <div className="landscape" />
        <div className="hero-copy">
          <div className="eyebrow">{date}</div>
          <h1 className={label.length > 8 ? 'long' : ''}>{label}</h1>
          <div className="progress">
            <progress value={finished} max={total || 1} aria-label="Выполнено за день" />
            <span>{finished} из {total} выполнено</span>
          </div>
          {selected !== today && <button className="text-link return" onClick={() => choose(today)}>К плану на сегодня</button>}
        </div>
      </section>

      <div className="workspace">
        <Calendar key={selected} selected={selected} today={today} choose={choose} dates={new Set(active.map(t => startOfDay(t.due)))} />
        <section className="agenda">
          <div className="tools">
            {query !== null ? (
              <div className="search">
                <Icon name="search" size={18} />
                <input autoFocus type="search" placeholder="Название, группа или уровень" value={query}
                  aria-label="Поиск по всем дням" onChange={e => setQuery(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Escape') setQuery(null) }} />
                <button className="icon" aria-label="Закрыть поиск" onClick={() => setQuery(null)}><Icon name="close" /></button>
              </div>
            ) : (
              <>
                <div className="tabs">
                  {(Object.keys(views) as View[]).map(id => (
                    <button key={id} aria-pressed={view === id} onClick={() => setView(id)}>
                      {views[id]}{view === id && <span>{visible.length}</span>}
                    </button>
                  ))}
                </div>
                <button className="icon" aria-label="Поиск" title="Поиск по всем дням (/)" onClick={() => setQuery('')}><Icon name="search" /></button>
                {view !== 'done' && <button className="icon sort" aria-label="Сначала важные" title={byTier ? 'Сортировать по времени' : 'Сначала важные'}
                  aria-pressed={byTier} onClick={() => setByTier(!byTier)}><Icon name="sort" /></button>}
              </>
            )}
          </div>

          {(filter || search || (byTier && view !== 'done')) && <div className="criteria">
            {search && (view === 'done' ? 'Завершённые за все дни' : 'Активные за все дни')}
            {filter && <button onClick={() => setFilter('')}>{names.get(filter)}<Icon name="close" size={16} /></button>}
            {byTier && view !== 'done' && <button onClick={() => setByTier(false)}>Сначала важные<Icon name="close" size={16} /></button>}
          </div>}
          {visible.map(task => <TaskRow key={task.id} task={task} group={names.get(task.groupId ?? '')}
            now={now} withDate={showDate || task.due < today} finish={() => finish(task.id)} />)}
          {!visible.length && <div className="empty">
            <h2>{search || filter ? 'Ничего не найдено' : view === 'done' ? 'Пока нет выполненных задач' : total && finished === total && view === 'day' ? 'Все дела на день завершены' : 'Свободно'}</h2>
            {search || filter ? <button className="text-link" onClick={() => { setQuery(null); setFilter('') }}>Сбросить фильтры</button> :
              view !== 'done' && <button className="text-link" onClick={() => setAdding(true)}>Запланировать задачу</button>}
          </div>}

          {tasks.some(t => t.example) && <div className="examples">
            <span>Примеры задач без уведомлений</span>
            <button onClick={async () => { await clearExamples(); setFilter(''); setUndo(undefined) }}>Убрать примеры</button>
          </div>}
        </section>
        {groups.length > 0 && <section className="groups">
          <h2>Группы</h2>
          <div>
            {groups.map(g => (
              <button key={g.id} aria-pressed={filter === g.id} onClick={() => {
                setFilter(filter === g.id ? '' : g.id)
                if (view !== 'done') setView('all')
              }}>
                <span className="group"><i style={{ background: groupColor(g.name) }} />{g.name}</span>
                <span>{active.filter(t => t.groupId === g.id).length}</span>
              </button>
            ))}
          </div>
        </section>}
      </div>
      {undo && <div role="status" className="toast"><Icon name="check" size={18} />Выполнено
        <button onClick={() => { restoreTask(undo.id); setUndo(undefined) }}>Отменить</button>
      </div>}
    </>
  )
}
