/**
 * Одноразовая настройка удалённой БД Turso для Andromeda:
 *   1) накатывает схему (генерируется из prisma/schema.prisma на лету);
 *   2) засеивает 8 стартовых стадий воронки (кокпит-палитра) — только если стадий нет.
 *
 * Запуск из корня проекта:
 *   TURSO_URL="libsql://..." TURSO_TOKEN="eyJ..." bun run scripts/setup-turso.ts
 *
 * Секреты передаются только через переменные окружения и нигде не хранятся.
 */
import { createClient } from '@libsql/client'
import { execSync } from 'node:child_process'

const url = process.env.TURSO_URL
const token = process.env.TURSO_TOKEN

if (!url || !token) {
  console.error('Ошибка: нужны переменные окружения TURSO_URL и TURSO_TOKEN.')
  process.exit(1)
}

const STAGES: Array<{ id: string; name: string; order: number; color: string; isWon?: boolean; isLost?: boolean }> = [
  { id: 'stage-prospect', name: 'Потенциальная', order: 1, color: 'graphite' },
  { id: 'stage-first-contact', name: 'Первый контакт', order: 2, color: 'ice' },
  { id: 'stage-meeting', name: 'Встреча', order: 3, color: 'zinc' },
  { id: 'stage-negotiation', name: 'Переговоры', order: 4, color: 'fuchsia' },
  { id: 'stage-client', name: 'Клиент', order: 5, color: 'violet', isWon: true },
  { id: 'stage-partner', name: 'Постоянный партнёр', order: 6, color: 'violet', isWon: true },
  { id: 'stage-sleeping', name: 'Спящая', order: 7, color: 'graphite' },
  { id: 'stage-lost', name: 'Отказ', order: 8, color: 'rose', isLost: true },
]

async function main() {
  const client = createClient({ url, authToken: token })

  // 1. Схема: DDL всегда свежий, из актуальной prisma-схемы
  console.log('Генерация DDL из prisma/schema.prisma...')
  const ddl = execSync(
    'bunx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script',
    { encoding: 'utf8' },
  )
  console.log(`Накатываю схему (${ddl.split('\n').filter((l) => l.startsWith('CREATE')).length} объектов)...`)
  await client.executeMultiple(ddl)

  // 2. Стартовые стадии — только в пустую воронку
  const existing = await client.execute('SELECT COUNT(*) AS n FROM "Stage"')
  const n = Number((existing.rows[0] as { n: number | string }).n)
  if (n > 0) {
    console.log(`Стадии уже есть (${n}) — пропускаю посев.`)
  } else {
    for (const s of STAGES) {
      await client.execute({
        sql: 'INSERT INTO "Stage" ("id", "name", "order", "color", "isWon", "isLost") VALUES (?, ?, ?, ?, ?, ?)',
        args: [s.id, s.name, s.order, s.color, s.isWon ? 1 : 0, s.isLost ? 1 : 0],
      })
    }
    console.log(`Засеяно стадий: ${STAGES.length}`)
  }

  // 3. Проверка
  const tables = await client.execute(
    "SELECT COUNT(*) AS n FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_prisma%'",
  )
  const stages = await client.execute('SELECT COUNT(*) AS n FROM "Stage"')
  console.log(`Готово. Таблиц: ${Number((tables.rows[0] as { n: number | string }).n)}, стадий: ${Number((stages.rows[0] as { n: number | string }).n)}`)
}

main()
  .catch((e) => {
    console.error('Ошибка настройки Turso:', e instanceof Error ? e.message : e)
    process.exit(1)
  })
  .finally(() => process.exit(0))
