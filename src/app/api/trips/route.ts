import { db } from '@/lib/db'
import { ok, bad, parseBody, logActivity, requireAuth } from '@/lib/api-helpers'

export async function GET() {
  const denied = await requireAuth()
  if (denied) return denied
  const trips = await db.trip.findMany({
    orderBy: { dateStart: 'desc' },
    include: { _count: { select: { visits: true } } },
  })
  return ok(trips)
}

export async function POST(req: Request) {
  const denied = await requireAuth()
  if (denied) return denied
  const body = await parseBody<{
    title?: string; cities?: string; dateStart?: string; dateEnd?: string
    goal?: string; status?: string; received?: number
  }>(req)
  if (!body.title?.trim()) return bad('Укажите название поездки')
  if (!body.dateStart || !body.dateEnd) return bad('Укажите даты поездки')
  const trip = await db.trip.create({
    data: {
      title: body.title.trim(),
      cities: body.cities || '',
      dateStart: new Date(body.dateStart),
      dateEnd: new Date(body.dateEnd),
      goal: body.goal || null,
      status: body.status || 'planning',
      received: body.received ?? 0,
    },
    include: { _count: { select: { visits: true } } },
  })
  await logActivity({ type: 'trip', title: `Поездка «${trip.title}» создана`, tripId: trip.id })
  return ok(trip)
}
