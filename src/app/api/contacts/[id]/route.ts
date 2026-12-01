import { db } from '@/lib/db'
import { ok, bad, parseBody, requireAuth } from '@/lib/api-helpers'

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  const body = await parseBody<{
    name?: string; position?: string; role?: string; phone?: string
    email?: string; telegram?: string; isPrimary?: boolean; notes?: string
  }>(req)
  const data: Record<string, unknown> = {}
  for (const k of ['name', 'position', 'role', 'phone', 'email', 'telegram', 'notes'] as const) {
    if (body[k] !== undefined) data[k] = body[k]
  }
  if (body.isPrimary !== undefined) {
    data.isPrimary = body.isPrimary
    if (body.isPrimary) {
      const c = await db.contact.findUnique({ where: { id } })
      if (c) await db.contact.updateMany({ where: { companyId: c.companyId }, data: { isPrimary: false } })
    }
  }
  try {
    const contact = await db.contact.update({ where: { id }, data })
    return ok(contact)
  } catch {
    return bad('Контакт не найден', 404)
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAuth()
  if (denied) return denied
  const { id } = await params
  await db.contact.delete({ where: { id } }).catch(() => null)
  return ok({ deleted: true })
}
