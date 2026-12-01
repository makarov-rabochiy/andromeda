import { PrismaClient } from '@prisma/client'
import { PrismaLibSQL } from '@prisma/adapter-libsql'

/**
 * Гибридный клиент Andromeda:
 * - локальная разработка (sandbox): файловый SQLite через стандартный движок Prisma;
 * - продакшен (Vercel): удалённая БД Turso (libSQL) через driver adapter.
 *
 * ВАЖНО: в @prisma/adapter-libsql 6.x конструктор PrismaLibSQL принимает
 * КОНФИГ { url, authToken }, а не готовый клиент @libsql/client.
 *
 * Переменные окружения:
 *   DATABASE_URL       — file:... локально, libsql://... на проде
 *   TURSO_DATABASE_URL — если задана, имеет приоритет над DATABASE_URL
 *   TURSO_AUTH_TOKEN   — токен доступа к Turso (на проде)
 */
function createDb(): PrismaClient {
  const url =
    process.env.TURSO_DATABASE_URL ||
    process.env.DATABASE_URL ||
    'file:./db/custom.db'

  const isRemote = url.startsWith('libsql://') || url.startsWith('https://')
  if (!isRemote) {
    return new PrismaClient({ log: ['error', 'warn'] })
  }

  // Токен может прийти отдельной переменной или прямо в URL (?authToken=...)
  let authToken = process.env.TURSO_AUTH_TOKEN || undefined
  let cleanUrl = url
  const qIndex = url.indexOf('?')
  if (qIndex !== -1) {
    cleanUrl = url.slice(0, qIndex)
    const params = new URLSearchParams(url.slice(qIndex + 1))
    authToken = authToken || params.get('authToken') || undefined
  }

  const adapter = new PrismaLibSQL({ url: cleanUrl, authToken })
  return new PrismaClient({ adapter, log: ['error', 'warn'] })
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db = globalForPrisma.prisma ?? createDb()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db
