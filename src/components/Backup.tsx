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
    <section className="set-row">
      <div>
        <h2>Резервная копия</h2>
        <p>Задачи, группы и история в файле JSON без примеров</p>
        <small>Восстановление заменит текущие данные после подтверждения.</small>
      </div>
      <div className="backup-actions">
        <button type="button" className="btn" disabled={busy} onClick={save}>Скачать</button>
        <button type="button" className="outline" disabled={busy} onClick={() => input.current?.click()}>Восстановить</button>
      </div>
      <input ref={input} type="file" accept=".json,application/json" onChange={restore} hidden />
      {message && <p role="status">{message}</p>}
    </section>
  )
}
