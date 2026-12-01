'use client'

import * as React from 'react'
import Link from 'next/link'
import { authClient } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Orbit, UserPlus, AlertTriangle } from 'lucide-react'

export default function RegisterPage() {
  const [name, setName] = React.useState('')
  const [username, setUsername] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [password2, setPassword2] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [loading, setLoading] = React.useState(false)

  const usernameValid = /^[a-zA-Z0-9_.-]{3,24}$/.test(username.trim())
  const passwordsMatch = password === password2

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!usernameValid) {
      setError('Логин: 3–24 символа, латиница, цифры, . _ -')
      return
    }
    if (!passwordsMatch) {
      setError('Пароли не совпадают')
      return
    }
    if (password.length < 8) {
      setError('Пароль должен быть не короче 8 символов')
      return
    }
    setLoading(true)
    const { error: signUpError } = await authClient.signUp.email({
      name: name.trim() || username.trim(),
      email: email.trim(),
      password,
      username: username.trim(),
    })
    if (signUpError) {
      const msg = String(signUpError.message || '')
      const code = String((signUpError as { code?: string }).code || '')
      if (/username/i.test(code + msg) || /уже (занят|используется)/i.test(msg)) {
        setError('Этот логин уже занят')
      } else if (/email/i.test(code + msg) || /уже (зарегистрирован|есть)/i.test(msg)) {
        setError('Этот email уже зарегистрирован')
      } else {
        setError('Не удалось зарегистрироваться. Проверьте данные.')
      }
      setLoading(false)
    } else {
      // Успех: авто-вход выполнен — надёжный переход на главную
      window.location.href = '/'
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col bg-background text-foreground">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            'radial-gradient(1px 1px at 20% 30%, rgba(255,255,255,.8) 50%, transparent 50%), radial-gradient(1px 1px at 80% 20%, rgba(255,255,255,.6) 50%, transparent 50%), radial-gradient(1.5px 1.5px at 55% 70%, rgba(196,181,253,.7) 50%, transparent 50%), radial-gradient(1px 1px at 35% 80%, rgba(255,255,255,.5) 50%, transparent 50%), radial-gradient(2px 2px at 70% 55%, rgba(167,139,250,.45) 50%, transparent 50%), radial-gradient(1px 1px at 10% 60%, rgba(255,255,255,.4) 50%, transparent 50%)',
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
              регистрация экипажа
            </div>
          </div>

          <Card className="glass border-white/[0.08]">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Создать аккаунт</CardTitle>
              <CardDescription>После регистрации доступ откроется сразу</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={submit} className="space-y-4" noValidate>
                <div className="space-y-2">
                  <Label htmlFor="reg-username">Логин *</Label>
                  <Input
                    id="reg-username"
                    autoComplete="username"
                    placeholder="латиница, 3–24 символа"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                    className="min-h-[44px] bg-white/[0.04]"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reg-name">Имя</Label>
                  <Input
                    id="reg-name"
                    autoComplete="name"
                    placeholder="Иван Петров"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="min-h-[44px] bg-white/[0.04]"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reg-email">Email *</Label>
                  <Input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    placeholder="ivan@company.ru"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="min-h-[44px] bg-white/[0.04]"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="reg-password">Пароль *</Label>
                    <Input
                      id="reg-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder="от 8 символов"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className="min-h-[44px] bg-white/[0.04]"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reg-password2">Повтор *</Label>
                    <Input
                      id="reg-password2"
                      type="password"
                      autoComplete="new-password"
                      placeholder="ещё раз"
                      value={password2}
                      onChange={(e) => setPassword2(e.target.value)}
                      required
                      className="min-h-[44px] bg-white/[0.04]"
                    />
                  </div>
                </div>

                {error && (
                  <div role="alert" className="flex items-start gap-2 rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={loading || !username.trim() || !email.trim() || !password}
                  className="min-h-[44px] w-full gap-2 bg-primary hover:bg-violet-500"
                >
                  {loading ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Создание аккаунта…
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4" />
                      Зарегистрироваться
                    </>
                  )}
                </Button>
              </form>

              <div className="mt-4 text-center text-xs text-muted-foreground">
                Уже есть доступ?{' '}
                <Link href="/login" className="text-violet-300 underline-offset-4 hover:underline">
                  Войти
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
            регистрация экипажа
          </span>
        </div>
      </footer>
    </div>
  )
}
