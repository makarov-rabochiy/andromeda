'use client'

import * as React from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { authClient } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Orbit, LogIn, AlertTriangle } from 'lucide-react'

export default function LoginPage() {
  const router = useRouter()
  const [username, setUsername] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const { error: signInError } = await authClient.signIn.username({
        username: username.trim(),
        password,
      })
      if (signInError) {
        const code = (signInError as { code?: string; status?: number }).code || ''
        if (code === 'INVALID_USERNAME_OR_PASSWORD' || signInError.status === 401 || /invalid/i.test(String(signInError.message || ''))) {
          setError('Неверный логин или пароль')
        } else if (/ban/i.test(code) || /заблокирован/i.test(String(signInError.message || ''))) {
          setError('Аккаунт заблокирован администратором')
        } else {
          setError('Не удалось войти. Попробуйте ещё раз.')
        }
        setLoading(false)
      } else {
        // Успех — надёжный переход на главную
        window.location.href = '/'
      }
    } catch {
      setError('Сеть недоступна. Проверьте соединение.')
      setLoading(false)
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-background text-foreground">
      {/* Фон-звёздное небо */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            'radial-gradient(1px 1px at 20% 30%, rgba(255,255,255,.8) 50%, transparent 50%), radial-gradient(1px 1px at 80% 20%, rgba(255,255,255,.6) 50%, transparent 50%), radial-gradient(1.5px 1.5px at 55% 70%, rgba(196,181,253,.7) 50%, transparent 50%), radial-gradient(1px 1px at 35% 80%, rgba(255,255,255,.5) 50%, transparent 50%), radial-gradient(2px 2px at 70% 55%, rgba(167,139,250,.45) 50%, transparent 50%), radial-gradient(1px 1px at 10% 60%, rgba(255,255,255,.4) 50%, transparent 50%), radial-gradient(1px 1px at 90% 85%, rgba(255,255,255,.5) 50%, transparent 50%)',
        }}
      />
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/3 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-violet-500/[0.07] blur-[100px]" />

      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-6 flex flex-col items-center gap-2 text-center">
            <img src="/andromeda.svg" alt="Андромеда" className="h-14 w-14 rounded-md shadow-[0_0_28px_rgba(168,85,247,0.35)]" />
            <div className="font-display text-lg font-bold tracking-[0.18em]">АНДРОМЕДА</div>
            <div className="hud-label flex items-center gap-1.5">
              <Orbit className="h-3 w-3 text-violet-400/80" />
              вход в систему
            </div>
          </div>

          <Card className="glass border-white/[0.08]">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Авторизация</CardTitle>
              <CardDescription>Доступ к мостику корабля только для экипажа</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={submit} className="space-y-4" noValidate>
                <div className="space-y-2">
                  <Label htmlFor="username">Логин</Label>
                  <Input
                    id="username"
                    autoComplete="username"
                    placeholder="например, andromeda"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    className="min-h-[44px] bg-white/[0.04]"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Пароль</Label>
                  <Input
                    id="password"
                    type="password"
                    autoComplete="current-password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    className="min-h-[44px] bg-white/[0.04]"
                  />
                </div>

                {error && (
                  <div role="alert" className="flex items-start gap-2 rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <Button type="submit" disabled={loading || !username.trim() || !password} className="min-h-[44px] w-full gap-2 bg-primary hover:bg-violet-500">
                  {loading ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Проверка доступа…
                    </>
                  ) : (
                    <>
                      <LogIn className="h-4 w-4" />
                      Войти
                    </>
                  )}
                </Button>
              </form>

              <div className="mt-4 text-center text-xs text-muted-foreground">
                Нет доступа?{' '}
                <Link href="/register" className="text-violet-300 underline-offset-4 hover:underline">
                  Зарегистрироваться
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      <footer className="relative z-10 mt-auto border-t border-white/[0.06] px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-5xl items-center justify-between font-mono text-[9px] uppercase tracking-[0.15em] text-muted-foreground/60">
          <span>ANDROMEDA OS</span>
          <span className="flex items-center gap-1">
            <span className="inline-block h-1 w-1 animate-pulse rounded-full bg-violet-400" />
            ограниченный доступ
          </span>
        </div>
      </footer>
    </div>
  )
}
