import { db } from '@/lib/db'
import { ok, bad, parseBody, logActivity, touchCompany, requireAuth } from '@/lib/api-helpers'

export async function GET(req: Request) {
  const denied = await requireAuth()
  if (denied) return denied
  const url = new URL(req.url)
  const tripId = url.searchParams.get('tripId')
  const from = url.searchParams.get('from')
  const to = url.searchParams.get('to')
  const visits = await db.visit.findMany({
    where: {
      AND: [
        tripId ? { tripId } : {},
        from ? { date: { gte: new Date(from) } } : {},
        to ? { date: { lte: new Date(to) } } : {},
      ],
    },
    include: { company: { select: { id: true, name: true, city: true } } },
    orderBy: [{ date: 'asc' }, { order: 'asc' }],
  })
  return ok(visits)
}

export async function POST(req: Request) {
  const denied = await requireAuth()
  if (denied) return denied
  const body = await parseBody<{
    tripId?: string; companyId?: string; city?: string; contactIds?: string[]
    date?: string; half?: string; timeLabel?: string; kind?: string; roadLabel?: string
    agenda?: string; outcome?: string; status?: string; nextStep?: string
  }>(req)
  if (body.kind !== 'road' && !body.companyId) return bad('Выберите компанию для визита')
  const visit = await db.visit.create({
    data: {
      tripId: body.tripId || null,
      companyId: body.kind === 'road' ? null : body.companyId || null,
      city: body.city || null,
      contactIds: JSON.stringify(body.contactIds || []),
      date: body.date ? new Date(body.date) : null,
      half: body.half === 'second' ? 'second' : 'first',
      timeLabel: body.timeLabel || null,
      kind: body.kind === 'road' ? 'road' : 'visit',
      roadLabel: body.roadLabel || null,
      agenda: body.agenda || null,
      outcome: body.outcome || null,
      status: body.status || 'planned',
      nextStep: body.nextStep || null,
    },
    include: { company: { select: { id: true, name: true, city: true } } },
  })
  if (visit.companyId) {
    await logActivity({ type: 'visit', title: `Запланирован визит — ${visit.company?.name}`, companyId: visit.companyId, tripId: visit.tripId || undefined })
  }
  return ok(visit)
}
