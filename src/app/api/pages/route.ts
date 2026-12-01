import { db } from '@/lib/db'
import { ok, bad, parseBody, requireAuth } from '@/lib/api-helpers'

export async function GET() {
  const denied = await requireAuth()
  if (denied) return denied
  const pages = await db.page.findMany({
    orderBy: { updatedAt: 'desc' },
    include: { company: { select: { id: true, name: true } } },
  })
  return ok(pages)
}

export async function POST(req: Request) {
  const denied = await requireAuth()
  if (denied) return denied
  const body = await parseBody<{
    title?: string; icon?: string; parentId?: string | null
    companyId?: string | null; template?: string; blocks?: unknown[]
  }>(req)
  if (!body.title?.trim()) return bad('Укажите название страницы')
  const page = await db.page.create({
    data: {
      title: body.title.trim(),
      icon: body.icon || '📄',
      parentId: body.parentId || null,
      companyId: body.companyId || null,
      template: body.template || null,
      blocks: JSON.stringify(body.blocks || []),
    },
    include: { company: { select: { id: true, name: true } } },
  })
  return ok(page)
}
