'use client'

import * as React from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { AnalyticsData } from '@/lib/types'
import { SectionCard } from '../ui-bits'
import { cn } from '@/lib/utils'

import { Skeleton } from '@/components/ui/skeleton'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell, Legend } from 'recharts'
import { TrendingUp, MapPin, Building2, Handshake, Rocket } from 'lucide-react'

const TOOLTIP_STYLE = {
  backgroundColor: '#0e0e20',
  border: '1px solid rgba(255,255,255,0.12)',
  borderRadius: '10px',
  fontSize: '12px',
  color: '#eceaf6',
}

const STAGE_HEX: Record<string, string> = {
  violet: '#8b5cf6', fuchsia: '#d946ef', amber: '#f59e0b', emerald: '#10b981',
  rose: '#f43f5e', cyan: '#22d3ee', slate: '#64748b', zinc: '#a1a1aa',
}

export function AnalyticsView() {
  const { data, isLoading } = useQuery({ queryKey: ['analytics'], queryFn: () => api<AnalyticsData>('/api/analytics') })

  if (isLoading || !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-56 rounded bg-white/5" />
        <div className="grid gap-4 lg:grid-cols-2">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-72 rounded-xl bg-white/5" />)}</div>
      </div>
    )
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <div>
        <h1 className="font-display text-xl font-bold">Аналитика</h1>
        <p className="text-xs text-muted-foreground">главная метрика — встреча была</p>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl glass p-4">
          <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground"><Handshake className="h-3.5 w-3.5" />Успешность встреч</div>
          <div className="mt-1 font-display text-2xl font-bold text-fuchsia-300">{data.successRate.rate}%</div>
          <div className="text-[11px] text-muted-foreground">{data.successRate.done} из {data.successRate.planned}</div>
        </div>
        <div className="rounded-xl glass p-4">
          <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground"><Building2 className="h-3.5 w-3.5" />Компаний в работе</div>
          <div className="mt-1 font-display text-2xl font-bold text-violet-300">
            {data.funnel.filter((f) => !f.isLost && !f.isWon).reduce((s, f) => s + f.count, 0)}
          </div>
          <div className="text-[11px] text-muted-foreground">клиентов: {data.funnel.filter((f) => f.isWon).reduce((s, f) => s + f.count, 0)}</div>
        </div>
        <div className="rounded-xl glass p-4">
          <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground"><MapPin className="h-3.5 w-3.5" />Городов охвачено</div>
          <div className="mt-1 font-display text-2xl font-bold text-amber-300">{data.cities.length}</div>
          <div className="text-[11px] text-muted-foreground">{data.cities[0] ? `лидер: ${data.cities[0].city}` : '—'}</div>
        </div>
        <div className="rounded-xl glass p-4">
          <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground"><Rocket className="h-3.5 w-3.5" />Поездок</div>
          <div className="mt-1 font-display text-2xl font-bold text-emerald-300">{data.trips.length}</div>
          <div className="text-[11px] text-muted-foreground">с отчётами об успехе</div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Визиты по месяцам */}
        <SectionCard title="Визиты по месяцам" icon={<TrendingUp className="h-4 w-4 text-violet-400" />}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.visitsByMonth}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#8e8aa8', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#8e8aa8', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} width={28} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(139,92,246,0.08)' }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="total" name="Запланировано" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="done" name="Состоялось" fill="#d946ef" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        {/* Воронка */}
        <SectionCard title="Воронка компаний" icon={<Building2 className="h-4 w-4 text-fuchsia-400" />}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.funnel} layout="vertical" margin={{ left: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                <XAxis type="number" tick={{ fill: '#8e8aa8', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ fill: '#b9b5d1', fontSize: 11 }} axisLine={false} tickLine={false} width={110} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(217,70,239,0.08)' }} />
                <Bar dataKey="count" name="Компаний" radius={[0, 4, 4, 0]}>
                  {data.funnel.map((f, i) => (
                    <Cell key={i} fill={STAGE_HEX[f.color] || '#8b5cf6'} fillOpacity={f.isLost ? 0.4 : 0.85} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        {/* Города */}
        <SectionCard title="География визитов" icon={<MapPin className="h-4 w-4 text-amber-400" />}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.cities} layout="vertical" margin={{ left: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                <XAxis type="number" tick={{ fill: '#8e8aa8', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="city" tick={{ fill: '#b9b5d1', fontSize: 11 }} axisLine={false} tickLine={false} width={90} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(245,158,11,0.08)' }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="total" name="Всего" fill="#f59e0b" radius={[0, 4, 4, 0]} />
                <Bar dataKey="done" name="Состоялось" fill="#10b981" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        {/* Топ компаний */}
        <SectionCard title="Топ компаний по визитам" icon={<Building2 className="h-4 w-4 text-emerald-400" />}>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.topCompanies} layout="vertical" margin={{ left: 30 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" horizontal={false} />
                <XAxis type="number" tick={{ fill: '#8e8aa8', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ fill: '#b9b5d1', fontSize: 10 }} axisLine={false} tickLine={false} width={170} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(16,185,129,0.08)' }} />
                <Bar dataKey="count" name="Визитов" fill="#10b981" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      {/* Поездки: успешность */}
      <SectionCard title="Успешность по поездкам" icon={<Rocket className="h-4 w-4 text-amber-400" />}>
        <div className="space-y-2.5">
          {data.trips.length === 0 && <p className="text-sm text-muted-foreground">Поездок пока нет</p>}
          {data.trips.map((t) => (
            <div key={t.id} className="flex items-center gap-3">
              <span className="w-40 shrink-0 truncate text-xs font-medium md:w-56">{t.title}</span>
              <div className="h-5 flex-1 overflow-hidden rounded bg-white/5">
                <div
                  className={cn('flex h-full items-center justify-end rounded px-1.5 text-[10px] font-bold', t.rate >= 70 ? 'bg-gradient-to-r from-emerald-600 to-emerald-400' : t.rate >= 40 ? 'bg-gradient-to-r from-amber-600 to-amber-400' : 'bg-gradient-to-r from-rose-600 to-rose-400')}
                  style={{ width: `${Math.max(t.rate, 8)}%` }}
                >
                  {t.rate}%
                </div>
              </div>
              <span className="w-20 shrink-0 text-right text-[11px] text-muted-foreground">{t.done}/{t.visits} встреч</span>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Дни недели */}
      <SectionCard title="Визиты по дням недели" icon={<TrendingUp className="h-4 w-4 text-cyan-400" />}>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.weekday}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="day" tick={{ fill: '#8e8aa8', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#8e8aa8', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} width={28} />
              <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'rgba(34,211,238,0.08)' }} />
              <Bar dataKey="count" name="Визитов" fill="#22d3ee" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </SectionCard>
    </div>
  )
}
