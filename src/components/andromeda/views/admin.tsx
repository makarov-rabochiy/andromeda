'use client'

import * as React from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { authClient } from '@/lib/auth-client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  ShieldCheck, ShieldOff, Ban, RotateCcw, UserPlus, Sparkles, Trash2, ScrollText, Users, AlertTriangle,
} from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

type AdminUser = {
  id: string
  name: string
  email: string
  username: string | null
  emailVerified: boolean
  role: string | null
  banned: boolean | null
  banReason: string | null
  banExpires: string | null
  createdAt: string
}

type ErrorItem = {
  id: string
  message: string
  stack: string | null
  path: string | null
  method: string | null
  createdAt: string
}

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })

export function AdminView() {
  const qc = useQueryClient()
  const { toast } = useToast()
  const [createOpen, setCreateOpen] = React.useState(false)
  const [busy, setBusy] = React.useState<string | null>(null)

  const usersQuery = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () => {
      const res = await authClient.admin.listUsers({ query: { limit: 100 } })
      if (res.error) throw new Error(res.error.message || 'Не удалось загрузить пользователей')
      return (res.data?.users || []) as unknown as AdminUser[]
    },
  })

  const errorsQuery = useQuery({
    queryKey: ['admin-errors'],
    queryFn: () => api<ErrorItem[]>('/api/admin/errors'),
  })

  const notify = (ok: boolean, text: string) =>
    toast({ title: ok ? 'Готово' : 'Ошибка', description: text, variant: ok ? undefined : 'destructive' })

  const withBusy = async (key: string, fn: () => Promise<void>) => {
    setBusy(key)
    try {
      await fn()
    } catch (e) {
      notify(false, String((e as Error).message || e))
    } finally {
      setBusy(null)
    }
  }

  const setRole = (u: AdminUser, role: 'admin' | 'user') =>
    withBusy(`role-${u.id}`, async () => {
      const { error } = await authClient.admin.setRole({ userId: u.id, role })
      if (error) throw new Error(error.message)
      await qc.invalidateQueries({ queryKey: ['admin-users'] })
      notify(true, role === 'admin' ? `${u.username || u.email} теперь администратор` : `Права администратора сняты`)
    })

  const banUser = (u: AdminUser) =>
    withBusy(`ban-${u.id}`, async () => {
      const reason = window.prompt('Причина блокировки (необязательно):') ?? ''
      const { error } = await authClient.admin.banUser({ userId: u.id, banReason: reason || 'Заблокирован администратором', banExpiresIn: 60 * 60 * 24 * 365 })
      if (error) throw new Error(error.message)
      await qc.invalidateQueries({ queryKey: ['admin-users'] })
      notify(true, 'Пользователь заблокирован')
    })

  const unbanUser = (u: AdminUser) =>
    withBusy(`unban-${u.id}`, async () => {
      const { error } = await authClient.admin.unbanUser({ userId: u.id })
      if (error) throw new Error(error.message)
      await qc.invalidateQueries({ queryKey: ['admin-users'] })
      notify(true, 'Пользователь разблокирован')
    })

  const revokeSessions = (u: AdminUser) =>
    withBusy(`revoke-${u.id}`, async () => {
      const { error } = await authClient.admin.revokeUserSessions({ userId: u.id })
      if (error) throw new Error(error.message)
      notify(true, 'Все сессии пользователя завершены')
    })

  const seedDemo = (force: boolean) =>
    withBusy('seed', async () => {
      const res = await api<{ seeded: boolean; reason?: string }>('/api/admin/seed-demo', {
        method: 'POST',
        body: JSON.stringify({ force }),
      })
      notify(res.seeded, res.seeded ? 'Демо-данные загружены' : `Пропущено: ${res.reason}`)
      await qc.invalidateQueries()
    })

  const clearErrors = () =>
    withBusy('clear-errors', async () => {
      await api('/api/admin/errors', { method: 'DELETE' })
      await qc.invalidateQueries({ queryKey: ['admin-errors'] })
      notify(true, 'Журнал ошибок очищен')
    })

  const users = usersQuery.data || []
  const errors = errorsQuery.data || []

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">Администрирование</h1>
          <p className="hud-label mt-1">экипаж // журнал полёта // доступ к системе</p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => seedDemo(false)} disabled={busy === 'seed'}>
            <Sparkles className="h-4 w-4 text-violet-300" /> Демо-данные
          </Button>
          <Button size="sm" className="gap-1.5 bg-primary hover:bg-violet-500" onClick={() => setCreateOpen(true)}>
            <UserPlus className="h-4 w-4" /> Создать пользователя
          </Button>
        </div>
      </div>

      <Tabs defaultValue="users">
        <TabsList>
          <TabsTrigger value="users" className="gap-1.5"><Users className="h-4 w-4" />Пользователи ({users.length})</TabsTrigger>
          <TabsTrigger value="errors" className="gap-1.5"><ScrollText className="h-4 w-4" />Ошибки ({errors.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="mt-3">
          <div className="rounded-lg border border-white/[0.07] bg-white/[0.02]">
            {usersQuery.isLoading && <div className="p-6 text-center text-sm text-muted-foreground">Загрузка экипажа…</div>}
            {usersQuery.isError && (
              <div className="p-6 text-center text-sm text-rose-300">
                {(usersQuery.error as Error).message}
              </div>
            )}
            {!usersQuery.isLoading && !usersQuery.isError && (
              <div className="divide-y divide-white/[0.05]">
                {users.length === 0 && <div className="p-6 text-center text-sm text-muted-foreground">Пользователей пока нет</div>}
                {users.map((u) => (
                  <div key={u.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium">{u.username || '—'}</span>
                        {u.role === 'admin' ? (
                          <Badge className="gap-1 border-violet-500/40 bg-violet-500/15 text-violet-200 hover:bg-violet-500/15"><ShieldCheck className="h-3 w-3" />админ</Badge>
                        ) : (
                          <Badge variant="outline" className="text-muted-foreground">пользователь</Badge>
                        )}
                        {u.banned && (
                          <Badge className="gap-1 border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/15"><Ban className="h-3 w-3" />заблокирован</Badge>
                        )}
                      </div>
                      <div className="mt-1 truncate text-xs text-muted-foreground">
                        {u.name} · {u.email} · создан {fmtDate(u.createdAt)}
                      </div>
                      {u.banned && u.banReason && <div className="mt-1 text-xs text-rose-300/80">Причина: {u.banReason}</div>}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {u.role === 'admin' ? (
                        <Button size="sm" variant="ghost" className="h-8 gap-1 text-xs" disabled={busy === `role-${u.id}`} onClick={() => setRole(u, 'user')}>
                          <ShieldOff className="h-3.5 w-3.5" /> Снять админа
                        </Button>
                      ) : (
                        <Button size="sm" variant="ghost" className="h-8 gap-1 text-xs" disabled={busy === `role-${u.id}`} onClick={() => setRole(u, 'admin')}>
                          <ShieldCheck className="h-3.5 w-3.5" /> Сделать админом
                        </Button>
                      )}
                      {u.banned ? (
                        <Button size="sm" variant="ghost" className="h-8 gap-1 text-xs" disabled={busy === `unban-${u.id}`} onClick={() => unbanUser(u)}>
                          <RotateCcw className="h-3.5 w-3.5" /> Разблокировать
                        </Button>
                      ) : (
                        <Button size="sm" variant="ghost" className="h-8 gap-1 text-xs text-rose-300 hover:text-rose-200" disabled={busy === `ban-${u.id}`} onClick={() => banUser(u)}>
                          <Ban className="h-3.5 w-3.5" /> Заблокировать
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" className="h-8 gap-1 text-xs" disabled={busy === `revoke-${u.id}`} onClick={() => revokeSessions(u)}>
                        <RotateCcw className="h-3.5 w-3.5" /> Завершить сессии
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="errors" className="mt-3">
          <div className="rounded-lg border border-white/[0.07] bg-white/[0.02]">
            <div className="flex items-center justify-between border-b border-white/[0.05] px-4 py-3">
              <span className="text-xs text-muted-foreground">Последние {errors.length} ошибок сервера</span>
              {errors.length > 0 && (
                <Button size="sm" variant="ghost" className="h-8 gap-1 text-xs text-rose-300" disabled={busy === 'clear-errors'} onClick={clearErrors}>
                  <Trash2 className="h-3.5 w-3.5" /> Очистить журнал
                </Button>
              )}
            </div>
            {errorsQuery.isLoading && <div className="p-6 text-center text-sm text-muted-foreground">Загрузка журнала…</div>}
            {!errorsQuery.isLoading && errors.length === 0 && (
              <div className="flex items-center justify-center gap-2 p-8 text-sm text-muted-foreground">
                <ShieldCheck className="h-4 w-4 text-emerald-400/80" /> Ошибок нет — полёт в норме
              </div>
            )}
            <div className="max-h-[480px] divide-y divide-white/[0.05] overflow-y-auto star-scroll">
              {errors.map((e) => (
                <details key={e.id} className="group px-4 py-3">
                  <summary className="flex cursor-pointer list-none items-start gap-2 text-sm">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300/90" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{e.message}</span>
                      <span className="mt-0.5 block font-mono text-[11px] text-muted-foreground">
                        {fmtDate(e.createdAt)} · {e.method || '—'} {e.path || ''}
                      </span>
                    </span>
                  </summary>
                  {e.stack && (
                    <pre className="star-scroll mt-2 max-h-52 overflow-auto whitespace-pre-wrap rounded border border-white/[0.06] bg-black/40 p-3 font-mono text-[11px] leading-relaxed text-muted-foreground">
                      {e.stack}
                    </pre>
                  )}
                </details>
              ))}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      <CreateUserDialog open={createOpen} onOpenChange={setCreateOpen} onCreated={() => qc.invalidateQueries({ queryKey: ['admin-users'] })} />
    </div>
  )
}

function CreateUserDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (v: boolean) => void; onCreated: () => void }) {
  const { toast } = useToast()
  const [username, setUsername] = React.useState('')
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [role, setRole] = React.useState<'user' | 'admin'>('user')
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password.length < 8) {
      setError('Пароль должен быть не короче 8 символов')
      return
    }
    setLoading(true)
    const { error: createErr } = await authClient.admin.createUser({
      name: name.trim() || username.trim(),
      email: email.trim(),
      password,
      role,
      data: {
        username: username.trim(),
        displayUsername: name.trim() || username.trim(),
        emailVerified: true,
      },
    })
    setLoading(false)
    if (createErr) {
      setError(String(createErr.message || 'Не удалось создать пользователя'))
      return
    }
    toast({ title: 'Готово', description: `Пользователь ${username} создан` })
    setUsername(''); setName(''); setEmail(''); setPassword(''); setRole('user')
    onOpenChange(false)
    onCreated()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base">Новый пользователь</DialogTitle>
          <DialogDescription>Создание аккаунта вручную (без самостоятельной регистрации)</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="cu-username">Логин *</Label>
              <Input id="cu-username" value={username} onChange={(e) => setUsername(e.target.value)} required className="min-h-[44px] bg-white/[0.04]" placeholder="ivanov" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cu-name">Имя</Label>
              <Input id="cu-name" value={name} onChange={(e) => setName(e.target.value)} className="min-h-[44px] bg-white/[0.04]" placeholder="Иван Иванов" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="cu-email">Email *</Label>
            <Input id="cu-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="min-h-[44px] bg-white/[0.04]" placeholder="ivanov@company.ru" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="cu-password">Пароль *</Label>
              <Input id="cu-password" type="text" value={password} onChange={(e) => setPassword(e.target.value)} required className="min-h-[44px] bg-white/[0.04]" placeholder="от 8 символов" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cu-role">Роль</Label>
              <select
                id="cu-role"
                value={role}
                onChange={(e) => setRole(e.target.value as 'user' | 'admin')}
                className="h-[44px] w-full rounded-md border border-white/10 bg-white/[0.04] px-3 text-sm outline-none focus:border-violet-500/50"
              >
                <option value="user">Пользователь</option>
                <option value="admin">Администратор</option>
              </select>
            </div>
          </div>
          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs text-rose-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Отмена</Button>
            <Button type="submit" disabled={loading || !username.trim() || !email.trim() || !password} className="gap-2 bg-primary hover:bg-violet-500">
              {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />}
              Создать
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
