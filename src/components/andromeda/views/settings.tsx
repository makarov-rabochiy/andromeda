'use client'

import * as React from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Stage } from '@/lib/types'
import { useStages, SectionCard } from '../ui-bits'
import { STAGE_COLORS } from '@/lib/types'
import { cn } from '@/lib/utils'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/hooks/use-toast'
import { Plus, Trash2, ArrowUp, ArrowDown, Trophy, XCircle, Palette, Radio, Mail, CalendarDays, Send, Loader2 } from 'lucide-react'

/* ================= ТИПЫ ================= */

interface MailSettingsPublic {
  smtpHost: string
  smtpPort: number
  smtpSecure: boolean
  smtpUser: string
  hasPassword: boolean
  fromName: string
  defaultTo: string
}

/* ================= ГЛАВНЫЙ ЭКРАН ================= */

export function SettingsView() {
  const qc = useQueryClient()
  const { data: stages } = useStages()

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['stages'] })
    qc.invalidateQueries({ queryKey: ['companies'] })
    qc.invalidateQueries({ queryKey: ['dashboard'] })
  }

  const update = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) =>
      api(`/api/stages/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    onSuccess: invalidate,
  })

  const create = useMutation({
    mutationFn: (data: { name: string; color: string }) => api('/api/stages', { method: 'POST', body: JSON.stringify(data) }),
    onSuccess: () => { invalidate(); toast({ title: 'Стадия добавлена' }) },
  })

  const remove = useMutation({
    mutationFn: ({ id, moveTo }: { id: string; moveTo?: string }) => api(`/api/stages/${id}${moveTo ? `?moveTo=${moveTo}` : ''}`, { method: 'DELETE' }),
    onSuccess: () => { invalidate(); toast({ title: 'Стадия удалена' }) },
    onError: (e: Error) => toast({ title: 'Не удалось удалить', description: e.message, variant: 'destructive' }),
  })

  const move = async (stage: Stage, dir: -1 | 1) => {
    if (!stages) return
    const idx = stages.findIndex((s) => s.id === stage.id)
    const target = stages[idx + dir]
    if (!target) return
    await api(`/api/stages/${stage.id}`, { method: 'PATCH', body: JSON.stringify({ order: target.order }) })
    await api(`/api/stages/${target.id}`, { method: 'PATCH', body: JSON.stringify({ order: stage.order }) })
    invalidate()
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold">Настройки</h1>
        <p className="hud-label mt-1">бортсистема // воронка, связь, интеграции</p>
      </div>

      <MailSection />

      <IntegrationsSection />

      <SectionCard title="Стадии воронки" tag="сегменты" icon={<Palette className="h-4 w-4 text-violet-300/80" />}>
        <p className="mb-4 text-xs text-muted-foreground">
          Добавляйте, переименовывайте и двигайте порядок. «Победа» и «Отказ» влияют на аналитику и сигналы об остывающих контрагентах.
        </p>
        <div className="space-y-2">
          {stages?.map((s, i) => (
            <div key={s.id} className="flex flex-wrap items-center gap-2 rounded-md border border-white/[0.06] bg-white/[0.02] p-2.5">
              <div className="flex flex-col gap-0.5">
                <button className="rounded p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-20" disabled={i === 0} onClick={() => move(s, -1)} aria-label="Выше">
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button className="rounded p-0.5 text-muted-foreground hover:text-foreground disabled:opacity-20" disabled={i === (stages?.length || 0) - 1} onClick={() => move(s, 1)} aria-label="Ниже">
                  <ArrowDown className="h-3 w-3" />
                </button>
              </div>

              <Select value={s.color} onValueChange={(color) => update.mutate({ id: s.id, data: { color } })}>
                <SelectTrigger className="h-8 w-9 p-0 justify-center" aria-label="Цвет стадии">
                  <span className="h-3.5 w-3.5 rounded-full" style={{ background: STAGE_COLORS[s.color], boxShadow: `0 0 6px ${STAGE_COLORS[s.color]}88` }} />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(STAGE_COLORS).map(([key, hex]) => (
                    <SelectItem key={key} value={key}>
                      <span className="mr-1.5 inline-block h-3 w-3 rounded-full" style={{ background: hex }} />
                      {key}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Input
                className="h-8 min-w-36 flex-1"
                defaultValue={s.name}
                onBlur={(e) => { if (e.target.value.trim() && e.target.value !== s.name) update.mutate({ id: s.id, data: { name: e.target.value.trim() } }) }}
              />

              <button
                className={cn('flex items-center gap-1 rounded-sm border px-2 py-1 font-mono text-[10px] uppercase tracking-wide transition-colors',
                  s.isWon ? 'border-violet-500/50 bg-violet-500/15 text-violet-300' : 'border-white/10 text-muted-foreground hover:text-foreground')}
                onClick={() => update.mutate({ id: s.id, data: { isWon: !s.isWon } })}
                title="Победная стадия"
              >
                <Trophy className="h-3 w-3" />Победа
              </button>
              <button
                className={cn('flex items-center gap-1 rounded-sm border px-2 py-1 font-mono text-[10px] uppercase tracking-wide transition-colors',
                  s.isLost ? 'border-rose-500/50 bg-rose-500/15 text-rose-300' : 'border-white/10 text-muted-foreground hover:text-foreground')}
                onClick={() => update.mutate({ id: s.id, data: { isLost: !s.isLost } })}
                title="Стадия отказа"
              >
                <XCircle className="h-3 w-3" />Отказ
              </button>

              <span className="rounded-sm bg-white/5 px-2 py-0.5 font-mono text-[10px] tabular-nums text-muted-foreground">{s._count?.companies ?? 0} комп.</span>

              <DeleteStageButton stage={s} stages={stages || []} onDelete={(moveTo) => remove.mutate({ id: s.id, moveTo })} />
            </div>
          ))}
        </div>
        <AddStageRow onAdd={(name, color) => create.mutate({ name, color })} />
      </SectionCard>

      <SectionCard title="О системе" tag="бортжурнал" icon={<span className="font-mono text-xs text-violet-300/80">◈</span>}>
        <div className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-2">
          <div>АНДРОМЕДА — кокпит командировок</div>
          <div>Версия 1.1 • Next.js 16 • Prisma • SQLite</div>
          <div>Экспорт отчётов: PDF, Excel, отправка почтой</div>
          <div>Данные хранятся локально в вашей базе</div>
          <div>Архитектура готова к подключению экипажа (ownerId)</div>
          <div>Календарь: экспорт ICS (Google / Apple / Outlook)</div>
        </div>
      </SectionCard>
    </div>
  )
}

/* ================= СВЯЗЬ: SMTP (mail.ru) ================= */

function MailSection() {
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({
    queryKey: ['mail-settings'],
    queryFn: () => api<{ settings: MailSettingsPublic; defaults: { smtpHost: string; smtpPort: number } }>('/api/settings'),
  })
  const s = data?.settings

  const [form, setForm] = React.useState({ smtpHost: '', smtpPort: 465, smtpUser: '', smtpPass: '', fromName: '', defaultTo: '' })
  const [inited, setInited] = React.useState(false)

  React.useEffect(() => {
    if (s && !inited) {
      setForm({
        smtpHost: s.smtpHost,
        smtpPort: s.smtpPort,
        smtpUser: s.smtpUser,
        smtpPass: '',
        fromName: s.fromName,
        defaultTo: s.defaultTo,
      })
      setInited(true)
    }
  }, [s, inited])

  const save = useMutation({
    mutationFn: () =>
      api('/api/settings', {
        method: 'PUT',
        body: JSON.stringify({
          smtpHost: form.smtpHost,
          smtpPort: Number(form.smtpPort) || 465,
          smtpUser: form.smtpUser,
          ...(form.smtpPass ? { smtpPass: form.smtpPass } : {}),
          fromName: form.fromName,
          defaultTo: form.defaultTo,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['mail-settings'] })
      setForm((f) => ({ ...f, smtpPass: '' }))
      toast({ title: 'Настройки связи сохранены' })
    },
    onError: (e: Error) => toast({ title: 'Не сохранено', description: e.message, variant: 'destructive' }),
  })

  const test = useMutation({
    mutationFn: () => api('/api/settings/test', { method: 'POST', body: JSON.stringify({ to: form.defaultTo }) }),
    onSuccess: () => toast({ title: 'Связь установлена', description: `Тестовое письмо ушло на ${form.defaultTo}` }),
    onError: (e: Error) => toast({ title: 'Связь не прошла', description: e.message, variant: 'destructive' }),
  })

  if (isLoading) {
    return (
      <SectionCard title="Связь" tag="коммуникации" icon={<Radio className="h-4 w-4 text-violet-300/80" />}>
        <div className="flex items-center gap-2 py-6 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span className="font-mono text-[11px] uppercase tracking-widest">чтение конфигурации…</span>
        </div>
      </SectionCard>
    )
  }

  const configured = s?.smtpUser && s.hasPassword

  return (
    <SectionCard
      title="Связь"
      tag="коммуникации"
      icon={<Radio className={cn('h-4 w-4', configured ? 'text-violet-300' : 'text-zinc-500')} />}
      action={
        <span className={cn('flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.15em]', configured ? 'text-violet-300' : 'text-muted-foreground')}>
          <span className={cn('inline-block h-1.5 w-1.5 rounded-full', configured ? 'animate-pulse bg-violet-400' : 'bg-zinc-600')} />
          {configured ? 'канал активен' : 'не настроено'}
        </span>
      }
    >
      <p className="mb-4 text-xs text-muted-foreground">
        Отчёты о командировках уходят с вашей почты по SMTP. Для mail.ru нужен <b>пароль для внешних приложений</b>: Настройки почты → Безопасность → Пароли для внешних приложений.
      </p>

      <div className="grid gap-3">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="hud-label mb-1.5 block">SMTP-сервер</label>
            <Input value={form.smtpHost} onChange={(e) => setForm({ ...form, smtpHost: e.target.value })} placeholder="smtp.mail.ru" />
          </div>
          <div>
            <label className="hud-label mb-1.5 block">Порт</label>
            <Input
              value={form.smtpPort}
              onChange={(e) => setForm({ ...form, smtpPort: Number(e.target.value.replace(/[^\d]/g, '')) || 465 })}
              inputMode="numeric"
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="hud-label mb-1.5 block">Логин (ваш email)</label>
            <Input value={form.smtpUser} onChange={(e) => setForm({ ...form, smtpUser: e.target.value })} placeholder="pilot@mail.ru" type="email" />
          </div>
          <div>
            <label className="hud-label mb-1.5 block">
              Пароль приложения {s?.hasPassword && <span className="text-violet-300/80">{'// сохранён'}</span>}
            </label>
            <Input
              value={form.smtpPass}
              onChange={(e) => setForm({ ...form, smtpPass: e.target.value })}
              placeholder={s?.hasPassword ? '•••••••• (новый — заменит)' : 'пароль для внешних приложений'}
              type="password"
            />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="hud-label mb-1.5 block">Подпись в письмах</label>
            <Input value={form.fromName} onChange={(e) => setForm({ ...form, fromName: e.target.value })} placeholder="АНДРОМЕДА" />
          </div>
          <div>
            <label className="hud-label mb-1.5 block">Получатель по умолчанию</label>
            <Input value={form.defaultTo} onChange={(e) => setForm({ ...form, defaultTo: e.target.value })} placeholder="куда слать отчёты" type="email" />
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
        <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground/70">
          {form.smtpHost || 'smtp.mail.ru'}:{form.smtpPort} • SSL
        </span>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5"
            disabled={test.isPending || !configured || !form.defaultTo}
            onClick={() => {
              if (form.smtpPass || !s?.hasPassword) {
                toast({ title: 'Сначала сохраните настройки', description: 'Проверка связи использует сохранённый пароль' })
                return
              }
              test.mutate()
            }}
          >
            {test.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            Проверить связь
          </Button>
          <Button size="sm" className="gap-1.5 bg-primary hover:bg-violet-500" disabled={save.isPending} onClick={() => save.mutate()}>
            {save.isPending ? 'Сохранение…' : 'Сохранить'}
          </Button>
        </div>
      </div>
    </SectionCard>
  )
}

/* ================= ИНТЕГРАЦИИ ================= */

function IntegrationsSection() {
  return (
    <SectionCard title="Интеграции" tag="шлюзы" icon={<CalendarDays className="h-4 w-4 text-violet-300/80" />}>
      <div className="space-y-2">
        <div className="flex items-start gap-3 rounded-md border border-white/[0.06] bg-white/[0.02] p-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-violet-500/30 bg-violet-500/10 text-violet-300">
            <CalendarDays className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-sm font-medium">Google Calendar / Apple Calendar</div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              В карточке поездки кнопка «В календарь» выгружает .ics — поездка и все встречи с напоминаниями импортируются в ваш календарь.
            </p>
          </div>
          <span className="hud-label shrink-0 rounded-sm border border-violet-500/30 bg-violet-500/10 px-1.5 py-0.5 !text-violet-300">активно</span>
        </div>

        <div className="flex items-start gap-3 rounded-md border border-white/[0.06] bg-white/[0.02] p-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-violet-500/30 bg-violet-500/10 text-violet-300">
            <Mail className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-sm font-medium">Почта: mail.ru / Gmail / Яндекс</div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Любой ящик с SMTP и паролем приложения — раздел «Связь» выше. Отчёты отправляются с вашего адреса одним нажатием.
            </p>
          </div>
          <span className="hud-label shrink-0 rounded-sm border border-violet-500/30 bg-violet-500/10 px-1.5 py-0.5 !text-violet-300">активно</span>
        </div>

        <div className="flex items-start gap-3 rounded-md border border-white/[0.06] bg-white/[0.02] p-3 opacity-60">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-white/10 bg-white/[0.04] text-zinc-500">
            <Radio className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-sm font-medium">OAuth-подключения (Gmail, Google Calendar API)</div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Прямая синхронизация через OAuth появится на следующей орбите — пока используйте .ics и SMTP, они покрывают те же задачи.
            </p>
          </div>
          <span className="hud-label shrink-0 rounded-sm border border-white/10 px-1.5 py-0.5">скоро</span>
        </div>
      </div>
    </SectionCard>
  )
}

/* ================= КНОПКА УДАЛЕНИЯ СТАДИИ ================= */

function DeleteStageButton({ stage, stages, onDelete }: { stage: Stage; stages: Stage[]; onDelete: (moveTo?: string) => void }) {
  const count = stage._count?.companies ?? 0
  const others = stages.filter((s) => s.id !== stage.id)
  const [moveTo, setMoveTo] = React.useState(others[0]?.id || '')

  if (count > 0 && others.length === 0) {
    return <Button variant="ghost" size="sm" className="h-7 px-2 text-rose-300/50" disabled title="Нужна вторая стадия для переноса">Удалить</Button>
  }

  return (
    <div className="flex items-center gap-1">
      {count > 0 && (
        <Select value={moveTo} onValueChange={setMoveTo}>
          <SelectTrigger className="h-7 w-28 text-[10px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            {others.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>
      )}
      <Button
        variant="ghost"
        size="sm"
        className="h-7 gap-1 px-2 text-rose-300 hover:bg-rose-500/10"
        onClick={() => {
          if (count > 0) {
            if (confirm(`Перенести ${count} компаний на «${others.find((s) => s.id === moveTo)?.name}» и удалить стадию?`)) onDelete(moveTo)
          } else if (confirm(`Удалить стадию «${stage.name}»?`)) {
            onDelete()
          }
        }}
      >
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  )
}

function AddStageRow({ onAdd }: { onAdd: (name: string, color: string) => void }) {
  const [name, setName] = React.useState('')
  const [color, setColor] = React.useState('graphite')
  return (
    <form
      className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-3"
      onSubmit={(e) => { e.preventDefault(); if (name.trim()) { onAdd(name.trim(), color); setName('') } }}
    >
      <Select value={color} onValueChange={setColor}>
        <SelectTrigger className="h-8 w-9 p-0 justify-center" aria-label="Цвет новой стадии">
          <span className="h-3.5 w-3.5 rounded-full" style={{ background: STAGE_COLORS[color] }} />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(STAGE_COLORS).map(([key, hex]) => (
            <SelectItem key={key} value={key}>
              <span className="mr-1.5 inline-block h-3 w-3 rounded-full" style={{ background: hex }} />
              {key}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Input className="h-8 min-w-36 flex-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="Новая стадия…" />
      <Button type="submit" size="sm" className="h-8 gap-1 bg-primary hover:bg-violet-500" disabled={!name.trim()}>
        <Plus className="h-3.5 w-3.5" />Добавить
      </Button>
    </form>
  )
}
