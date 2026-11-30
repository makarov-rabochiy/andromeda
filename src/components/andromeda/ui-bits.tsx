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
  return (
    <span
      className={cn('inline-block h-2.5 w-2.5 rounded-full shrink-0', className)}
      style={{ background: STAGE_COLORS[color || 'violet'] || '#8b5cf6', boxShadow: `0 0 8px ${STAGE_COLORS[color || 'violet'] || '#8b5cf6'}66` }}
    />
  )
}

export function StageBadge({ stage }: { stage?: { name: string; color: string } | null }) {
  if (!stage) return <span className="text-xs text-muted-foreground">без стадии</span>
  const c = STAGE_COLORS[stage.color] || '#8b5cf6'
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium"
      style={{ background: `${c}1f`, color: c, border: `1px solid ${c}33` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: c }} />
      {stage.name}
    </span>
  )
}

export function PriorityStars({ p, className }: { p: number; className?: string }) {
  const color = p === 1 ? '#fbbf24' : p === 2 ? '#a78bfa' : '#52525b'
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

const STATUS_STYLES: Record<string, string> = {
  draft: 'bg-zinc-500/15 text-zinc-300 border-zinc-500/30',
  planning: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  approved: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  active: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  done: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  reported: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30',
  planned: 'bg-zinc-500/15 text-zinc-300 border-zinc-500/30',
  confirmed: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  moved: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  cancelled: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  todo: 'bg-zinc-500/15 text-zinc-300 border-zinc-500/30',
  doing: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
}

const STATUS_LABELS: Record<string, string> = {
  draft: 'Черновик', planning: 'Планируется', approved: 'Утверждена', active: 'Идёт', done: 'Завершена', reported: 'Отчёт сдан',
  planned: 'Запланирован', confirmed: 'Подтверждён', moved: 'Перенесён', cancelled: 'Отменён',
  todo: 'К выполнению', doing: 'В работе',
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium', STATUS_STYLES[status] || 'border-border text-muted-foreground', className)}>
      {STATUS_LABELS[status] || status}
    </span>
  )
}

export function TouchChip({ days }: { days: number }) {
  const tone = days >= 90 ? 'text-rose-400' : days >= 60 ? 'text-amber-400' : days >= 30 ? 'text-zinc-400' : 'text-emerald-400'
  return <span className={cn('text-[11px]', tone)}>{days >= 999 ? 'никогда' : `${days} дн. назад`}</span>
}

export function EmptyState({ icon, title, hint, action }: { icon: React.ReactNode; title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-12 text-center">
      <div className="mb-3 text-muted-foreground/60">{icon}</div>
      <p className="text-sm font-medium text-foreground/90">{title}</p>
      {hint && <p className="mt-1 max-w-sm text-xs text-muted-foreground">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function SectionCard({ title, icon, action, children, className }: {
  title?: string
  icon?: React.ReactNode
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn('rounded-xl glass p-4 md:p-5', className)}>
      {(title || action) && (
        <header className="mb-4 flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground/90">
            {icon}
            {title}
          </h2>
          {action}
        </header>
      )}
      {children}
    </section>
  )
}

export function KpiCard({ label, value, icon, tone = 'violet', hint }: {
  label: string
  value: React.ReactNode
  icon: React.ReactNode
  tone?: 'violet' | 'fuchsia' | 'amber' | 'emerald' | 'rose'
  hint?: string
}) {
  const tones: Record<string, string> = {
    violet: 'from-violet-500/20 to-transparent text-violet-300',
    fuchsia: 'from-fuchsia-500/20 to-transparent text-fuchsia-300',
    amber: 'from-amber-500/20 to-transparent text-amber-300',
    emerald: 'from-emerald-500/20 to-transparent text-emerald-300',
    rose: 'from-rose-500/20 to-transparent text-rose-300',
  }
  return (
    <div className="relative overflow-hidden rounded-xl glass p-4">
      <div className={cn('absolute inset-x-0 top-0 h-16 bg-gradient-to-b pointer-events-none', tones[tone])} />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className="mt-1 font-display text-2xl font-semibold text-foreground">{value}</p>
          {hint && <p className="mt-0.5 text-[11px] text-muted-foreground">{hint}</p>}
        </div>
        <div className={cn('rounded-lg bg-white/5 p-2', tones[tone].split(' ').pop())}>{icon}</div>
      </div>
    </div>
  )
}
