'use client'

import * as React from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useNav } from '@/lib/store'
import type { DashboardData, Task } from '@/lib/types'
import { KpiCard, SectionCard, EmptyState, StageDot, StatusBadge } from '../ui-bits'
import { fmtDateShort, dayNameShort, relativeDays, daysSince } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Checkbox } from '@/components/ui/checkbox'
import { toast } from '@/hooks/use-toast'
import {
  Building2, Rocket, CalendarCheck, AlertTriangle, ArrowRight, MapPin, Flame, Snowflake,
  Handshake, TrendingUp, CircleCheck,
} from 'lucide-react'

export function DashboardView() {
  const { data, isLoading } = useQuery({ queryKey: ['dashboard'], queryFn: () => api<DashboardData>('/api/dashboard') })
  const { openTrip, openCompany, setView } = useNav()
  const qc = useQueryClient()

  const doneTask = useMutation({
    mutationFn: (t: Task) => api(`/api/tasks/${t.id}`, { method: 'PATCH', body: JSON.stringify({ done: true }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast({ title: 'Задача выполнена' })
    },
  })

  if (isLoading || !data) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl bg-white/5" />)}
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-64 rounded-xl bg-white/5 lg:col-span-2" />
          <Skeleton className="h-64 rounded-xl bg-white/5" />
        </div>
      </div>
    )
  }

  const k = data.kpi
  const nextTrip = data.nextTrip

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Приветствие */}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-xl font-bold md:text-2xl">Центр управления</h1>
          <p className="mt-1 text-xs text-muted-foreground md:text-sm">Всё, что важно — на одном экране</p>
        </div>
        <p className="text-xs text-muted-foreground">{new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Компаний" value={k.companies} icon={<Building2 className="h-5 w-5" />} tone="violet" hint="в базе" />
        <KpiCard label="Активных поездок" value={k.activeTrips} icon={<Rocket className="h-5 w-5" />} tone="amber" hint="в планировании" />
        <KpiCard label="Визитов на неделе" value={k.weekVisits} icon={<CalendarCheck className="h-5 w-5" />} tone="emerald" hint="запланировано" />
        <KpiCard label="Просрочено задач" value={k.overdueTasks} icon={<AlertTriangle className="h-5 w-5" />} tone={k.overdueTasks > 0 ? 'rose' : 'emerald'} hint="требует внимания" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Левая колонка */}
        <div className="space-y-4 lg:col-span-2">
          {/* Следующая поездка */}
          {nextTrip ? (
            <SectionCard
              title="Следующая экспедиция"
              icon={<Rocket className="h-4 w-4 text-amber-400" />}
              action={<Button size="sm" variant="ghost" className="gap-1" onClick={() => openTrip(nextTrip.id)}>Открыть<ArrowRight className="h-3.5 w-3.5" /></Button>}
            >
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <div className="min-w-0">
                  <div className="text-lg font-bold">{nextTrip.title}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    {nextTrip.cities && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{nextTrip.cities}</span>}
                    <span>{fmtDateShort(nextTrip.dateStart)} — {fmtDateShort(nextTrip.dateEnd)}</span>
                  </div>
                </div>
                <div className="ml-auto text-right">
                  <div className="font-display text-3xl font-bold text-amber-300">{nextTrip.daysLeft <= 0 ? '∞' : nextTrip.daysLeft}</div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">дней до старта</div>
                </div>
              </div>
              <div className="mt-4">
                <div className="mb-1.5 flex justify-between text-xs">
                  <span className="text-muted-foreground">Подтверждено визитов</span>
                  <span className="font-medium">{nextTrip.confirmed} из {nextTrip.visitCount}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-white/5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all"
                    style={{ width: nextTrip.visitCount ? `${(nextTrip.confirmed / nextTrip.visitCount) * 100}%` : '0%' }}
                  />
                </div>
              </div>
            </SectionCard>
          ) : (
            <SectionCard title="Следующая экспедиция" icon={<Rocket className="h-4 w-4 text-amber-400" />}>
              <EmptyState
                icon={<Rocket className="h-10 w-10" />}
                title="Будущих поездок нет"
                hint="Спланируйте командировку — система подскажет, к кому заехать"
                action={<Button size="sm" onClick={() => useNav.getState().openCreate('trip')}>Новая поездка</Button>}
              />
            </SectionCard>
          )}

          {/* Визиты недели */}
          <SectionCard
            title="Визиты на этой неделе"
            icon={<CalendarCheck className="h-4 w-4 text-emerald-400" />}
            action={<Button size="sm" variant="ghost" onClick={() => setView('calendar')}>Календарь</Button>}
          >
            {data.weekVisits.length === 0 ? (
              <EmptyState icon={<CalendarCheck className="h-10 w-10" />} title="На этой неделе визитов нет" hint="Проверьте ближайшие поездки или запланируйте встречи" />
            ) : (
              <ul className="space-y-2">
                {data.weekVisits.slice(0, 8).map((v) => (
                  <li
                    key={v.id}
                    className="flex items-center gap-3 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2.5 transition-colors hover:bg-white/[0.05] cursor-pointer"
                    onClick={() => v.tripId && openTrip(v.tripId)}
                  >
                    <div className="w-14 shrink-0 text-center">
                      <div className="text-[10px] uppercase text-muted-foreground">{v.date ? dayNameShort(v.date) : '—'}</div>
                      <div className="font-display text-lg leading-none">{v.date ? new Date(v.date).getDate() : '?'}</div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium">{v.company?.name || 'Визит'}</div>
                      <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                        {v.timeLabel && <span>{v.timeLabel}</span>}
                        {v.city && <span className="inline-flex items-center gap-0.5"><MapPin className="h-3 w-3" />{v.city}</span>}
                      </div>
                    </div>
                    <StatusBadge status={v.status} />
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          {/* Воронка */}
          <SectionCard title="Воронка компаний" icon={<TrendingUp className="h-4 w-4 text-violet-400" />} action={<Button size="sm" variant="ghost" onClick={() => setView('companies')}>Канбан</Button>}>
            <div className="space-y-2">
              {data.funnel.map((f) => {
                const max = Math.max(...data.funnel.map((x) => x.count), 1)
                return (
                  <div key={f.stage.id} className="flex items-center gap-3">
                    <StageDot color={f.stage.color} />
                    <span className="w-36 shrink-0 truncate text-xs">{f.stage.name}</span>
                    <div className="h-5 flex-1 overflow-hidden rounded bg-white/5">
                      <div
                        className="flex h-full items-center justify-end rounded px-1.5 text-[10px] font-bold text-white"
                        style={{
                          width: `${Math.max((f.count / max) * 100, f.count ? 12 : 2)}%`,
                          background: `linear-gradient(90deg, ${f.stage.color === 'zinc' ? '#a1a1aa' : f.stage.color === 'slate' ? '#64748b' : ''}) or var(--tw-empty)`,
                          backgroundColor: f.stage.color === 'violet' ? '#8b5cf6' : f.stage.color === 'fuchsia' ? '#d946ef' : f.stage.color === 'amber' ? '#f59e0b' : f.stage.color === 'emerald' ? '#10b981' : f.stage.color === 'rose' ? '#f43f5e' : f.stage.color === 'cyan' ? '#22d3ee' : '#71717a',
                          opacity: 0.85,
                        }}
                      >
                        {f.count}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </SectionCard>
        </div>

        {/* Правая колонка */}
        <div className="space-y-4">
          {/* Просроченные задачи */}
          <SectionCard
            title={k.overdueTasks > 0 ? `Просрочено: ${k.overdueTasks}` : 'Задачи в порядке'}
            icon={<AlertTriangle className={`h-4 w-4 ${k.overdueTasks > 0 ? 'text-rose-400' : 'text-emerald-400'}`} />}
            action={<Button size="sm" variant="ghost" onClick={() => setView('tasks')}>Все</Button>}
          >
            {data.overdueTasks.length === 0 ? (
              <div className="flex items-center gap-2 px-1 py-3 text-sm text-muted-foreground">
                <CircleCheck className="h-5 w-5 text-emerald-400" />Ничего не горит
              </div>
            ) : (
              <ul className="space-y-2">
                {data.overdueTasks.map((t) => (
                  <li key={t.id} className="flex items-start gap-2.5 rounded-lg bg-rose-500/[0.06] border border-rose-500/20 px-3 py-2">
                    <Checkbox className="mt-0.5" onCheckedChange={() => doneTask.mutate(t)} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium leading-snug">{t.title}</div>
                      <div className="text-[11px] text-rose-400">{t.dueAt ? relativeDays(t.dueAt).text : ''}{t.company ? ` • ${t.company.name}` : ''}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          {/* Остывающие компании */}
          <SectionCard title="Остывающие контакты" icon={<Snowflake className="h-4 w-4 text-cyan-300" />} action={<Button size="sm" variant="ghost" onClick={() => setView('companies')}>Все</Button>}>
            {data.coolingCompanies.length === 0 ? (
              <div className="px-1 py-3 text-sm text-muted-foreground">Все фирмы в тонусе</div>
            ) : (
              <ul className="space-y-1.5">
                {data.coolingCompanies.map((c) => (
                  <li
                    key={c.id}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-white/5"
                    onClick={() => openCompany(c.id)}
                  >
                    <StageDot color={c.stage?.color} />
                    <span className="min-w-0 flex-1 truncate text-xs font-medium">{c.name}</span>
                    <span className={`text-[11px] ${daysSince(c.lastTouchAt) >= 90 ? 'text-rose-400' : 'text-amber-400'}`}>{daysSince(c.lastTouchAt)} дн.</span>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          {/* Успешность */}
          <SectionCard title="Успешность встреч" icon={<Handshake className="h-4 w-4 text-fuchsia-400" />}>
            <div className="flex items-center gap-4">
              <div className="relative h-20 w-20">
                <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90">
                  <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="8" />
                  <circle
                    cx="40" cy="40" r="34" fill="none" stroke="url(#grad)" strokeWidth="8" strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 34}`}
                    strokeDashoffset={`${2 * Math.PI * 34 * (1 - k.successRate / 100)}`}
                  />
                  <defs>
                    <linearGradient id="grad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#8b5cf6" />
                      <stop offset="100%" stopColor="#d946ef" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-display text-xl font-bold">{k.successRate}%</span>
                </div>
              </div>
              <div className="text-xs text-muted-foreground">
                <div><span className="font-bold text-foreground">{k.doneVisitsTotal}</span> встреч состоялось</div>
                <div className="mt-1">Встреча была — главный показатель успеха</div>
                <div className="mt-2 inline-flex items-center gap-1 text-[11px] text-amber-300"><Flame className="h-3.5 w-3.5" />держите ритм касаний</div>
              </div>
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  )
}
