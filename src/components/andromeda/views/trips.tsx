'use client'

import * as React from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useNav } from '@/lib/store'
import type { Trip } from '@/lib/types'
import { StatusBadge, EmptyState } from '../ui-bits'
import { TripCreateDialog } from '../create-dialogs'
import { fmtDateShort, fmtMoney, relativeDays } from '@/lib/format'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Plus, Rocket, MapPin, CalendarRange, Users, Wallet } from 'lucide-react'

export function TripsView() {
  const { openTrip } = useNav()
  const [createOpen, setCreateOpen] = React.useState(false)
  const { data: trips, isLoading } = useQuery({ queryKey: ['trips'], queryFn: () => api<Trip[]>('/api/trips') })

  const header = (
    <div className="flex flex-wrap items-center gap-2">
      <div className="mr-auto">
        <h1 className="font-display text-xl font-bold">Поездки</h1>
        <p className="hud-label mt-1">{trips?.length ?? '…'} экспедиций</p>
      </div>
      <Button size="sm" className="gap-1.5" onClick={() => setCreateOpen(true)}>
        <Plus className="h-4 w-4" />Поездка
      </Button>
    </div>
  )

  if (isLoading || !trips) {
    return (
      <div className="space-y-4">
        {header}
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-44 rounded-lg bg-white/5" />)}
        </div>
      </div>
    )
  }

  const sorted = [...trips].sort((a, b) => new Date(b.dateStart).getTime() - new Date(a.dateStart).getTime())
  const now = new Date()

  return (
    <div className="space-y-4">
      {header}
      {sorted.length === 0 ? (
        <EmptyState
          icon={<Rocket className="h-12 w-12" />}
          title="Поездок пока нет"
          hint="Создайте командировку — план по дням, визиты, финансы и отчёт появятся автоматически"
          action={<Button size="sm" onClick={() => setCreateOpen(true)}>Новая поездка</Button>}
        />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {sorted.map((t) => {
            const isFuture = new Date(t.dateStart) >= now || new Date(t.dateEnd) >= now
            return (
              <button
                key={t.id}
                onClick={() => openTrip(t.id)}
                className="group relative overflow-hidden rounded-lg glass p-4 text-left transition-all hover:border-violet-500/40"
              >
                {isFuture && (
                  <span className="absolute right-3 top-3 rounded-sm border border-violet-500/30 bg-violet-500/10 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider tabular-nums text-violet-300">
                    {relativeDays(t.dateStart).text}
                  </span>
                )}
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-violet-500/40 bg-violet-500/10">
                    <Rocket className="h-5 w-5 text-violet-300" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold leading-tight">{t.title}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1"><CalendarRange className="h-3 w-3" />{fmtDateShort(t.dateStart)} — {fmtDateShort(t.dateEnd)}</span>
                      {t.cities && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{t.cities}</span>}
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-3">
                  <StatusBadge status={t.status} />
                  <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums text-muted-foreground">
                    <span className="inline-flex items-center gap-1" title="Визитов"><Users className="h-3.5 w-3.5" />{t._count?.visits ?? 0}</span>
                    {t.received > 0 && <span className="inline-flex items-center gap-1" title="Получено"><Wallet className="h-3.5 w-3.5" />{fmtMoney(t.received)}</span>}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      )}
      <TripCreateDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  )
}
