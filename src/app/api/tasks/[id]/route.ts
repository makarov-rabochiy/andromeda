import { db } from '@/lib/db'
import { ok, bad, parseBody, logActivity, requireAuth } from '@/lib/api-helpers'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  const body = await parseBody<{
    title?: string; description?: string; status?: string; priority?: number
    dueAt?: string | null; remindAt?: string | null; done?: boolean
  }>(req)
  const data: Record<string, unknown> = {}
  if (body.title !== undefined) data.title = body.title
  if (body.description !== undefined) data.description = body.description
  if (body.priority !== undefined) data.priority = body.priority
  if (body.status !== undefined) data.status = body.status
  if (body.dueAt !== undefined) data.dueAt = body.dueAt ? new Date(body.dueAt) : null
  if (body.remindAt !== undefined) data.remindAt = body.remindAt ? new Date(body.remindAt) : null
  if (body.done !== undefined) {
    data.done = body.done
    data.doneAt = body.done ? new Date() : null
    if (!body.status) data.status = body.done ? 'done' : 'todo'
  }
  try {
    const task = await db.task.update({ where: { id }, data, include: { company: { select: { id: true, name: true } } } })
    if (body.done === true && task.companyId) {
      await logActivity({ type: 'task', title: `Выполнено: ${task.title}`, companyId: task.companyId })
    }
    return ok(task)
  } catch {
    return bad('Задача не найдена', 404)
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  await db.task.delete({ where: { id } }).catch(() => null)
  return ok({ deleted: true })
}
