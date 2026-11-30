'use client'

import * as React from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { Stage } from '@/lib/types'
import { useStages, SectionCard } from '../ui-bits'
import { STAGE_COLORS } from '@/lib/types'
import { cn } from '@/lib/utils'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/hooks/use-toast'
import { Plus, Trash2, ArrowUp, ArrowDown, Trophy, XCircle, Palette } from 'lucide-react'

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
        <p className="text-xs text-muted-foreground">воронка, стадии и приоритеты системы</p>
      </div>

      <SectionCard title="Стадии воронки" icon={<Palette className="h-4 w-4 text-violet-400" />}>
        <p className="mb-4 text-xs text-muted-foreground">
          Добавляйте, переименовывайте и перетаскивайте порядок. «Победа» и «Проигрыш» влияют на аналитику и уведомления об остывающих клиентах.
        </p>
        <div className="space-y-2">
          {stages?.map((s, i) => (
            <div key={s.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-white/8 bg-white/[0.02] p-2.5">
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
                  <span className="h-3.5 w-3.5 rounded-full" style={{ background: STAGE_COLORS[s.color], boxShadow: `0 0 8px ${STAGE_COLORS[s.color]}88` }} />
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
                className={cn('flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] transition-colors',
                  s.isWon ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300' : 'border-white/10 text-muted-foreground hover:text-foreground')}
                onClick={() => update.mutate({ id: s.id, data: { isWon: !s.isWon } })}
                title="Победная стадия"
              >
                <Trophy className="h-3 w-3" />Победа
              </button>
              <button
                className={cn('flex items-center gap-1 rounded-full border px-2 py-1 text-[10px] transition-colors',
                  s.isLost ? 'border-rose-500/50 bg-rose-500/15 text-rose-300' : 'border-white/10 text-muted-foreground hover:text-foreground')}
                onClick={() => update.mutate({ id: s.id, data: { isLost: !s.isLost } })}
                title="Проигрышная стадия"
              >
                <XCircle className="h-3 w-3" />Отказ
              </button>

              <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-muted-foreground">{s._count?.companies ?? 0} комп.</span>

              <DeleteStageButton stage={s} stages={stages || []} onDelete={(moveTo) => remove.mutate({ id: s.id, moveTo })} />
            </div>
          ))}
        </div>
        <AddStageRow onAdd={(name, color) => create.mutate({ name, color })} />
      </SectionCard>

      <SectionCard title="О системе" icon={<span>🌌</span>}>
        <div className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-2">
          <div>АНДРОМЕДА — личная CRM для командировок</div>
          <div>Версия 1.0 • Next.js 16 • Prisma • SQLite</div>
          <div>Экспорт отчётов: PDF и Excel</div>
          <div>Данные хранятся локально в вашей базе</div>
          <div>Архитектура готова к подключению команды (ownerId)</div>
          <div>Интеграции: ICS-ссылки и Google Calendar — в разработке</div>
        </div>
      </SectionCard>
    </div>
  )
}

function DeleteStageButton({ stage, stages, onDelete }: { stage: Stage; stages: Stage[]; onDelete: (moveTo?: string) => void }) {
  const count = stage._count?.companies ?? 0
  const others = stages.filter((s) => s.id !== stage.id)
  const [moveTo, setMoveTo] = React.useState(others[0]?.id || '')

  if (count > 0 && others.length === 0) {
    return <Button variant="ghost" size="sm" className="h-7 px-2 text-rose-400/50" disabled title="Нужна вторая стадия для переноса">Удалить</Button>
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
        className="h-7 gap-1 px-2 text-rose-400 hover:bg-rose-500/10"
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
  const [color, setColor] = React.useState('cyan')
  return (
    <form
      className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/5 pt-3"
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
      <Button type="submit" size="sm" className="h-8 gap-1" disabled={!name.trim()}>
        <Plus className="h-3.5 w-3.5" />Добавить
      </Button>
    </form>
  )
}
