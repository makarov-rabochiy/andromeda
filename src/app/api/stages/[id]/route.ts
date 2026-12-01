import { db } from '@/lib/db'
import { ok, bad, parseBody, requireAuth } from '@/lib/api-helpers'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  const body = await parseBody<{ name?: string; color?: string; isWon?: boolean; isLost?: boolean; order?: number }>(req)
  const data: Record<string, unknown> = {}
  if (body.name !== undefined) data.name = body.name.trim()
  if (body.color !== undefined) data.color = body.color
  if (body.isWon !== undefined) data.isWon = body.isWon
  if (body.isLost !== undefined) data.isLost = body.isLost
  if (body.order !== undefined) data.order = body.order
  try {
    const stage = await db.stage.update({ where: { id }, data, include: { _count: { select: { companies: true } } } })
    return ok(stage)
  } catch {
    return bad('Стадия не найдена', 404)
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  const url = new URL(req.url)
  const moveTo = url.searchParams.get('moveTo')
  const count = await db.company.count({ where: { stageId: id } })
  if (count > 0) {
    if (!moveTo) return bad(`Нельзя удалить: на стадии ${count} компаний. Укажите стадию для переноса (?moveTo=)`, 409)
    await db.company.updateMany({ where: { stageId: id }, data: { stageId: moveTo } })
  }
  try {
    await db.stage.delete({ where: { id } })
  } catch {
    return bad('Стадия не найдена', 404)
  }
  return ok({ deleted: true })
}
