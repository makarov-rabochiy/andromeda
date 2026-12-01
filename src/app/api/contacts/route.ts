import { db } from '@/lib/db'
import { ok, bad, parseBody, logActivity, requireAuth } from '@/lib/api-helpers'

export async function GET(req: Request) {
  const denied = await requireAuth()
  if (denied) return denied
  const url = new URL(req.url)
  const companyId = url.searchParams.get('companyId')
  const contacts = await db.contact.findMany({
    where: companyId ? { companyId } : undefined,
    orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
  })
  return ok(contacts)
}

export async function POST(req: Request) {
  const denied = await requireAuth()
  if (denied) return denied
  const body = await parseBody<{
    companyId?: string; name?: string; position?: string; role?: string
    phone?: string; email?: string; telegram?: string; isPrimary?: boolean; notes?: string
  }>(req)
  if (!body.companyId || !body.name?.trim()) return bad('Укажите компанию и имя контакта')
  if (body.isPrimary) {
    await db.contact.updateMany({ where: { companyId: body.companyId }, data: { isPrimary: false } })
  }
  const contact = await db.contact.create({
    data: {
      companyId: body.companyId,
      name: body.name.trim(),
      position: body.position || null,
      role: body.role || null,
      phone: body.phone || null,
      email: body.email || null,
      telegram: body.telegram || null,
      isPrimary: !!body.isPrimary,
      notes: body.notes || null,
    },
  })
  await logActivity({ type: 'contact', title: `Новый контакт: ${contact.name}`, companyId: body.companyId, detail: contact.position || undefined })
  return ok(contact)
}
