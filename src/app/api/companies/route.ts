import { db } from '@/lib/db'
import { ok, bad, parseBody, logActivity, requireAuth } from '@/lib/api-helpers'

export async function GET(req: Request) {
  const denied = await requireAuth()
  if (denied) return denied
  const url = new URL(req.url)
  const q = url.searchParams.get('q')?.trim().toLowerCase()
  const stageId = url.searchParams.get('stageId')
  const all = await db.company.findMany({
    where: stageId ? { stageId } : undefined,
    include: {
      stage: true,
      _count: { select: { contacts: true, visits: true } },
    },
    orderBy: [{ priority: 'asc' }, { lastTouchAt: 'desc' }],
  })
  // SQLite LIKE не регистронезависим для кириллицы — фильтруем в JS
  const companies = q
    ? all.filter((c) =>
        [c.name, c.city, c.tags, c.industry].some((f) => (f || '').toLowerCase().includes(q))
      )
    : all
  return ok(companies)
}

export async function POST(req: Request) {
  const denied = await requireAuth()
  if (denied) return denied
  const body = await parseBody<{
    name?: string; city?: string; industry?: string; website?: string; address?: string
    priority?: number; tags?: string; notes?: string; stageId?: string
  }>(req)
  const name = (body.name || '').trim()
  if (!name) return bad('Укажите название компании')
  const company = await db.company.create({
    data: {
      name,
      city: body.city || null,
      industry: body.industry || null,
      website: body.website || null,
      address: body.address || null,
      priority: body.priority ?? 2,
      tags: body.tags || '',
      notes: body.notes || null,
      stageId: body.stageId || null,
    },
    include: { stage: true, _count: { select: { contacts: true, visits: true } } },
  })
  await logActivity({ type: 'company', title: 'Компания создана', companyId: company.id })
  return ok(company)
}
