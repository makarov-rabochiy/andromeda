import { db } from '@/lib/db'
import { ok, bad, parseBody, logActivity, touchCompany, requireAuth } from '@/lib/api-helpers'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  const body = await parseBody<{
    tripId?: string; companyId?: string; city?: string; contactIds?: string[]
    date?: string | null; half?: string; timeLabel?: string; kind?: string; roadLabel?: string
    agenda?: string; outcome?: string; status?: string; nextStep?: string; order?: number
  }>(req)

  const before = await db.visit.findUnique({ where: { id } })
  if (!before) return bad('Визит не найден', 404)

  const data: Record<string, unknown> = {}
  if (body.tripId !== undefined) data.tripId = body.tripId || null
  if (body.companyId !== undefined) data.companyId = body.companyId || null
  if (body.city !== undefined) data.city = body.city
  if (body.contactIds !== undefined) data.contactIds = JSON.stringify(body.contactIds)
  if (body.date !== undefined) data.date = body.date ? new Date(body.date) : null
  if (body.half !== undefined) data.half = body.half === 'second' ? 'second' : 'first'
  if (body.timeLabel !== undefined) data.timeLabel = body.timeLabel || null
  if (body.kind !== undefined) data.kind = body.kind === 'road' ? 'road' : 'visit'
  if (body.roadLabel !== undefined) data.roadLabel = body.roadLabel || null
  if (body.agenda !== undefined) data.agenda = body.agenda || null
  if (body.outcome !== undefined) data.outcome = body.outcome || null
  if (body.nextStep !== undefined) data.nextStep = body.nextStep || null
  if (body.order !== undefined) data.order = body.order
  if (body.status !== undefined) data.status = body.status

  const visit = await db.visit.update({
    where: { id },
    data,
    include: { company: { select: { id: true, name: true, city: true } } },
  })

  if (body.status === 'done' && before.status !== 'done') {
    if (visit.companyId) {
      await logActivity({ type: 'visit', title: `Встреча состоялась — ${visit.company?.name}`, companyId: visit.companyId, tripId: visit.tripId || undefined, detail: visit.outcome || undefined })
      await touchCompany(visit.companyId)
    }
  }
  if (body.outcome && body.outcome !== (before.outcome || '') && visit.companyId) {
    await touchCompany(visit.companyId)
  }
  return ok(visit)
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  await db.visit.delete({ where: { id } }).catch(() => null)
  return ok({ deleted: true })
}
