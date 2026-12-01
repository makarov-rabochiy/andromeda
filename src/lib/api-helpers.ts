import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'

export function ok(data: unknown, init?: ResponseInit) {
  return NextResponse.json(data, init)
}

export function bad(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status })
}

/**
 * Guard для API-роутов: проверяет сессию в БД.
 * Возвращает Response (401), если пользователь не авторизован, иначе null.
 *
 * Использование в начале каждого обработчика:
 *   const denied = await requireAuth()
 *   if (denied) return denied
 */
export async function requireAuth(): Promise<NextResponse | null> {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user) {
      return NextResponse.json({ error: 'Требуется авторизация' }, { status: 401 })
    }
    return null
  } catch {
    return NextResponse.json({ error: 'Требуется авторизация' }, { status: 401 })
  }
}

/**
 * Guard только для администраторов: 401 — нет сессии, 403 — не админ.
 */
export async function requireAdmin(): Promise<NextResponse | null> {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user) {
      return NextResponse.json({ error: 'Требуется авторизация' }, { status: 401 })
    }
    if (session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Доступ только для администратора' }, { status: 403 })
    }
    return null
  } catch {
    return NextResponse.json({ error: 'Требуется авторизация' }, { status: 401 })
  }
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
