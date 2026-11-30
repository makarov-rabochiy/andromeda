'use client'

import * as React from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useNav } from '@/lib/store'
import type { Trip, Visit, Task } from '@/lib/types'
import { toDateInput, fmtMoney } from '@/lib/format'
import { cn } from '@/lib/utils'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ChevronLeft, ChevronRight, Rocket, Building2, SquareCheck, Bus } from 'lucide-react'

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
const MONTHS = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь']

export function CalendarView() {
  const { openTrip, setView } = useNav()
  const [month, setMonth] = React.useState(() => new Date())

  const { data: trips } = useQuery({ queryKey: ['trips'], queryFn: () => api<Trip[]>('/api/trips') })
  const { data: visits } = useQuery({ queryKey: ['visits'], queryFn: () => api<Visit[]>('/api/visits') })
  const { data: tasks } = useQuery({ queryKey: ['tasks'], queryFn: () => api<Task[]>('/api/tasks') })

  const y = month.getFullYear()
  const m = month.getMonth()
  const firstDay = new Date(y, m, 1)
  const startOffset = (firstDay.getDay() + 6) % 7
  const daysInMonth = new Date(y, m + 1, 0).getDate()
  const today = toDateInput(new Date())

  const cells: (string | null)[] = [
    ...Array.from({ length: startOffset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => toDateInput(new Date(y, m, i + 1))),
  ]
  while (cells.length % 7 !== 0) cells.push(null)

  const visitsByDate = new Map<string, Visit[]>()
  for (const v of visits || []) {
    if (!v.date) continue
    const key = toDateInput(v.date)
    visitsByDate.set(key, [...(visitsByDate.get(key) || []), v])
  }
  const tasksByDate = new Map<string, Task[]>()
  for (const t of tasks || []) {
    if (!t.dueAt || t.done) continue
    const key = toDateInput(t.dueAt)
    tasksByDate.set(key, [...(tasksByDate.get(key) || []), t])
  }
  const tripByDate = new Map<string, Trip[]>()
  for (const t of trips || []) {
    for (let d = new Date(t.dateStart); d <= new Date(t.dateEnd); d.setDate(d.getDate() + 1)) {
      const key = toDateInput(d)
      tripByDate.set(key, [...(tripByDate.get(key) || []), t])
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="mr-auto">
          <h1 className="font-display text-xl font-bold">Календарь</h1>
          <p className="hud-label mt-1">поездки, визиты и сроки задач</p>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => setMonth(new Date(y, m - 1, 1))} aria-label="Предыдущий месяц">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="min-w-40 text-center font-display text-sm font-bold tabular-nums">{MONTHS[m]} {y}</span>
          <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => setMonth(new Date(y, m + 1, 1))} aria-label="Следующий месяц">
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {!trips || !visits || !tasks ? (
        <Skeleton className="h-[32rem] rounded-lg bg-white/5" />
      ) : (
        <div className="overflow-x-auto rounded-lg glass p-2">
          <div className="min-w-[700px]">
            <div className="grid grid-cols-7 gap-1">
              {WEEKDAYS.map((w) => (
                <div key={w} className="hud-label px-2 py-1.5 text-center">{w}</div>
              ))}
              {cells.map((date, i) => {
                if (!date) return <div key={`e${i}`} className="min-h-24 rounded-lg bg-white/[0.01]" />
                const vs = visitsByDate.get(date) || []
                const ts = tasksByDate.get(date) || []
                const tr = tripByDate.get(date) || []
                const isToday = date === today
                return (
                  <div
                    key={date}
                    className={cn(
                      'min-h-24 rounded-lg border p-1.5',
                      isToday ? 'border-violet-500/40 bg-violet-500/[0.06]' : 'border-white/[0.06] bg-white/[0.02]'
                    )}
                  >
                    <div className={cn('mb-1 text-right font-mono text-[11px] tabular-nums', isToday ? 'font-bold text-violet-300' : 'text-muted-foreground')}>
                      {new Date(date).getDate()}
                    </div>
                    <div className="space-y-1">
                      {tr.slice(0, 1).map((t) => (
                        <button key={t.id} onClick={() => openTrip(t.id)} className="flex w-full items-center gap-1 rounded bg-violet-500/10 px-1.5 py-0.5 text-left text-[10px] text-violet-200 hover:bg-violet-500/20">
                          <Rocket className="h-3 w-3 shrink-0" /><span className="truncate">{t.title}</span>
                        </button>
                      ))}
                      {vs.slice(0, 2).map((v) => (
                        <button key={v.id} onClick={() => v.tripId && openTrip(v.tripId)} className="flex w-full items-center gap-1 rounded bg-white/[0.05] px-1.5 py-0.5 text-left text-[10px] text-zinc-300 hover:bg-white/[0.08]">
                          {v.kind === 'road' ? <Bus className="h-3 w-3 shrink-0 text-zinc-500" /> : <Building2 className="h-3 w-3 shrink-0 text-zinc-500" />}
                          <span className="truncate">{v.kind === 'road' ? v.roadLabel : v.company?.name}</span>
                        </button>
                      ))}
                      {vs.length > 2 && <div className="px-1 font-mono text-[9px] tabular-nums text-muted-foreground">+{vs.length - 2} ещё</div>}
                      {ts.slice(0, 1).map((t) => (
                        <button key={t.id} onClick={() => setView('tasks')} className="flex w-full items-center gap-1 rounded bg-white/[0.05] px-1.5 py-0.5 text-left text-[10px] text-zinc-400 hover:bg-white/[0.08]">
                          <SquareCheck className="h-3 w-3 shrink-0 text-zinc-500" /><span className="truncate">{t.title}</span>
                        </button>
                      ))}
                      {ts.length > 1 && <div className="px-1 font-mono text-[9px] tabular-nums text-muted-foreground">+{ts.length - 1} задач</div>}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
