import { seedDemoData } from '@/lib/seed-demo'
import { requireAdmin } from '@/lib/api-helpers'
import { NextResponse } from 'next/server'

export async function POST(req: Request) {
  const denied = await requireAdmin()
  if (denied) return denied
  let force = false
  try {
    const body = (await req.json()) as { force?: boolean }
    force = Boolean(body?.force)
  } catch {
    force = false
  }
  const result = await seedDemoData(force)
  return NextResponse.json(result)
}
