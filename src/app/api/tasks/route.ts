import { db } from '@/lib/db'
import { ok, bad, parseBody, logActivity, requireAuth } from '@/lib/api-helpers'

export async function GET(req: Request) {
  const denied = await requireAuth()
  if (denied) return denied
  const url = new URL(req.url)
  const companyId = url.searchParams.get('companyId')
  const tasks = await db.task.findMany({
    where: companyId ? { companyId } : undefined,
    include: { company: { select: { id: true, name: true } } },
    orderBy: [{ done: 'asc' }, { dueAt: 'asc' }],
  })
  return ok(tasks)
}

export async function POST(req: Request) {
  const denied = await requireAuth()
  if (denied) return denied
  const body = await parseBody<{
    title?: string; description?: string; priority?: number; dueAt?: string
    remindAt?: string; companyId?: string; relatedType?: string; relatedId?: string
  }>(req)
  if (!body.title?.trim()) return bad('Укажите название задачи')
  const task = await db.task.create({
    data: {
      title: body.title.trim(),
      description: body.description || null,
      priority: body.priority ?? 2,
      dueAt: body.dueAt ? new Date(body.dueAt) : null,
      remindAt: body.remindAt ? new Date(body.remindAt) : null,
      companyId: body.companyId || null,
      relatedType: body.relatedType || null,
      relatedId: body.relatedId || null,
    },
    include: { company: { select: { id: true, name: true } } },
  })
  if (task.companyId) {
    await logActivity({ type: 'task', title: `Задача: ${task.title}`, companyId: task.companyId })
  }
  return ok(task)
}
