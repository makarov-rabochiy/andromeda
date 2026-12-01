import { db } from '@/lib/db'
import { ok, requireAuth } from '@/lib/api-helpers'
import type { AnalyticsData } from '@/lib/types'

const MONTHS_RU = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']
const WEEKDAYS_RU = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']

export async function GET() {
  const denied = await requireAuth()
  if (denied) return denied
  const [stages, visits, trips] = await Promise.all([
    db.stage.findMany({ orderBy: { order: 'asc' }, include: { _count: { select: { companies: true } } } }),
    db.visit.findMany(),
    db.trip.findMany({ include: { visits: true }, orderBy: { dateStart: 'desc' }, take: 12 }),
  ])

  const funnel = stages.map((s) => ({
    name: s.name,
    count: s._count.companies,
    isWon: s.isWon,
    isLost: s.isLost,
    color: s.color,
  }))

  // Визиты по месяцам (последние 8 месяцев)
  const now = new Date()
  const monthKeys: { key: string; label: string }[] = []
  for (let i = 7; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    monthKeys.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: `${MONTHS_RU[d.getMonth()]} ${String(d.getFullYear()).slice(2)}` })
  }
  const visitsByMonth = monthKeys.map(({ key, label }) => {
    const rows = visits.filter((v) => {
      if (!v.date || v.kind !== 'visit') return false
      const d = new Date(v.date)
      return `${d.getFullYear()}-${d.getMonth()}` === key
    })
    return { month: label, total: rows.length, done: rows.filter((v) => v.status === 'done').length }
  })

  // Города
  const cityMap = new Map<string, { total: number; done: number }>()
  for (const v of visits) {
    if (v.kind !== 'visit') continue
    const city = v.city || '—'
    const cur = cityMap.get(city) || { total: 0, done: 0 }
    cur.total++
    if (v.status === 'done') cur.done++
    cityMap.set(city, cur)
  }
  const cities = Array.from(cityMap.entries())
    .map(([city, c]) => ({ city, ...c }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 10)

  // Топ компаний
  const compMap = new Map<string, number>()
  for (const v of visits) {
    if (v.kind !== 'visit' || !v.companyId) continue
    compMap.set(v.companyId, (compMap.get(v.companyId) || 0) + 1)
  }
  const companies = await db.company.findMany({ where: { id: { in: Array.from(compMap.keys()) } } })
  const topCompanies = companies
    .map((c) => ({ name: c.name, count: compMap.get(c.id) || 0 }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8)

  // Успешность
  const plannedAll = visits.filter((v) => v.kind === 'visit')
  const doneAll = plannedAll.filter((v) => v.status === 'done')

  // По поездкам
  const tripRates = trips.map((t) => {
    const vs = t.visits.filter((v) => v.kind === 'visit')
    const done = vs.filter((v) => v.status === 'done').length
    return { id: t.id, title: t.title, visits: vs.length, done, rate: vs.length ? Math.round((done / vs.length) * 100) : 0 }
  })

  // Дни недели
  const weekday = WEEKDAYS_RU.map((day, idx) => ({
    day,
    count: visits.filter((v) => {
      if (!v.date || v.kind !== 'visit') return false
      const d = new Date(v.date).getDay()
      return ((d + 6) % 7) === idx
    }).length,
  }))

  const data: AnalyticsData = {
    funnel,
    visitsByMonth,
    cities,
    topCompanies,
    successRate: { planned: plannedAll.length, done: doneAll.length, rate: plannedAll.length ? Math.round((doneAll.length / plannedAll.length) * 100) : 0 },
    trips: tripRates,
    weekday,
  }
  return ok(data)
}
