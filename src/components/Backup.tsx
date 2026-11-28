import { useRef, useState, type ChangeEvent } from 'react'
import { exportBackup, parseBackup, restoreBackup } from '../backup'

export function Backup() {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function save() {
    setBusy(true)
    setMessage('')
    try {
      await exportBackup()
    } catch {
      setMessage('Не удалось экспортировать копию.')
    } finally {
      setBusy(false)
    }
  }

  async function restore(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!file) return
    setBusy(true)
    setMessage('')
    try {
      const data = parseBackup(await file.text())
      const summary = `Задачи: ${data.tasks.length}, группы: ${data.groups.length}, события: ${data.events.length}.`
      if (!window.confirm(`${summary}\n\nЗаменить текущие данные содержимым копии?`)) return
      await restoreBackup(data)
      setMessage('Данные восстановлены.')
    } catch {
      setMessage('Не удалось восстановить данные. Проверьте файл резервной копии.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section style={{ margin: '16px 0' }}>
      <h3 className="set-title">Резервная копия</h3>
      <p className="set-sub">Задачи, группы и история. Файл содержит текст задач.</p>
      <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
        <button type="button" className="btn" disabled={busy} onClick={save}>Экспортировать</button>
        <button type="button" className="btn" disabled={busy} onClick={() => input.current?.click()}>Восстановить</button>
      </div>
      <input ref={input} type="file" accept=".json,application/json" onChange={restore} hidden />
      <p role="status" className="set-sub">{message}</p>
    </section>
  )
}
