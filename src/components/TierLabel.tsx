import type { Tier } from '../lib/time'

export const hints: Record<Tier, string> = {
  MONEO: 'Один раз в назначенное время',
  INSTO: 'Каждые 10 минут в течение часа',
  COGO: 'Каждые 3 минуты в течение часа и сигнал на весь экран в приложении'
}

export function TierLabel({ tier }: { tier: Tier }) {
  return <span className="tier" data-tier={tier} title={hints[tier]}><i aria-hidden="true" />{tier}</span>
}
