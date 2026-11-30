'use client'

const MONTHS_RU = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']
const WEEKDAYS_RU = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье']
const WEEKDAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

export function fmtMoney(n: number, withSign = false): string {
  const v = Math.round(n).toLocaleString('ru-RU').replace(/\u00a0/g, ' ')
  if (withSign && n > 0) return `+${v} ₽`
  return `${n < 0 ? '−' : ''}${v} ₽`
}

export function fmtDate(d: string | Date | null | undefined): string {
  if (!d) return '—'
  const dt = new Date(d)
  return `${dt.getDate()} ${MONTHS_RU[dt.getMonth()]} ${dt.getFullYear()}`
}

export function fmtDateShort(d: string | Date | null | undefined): string {
  if (!d) return '—'
  const dt = new Date(d)
  return `${String(dt.getDate()).padStart(2, '0')}.${String(dt.getMonth() + 1).padStart(2, '0')}.${dt.getFullYear()}`
}

export function dayName(d: string | Date): string {
  const dt = new Date(d)
  return WEEKDAYS_RU[(dt.getDay() + 6) % 7]
}

export function dayNameShort(d: string | Date): string {
  const dt = new Date(d)
  return WEEKDAYS_SHORT[(dt.getDay() + 6) % 7]
}

export function monthShort(d: string | Date): string {
  const dt = new Date(d)
  return MONTHS_SHORT[dt.getMonth()]
}

/** «сегодня», «завтра», «через 3 дн.», «просрочено на 2 дн.», «5 дн. назад» */
export function relativeDays(d: string | Date | null | undefined): { text: string; tone: 'ok' | 'warn' | 'danger' | 'muted' } {
  if (!d) return { text: '—', tone: 'muted' }
  const now = new Date()
  const nowDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const target = new Date(d)
  const tDay = new Date(target.getFullYear(), target.getMonth(), target.getDate())
  const diff = Math.round((tDay.getTime() - nowDay.getTime()) / 86400000)
  if (diff === 0) return { text: 'сегодня', tone: 'warn' }
  if (diff === 1) return { text: 'завтра', tone: 'warn' }
  if (diff === -1) return { text: 'вчера', tone: 'muted' }
  if (diff > 1) return { text: `через ${diff} дн.`, tone: diff <= 7 ? 'ok' : 'muted' }
  return { text: `${-diff} дн. назад`, tone: 'muted' }
}

export function daysSince(d: string | Date | null | undefined): number {
  if (!d) return 999
  return Math.floor((Date.now() - new Date(d).getTime()) / 86400000)
}

export function priorityLabel(p: number): string {
  return p === 1 ? 'Высокий' : p === 2 ? 'Средний' : 'Низкий'
}

export function priorityColor(p: number): string {
  return p === 1 ? 'text-amber-400' : p === 2 ? 'text-violet-300' : 'text-zinc-500'
}

export function bytes(n: number): string {
  if (n < 1024) return `${n} Б`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} КБ`
  return `${(n / 1024 / 1024).toFixed(1)} МБ`
}

export function toDateInput(d: string | Date | null | undefined): string {
  if (!d) return ''
  const dt = new Date(d)
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
}
