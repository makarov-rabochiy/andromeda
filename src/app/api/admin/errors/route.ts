import { db } from '@/lib/db'
import { requireAdmin } from '@/lib/api-helpers'
import { NextResponse } from 'next/server'

export async function GET() {
  const denied = await requireAdmin()
  if (denied) return denied
  const items = await db.errorLog.findMany({ orderBy: { createdAt: 'desc' }, take: 200 })
  return NextResponse.json(items)
}

export async function DELETE() {
  const denied = await requireAdmin()
  if (denied) return denied
  await db.errorLog.deleteMany({})
  return NextResponse.json({ ok: true })
}
