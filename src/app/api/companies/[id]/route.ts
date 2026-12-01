import { db } from '@/lib/db'
import { ok, bad, parseBody, logActivity, touchCompany, requireAuth } from '@/lib/api-helpers'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  const company = await db.company.findUnique({
    where: { id },
    include: {
      stage: true,
      contacts: { orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }] },
      activities: { orderBy: { at: 'desc' }, take: 50 },
      pages: { orderBy: { updatedAt: 'desc' } },
      tasks: { where: { done: false }, orderBy: { dueAt: 'asc' } },
      visits: { orderBy: { date: 'desc' }, take: 30 },
    },
  })
  if (!company) return bad('Компания не найдена', 404)

  const files = await db.fileItem.findMany({
    where: { OR: [{ relatedType: 'company', relatedId: id }] },
    orderBy: { createdAt: 'desc' },
  })

  const visitsDone = company.visits.filter((v) => v.status === 'done')
  const lastVisit = visitsDone.reduce<Date | null>((acc, v) => {
    if (!v.date) return acc
    return !acc || v.date > acc ? v.date : acc
  }, null)
  const daysSinceTouch = Math.floor((Date.now() - new Date(company.lastTouchAt).getTime()) / 86400000)

  const trendMap = new Map<string, number>()
  const now = new Date()
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    trendMap.set(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, 0)
  }
  for (const v of company.visits) {
    if (!v.date) continue
    const d = new Date(v.date)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    if (trendMap.has(key)) trendMap.set(key, (trendMap.get(key) || 0) + 1)
  }

  const insights = {
    visitsCount: company.visits.length,
    doneVisits: visitsDone.length,
    lastVisitAt: lastVisit ? lastVisit.toISOString() : null,
    daysSinceTouch,
    contactsCount: company.contacts.length,
    hasDecisionMaker: company.contacts.some((c) => c.role === 'ЛПР'),
    openTasks: company.tasks.length,
    trend: Array.from(trendMap.entries()).map(([month, count]) => ({ month, count })),
  }

  return ok({ ...company, files, insights })
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  const body = await parseBody<{
    name?: string; city?: string; industry?: string; website?: string; address?: string
    priority?: number; tags?: string; notes?: string; stageId?: string | null
  }>(req)
  const data: Record<string, unknown> = {}
  for (const k of ['name', 'city', 'industry', 'website', 'address', 'tags', 'notes'] as const) {
    if (body[k] !== undefined) data[k] = body[k]
  }
  if (body.priority !== undefined) data.priority = body.priority
  if (body.stageId !== undefined) data.stageId = body.stageId

  const before = await db.company.findUnique({ where: { id }, include: { stage: true } })
  if (!before) return bad('Компания не найдена', 404)

  const company = await db.company.update({
    where: { id },
    data,
    include: { stage: true, _count: { select: { contacts: true, visits: true } } },
  })

  if (body.stageId !== undefined && body.stageId !== before.stageId) {
    await logActivity({
      type: 'stage',
      title: `Стадия: ${before.stage?.name ?? '—'} → ${company.stage?.name ?? '—'}`,
      companyId: id,
    })
    await touchCompany(id)
  }
  return ok(company)
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  await db.company.delete({ where: { id } }).catch(() => null)
  return ok({ deleted: true })
}
