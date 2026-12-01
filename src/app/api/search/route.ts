import { db } from '@/lib/db'
import { ok, requireAuth } from '@/lib/api-helpers'

// SQLite LIKE не регистронезависим для кириллицы — фильтруем в JS.
// Для масштабов личной CRM (сотни записей) это быстрее и корректнее.
export async function GET(req: Request) {
  const denied = await requireAuth()
  if (denied) return denied
  const url = new URL(req.url)
  const q = url.searchParams.get('q')?.trim().toLowerCase()
  if (!q) return ok({ companies: [], contacts: [], trips: [], pages: [], tasks: [] })

  const [companies, contacts, trips, pages, tasks] = await Promise.all([
    db.company.findMany({ include: { stage: true } }),
    db.contact.findMany({ include: { company: { select: { id: true, name: true } } } }),
    db.trip.findMany(),
    db.page.findMany(),
    db.task.findMany(),
  ])

  const has = (...parts: Array<string | null | undefined>) =>
    parts.some((p) => (p || '').toLowerCase().includes(q))

  return ok({
    companies: companies
      .filter((c) => has(c.name, c.city, c.tags, c.industry))
      .slice(0, 5)
      .map((c) => ({ id: c.id, name: c.name, city: c.city, stage: c.stage?.name })),
    contacts: contacts
      .filter((c) => has(c.name, c.position, c.phone, c.company.name))
      .slice(0, 5)
      .map((c) => ({ id: c.id, name: c.name, position: c.position, companyName: c.company.name, companyId: c.company.id })),
    trips: trips
      .filter((t) => has(t.title, t.cities))
      .slice(0, 4)
      .map((t) => ({ id: t.id, title: t.title, cities: t.cities })),
    pages: pages
      .filter((p) => has(p.title))
      .slice(0, 5)
      .map((p) => ({ id: p.id, title: p.title, icon: p.icon })),
    tasks: tasks
      .filter((t) => has(t.title))
      .slice(0, 4)
      .map((t) => ({ id: t.id, title: t.title, done: t.done })),
  })
}
