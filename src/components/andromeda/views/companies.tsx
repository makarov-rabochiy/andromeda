'use client'

import * as React from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useNav } from '@/lib/store'
import type { Company, Stage } from '@/lib/types'
import { useStages, PriorityStars, StageBadge, TouchChip, EmptyState } from '../ui-bits'
import { daysSince, relativeDays } from '@/lib/format'
import { CompanyCreateDialog } from '../create-dialogs'
import { cn } from '@/lib/utils'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/hooks/use-toast'
import { Building2, Columns3, Rows3, Search, Plus, MoreVertical, ArrowRight, MapPin } from 'lucide-react'

export function CompaniesView() {
  const { openCompany, setView } = useNav()
  const qc = useQueryClient()
  const { data: stages } = useStages()
  const [mode, setMode] = React.useState<'kanban' | 'table'>('kanban')
  const [q, setQ] = React.useState('')
  const [dragId, setDragId] = React.useState<string | null>(null)
  const [dragOverStage, setDragOverStage] = React.useState<string | null>(null)
  const [createStageId, setCreateStageId] = React.useState<string | undefined>(undefined)
  const [createOpen, setCreateOpen] = React.useState(false)

  const { data: companies, isLoading } = useQuery({
    queryKey: ['companies', q],
    queryFn: () => api<Company[]>(`/api/companies?q=${encodeURIComponent(q)}`),
  })

  const move = useMutation({
    mutationFn: ({ id, stageId }: { id: string; stageId: string }) =>
      api(`/api/companies/${id}`, { method: 'PATCH', body: JSON.stringify({ stageId }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['companies'] })
      qc.invalidateQueries({ queryKey: ['stages'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (e: Error) => toast({ title: 'Не удалось переместить', description: e.message, variant: 'destructive' }),
  })

  const openCreate = (stageId?: string) => { setCreateStageId(stageId); setCreateOpen(true) }

  if (isLoading || !companies || !stages) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-64 rounded-lg bg-white/5" />
        <div className="flex gap-3 overflow-hidden">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-96 w-72 shrink-0 rounded-xl bg-white/5" />)}
        </div>
      </div>
    )
  }

  const header = (
    <div className="flex flex-wrap items-center gap-2">
      <div className="mr-auto">
        <h1 className="font-display text-xl font-bold">Компании</h1>
        <p className="text-xs text-muted-foreground">{companies.length} фирм в воронке</p>
      </div>
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск…" className="h-9 w-44 pl-8 md:w-56" />
      </div>
      <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => setMode(mode === 'kanban' ? 'table' : 'kanban')} aria-label="Переключить вид">
        {mode === 'kanban' ? <Rows3 className="h-4 w-4" /> : <Columns3 className="h-4 w-4" />}
      </Button>
      <Button size="sm" className="gap-1.5" onClick={() => openCreate()}>
        <Plus className="h-4 w-4" />Компания
      </Button>
    </div>
  )

  if (companies.length === 0) {
    return (
      <div className="space-y-4">
        {header}
        <EmptyState
          icon={<Building2 className="h-12 w-12" />}
          title={q ? 'Ничего не найдено' : 'Пока ни одной компании'}
          hint={q ? 'Попробуйте другой запрос' : 'Добавьте первую фирму — и начните строить воронку'}
          action={!q ? <Button size="sm" onClick={() => openCreate()}>Добавить компанию</Button> : undefined}
        />
      </div>
    )
  }

  if (mode === 'table') {
    return (
      <div className="space-y-4">
        {header}
        <div className="overflow-x-auto rounded-xl glass">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Компания</TableHead>
                <TableHead className="hidden md:table-cell">Город</TableHead>
                <TableHead>Стадия</TableHead>
                <TableHead className="hidden sm:table-cell">Приоритет</TableHead>
                <TableHead className="hidden lg:table-cell text-right">Контакты</TableHead>
                <TableHead className="hidden lg:table-cell text-right">Визиты</TableHead>
                <TableHead className="hidden md:table-cell">Касание</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {companies.map((c) => (
                <TableRow key={c.id} className="cursor-pointer" onClick={() => openCompany(c.id)}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell className="hidden md:table-cell text-muted-foreground">{c.city || '—'}</TableCell>
                  <TableCell><StageBadge stage={c.stage} /></TableCell>
                  <TableCell className="hidden sm:table-cell"><PriorityStars p={c.priority} /></TableCell>
                  <TableCell className="hidden lg:table-cell text-right">{c._count?.contacts ?? 0}</TableCell>
                  <TableCell className="hidden lg:table-cell text-right">{c._count?.visits ?? 0}</TableCell>
                  <TableCell className="hidden md:table-cell"><TouchChip days={daysSince(c.lastTouchAt)} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {header}
      <div className="star-scroll -mx-3 flex gap-3 overflow-x-auto px-3 pb-3 md:-mx-4 md:px-4 lg:mx-0 lg:grid lg:grid-cols-4 lg:overflow-visible xl:grid-cols-5">
        {stages.map((stage) => {
          const items = companies.filter((c) => c.stageId === stage.id)
          return (
            <div
              key={stage.id}
              className={cn(
                'flex w-[280px] shrink-0 flex-col rounded-xl border lg:w-auto',
                dragOverStage === stage.id ? 'border-primary/60 bg-primary/[0.06]' : 'border-white/8 bg-white/[0.02]'
              )}
              onDragOver={(e) => { e.preventDefault(); setDragOverStage(stage.id) }}
              onDragLeave={() => setDragOverStage((s) => (s === stage.id ? null : s))}
              onDrop={(e) => {
                e.preventDefault()
                setDragOverStage(null)
                const id = e.dataTransfer.getData('text/plain') || dragId
                if (id && id !== stage.id) {
                  const c = companies.find((x) => x.id === id)
                  if (c && c.stageId !== stage.id) move.mutate({ id, stageId: stage.id })
                }
                setDragId(null)
              }}
            >
              <div className="flex items-center gap-2 px-3 py-3">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: stage.color === 'zinc' ? '#a1a1aa' : stage.color === 'slate' ? '#64748b' : stage.color === 'violet' ? '#8b5cf6' : stage.color === 'fuchsia' ? '#d946ef' : stage.color === 'amber' ? '#f59e0b' : stage.color === 'emerald' ? '#10b981' : stage.color === 'rose' ? '#f43f5e' : stage.color === 'cyan' ? '#22d3ee' : '#8b5cf6' }}
                />
                <span className="text-sm font-semibold">{stage.name}</span>
                <span className="rounded-full bg-white/5 px-1.5 text-xs text-muted-foreground">{items.length}</span>
                <div className="flex-1" />
                <button
                  className="rounded p-1 text-muted-foreground hover:bg-white/10 hover:text-foreground"
                  onClick={() => openCreate(stage.id)}
                  aria-label={`Добавить компанию в «${stage.name}»`}
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              <div className="star-scroll flex-1 space-y-2 overflow-y-auto px-2 pb-3" style={{ maxHeight: 'calc(100vh - 300px)' }}>
                {items.map((c) => (
                  <CompanyCard
                    key={c.id}
                    company={c}
                    onOpen={() => openCompany(c.id)}
                    onDragStart={() => setDragId(c.id)}
                    onMove={(stageId) => move.mutate({ id: c.id, stageId })}
                    stages={stages}
                  />
                ))}
                {items.length === 0 && (
                  <div className="rounded-lg border border-dashed border-white/10 px-3 py-6 text-center text-[11px] text-muted-foreground/60">
                    Перетащите карточку
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
      <CompanyCreateDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  )
}

function CompanyCard({
  company, onOpen, onDragStart, onMove, stages,
}: {
  company: Company
  onOpen: () => void
  onDragStart: () => void
  onMove: (stageId: string) => void
  stages: Stage[]
}) {
  const days = daysSince(company.lastTouchAt)
  return (
    <div
      draggable
      onDragStart={(e) => { e.dataTransfer.setData('text/plain', company.id); e.dataTransfer.effectAllowed = 'move'; onDragStart() }}
      className="group cursor-pointer rounded-lg border border-white/8 bg-card/80 p-3 transition-all hover:border-violet-500/40 hover:shadow-[0_0_20px_rgba(139,92,246,0.12)]"
      onClick={onOpen}
    >
      <div className="flex items-start justify-between gap-1">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold leading-snug">{company.name}</div>
          {company.city && (
            <div className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
              <MapPin className="h-3 w-3" />{company.city}
            </div>
          )}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
            <button className="rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-white/10 group-hover:opacity-100 touch:opacity-100" aria-label="Меню">
              <MoreVertical className="h-3.5 w-3.5" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent onClick={(e) => e.stopPropagation()} className="glass">
            <div className="px-2 py-1 text-[10px] uppercase text-muted-foreground">Переместить</div>
            {stages.filter((s) => s.id !== company.stageId).map((s) => (
              <DropdownMenuItem key={s.id} onClick={() => onMove(s.id)}>
                <span className="h-2 w-2 rounded-full" style={{ background: s.color === 'zinc' ? '#a1a1aa' : s.color === 'slate' ? '#64748b' : '#8b5cf6' }} />
                {s.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="mt-2 flex items-center justify-between">
        <PriorityStars p={company.priority} />
        <div className="flex items-center gap-2">
          {company.tags && company.tags.split(',').filter(Boolean).slice(0, 2).map((t) => (
            <span key={t} className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-muted-foreground">{t.trim()}</span>
          ))}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between border-t border-white/5 pt-2">
        <TouchChip days={days} />
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <span title="Контактов">{company._count?.contacts ?? 0}👤</span>
          <ArrowRight className="h-3 w-3 opacity-0 transition-opacity group-hover:opacity-60" />
        </div>
      </div>
    </div>
  )
}
