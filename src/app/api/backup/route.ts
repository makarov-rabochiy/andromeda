import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

/**
 * Резервная копия всей БД Andromeda (JSON-дамп всех таблиц).
 *
 * Защита: заголовок x-backup-secret должен совпадать с env BACKUP_SECRET.
 * Вызывается ежедневным cron'ом GitHub Actions (см. .github/workflows/backup.yml).
 */
export async function GET(req: Request) {
  const secret = process.env.BACKUP_SECRET
  if (!secret) {
    return NextResponse.json({ error: 'Бэкапы отключены' }, { status: 403 })
  }
  if (req.headers.get('x-backup-secret') !== secret) {
    return NextResponse.json({ error: 'Неверный секрет бэкапа' }, { status: 403 })
  }

  const tablesResult = (await db.$queryRawUnsafe(
    `SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'`,
  )) as { name: string }[]

  const dump: Record<string, unknown[]> = {}
  for (const t of tablesResult) {
    const rows = (await db.$queryRawUnsafe(`SELECT * FROM "${t.name}"`)) as unknown[]
    dump[t.name] = rows
  }

  const totalRows = Object.values(dump).reduce((acc, r) => acc + r.length, 0)
  return NextResponse.json(
    {
      generatedAt: new Date().toISOString(),
      tableCount: tablesResult.length,
      totalRows,
      tables: dump,
    },
    { headers: { 'content-disposition': 'attachment; filename="andromeda-backup.json"' } },
  )
}
