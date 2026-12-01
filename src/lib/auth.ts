import { betterAuth } from 'better-auth'
import { prismaAdapter } from 'better-auth/adapters/prisma'
import { nextCookies } from 'better-auth/next-js'
import { username, admin } from 'better-auth/plugins'
import { db } from '@/lib/db'

/**
 * Ядро аутентификации Andromeda (Better Auth).
 *
 * - Хранилище: наша БД (локально SQLite, на проде Turso) через Prisma-адаптер;
 * - Вход по логину (username), а не по email — плагин username;
 * - Роли и администрирование пользователей — плагин admin;
 * - nextCookies — корректная работа с cookie в App Router.
 */
export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL || undefined,
  database: prismaAdapter(db, { provider: 'sqlite' }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    minPasswordLength: 8,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 дней
    updateAge: 60 * 60 * 24, // обновляем раз в сутки
  },
  trustedOrigins: (request) => {
    const origins = ['http://localhost:3000', 'https://andromeda-os-v1a.vercel.app']
    // Все превью-деплои команды тоже доверенные (*.vercel.app этого аккаунта)
    const origin = request?.headers.get('origin')
    if (origin && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) {
      origins.push(origin)
    }
    return origins
  },
  plugins: [username(), admin(), nextCookies()],
})
