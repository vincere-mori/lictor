import { useUI } from '../store'
import { Dialog } from './Dialog'
import { TierLabel } from './TierLabel'

export function Onboarding() {
  const close = () => useUI.getState().setOnboarding(false)
  return (
    <Dialog title="Как пользоваться" close={close}>
      <p>Нажми «Новая задача» или клавишу N. Введи «Тренировка завтра в 18» или «Проверить почту через 20 минут». Перед сохранением проверь время.</p>
      <div className="explainer">
        <p><TierLabel tier="MONEO" />Одно уведомление</p>
        <p><TierLabel tier="INSTO" />Повтор каждые 10 минут в течение часа</p>
        <p><TierLabel tier="COGO" />Повтор каждые 3 минуты в течение часа и сигнал на весь экран в приложении</p>
      </div>
      <p>Нажми на название для правки. Смахни вправо, чтобы завершить, или влево, чтобы отложить на 10 минут. Поиск по всем дням открывается клавишей /.</p>
      <button className="btn" onClick={close}>Понятно</button>
    </Dialog>
  )
}
