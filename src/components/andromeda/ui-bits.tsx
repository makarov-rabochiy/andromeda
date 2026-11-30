'use client'

import * as React from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { STAGE_COLORS } from '@/lib/types'
import type { Stage } from '@/lib/types'
import { cn } from '@/lib/utils'

export function useStages() {
  return useQuery({
    queryKey: ['stages'],
    queryFn: () => api<Stage[]>('/api/stages'),
  })
}

export function StageDot({ color, className }: { color?: string; className?: string }) {
  const c = STAGE_COLORS[color || 'violet'] || '#a78bfa'
  return (
    <span
      className={cn('inline-block h-2 w-2 rounded-full shrink-0', className)}
      style={{ background: c, boxShadow: `0 0 6px ${c}55` }}
    />
  )
}

export function StageBadge({ stage }: { stage?: { name: string; color: string } | null }) {
  if (!stage) return <span className="text-xs text-muted-foreground">без стадии</span>
  const c = STAGE_COLORS[stage.color] || '#a78bfa'
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-sm px-1.5 py-0.5 text-[10px] font-mono uppercase tracking-[0.08em]"
      style={{ background: 'rgba(255,255,255,0.04)', color: c, border: `1px solid ${c}30` }}
    >
      <span className="h-1 w-1 rounded-full" style={{ background: c }} />
      {stage.name}
    </span>
  )
}

export function PriorityStars({ p, className }: { p: number; className?: string }) {
  const color = p === 1 ? '#d3bfff' : p === 2 ? '#8b90a0' : '#4b4e5c'
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} title={p === 1 ? 'Высокий приоритет' : p === 2 ? 'Средний' : 'Низкий'}>
      {[1, 2, 3].map((i) => (
        <svg key={i} viewBox="0 0 24 24" className="h-3 w-3" fill={i <= 4 - p ? color : 'none'} stroke={color} strokeWidth="1.5">
          <path d="M12 2l2.9 6.26L21.5 9.27l-4.75 4.37 1.15 6.61L12 17.77l-5.9 3.48 1.15-6.61L2.5 9.27l6.6-1.01z" />
        </svg>
      ))}
    </span>
  )
}

/* Кокпит-индикаторы: монохром + акцент для «живых» состояний, красный — только тревога */
const STATUS_STYLES: Record<string, string> = {
  draft: 'bg-white/[0.03] text-zinc-400 border-white/10',
  planning: 'bg-violet-500/10 text-violet-300 border-violet-500/30',
  approved: 'bg-white/[0.06] text-zinc-100 border-white/25',
  active: 'bg-fuchsia-500/10 text-fuchsia-300 border-fuchsia-500/40',
  done: 'bg-white/[0.04] text-zinc-300 border-white/15',
  reported: 'bg-violet-500/10 text-violet-300 border-violet-500/30',
  planned: 'bg-white/[0.03] text-zinc-400 border-white/10',
  confirmed: 'bg-violet-500/10 text-violet-300 border-violet-500/30',
  moved: 'bg-amber-500/10 text-amber-300/90 border-amber-500/30',
  cancelled: 'bg-rose-500/10 text-rose-300 border-rose-500/30',
  todo: 'bg-white/[0.03] text-zinc-400 border-white/10',
  doing: 'bg-violet-500/10 text-violet-300 border-violet-500/30',
}

const STATUS_LABELS: Record<string, string> = {
  draft: 'Черновик', planning: 'Планируется', approved: 'Утверждена', active: 'Идёт', done: 'Завершена', reported: 'Отчёт сдан',
  planned: 'Запланирован', confirmed: 'Подтверждён', moved: 'Перенесён', cancelled: 'Отменён',
  todo: 'К выполнению', doing: 'В работе',
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-sm border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em]', STATUS_STYLES[status] || 'border-white/10 text-muted-foreground bg-white/[0.03]', className)}>
      {(status === 'active' || status === 'doing') && <span className="relative flex h-1.5 w-1.5">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-current" />
      </span>}
      {STATUS_LABELS[status] || status}
    </span>
  )
}

export function TouchChip({ days }: { days: number }) {
  const tone = days >= 90 ? 'text-rose-300' : days >= 60 ? 'text-amber-300/90' : days >= 30 ? 'text-zinc-400' : 'text-violet-300/80'
  return <span className={cn('font-mono text-[11px]', tone)}>{days >= 999 ? 'никогда' : `${days} дн.`}</span>
}

export function EmptyState({ icon, title, hint, action }: { icon: React.ReactNode; title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-white/10 bg-white/[0.015] px-6 py-12 text-center">
      <div className="mb-3 text-muted-foreground/50">{icon}</div>
      <p className="text-sm font-medium text-foreground/90">{title}</p>
      {hint && <p className="mt-1 max-w-sm text-xs text-muted-foreground">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function SectionCard({ title, icon, action, children, className, tag }: {
  title?: string
  icon?: React.ReactNode
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
  tag?: string
}) {
  return (
    <section className={cn('relative rounded-lg glass p-4 md:p-5', className)}>
      {(title || action) && (
        <header className="mb-4 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground/90">
            {icon}
            {title}
            {tag && <span className="hud-label ml-1 hidden sm:inline">{'// '}{tag}</span>}
          </h2>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}

export function KpiCard({ label, value, icon, hint, pulse }: {
  label: string
  value: React.ReactNode
  icon: React.ReactNode
  hint?: string
  pulse?: boolean
}) {
  return (
    <div className="relative overflow-hidden rounded-lg glass p-4">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-violet-400/60 to-transparent" />
      <div className="relative flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="hud-label">{label}</p>
          <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums text-foreground">{value}</p>
          {hint && <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{hint}</p>}
        </div>
        <div className={cn('shrink-0 rounded-md border border-white/10 bg-white/[0.04] p-2 text-violet-300/90', pulse && 'text-fuchsia-300')}>
          {icon}
        </div>
      </div>
    </div>
  )
}
