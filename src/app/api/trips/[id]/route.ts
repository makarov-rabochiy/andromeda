import { db } from '@/lib/db'
import { ok, bad, parseBody, requireAuth } from '@/lib/api-helpers'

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
      finance: {
        include: { company: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'asc' },
      },
      checklist: { orderBy: { order: 'asc' } },
    },
  })
  if (!trip) return bad('Поездка не найдена', 404)
  const { visits, finance, checklist, ...tripFields } = trip
  return ok({ trip: tripFields, visits, finance, checklist })
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  const body = await parseBody<{
    title?: string; cities?: string; dateStart?: string; dateEnd?: string
    goal?: string; status?: string; received?: number
  }>(req)
  const data: Record<string, unknown> = {}
  if (body.title !== undefined) data.title = body.title
  if (body.cities !== undefined) data.cities = body.cities
  if (body.dateStart !== undefined) data.dateStart = new Date(body.dateStart)
  if (body.dateEnd !== undefined) data.dateEnd = new Date(body.dateEnd)
  if (body.goal !== undefined) data.goal = body.goal
  if (body.status !== undefined) data.status = body.status
  if (body.received !== undefined) data.received = body.received
  try {
    const trip = await db.trip.update({ where: { id }, data, include: { _count: { select: { visits: true } } } })
    return ok(trip)
  } catch {
    return bad('Поездка не найдена', 404)
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  await db.trip.delete({ where: { id } }).catch(() => null)
  return ok({ deleted: true })
}
