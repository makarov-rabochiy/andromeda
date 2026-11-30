/* HTML-шаблон отчёта поездки для отправки почтой.
   Табличная вёрстка + инлайн-стили: дружелюбно к почтовым клиентам. */

const ACCENT = '#7c3aed'
const ACCENT_LIGHT = '#f3efff'
const DARK = '#1f2430'
const GRAY = '#6b7280'
const LINE = '#e5e7eb'

function esc(s: string | null | undefined): string {
  if (!s) return ''
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function fmtMoney(n: number): string {
  return Math.round(n).toLocaleString('ru-RU').replace(/\u00a0/g, ' ') + ' &thinsp;₽'
}

function fmtDate(d: Date): string {
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`
}

const MONTHS_RU = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
const WEEKDAYS_RU = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота']

export interface ReportVisit {
  city: string | null
  contactNames: string
  date: Date | null
  half: string
  timeLabel: string | null
  kind: string
  roadLabel: string | null
  agenda: string | null
  outcome: string | null
  status: string
  nextStep: string | null
  companyName: string | null
  companyCity: string | null
}

export interface ReportFinance {
  category: string
  name: string
  amount: number
  isPlanned: boolean
}

export interface ReportTrip {
  title: string
  cities: string
  dateStart: Date
  dateEnd: Date
  goal: string | null
  status: string
  received: number
}

const STATUS_LABEL: Record<string, string> = {
  planned: 'запланирован',
  confirmed: 'подтверждён',
  done: 'состоялся',
  moved: 'перенесён',
  cancelled: 'отменён',
}

export function buildTripReportEmail(trip: ReportTrip, visits: ReportVisit[], finance: ReportFinance[]): { html: string; subject: string } {
  const start = new Date(trip.dateStart)
  const end = new Date(trip.dateEnd)
  const days: Date[] = []
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) days.push(new Date(d))

  const visitList = visits.filter((v) => v.kind === 'visit')
  const uniqueCompanies = new Set(visitList.map((v) => v.companyName).filter(Boolean))
  const doneVisits = visitList.filter((v) => v.status === 'done')
  const spentTotal = finance.filter((f) => !f.isPlanned).reduce((s, f) => s + f.amount, 0)
  const balance = trip.received - spentTotal

  const byCat = new Map<string, { plan: number; fact: number }>()
  for (const f of finance) {
    const cur = byCat.get(f.category) || { plan: 0, fact: 0 }
    if (f.isPlanned) cur.plan += f.amount
    else cur.fact += f.amount
    byCat.set(f.category, cur)
  }

  const subject = `Отчёт по командировке: ${trip.title} (${fmtDate(start)} — ${fmtDate(end)})`

  const th = (t: string, align = 'left') =>
    `<th style="text-align:${align};background:${ACCENT};color:#fff;font-size:12px;font-weight:600;padding:7px 8px;border:1px solid ${ACCENT};">${t}</th>`
  const td = (t: string, extra = '') =>
    `<td style="font-size:12px;padding:6px 8px;border:1px solid ${LINE};${extra}">${t}</td>`

  /* --- План по дням --- */
  const daysHtml = days.map((day) => {
    const halves = (['first', 'second'] as const).map((half) => {
      const items = visits.filter((v) => {
        if (!v.date) return false
        const vd = new Date(v.date)
        return vd.getFullYear() === day.getFullYear() && vd.getMonth() === day.getMonth() && vd.getDate() === day.getDate() && v.half === half
      })
      const itemsHtml = items.length === 0
        ? `<div style="color:#c7c9d1;font-size:12px;padding:2px 0;">— свободно —</div>`
        : items.map((v) => {
            if (v.kind === 'road') {
              return `<div style="font-size:12px;font-weight:700;color:${DARK};padding:3px 0;">Дорога: ${esc(v.roadLabel || 'в пути')}</div>`
            }
            const parts: string[] = []
            parts.push(`<div style="font-size:12.5px;font-weight:700;color:${DARK};padding:2px 0;">${v.timeLabel ? esc(v.timeLabel) + ' — ' : ''}${esc(v.companyName || 'Без компании')}${v.city ? ` (${esc(v.city)})` : ''}</div>`)
            if (v.contactNames) parts.push(`<div style="font-size:11.5px;color:${GRAY};">${esc(v.contactNames)}</div>`)
            if (v.outcome) parts.push(`<div style="font-size:11.5px;color:#374151;">${esc(v.outcome)}</div>`)
            else if (v.agenda) parts.push(`<div style="font-size:11.5px;color:${GRAY};">Повестка: ${esc(v.agenda)}</div>`)
            if (v.nextStep) parts.push(`<div style="font-size:11.5px;font-style:italic;color:${ACCENT};">Следующий шаг: ${esc(v.nextStep)}</div>`)
            const st = STATUS_LABEL[v.status] || v.status
            const stColor = v.status === 'done' ? '#6d28d9' : v.status === 'cancelled' ? '#dc2626' : GRAY
            parts.push(`<div style="font-size:10.5px;color:${stColor};text-transform:uppercase;letter-spacing:0.4px;padding-top:1px;">статус: ${st}</div>`)
            return `<div style="margin:4px 0 8px;">${parts.join('')}</div>`
          }).join('')
      return `
        <div style="margin:6px 0 4px 14px;padding-left:12px;border-left:2px solid ${LINE};">
          <div style="font-size:10px;font-weight:700;color:#9ca3af;text-transform:uppercase;letter-spacing:1px;">${half === 'first' ? 'Первая половина дня' : 'Вторая половина дня'}</div>
          ${itemsHtml}
        </div>`
    }).join('')
    return `
      <div style="margin:14px 0 4px;">
        <div style="font-size:13px;font-weight:700;color:${ACCENT};">${WEEKDAYS_RU[day.getDay()]}, ${day.getDate()} ${MONTHS_RU[day.getMonth()]} ${day.getFullYear()}</div>
        ${halves}
      </div>`
  }).join('')

  /* --- Таблица встреч --- */
  const meetingsRows = visitList.map((v, i) => {
    const st = STATUS_LABEL[v.status] || v.status
    const outcome = v.outcome || v.agenda || `Встреча ${st}`
    return `<tr style="background:${i % 2 === 0 ? '#faf8ff' : '#ffffff'};">
      ${td(String(i + 1), 'text-align:center;color:#9ca3af;')}
      ${td(esc(v.city || v.companyCity || ''))}
      ${td(`<b>${esc(v.companyName || '—')}</b>`)}
      ${td(esc(v.contactNames || '—'), `color:${GRAY};`)}
      ${td(`${v.status === 'done' ? '' : `[${st}] `}${esc(outcome)}`)}
    </tr>`
  }).join('')

  /* --- Финансы --- */
  const financeRows = Array.from(byCat.entries()).map(([cat, v]) => {
    const diff = v.plan - v.fact
    return `<tr>
      ${td(esc(cat))}
      ${td(fmtMoney(v.plan), 'text-align:right;')}
      ${td(fmtMoney(v.fact), 'text-align:right;')}
      ${td((diff >= 0 ? '' : '+') + fmtMoney(diff), `text-align:right;color:${diff >= 0 ? '#6d28d9' : '#dc2626'};`)}
    </tr>`
  }).join('')
  const planTotal = Array.from(byCat.values()).reduce((s, x) => s + x.plan, 0)
  const financeTotalRow = `<tr style="background:${ACCENT_LIGHT};font-weight:700;">
    ${td('Итого')}
    ${td(fmtMoney(planTotal), 'text-align:right;')}
    ${td(fmtMoney(spentTotal), 'text-align:right;')}
    ${td('')}
  </tr>`

  const html = `<!DOCTYPE html>
<html lang="ru">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#eceef3;">
  <div style="display:none;max-height:0;overflow:hidden;">${esc(subject)}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eceef3;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="680" cellpadding="0" cellspacing="0" style="max-width:680px;width:100%;background:#ffffff;border-radius:10px;overflow:hidden;box-shadow:0 2px 10px rgba(20,20,40,0.08);">
        <!-- Шапка -->
        <tr><td style="padding:22px 32px 14px;border-bottom:2px solid ${ACCENT};">
          <div style="font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:700;letter-spacing:3px;color:${ACCENT};">АНДРОМЕДА • ОТЧЁТ О КОМАНДИРОВКЕ</div>
          <div style="font-family:Arial,Helvetica,sans-serif;font-size:10px;color:#9ca3af;margin-top:2px;">сформирован ${fmtDate(new Date())}</div>
        </td></tr>
        <!-- Заголовок -->
        <tr><td style="padding:20px 32px 0;">
          <div style="font-family:Arial,Helvetica,sans-serif;font-size:24px;font-weight:800;color:${DARK};line-height:1.2;">${esc(trip.title)}</div>
          <div style="font-family:Arial,Helvetica,sans-serif;font-size:13px;color:${GRAY};margin-top:4px;">${fmtDate(start)} — ${fmtDate(end)}${trip.cities ? ` &nbsp;•&nbsp; ${esc(trip.cities)}` : ''}</div>
          ${trip.goal ? `<div style="font-family:Arial,Helvetica,sans-serif;font-size:12px;color:${GRAY};margin-top:6px;">Цель: ${esc(trip.goal)}</div>` : ''}
          <div style="margin-top:12px;background:${ACCENT_LIGHT};border-radius:8px;padding:9px 14px;font-family:Arial,Helvetica,sans-serif;font-size:12px;font-weight:700;color:${ACCENT};">
            ${uniqueCompanies.size} контрагент(ов) &nbsp;•&nbsp; ${visitList.length} встреч(и) &nbsp;•&nbsp; ${doneVisits.length} состоялось &nbsp;•&nbsp; Потрачено ${fmtMoney(spentTotal)}
          </div>
        </td></tr>
        <!-- План по дням -->
        <tr><td style="padding:10px 32px 0;">
          <div style="font-family:Arial,Helvetica,sans-serif;font-size:17px;font-weight:800;color:${DARK};margin-top:12px;">План по дням</div>
          ${daysHtml || '<div style="color:#9ca3af;font-size:12px;">Дни не заданы</div>'}
        </td></tr>
        <!-- Итоги встреч -->
        <tr><td style="padding:10px 32px 0;">
          <div style="font-family:Arial,Helvetica,sans-serif;font-size:17px;font-weight:800;color:${DARK};margin-top:18px;">Итоги встреч</div>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:8px;">
            <tr>${th('№', 'center')}${th('Город')}${th('Компания')}${th('Контакты')}${th('Итог / комментарий')}</tr>
            ${meetingsRows || `<tr>${td('—', `text-align:center;color:#9ca3af;`)}${td('')}${td('')}${td('')}${td('')}</tr>`}
          </table>
        </td></tr>
        <!-- Финансы -->
        <tr><td style="padding:10px 32px 0;">
          <div style="font-family:Arial,Helvetica,sans-serif;font-size:17px;font-weight:800;color:${DARK};margin-top:18px;">Финансы</div>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:8px;">
            <tr>${th('Категория')}${th('План', 'right')}${th('Факт', 'right')}${th('Отклонение', 'right')}</tr>
            ${financeRows}
            ${financeTotalRow}
          </table>
          <div style="font-family:Arial,Helvetica,sans-serif;font-size:12.5px;color:${DARK};margin-top:10px;line-height:1.6;">
            Получено: <b>${fmtMoney(trip.received)}</b><br>
            Потрачено: <b>${fmtMoney(spentTotal)}</b><br>
            <span style="font-weight:700;color:${balance >= 0 ? '#6d28d9' : '#dc2626'};">${balance >= 0 ? `Остаток: ${fmtMoney(balance)}` : `Мне должны: ${fmtMoney(-balance)}`}</span>
          </div>
        </td></tr>
        <!-- Подвал -->
        <tr><td style="padding:18px 32px 24px;">
          <div style="border-top:1px solid ${LINE};margin-top:16px;padding-top:12px;font-family:Arial,Helvetica,sans-serif;font-size:10px;color:#9ca3af;">
            АНДРОМЕДА — кокпит командировок • отчёт отправлен автоматически
          </div>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`

  return { html, subject }
}
