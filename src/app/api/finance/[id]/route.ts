import { db } from '@/lib/db'
import { ok, bad, parseBody, requireAuth } from '@/lib/api-helpers'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  const body = await parseBody<{ category?: string; name?: string; amount?: number; companyId?: string | null; comment?: string }>(req)
  const data: Record<string, unknown> = {}
  if (body.category !== undefined) data.category = body.category
  if (body.name !== undefined) data.name = body.name
  if (body.amount !== undefined) data.amount = body.amount
  if (body.companyId !== undefined) data.companyId = body.companyId || null
  if (body.comment !== undefined) data.comment = body.comment || null
  try {
    const item = await db.financeItem.update({ where: { id }, data, include: { company: { select: { id: true, name: true } } } })
    return ok(item)
  } catch {
    return bad('Статья не найдена', 404)
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  await db.financeItem.delete({ where: { id } }).catch(() => null)
  return ok({ deleted: true })
}
