import { db } from '@/lib/db'
import { ok, requireAuth } from '@/lib/api-helpers'
import type { DashboardData, Notification } from '@/lib/types'

export async function GET() {
  const denied = await requireAuth()
  if (denied) return denied
  const now = new Date()
  const startOfWeek = new Date(now)
  startOfWeek.setHours(0, 0, 0, 0)
  startOfWeek.setDate(startOfWeek.getDate() - ((startOfWeek.getDay() + 6) % 7))
  const endOfWeek = new Date(startOfWeek)
  endOfWeek.setDate(endOfWeek.getDate() + 7)

  const [companiesCount, activeTripsCount, visitsAll, tasksAll, companies, stages] = await Promise.all([
    db.company.count(),
    db.trip.count({ where: { status: { in: ['planning', 'approved', 'active'] } } }),
    db.visit.findMany({ include: { company: { select: { id: true, name: true, city: true } } } }),
    db.task.findMany({ where: { done: false }, include: { company: { select: { id: true, name: true } } }, orderBy: { dueAt: 'asc' } }),
    db.company.findMany({ include: { stage: true }, orderBy: { lastTouchAt: 'asc' } }),
    db.stage.findMany({ orderBy: { order: 'asc' }, include: { _count: { select: { companies: true } } } }),
  ])

  const weekVisits = visitsAll
    .filter((v) => v.date && new Date(v.date) >= startOfWeek && new Date(v.date) < endOfWeek && v.kind === 'visit')
    .sort((a, b) => new Date(a.date!).getTime() - new Date(b.date!).getTime())

  const overdueTasks = tasksAll.filter((t) => t.dueAt && new Date(t.dueAt) < now)
  const dueSoonTasks = tasksAll.filter((t) => {
    if (!t.dueAt) return false
    const d = new Date(t.dueAt)
    return d >= now && d < new Date(now.getTime() + 2 * 86400000)
  })

  const doneVisitsTotal = visitsAll.filter((v) => v.kind === 'visit' && v.status === 'done').length
  const plannedVisitsTotal = visitsAll.filter((v) => v.kind === 'visit').length

  const futureTrips = await db.trip.findMany({
    where: { dateEnd: { gte: now } },
    orderBy: { dateStart: 'asc' },
    include: { visits: true },
  })
  const nextTripRaw = futureTrips[0] || null
  let nextTrip: DashboardData['nextTrip'] = null
  if (nextTripRaw) {
    const visitCount = nextTripRaw.visits.filter((v) => v.kind === 'visit').length
    const confirmed = nextTripRaw.visits.filter((v) => v.kind === 'visit' && (v.status === 'confirmed' || v.status === 'done')).length
    const daysLeft = Math.ceil((new Date(nextTripRaw.dateStart).getTime() - now.getTime()) / 86400000)
    nextTrip = { ...nextTripRaw, _count: { visits: visitCount }, visitCount, confirmed, daysLeft }
  }

  const coolingCompanies = companies
    .filter((c) => {
      const days = Math.floor((now.getTime() - new Date(c.lastTouchAt).getTime()) / 86400000)
      return days >= 60 && !c.stage?.isLost
    })
    .slice(0, 6)
    .map((c) => ({ ...c, stage: c.stage ?? null }))

  const funnel = stages.map((s) => ({ stage: { ...s }, count: s._count.companies }))

  // Уведомления
  const notifications: Notification[] = []
  for (const t of overdueTasks.slice(0, 10)) {
    notifications.push({ id: `task-${t.id}`, kind: 'overdue_task', title: `Просрочено: ${t.title}`, refId: t.companyId || undefined })
  }
  for (const t of dueSoonTasks.slice(0, 5)) {
    notifications.push({ id: `due-${t.id}`, kind: 'due_task', title: `Срок подходит: ${t.title}` })
  }
  for (const tr of futureTrips.slice(0, 3)) {
    const daysToStart = Math.ceil((new Date(tr.dateStart).getTime() - now.getTime()) / 86400000)
    if (daysToStart <= 7 && daysToStart >= 0) {
      const unconf = tr.visits.filter((v) => v.kind === 'visit' && v.status === 'planned').length
      notifications.push({ id: `trip-${tr.id}`, kind: 'trip_soon', title: `«${tr.title}» через ${daysToStart} дн.`, detail: unconf ? `${unconf} визитов не подтверждено` : 'Все визиты подтверждены', refId: tr.id })
    }
  }
  for (const v of visitsAll) {
    if (!v.date || v.kind !== 'visit' || v.status !== 'planned') continue
    const days = Math.ceil((new Date(v.date).getTime() - now.getTime()) / 86400000)
    if (days >= 0 && days <= 3) {
      notifications.push({ id: `visit-${v.id}`, kind: 'visit_unconfirmed', title: `Не подтверждён: ${v.company?.name ?? 'визит'}`, detail: days === 0 ? 'сегодня' : `через ${days} дн.`, refId: v.tripId || undefined })
    }
  }
  for (const c of companies) {
    const days = Math.floor((now.getTime() - new Date(c.lastTouchAt).getTime()) / 86400000)
    if (days >= 90 && !c.stage?.isLost && c.stage?.isWon) {
      notifications.push({ id: `cool-${c.id}`, kind: 'company_cooling', title: `Клиент остывает: ${c.name}`, detail: `${days} дней без касаний`, refId: c.id })
    }
  }

  const data: DashboardData = {
    kpi: {
      companies: companiesCount,
      activeTrips: activeTripsCount,
      weekVisits: weekVisits.length,
      overdueTasks: overdueTasks.length,
      doneVisitsTotal,
      successRate: plannedVisitsTotal ? Math.round((doneVisitsTotal / plannedVisitsTotal) * 100) : 0,
    },
    nextTrip,
    weekVisits: weekVisits.map((v) => ({ ...v, daysLeft: Math.ceil((new Date(v.date!).getTime() - now.getTime()) / 86400000) })),
    overdueTasks: overdueTasks.slice(0, 10),
    coolingCompanies,
    funnel,
    notifications: notifications.slice(0, 15),
  }
  return ok(data)
}
