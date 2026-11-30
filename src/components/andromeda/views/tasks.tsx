'use client'

import * as React from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useNav } from '@/lib/store'
import type { Task } from '@/lib/types'
import { EmptyState } from '../ui-bits'
import { TaskCreateDialog } from '../create-dialogs'
import { relativeDays, toDateInput } from '@/lib/format'
import { cn } from '@/lib/utils'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/hooks/use-toast'
import { Plus, Star, Building2, Trash2 } from 'lucide-react'

const COLUMNS: { status: 'todo' | 'doing' | 'done'; label: string; hint: string }[] = [
  { status: 'todo', label: 'К выполнению', hint: 'Ждут своего часа' },
  { status: 'doing', label: 'В работе', hint: 'В движении' },
  { status: 'done', label: 'Готово', hint: 'Закрытые дела' },
]

export function TasksView() {
  const qc = useQueryClient()
  const { openCompany } = useNav()
  const [createOpen, setCreateOpen] = React.useState(false)
  const [drag, setDrag] = React.useState<string | null>(null)
  const [over, setOver] = React.useState<string | null>(null)

  const { data: tasks, isLoading } = useQuery({ queryKey: ['tasks'], queryFn: () => api<Task[]>('/api/tasks') })

  const move = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      api(`/api/tasks/${id}`, { method: 'PATCH', body: JSON.stringify({ status, done: status === 'done' }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })

  const toggle = useMutation({
    mutationFn: (t: Task) => api(`/api/tasks/${t.id}`, { method: 'PATCH', body: JSON.stringify({ done: !t.done }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast({ title: 'Готово' })
    },
  })

  if (isLoading || !tasks) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-52 rounded bg-white/5" />
        <div className="grid gap-3 md:grid-cols-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-72 rounded-lg bg-white/5" />)}</div>
      </div>
    )
  }

  const open = tasks.filter((t) => !t.done)
  const done = tasks.filter((t) => t.done).slice(-30).reverse()

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="mr-auto">
          <h1 className="font-display text-xl font-bold">Задачи</h1>
          <p className="hud-label mt-1">{open.length} открытых • напоминания работают</p>
        </div>
        <Button size="sm" className="gap-1.5" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />Задача
        </Button>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {COLUMNS.map((col) => {
          const items = col.status === 'done' ? done : tasks.filter((t) => t.status === col.status && !t.done)
          return (
            <div
              key={col.status}
              className={cn(
                'flex flex-col rounded-lg border bg-white/[0.02] p-3',
                over === col.status ? 'border-primary/60 bg-primary/[0.06]' : 'border-white/[0.06]'
              )}
              onDragOver={(e) => { e.preventDefault(); setOver(col.status) }}
              onDragLeave={() => setOver((o) => (o === col.status ? null : o))}
              onDrop={(e) => {
                e.preventDefault()
                setOver(null)
                const id = e.dataTransfer.getData('text/plain') || drag
                if (id) move.mutate({ id, status: col.status })
                setDrag(null)
              }}
            >
              <div className="mb-3 flex items-baseline justify-between px-1">
                <div>
                  <div className="text-sm font-semibold">{col.label}</div>
                  <div className="hud-label mt-0.5">{col.hint}</div>
                </div>
                <span className="rounded-sm bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-zinc-400">{items.length}</span>
              </div>
              <div className="star-scroll max-h-[60vh] space-y-2 overflow-y-auto">
                {items.length === 0 && (
                  <div className="rounded-lg border border-dashed border-white/10 px-3 py-6 text-center">
                    <span className="hud-label">Пусто</span>
                  </div>
                )}
                {items.map((t) => {
                  const due = t.dueAt ? relativeDays(t.dueAt) : null
                  const overdue = t.dueAt && new Date(t.dueAt) < new Date() && !t.done
                  return (
                    <div
                      key={t.id}
                      draggable
                      onDragStart={(e) => { e.dataTransfer.setData('text/plain', t.id); e.dataTransfer.effectAllowed = 'move'; setDrag(t.id) }}
                      className={cn(
                        'group cursor-grab rounded-lg border bg-card/80 p-3 transition-all hover:border-violet-500/40',
                        overdue ? 'border-rose-500/30' : 'border-white/[0.06]'
                      )}
                    >
                      <div className="flex items-start gap-2.5">
                        <Checkbox className="mt-0.5" checked={t.done} onCheckedChange={() => toggle.mutate(t)} />
                        <div className="min-w-0 flex-1">
                          <div className={cn('text-sm font-medium leading-snug', t.done && 'text-muted-foreground line-through')}>{t.title}</div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px]">
                            {t.company && (
                              <button className="inline-flex items-center gap-1 text-violet-300 hover:underline" onClick={() => openCompany(t.company!.id)}>
                                <Building2 className="h-3 w-3" />{t.company.name}
                              </button>
                            )}
                            {due && (
                              <span className={cn(
                                'font-mono tabular-nums',
                                overdue ? 'font-semibold text-rose-300' : due.tone === 'warn' ? 'text-amber-300/90' : 'text-muted-foreground'
                              )}>
                                {t.dueAt ? `${toDateInput(t.dueAt)} • ` : ''}{due.text}
                              </span>
                            )}
                            {t.priority === 1 && <span className="inline-flex items-center gap-0.5 text-violet-300"><Star className="h-3 w-3 fill-violet-300" />важно</span>}
                          </div>
                        </div>
                        <button
                          className="rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-rose-500/10 hover:text-rose-300 group-hover:opacity-100 touch:opacity-100"
                          aria-label="Удалить"
                          onClick={async () => {
                            await api(`/api/tasks/${t.id}`, { method: 'DELETE' })
                            qc.invalidateQueries({ queryKey: ['tasks'] })
                            qc.invalidateQueries({ queryKey: ['dashboard'] })
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
      <TaskCreateDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  )
}
