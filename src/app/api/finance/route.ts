import { db } from '@/lib/db'
import { ok, bad, parseBody, requireAuth } from '@/lib/api-helpers'

export async function GET(req: Request) {
  const denied = await requireAuth()
  if (denied) return denied
  const url = new URL(req.url)
  const tripId = url.searchParams.get('tripId')
  const items = await db.financeItem.findMany({
    where: tripId ? { tripId } : undefined,
    include: { company: { select: { id: true, name: true } } },
    orderBy: { createdAt: 'asc' },
  })
  return ok(items)
}

export async function POST(req: Request) {
  const denied = await requireAuth()
  if (denied) return denied
  const body = await parseBody<{
    tripId?: string; category?: string; name?: string; amount?: number
    isPlanned?: boolean; companyId?: string; comment?: string
  }>(req)
  if (!body.tripId || !body.name?.trim()) return bad('Укажите поездку и название статьи')
  const item = await db.financeItem.create({
    data: {
      tripId: body.tripId,
      category: body.category || 'Другое',
      name: body.name.trim(),
      amount: body.amount ?? 0,
      isPlanned: !!body.isPlanned,
      companyId: body.companyId || null,
      comment: body.comment || null,
    },
    include: { company: { select: { id: true, name: true } } },
  })
  return ok(item)
}
