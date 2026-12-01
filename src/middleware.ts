import { NextResponse, type NextRequest } from 'next/server'

/**
 * Пограничная защита Andromeda: без сессии закрыто всё, кроме
 * страниц входа/регистрации и служебных эндпоинтов с собственной защитой.
 *
 * Middleware работает на Edge — здесь БД недоступна, поэтому проверяется
 * только наличие cookie better-auth. Полная проверка сессии по базе
 * выполняется в API-роутах (requireAuth) и через better-auth.
 */
const PUBLIC_PAGES = ['/login', '/register']
// Служебные API с собственной защитой секретом или обрабатываемые better-auth
const PUBLIC_API = ['/api/auth', '/api/setup', '/api/backup']

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl

  const isPublicPage = PUBLIC_PAGES.some((p) => pathname === p || pathname.startsWith(p + '/'))
  const isPublicApi = PUBLIC_API.some((p) => pathname === p || pathname.startsWith(p + '/'))
  if (isPublicPage || isPublicApi) return NextResponse.next()

  // Имя cookie на http — better-auth.session_token,
  // на https — __Secure-better-auth.session_token
  const hasSessionCookie = req.cookies.getAll().some((c) => c.name.includes('better-auth'))
  if (hasSessionCookie) return NextResponse.next()

  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Требуется авторизация' }, { status: 401 })
  }

  const url = req.nextUrl.clone()
  url.pathname = '/login'
  url.search = ''
  return NextResponse.redirect(url)
}

export const config = {
  matcher: [
    // Всё, кроме статики Next, иконок, файлов public и служебных API
    '/((?!_next/static|_next/image|favicon\\.ico|robots\\.txt|andromeda\\.svg|logo\\.svg|api/auth|api/setup|api/backup).*)',
  ],
}
