import { db } from '@/lib/db'
import { ok, bad, parseBody, requireAuth } from '@/lib/api-helpers'

export async function GET(req: Request) {
  const denied = await requireAuth()
  if (denied) return denied
  const url = new URL(req.url)
  const tripId = url.searchParams.get('tripId')
  const items = await db.checklistItem.findMany({
    where: tripId ? { tripId } : undefined,
    orderBy: { order: 'asc' },
  })
  return ok(items)
}

export async function POST(req: Request) {
  const denied = await requireAuth()
  if (denied) return denied
  const body = await parseBody<{ tripId?: string; text?: string }>(req)
  if (!body.tripId || !body.text?.trim()) return bad('Укажите поездку и текст пункта')
  const max = await db.checklistItem.aggregate({ where: { tripId: body.tripId }, _max: { order: true } })
  const item = await db.checklistItem.create({
    data: { tripId: body.tripId, text: body.text.trim(), order: (max._max.order ?? 0) + 1 },
  })
  return ok(item)
}
