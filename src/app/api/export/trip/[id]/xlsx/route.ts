import { db } from '@/lib/db'
import { bad, requireAuth } from '@/lib/api-helpers'
import { Workbook } from 'exceljs'

export const dynamic = 'force-dynamic'

const MONTHS_RU = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
const WEEKDAYS_RU = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота']
const VIOLET = 'FF7C3AED'
const VIOLET_LIGHT = 'FFEDE9FE'
const BORDER = 'FFE5E7EB'
const MONEY_FMT = '#,##0.00\\ "₽"'

function fmtDate(d: Date) {
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  const trip = await db.trip.findUnique({
    where: { id },
    include: {
      visits: {
        include: { company: { select: { id: true, name: true, city: true } } },
        orderBy: [{ date: 'asc' }, { order: 'asc' }],
      },
      finance: { include: { company: { select: { id: true, name: true } } }, orderBy: { createdAt: 'asc' } },
    },
  })
  if (!trip) return bad('Поездка не найдена', 404)

  // Контакты
  const contactIds = new Set<string>()
  for (const v of trip.visits) {
    try { for (const cid of JSON.parse(v.contactIds || '[]') as string[]) contactIds.add(cid) } catch { /* noop */ }
  }
  const contacts = contactIds.size ? await db.contact.findMany({ where: { id: { in: Array.from(contactIds) } } }) : []
  const contactMap = new Map(contacts.map((c) => [c.id, c]))
  const contactName = (v: typeof trip.visits[number]) => {
    try {
      const ids = JSON.parse(v.contactIds || '[]') as string[]
      return ids.map((cid) => contactMap.get(cid)).filter(Boolean).map((c) => `${c!.name}${c!.position ? ` (${c!.position})` : ''}`).join('; ')
    } catch { return '' }
  }

  const wb = new Workbook()
  wb.creator = 'АНДРОМЕДА'
  wb.created = new Date()

  const thin = { style: 'thin' as const, color: { argb: BORDER } }
  const border = { top: thin, left: thin, bottom: thin, right: thin }

  // ================= ЛИСТ 1: РАСХОДЫ (план) =================
  const ws1 = wb.addWorksheet('Расходы', { views: [{ state: 'frozen', ySplit: 3 }] })
  ws1.columns = [
    { width: 24 }, { width: 16 }, { width: 14 }, { width: 14 }, { width: 14 }, { width: 22 }, { width: 12 }, { width: 16 }, { width: 16 },
  ]
  const start = new Date(trip.dateStart)
  const end = new Date(trip.dateEnd)
  ws1.mergeCells('A1:C1')
  const c1 = ws1.getCell('A1')
  c1.value = `${fmtDate(start)} — ${fmtDate(end)}  •  ${trip.cities || trip.title}`
  c1.font = { bold: true, size: 12, color: { argb: 'FF111827' } }

  const planCats = ['Топливо', 'Гостиница', 'Суточные', 'Представительские', 'Другое']
  const plannedByCat = new Map<string, number>()
  const actualByCat = new Map<string, number>()
  for (const f of trip.finance) {
    if (f.isPlanned) plannedByCat.set(f.category, (plannedByCat.get(f.category) || 0) + f.amount)
    else actualByCat.set(f.category, (actualByCat.get(f.category) || 0) + f.amount)
  }
  const spentTotal = trip.finance.filter((f) => !f.isPlanned).reduce((s, f) => s + f.amount, 0)
  const balance = trip.received - spentTotal

  const header1 = ['Получено', 'Топливо', 'Гостиница', 'Суточные', 'Представительские', 'Другое', 'Итого потрачено', 'Остаток']
  const hr1 = ws1.getRow(3)
  header1.forEach((h, i) => {
    const cell = hr1.getCell(i + 2)
    cell.value = h
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: VIOLET } }
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
    cell.border = border
  })
  const vr1 = ws1.getRow(4)
  const vals1 = [
    trip.received,
    ...planCats.map((c) => plannedByCat.get(c) || 0),
    spentTotal,
    balance,
  ]
  vals1.forEach((v, i) => {
    const cell = vr1.getCell(i + 2)
    cell.value = v
    cell.numFmt = MONEY_FMT
    cell.font = { bold: i === 0 || i >= 6 }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: i === 7 ? VIOLET_LIGHT : 'FFFFFFFF' } }
    cell.border = border
  })
  if (balance < 0) {
    const row = ws1.getRow(5)
    const cell = row.getCell(2)
    cell.value = `Мне должны: ${Math.round(-balance).toLocaleString('ru-RU')} ₽`
    cell.font = { bold: true, color: { argb: 'FFDC2626' } }
  }
  // Детали плана
  let detailRow = 6
  ws1.getCell(`A${detailRow}`).value = 'Детали расходов (факт):'
  ws1.getCell(`A${detailRow}`).font = { bold: true, color: { argb: 'FF6B7280' }, size: 10 }
  detailRow++
  for (const f of trip.finance.filter((x) => !x.isPlanned)) {
    ws1.getCell(`A${detailRow}`).value = `${f.category}: ${f.name}${f.company ? ` — ${f.company.name}` : ''}`
    ws1.getCell(`A${detailRow}`).font = { size: 10, color: { argb: 'FF374151' } }
    ws1.getCell(`B${detailRow}`).value = f.amount
    ws1.getCell(`B${detailRow}`).numFmt = MONEY_FMT
    detailRow++
  }

  // ================= ЛИСТ 2: ИТОГИ (факт по категориям) =================
  const ws2 = wb.addWorksheet('Итоги')
  ws2.columns = [{ width: 42 }, { width: 16 }]
  let r = 1
  const categories = Array.from(new Set([...plannedByCat.keys(), ...actualByCat.keys()]))
  for (const cat of categories) {
    const items = trip.finance.filter((f) => !f.isPlanned && f.category === cat)
    const hcell = ws2.getCell(`A${r}`)
    hcell.value = cat
    hcell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    hcell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: VIOLET } }
    ws2.getCell(`B${r}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: VIOLET } }
    ws2.getCell(`A${r}`).border = border
    ws2.getCell(`B${r}`).border = border
    r++
    for (const item of items) {
      ws2.getCell(`A${r}`).value = `${item.name}${item.company ? ` (${item.company.name})` : ''}`
      ws2.getCell(`A${r}`).font = { size: 10 }
      ws2.getCell(`B${r}`).value = item.amount
      ws2.getCell(`B${r}`).numFmt = MONEY_FMT
      ws2.getCell(`A${r}`).border = border
      ws2.getCell(`B${r}`).border = border
      r++
    }
    const tcell = ws2.getCell(`A${r}`)
    tcell.value = `Итого — ${cat}`
    tcell.font = { bold: true, size: 10 }
    const tv = ws2.getCell(`B${r}`)
    tv.value = items.reduce((s, x) => s + x.amount, 0)
    tv.numFmt = MONEY_FMT
    tv.font = { bold: true, size: 10 }
    tcell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: VIOLET_LIGHT } }
    tv.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: VIOLET_LIGHT } }
    tcell.border = border
    tv.border = border
    r += 2
  }
  const summary: [string, number, string][] = [
    ['Получено', trip.received, 'FF111827'],
    ['Потрачено', spentTotal, 'FF111827'],
  ]
  if (balance >= 0) summary.push(['Остаток', balance, 'FF059669'])
  else summary.push(['Мне должны', -balance, 'FFDC2626'])
  for (const [label, val, color] of summary) {
    const lc = ws2.getCell(`A${r}`)
    lc.value = label
    lc.font = { bold: true, size: 11, color: { argb: color } }
    const vc = ws2.getCell(`B${r}`)
    vc.value = val
    vc.numFmt = MONEY_FMT
    vc.font = { bold: true, size: 11, color: { argb: color } }
    r++
  }

  // ================= ЛИСТ 3: ВИЗИТЫ (план по дням) =================
  const ws3 = wb.addWorksheet('Визиты')
  ws3.columns = [{ width: 26 }, { width: 18 }, { width: 8 }, { width: 30 }, { width: 14 }, { width: 32 }, { width: 14 }, { width: 50 }]
  const header3 = ['День', 'Половина дня', 'Время', 'Компания / дорога', 'Город', 'Контакты', 'Статус', 'Итог / повестка']
  const hr3 = ws3.getRow(1)
  header3.forEach((h, i) => {
    const cell = hr3.getCell(i + 1)
    cell.value = h
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: VIOLET } }
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }
    cell.border = border
  })
  ws3.views = [{ state: 'frozen', ySplit: 1 }]

  const days: Date[] = []
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) days.push(new Date(d))
  let rowIdx = 2
  const statusLabel: Record<string, string> = { planned: 'Запланирован', confirmed: 'Подтверждён', done: 'Состоялся', moved: 'Перенесён', cancelled: 'Отменён' }
  for (const day of days) {
    const dayName = `${WEEKDAYS_RU[day.getDay()]}, ${day.getDate()} ${MONTHS_RU[day.getMonth()]}`
    for (const half of ['first', 'second'] as const) {
      const items = trip.visits.filter((v) => {
        if (!v.date) return false
        const vd = new Date(v.date)
        return vd.getFullYear() === day.getFullYear() && vd.getMonth() === day.getMonth() && vd.getDate() === day.getDate() && v.half === half
      })
      if (!items.length) continue
      for (const v of items) {
        const row = ws3.getRow(rowIdx)
        row.getCell(1).value = dayName
        row.getCell(2).value = half === 'first' ? '1-я половина' : '2-я половина'
        row.getCell(3).value = v.timeLabel || ''
        row.getCell(4).value = v.kind === 'road' ? `Дорога: ${v.roadLabel || 'в пути'}` : v.company?.name || '—'
        row.getCell(5).value = v.city || v.company?.city || ''
        row.getCell(6).value = v.kind === 'road' ? '' : contactName(v)
        row.getCell(7).value = statusLabel[v.status] || v.status
        row.getCell(8).value = v.outcome || v.agenda || ''
        for (let i = 1; i <= 8; i++) {
          const cell = row.getCell(i)
          cell.border = border
          cell.alignment = { vertical: 'top', wrapText: true }
          if (v.kind === 'road') cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: VIOLET_LIGHT } }
        }
        rowIdx++
      }
    }
  }

  const buf = await wb.xlsx.writeBuffer()
  const filename = encodeURIComponent(`Финансы — ${trip.title}.xlsx`)
  return new Response(new Uint8Array(buf as ArrayBuffer), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename*=UTF-8''${filename}`,
    },
  })
}
