import { db } from '@/lib/db'
import { ok, bad, parseBody, requireAuth } from '@/lib/api-helpers'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  const body = await parseBody<{ text?: string; done?: boolean }>(req)
  const data: Record<string, unknown> = {}
  if (body.text !== undefined) data.text = body.text
  if (body.done !== undefined) {
    data.done = body.done
    data.doneAt = body.done ? new Date() : null
  }
  try {
    const item = await db.checklistItem.update({ where: { id }, data })
    return ok(item)
  } catch {
    return bad('Пункт не найден', 404)
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  await db.checklistItem.delete({ where: { id } }).catch(() => null)
  return ok({ deleted: true })
}
