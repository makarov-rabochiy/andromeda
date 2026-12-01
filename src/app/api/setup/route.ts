import { createClient } from '@libsql/client'
import { randomUUID } from 'node:crypto'
import { hashPassword } from 'better-auth/crypto'
import { headers } from 'next/headers'
import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

/**
 * Одноразовый эндпоинт первичной настройки Andromeda:
 *  1) создаёт таблицы аутентификации в удалённой БД Turso (если её нет локально);
 *  2) создаёт администратора (логин andromeda), если он ещё не существует.
 *
 * Защита: заголовок x-setup-secret должен совпадать с env SETUP_SECRET.
 * После успешной настройки переменную SETUP_SECRET из окружения следует удалить —
 * эндпоинт перестанет отвечать (403).
 */

const DDL_STATEMENTS = [
  `CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "username" TEXT,
    "displayUsername" TEXT,
    "role" TEXT NOT NULL DEFAULT 'user',
    "banned" BOOLEAN NOT NULL DEFAULT false,
    "banReason" TEXT,
    "banExpires" DATETIME
)`,
  `CREATE TABLE "Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "impersonatedBy" TEXT,
    CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
)`,
  `CREATE TABLE "Account" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" DATETIME,
    "refreshTokenExpiresAt" DATETIME,
    "scope" TEXT,
    "password" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
)`,
  `CREATE TABLE "Verification" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
)`,
  `CREATE TABLE "ErrorLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "message" TEXT NOT NULL,
    "stack" TEXT,
    "path" TEXT,
    "method" TEXT,
    "userId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
)`,
  `CREATE UNIQUE INDEX "User_email_key" ON "User"("email")`,
  `CREATE UNIQUE INDEX "User_username_key" ON "User"("username")`,
  `CREATE UNIQUE INDEX "Session_token_key" ON "Session"("token")`,
  `CREATE UNIQUE INDEX "Account_providerId_accountId_key" ON "Account"("providerId", "accountId")`,
]

const ADMIN = {
  username: 'andromeda',
  password: 'ad55ro5Me',
  email: 'andromeda@andromeda.local',
  name: 'Администратор',
}

export async function POST() {
  const secret = process.env.SETUP_SECRET
  if (!secret) {
    return NextResponse.json({ error: 'Настройка отключена' }, { status: 403 })
  }
  // Секрет проверяется по заголовку (middleware пропускает /api/setup без сессии)
  const hdrSecret = (await headers()).get('x-setup-secret')
  if (hdrSecret !== secret) {
    return NextResponse.json({ error: 'Неверный секрет настройки' }, { status: 403 })
  }

  const result: Record<string, unknown> = {}

  // 1. Схема: на проде (Turso) создаём таблицы, локально они уже есть от db:push
  const tursoUrl = process.env.TURSO_DATABASE_URL
  if (tursoUrl) {
    const client = createClient({
      url: tursoUrl,
      authToken: process.env.TURSO_AUTH_TOKEN,
    })
    const existing = await client.execute(
      `SELECT name FROM sqlite_master WHERE type IN ('table','index')`,
    )
    const names = new Set(existing.rows.map((r) => String((r as unknown as { name: string }).name)))
    const created: string[] = []
    for (const stmt of DDL_STATEMENTS) {
      const m = stmt.match(/ON\s+"(\w+)"/) || stmt.match(/TABLE\s+"(\w+)"/)
      const objName = m?.[1] || ''
      const idxName = stmt.match(/INDEX\s+"(\w+)"/)?.[1]
      const alreadyThere =
        (idxName && names.has(idxName)) ||
        (!!objName && names.has(objName) && !stmt.includes('INDEX'))
      if (alreadyThere) continue
      try {
        await client.execute(stmt)
        created.push(idxName || objName)
      } catch (e) {
        const msg = String(e)
        if (!/already exists/i.test(msg)) throw e
      }
    }
    result.schemaCreated = created
  } else {
    result.schemaCreated = 'skipped (local sqlite, используйте bun run db:push)'
  }

  // 2. Администратор
  const existingAdmin = await db.user.findUnique({ where: { username: ADMIN.username } })
  if (!existingAdmin) {
    const userId = randomUUID()
    const passwordHash = await hashPassword(ADMIN.password)
    await db.user.create({
      data: {
        id: userId,
        name: ADMIN.name,
        email: ADMIN.email,
        emailVerified: true,
        username: ADMIN.username,
        displayUsername: ADMIN.name,
        role: 'admin',
      },
    })
    await db.account.create({
      data: {
        id: randomUUID(),
        userId,
        // ВАЖНО: для credential-провайдера accountId = id пользователя (не email)
        accountId: userId,
        providerId: 'credential',
        password: passwordHash,
      },
    })
    result.admin = 'создан (andromeda)'
  } else {
    if (existingAdmin.role !== 'admin' || !existingAdmin.emailVerified) {
      await db.user.update({
        where: { id: existingAdmin.id },
        data: { role: 'admin', emailVerified: true },
      })
      result.admin = 'обновлён до admin'
    } else {
      result.admin = 'уже существует'
    }
  }

  return NextResponse.json({ ok: true, ...result })
}
