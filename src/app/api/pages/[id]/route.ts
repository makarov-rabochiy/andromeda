import { db } from '@/lib/db'
import { ok, bad, parseBody, requireAuth } from '@/lib/api-helpers'

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  const page = await db.page.findUnique({
    where: { id },
    include: { company: { select: { id: true, name: true } } },
  })
  if (!page) return bad('Страница не найдена', 404)
  return ok(page)
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  const body = await parseBody<{
    title?: string; icon?: string; blocks?: unknown[]
    parentId?: string | null; companyId?: string | null
  }>(req)
  const data: Record<string, unknown> = {}
  if (body.title !== undefined) data.title = body.title
  if (body.icon !== undefined) data.icon = body.icon
  if (body.blocks !== undefined) data.blocks = JSON.stringify(body.blocks)
  if (body.parentId !== undefined) data.parentId = body.parentId || null
  if (body.companyId !== undefined) data.companyId = body.companyId || null
  try {
    const page = await db.page.update({
      where: { id },
      data,
      include: { company: { select: { id: true, name: true } } },
    })
    return ok(page)
  } catch {
    return bad('Страница не найдена', 404)
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  await db.page.delete({ where: { id } }).catch(() => null)
  return ok({ deleted: true })
}
