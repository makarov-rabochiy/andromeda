import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export function ok(data: unknown, init?: ResponseInit) {
  return NextResponse.json(data, init)
}

export function bad(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status })
}

export async function logActivity(data: {
  type: string
  title: string
  companyId?: string | null
  tripId?: string | null
  detail?: string | null
}) {
  try {
    await db.activity.create({ data })
  } catch (e) {
    console.error('activity log failed', e)
  }
}

export async function touchCompany(companyId?: string | null) {
  if (!companyId) return
  try {
    await db.company.update({ where: { id: companyId }, data: { lastTouchAt: new Date() } })
  } catch (e) {
    console.error('touch failed', e)
  }
}

export async function parseBody<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T
  } catch {
    return {} as T
  }
}
