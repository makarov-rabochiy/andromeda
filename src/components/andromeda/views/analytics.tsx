'use client'

import * as React from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { STAGE_COLORS, type AnalyticsData } from '@/lib/types'
import { SectionCard, KpiCard } from '../ui-bits'
import { cn } from '@/lib/utils'

import { Skeleton } from '@/components/ui/skeleton'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell, Legend } from 'recharts'
import { TrendingUp, MapPin, Building2, Handshake, Rocket } from 'lucide-react'

/* Тултип: тёмное стекло, без цветных рамок */
const TOOLTIP_STYLE = {
  backgroundColor: 'rgba(11,11,22,0.95)',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: '10px',
  fontSize: '12px',
  color: '#e6e4f0',
}

/* Монохромная шкала серий: акцент → графит (без радуги) */
const RAMP = ['#a855f7', '#7c6bb0', '#55506e', '#37344a']

/* Стадии: кокпит-палитра из типов + наследие старого сида, приведённое к той же гамме */
const FUNNEL_COLORS: Record<string, string> = {
  ...STAGE_COLORS,
  amber: '#7c6bb0',
  emerald: '#a78bfa',
  slate: '#5d6170',
}

const AXIS_TICK = { fill: 'rgba(255,255,255,0.25)', fontSize: 11 }
const AXIS_TICK_SM = { fill: 'rgba(255,255,255,0.25)', fontSize: 10 }
const GRID_STROKE = 'rgba(255,255,255,0.06)'
const CURSOR_FILL = 'rgba(168,85,247,0.08)'

const legendText = (value: string) => <span className="text-zinc-400">{value}</span>

export function AnalyticsView() {
  const { data, isLoading } = useQuery({ queryKey: ['analytics'], queryFn: () => api<AnalyticsData>('/api/analytics') })

  if (isLoading || !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-56 rounded bg-white/5" />
        <div className="grid gap-4 lg:grid-cols-2">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-72 rounded-lg bg-white/5" />)}</div>
      </div>
    )
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <h1 className="font-display text-xl font-bold">Аналитика</h1>
        <p className="hud-label mt-1">главная метрика // встреча была</p>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard
          label="Успешность встреч"
          value={<span className="font-mono text-violet-300">{data.successRate.rate}%</span>}
          icon={<Handshake className="h-5 w-5" />}
          hint={`${data.successRate.done} из ${data.successRate.planned}`}
          pulse
        />
        <KpiCard
          label="Компаний в работе"
          value={data.funnel.filter((f) => !f.isLost && !f.isWon).reduce((s, f) => s + f.count, 0)}
          icon={<Building2 className="h-5 w-5" />}
          hint={`клиентов: ${data.funnel.filter((f) => f.isWon).reduce((s, f) => s + f.count, 0)}`}
        />
        <KpiCard
          label="Городов охвачено"
          value={data.cities.length}
          icon={<MapPin className="h-5 w-5" />}
          hint={data.cities[0] ? `лидер: ${data.cities[0].city}` : '—'}
        />
        <KpiCard
          label="Поездок"
          value={data.trips.length}
          icon={<Rocket className="h-5 w-5" />}
          hint="с отчётами об успехе"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Визиты по месяцам */}
        <SectionCard title="Визиты по месяцам" tag="телеметрия" icon={<TrendingUp className="h-4 w-4 text-violet-300/80" />}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.visitsByMonth}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
                <XAxis dataKey="month" tick={AXIS_TICK} axisLine={false} tickLine={false} />
                <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} width={28} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: CURSOR_FILL }} />
                <Legend wrapperStyle={{ fontSize: 11 }} formatter={legendText} />
                <Bar dataKey="total" name="Запланировано" fill={RAMP[1]} radius={[4, 4, 0, 0]} />
                <Bar dataKey="done" name="Состоялось" fill={RAMP[0]} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        {/* Воронка */}
        <SectionCard title="Воронка компаний" tag="стадии" icon={<Building2 className="h-4 w-4 text-violet-300/80" />}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.funnel} layout="vertical" margin={{ left: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} horizontal={false} />
                <XAxis type="number" tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={AXIS_TICK} axisLine={false} tickLine={false} width={110} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: CURSOR_FILL }} />
                <Bar dataKey="count" name="Компаний" radius={[0, 4, 4, 0]}>
                  {data.funnel.map((f, i) => (
                    <Cell key={i} fill={FUNNEL_COLORS[f.color] || '#a78bfa'} fillOpacity={f.isLost ? 0.4 : 0.85} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        {/* Города */}
        <SectionCard title="География визитов" tag="навигация" icon={<MapPin className="h-4 w-4 text-violet-300/80" />}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.cities} layout="vertical" margin={{ left: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} horizontal={false} />
                <XAxis type="number" tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="city" tick={AXIS_TICK} axisLine={false} tickLine={false} width={90} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: CURSOR_FILL }} />
                <Legend wrapperStyle={{ fontSize: 11 }} formatter={legendText} />
                <Bar dataKey="total" name="Всего" fill={RAMP[1]} radius={[0, 4, 4, 0]} />
                <Bar dataKey="done" name="Состоялось" fill={RAMP[0]} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        {/* Топ компаний */}
        <SectionCard title="Топ компаний по визитам" tag="рейтинг" icon={<Building2 className="h-4 w-4 text-violet-300/80" />}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.topCompanies} layout="vertical" margin={{ left: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} horizontal={false} />
                <XAxis type="number" tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={AXIS_TICK_SM} axisLine={false} tickLine={false} width={170} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: CURSOR_FILL }} />
                <Bar dataKey="count" name="Визитов" radius={[0, 4, 4, 0]}>
                  {data.topCompanies.map((_, i) => {
                    const step = Math.max(data.topCompanies.length - 1, 1)
                    return <Cell key={i} fill={RAMP[Math.round((i / step) * (RAMP.length - 1))]} />
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      {/* Поездки: успешность */}
      <SectionCard title="Успешность по поездкам" tag="миссии" icon={<Rocket className="h-4 w-4 text-violet-300/80" />}>
        <div className="space-y-2.5">
          {data.trips.length === 0 && <p className="text-sm text-muted-foreground">Поездок пока нет</p>}
          {data.trips.map((t) => (
            <div key={t.id} className="flex items-center gap-3">
              <span className="w-40 shrink-0 truncate text-xs font-medium md:w-56">{t.title}</span>
              <div className="h-5 flex-1 overflow-hidden rounded bg-white/[0.04]">
                <div
                  className={cn(
                    'flex h-full items-center justify-end rounded px-1.5 font-mono text-[10px] font-bold tabular-nums text-zinc-50',
                    t.rate >= 70 ? 'bg-violet-500/80' : t.rate >= 40 ? 'bg-violet-500/35' : 'bg-rose-500/70',
                  )}
                  style={{ width: `${Math.max(t.rate, 8)}%` }}
                >
                  {t.rate}%
                </div>
              </div>
              <span className="w-20 shrink-0 text-right font-mono text-[11px] tabular-nums text-muted-foreground">{t.done}/{t.visits} встреч</span>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Дни недели */}
      <SectionCard title="Визиты по дням недели" tag="цикл" icon={<TrendingUp className="h-4 w-4 text-violet-300/80" />}>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.weekday}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID_STROKE} vertical={false} />
              <XAxis dataKey="day" tick={AXIS_TICK} axisLine={false} tickLine={false} />
              <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} width={28} />
              <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: CURSOR_FILL }} />
              <Bar dataKey="count" name="Визитов" fill={RAMP[0]} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </SectionCard>
    </div>
  )
}
