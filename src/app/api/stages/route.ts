import { db } from '@/lib/db'
import { ok, bad, parseBody, requireAuth } from '@/lib/api-helpers'

export async function GET() {
  const denied = await requireAuth()
  if (denied) return denied
  const stages = await db.stage.findMany({
    orderBy: { order: 'asc' },
    include: { _count: { select: { companies: true } } },
  })
  return ok(stages)
}

export async function POST(req: Request) {
  const denied = await requireAuth()
  if (denied) return denied
  const body = await parseBody<{ name?: string; color?: string; isWon?: boolean; isLost?: boolean }>(req)
  const name = (body.name || '').trim()
  if (!name) return bad('Укажите название стадии')
  const max = await db.stage.aggregate({ _max: { order: true } })
  const stage = await db.stage.create({
    data: {
      name,
      color: body.color || 'violet',
      isWon: !!body.isWon,
      isLost: !!body.isLost,
      order: (max._max.order ?? 0) + 1,
    },
    include: { _count: { select: { companies: true } } },
  })
  return ok(stage)
}
