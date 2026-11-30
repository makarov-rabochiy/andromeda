import { db } from '@/lib/db'
import { bad } from '@/lib/api-helpers'

export const dynamic = 'force-dynamic'

const MONTHS_RU = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
const WEEKDAYS_RU = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота']
const VIOLET = '#7c3aed'
const VIOLET_LIGHT = '#ede9fe'
const GRAY = '#6b7280'
const DARK = '#111827'

function fmtMoney(n: number) {
  return Math.round(n).toLocaleString('ru-RU').replace(/\u00a0/g, ' ') + ' \u20bd'
}
function fmtDate(d: Date) {
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`
}

let pdfmakeInstance: any = null
async function getPdfmake() {
  if (pdfmakeInstance) return pdfmakeInstance
  const mod: any = await import('pdfmake')
  const pdfmake = mod.default ?? mod
  const vfsMod: any = await import('pdfmake/build/vfs_fonts')
  const vfs = vfsMod.default?.default ?? vfsMod.default ?? vfsMod
  for (const [name, content] of Object.entries(vfs as Record<string, string>)) {
    pdfmake.sharedVirtualfs.writeFileSync(name, Buffer.from(content, 'base64'))
  }
  pdfmake.setUrlAccessPolicy(() => false)
  pdfmake.setLocalAccessPolicy(() => false)
  pdfmake.setFonts({
    Roboto: {
      normal: 'Roboto-Regular.ttf',
      bold: 'Roboto-Medium.ttf',
      italics: 'Roboto-Italic.ttf',
      bolditalics: 'Roboto-MediumItalic.ttf',
    },
  })
  pdfmakeInstance = pdfmake
  return pdfmake
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const trip = await db.trip.findUnique({
    where: { id },
    include: {
      visits: {
        include: { company: { select: { id: true, name: true, city: true } } },
        orderBy: [{ date: 'asc' }, { order: 'asc' }],
      },
      finance: { include: { company: { select: { id: true, name: true } } } },
    },
  })
  if (!trip) return bad('Поездка не найдена', 404)

  // Контакты визитов
  const contactIds = new Set<string>()
  for (const v of trip.visits) {
    try {
      for (const cid of JSON.parse(v.contactIds || '[]') as string[]) contactIds.add(cid)
    } catch { /* ignore */ }
  }
  const contacts = contactIds.size
    ? await db.contact.findMany({ where: { id: { in: Array.from(contactIds) } } })
    : []
  const contactMap = new Map(contacts.map((c) => [c.id, c]))
  const contactName = (v: typeof trip.visits[number]) => {
    try {
      const ids = JSON.parse(v.contactIds || '[]') as string[]
      return ids.map((cid) => contactMap.get(cid)).filter(Boolean).map((c) => `${c!.name}${c!.position ? ` (${c!.position})` : ''}`).join('; ')
    } catch { return '' }
  }

  const start = new Date(trip.dateStart)
  const end = new Date(trip.dateEnd)
  const days: Date[] = []
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) days.push(new Date(d))

  const visitList = trip.visits.filter((v) => v.kind === 'visit')
  const uniqueCompanies = new Set(visitList.map((v) => v.companyId).filter(Boolean))
  const doneVisits = visitList.filter((v) => v.status === 'done')

  // ===== Финансы =====
  const plannedByCat = new Map<string, number>()
  const actualByCat = new Map<string, number>()
  for (const f of trip.finance) {
    if (f.isPlanned) plannedByCat.set(f.category, (plannedByCat.get(f.category) || 0) + f.amount)
    else actualByCat.set(f.category, (actualByCat.get(f.category) || 0) + f.amount)
  }
  const categories = Array.from(new Set([...plannedByCat.keys(), ...actualByCat.keys()]))
  const spentTotal = trip.finance.filter((f) => !f.isPlanned).reduce((s, f) => s + f.amount, 0)
  const balance = trip.received - spentTotal

  const statusLabel: Record<string, string> = {
    planned: 'запланирован',
    confirmed: 'подтверждён',
    done: 'состоялся',
    moved: 'перенесён',
    cancelled: 'отменён',
  }

  // ===== Документ =====
  const content: any[] = []

  // Шапка
  content.push({
    columns: [
      { text: 'АНДРОМЕДА', fontSize: 11, bold: true, color: VIOLET, characterSpacing: 3 },
      { text: `Отчёт от ${fmtDate(new Date())}`, alignment: 'right', fontSize: 9, color: GRAY },
    ],
    margin: [0, 0, 0, 6],
  })
  content.push({ text: trip.title, fontSize: 24, bold: true, color: DARK, margin: [0, 0, 0, 4] })
  content.push({
    text: [
      `${fmtDate(start)} — ${fmtDate(end)}`,
      trip.cities ? `  •  ${trip.cities}` : '',
    ],
    fontSize: 12,
    color: GRAY,
    margin: [0, 0, 0, 4],
  })
  if (trip.goal) {
    content.push({ text: `Цель: ${trip.goal}`, fontSize: 10, color: GRAY, margin: [0, 0, 0, 8] })
  }

  // Сводка
  content.push({
    table: {
      widths: ['*'],
      body: [[
        {
          text: `${uniqueCompanies.size} контрагент(ов)  •  ${visitList.length} встреч(и)  •  ${doneVisits.length} состоялось  •  Потрачено ${fmtMoney(spentTotal)}`,
          fontSize: 10,
          color: VIOLET,
          bold: true,
        },
      ]],
    },
    layout: {
      fillColor: () => VIOLET_LIGHT,
      paddingTop: () => 8, paddingBottom: () => 8,
      paddingLeft: () => 10, paddingRight: () => 10,
      hLineColor: () => 'transparent',
      vLineColor: () => 'transparent',
    },
    margin: [0, 4, 0, 16],
  })

  // ===== 1. План по дням =====
  content.push({ text: 'План по дням', fontSize: 16, bold: true, color: DARK, margin: [0, 0, 0, 8] })

  for (const day of days) {
    const wd = WEEKDAYS_RU[day.getDay()]
    content.push({
      text: `${wd}, ${day.getDate()} ${MONTHS_RU[day.getMonth()]} ${day.getFullYear()}`,
      fontSize: 12,
      bold: true,
      color: VIOLET,
      margin: [0, 10, 0, 4],
    })
    for (const half of ['first', 'second'] as const) {
      const halfLabel = half === 'first' ? 'Первая половина дня' : 'Вторая половина дня'
      const items = trip.visits.filter((v) => {
        if (!v.date) return false
        const vd = new Date(v.date)
        return vd.getFullYear() === day.getFullYear() && vd.getMonth() === day.getMonth() && vd.getDate() === day.getDate() && v.half === half
      })
      const rows: any[] = [
        { text: halfLabel, fontSize: 8, color: GRAY, characterSpacing: 2, margin: [0, 6, 0, 2] },
      ]
      if (items.length === 0) {
        rows.push({ text: '— свободно —', fontSize: 10, color: '#d1d5db', margin: [0, 0, 0, 2] })
      }
      for (const v of items) {
        if (v.kind === 'road') {
          rows.push({ text: `Дорога: ${v.roadLabel || 'в пути'}`, fontSize: 10, bold: true, color: DARK, margin: [0, 0, 0, 4] })
        } else {
          const lines: any[] = [
            {
              text: `${v.timeLabel ? v.timeLabel + ' — ' : ''}${v.company?.name || 'Без компании'}${v.city ? ` (${v.city})` : ''}`,
              fontSize: 10.5,
              bold: true,
              color: DARK,
            },
          ]
          const cn = contactName(v)
          if (cn) lines.push({ text: cn, fontSize: 9, color: GRAY })
          if (v.outcome) lines.push({ text: v.outcome, fontSize: 9, color: '#374151' })
          else if (v.agenda) lines.push({ text: `Повестка: ${v.agenda}`, fontSize: 9, color: GRAY })
          if (v.nextStep) lines.push({ text: `Следующий шаг: ${v.nextStep}`, fontSize: 9, italics: true, color: VIOLET })
          const st = statusLabel[v.status] || v.status
          lines.push({ text: `Статус: ${st}`, fontSize: 8, color: v.status === 'done' ? '#059669' : v.status === 'cancelled' ? '#dc2626' : GRAY })
          rows.push({ stack: lines, margin: [0, 0, 0, 6] })
        }
      }
      content.push({ stack: rows, marginLeft: 12 })
    }
  }

  // ===== 2. Итоги встреч =====
  content.push({ text: 'Итоги встреч', fontSize: 16, bold: true, color: DARK, margin: [0, 16, 0, 8], pageBreak: 'before' })
  const tableBody: any[][] = [
    [
      { text: '№', bold: true, color: 'white', fillColor: VIOLET, fontSize: 9 },
      { text: 'Город', bold: true, color: 'white', fillColor: VIOLET, fontSize: 9 },
      { text: 'Компания', bold: true, color: 'white', fillColor: VIOLET, fontSize: 9 },
      { text: 'Контакты', bold: true, color: 'white', fillColor: VIOLET, fontSize: 9 },
      { text: 'Итог / комментарий', bold: true, color: 'white', fillColor: VIOLET, fontSize: 9 },
    ],
  ]
  let idx = 1
  for (const v of visitList) {
    const st = statusLabel[v.status] || v.status
    const outcome = v.outcome || v.agenda || `Встреча ${st}`
    tableBody.push([
      { text: `${idx++}.`, fontSize: 9, alignment: 'center', color: GRAY },
      { text: v.city || v.company?.city || '', fontSize: 9 },
      { text: v.company?.name || '—', fontSize: 9, bold: true },
      { text: contactName(v) || '—', fontSize: 8.5, color: GRAY },
      { text: `${v.status === 'done' ? '' : `[${st}] `}${outcome}`, fontSize: 8.5 },
    ])
  }
  content.push({
    table: {
      headerRows: 1,
      widths: [22, 62, 110, 130, '*'],
      body: tableBody,
    },
    layout: {
      fillColor: (rowIndex: number) => (rowIndex === 0 ? VIOLET : rowIndex % 2 === 0 ? VIOLET_LIGHT : 'white'),
      hLineColor: () => '#e5e7eb',
      vLineColor: () => '#e5e7eb',
      paddingTop: () => 5, paddingBottom: () => 5,
      paddingLeft: () => 5, paddingRight: () => 5,
    },
  })

  // ===== 3. Финансы =====
  content.push({ text: 'Финансы', fontSize: 16, bold: true, color: DARK, margin: [0, 18, 0, 8] })
  const finBody: any[][] = [
    [
      { text: 'Категория', bold: true, color: 'white', fillColor: VIOLET, fontSize: 9 },
      { text: 'План', bold: true, color: 'white', fillColor: VIOLET, fontSize: 9, alignment: 'right' },
      { text: 'Факт', bold: true, color: 'white', fillColor: VIOLET, fontSize: 9, alignment: 'right' },
      { text: 'Отклонение', bold: true, color: 'white', fillColor: VIOLET, fontSize: 9, alignment: 'right' },
    ],
  ]
  for (const cat of categories) {
    const plan = plannedByCat.get(cat) || 0
    const fact = actualByCat.get(cat) || 0
    const diff = plan - fact
    finBody.push([
      { text: cat, fontSize: 9.5 },
      { text: fmtMoney(plan), fontSize: 9.5, alignment: 'right' },
      { text: fmtMoney(fact), fontSize: 9.5, alignment: 'right' },
      { text: (diff >= 0 ? '' : '+') + fmtMoney(diff), fontSize: 9.5, alignment: 'right', color: diff >= 0 ? '#059669' : '#dc2626' },
    ])
  }
  finBody.push([
    { text: 'Итого', bold: true, fontSize: 10 },
    { text: fmtMoney(Array.from(plannedByCat.values()).reduce((s, x) => s + x, 0)), bold: true, fontSize: 10, alignment: 'right' },
    { text: fmtMoney(spentTotal), bold: true, fontSize: 10, alignment: 'right' },
    { text: '', fontSize: 10 },
  ])
  content.push({
    table: { headerRows: 1, widths: ['*', 90, 90, 90], body: finBody },
    layout: {
      fillColor: (rowIndex: number) => (rowIndex === 0 ? VIOLET : rowIndex === finBody.length - 1 ? VIOLET_LIGHT : 'white'),
      hLineColor: () => '#e5e7eb',
      vLineColor: () => '#e5e7eb',
      paddingTop: () => 5, paddingBottom: () => 5,
      paddingLeft: () => 6, paddingRight: () => 6,
    },
  })

  const finLines: any[] = [
    { text: `Получено: ${fmtMoney(trip.received)}`, fontSize: 10.5, margin: [0, 8, 0, 2] },
    { text: `Потрачено: ${fmtMoney(spentTotal)}`, fontSize: 10.5, margin: [0, 0, 0, 2] },
  ]
  if (balance >= 0) {
    finLines.push({ text: `Остаток: ${fmtMoney(balance)}`, fontSize: 10.5, bold: true, color: '#059669', margin: [0, 0, 0, 2] })
  } else {
    finLines.push({ text: `Мне должны: ${fmtMoney(-balance)}`, fontSize: 10.5, bold: true, color: '#dc2626', margin: [0, 0, 0, 2] })
  }
  content.push({ stack: finLines })

  const docDefinition = {
    pageSize: 'A4' as const,
    pageMargins: [40, 48, 40, 56],
    content,
    defaultStyle: { font: 'Roboto', fontSize: 10, color: DARK },
    footer: (currentPage: number, pageCount: number) => ({
      columns: [
        { text: 'АНДРОМЕДА • CRM для командировок', fontSize: 8, color: GRAY },
        { text: `стр. ${currentPage} из ${pageCount}`, alignment: 'right' as const, fontSize: 8, color: GRAY },
      ],
      margin: [40, 0, 40, 0],
    }),
  }

  const pdfmake = await getPdfmake()
  const doc = pdfmake.createPdf(docDefinition)
  const buf: Buffer = await doc.getBuffer()

  const filename = encodeURIComponent(`Отчёт — ${trip.title}.pdf`)
  return new Response(new Uint8Array(buf), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename*=UTF-8''${filename}`,
    },
  })
}
