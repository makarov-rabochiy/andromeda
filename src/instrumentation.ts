/**
 * Глобальный перехватчик ошибок Next.js.
 * Все необработанные ошибки сервера пишутся в таблицу ErrorLog
 * и видны администратору в разделе «Администрирование → Журнал ошибок».
 */
export async function register() {
  // Инициализация не требуется — драйвер подхватывается при импорте db
}

export async function onRequestError(
  err: unknown,
  request: { path: string; method: string; headers: Record<string, string | undefined> },
  _context: { routerKind: string; routePath: string; routeType: string },
) {
  // Prisma не работает в edge-рантайме — логируем только из nodejs
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  try {
    const { db } = await import('@/lib/db')
    const e = err as { message?: string; stack?: string } | null
    await db.errorLog.create({
      data: {
        message: String(e?.message || err).slice(0, 2000),
        stack: e?.stack ? e.stack.slice(0, 8000) : null,
        path: String(request?.path || '').slice(0, 500),
        method: String(request?.method || '').slice(0, 10),
      },
    })
  } catch {
    // Никогда не роняем сервер из-за логирования
  }
}
