'use client'

import * as React from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, download } from '@/lib/api'
import { useNav } from '@/lib/store'
import type { Trip, TripDetail, Visit, Company, Contact, FinanceItem, ChecklistItem } from '@/lib/types'
import { TRIP_STATUSES, FINANCE_CATEGORIES, VISIT_STATUSES } from '@/lib/types'
import { StatusBadge, EmptyState } from '../ui-bits'
import { fmtDateShort, fmtMoney, dayName, dayNameShort, toDateInput, uid } from '@/lib/format'
import { cn } from '@/lib/utils'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Checkbox } from '@/components/ui/checkbox'
import { Progress } from '@/components/ui/progress'
import { toast } from '@/hooks/use-toast'
import {
  ArrowLeft, Rocket, MapPin, Plus, Trash2, Bus, Building2, Clock, FileDown, FileSpreadsheet,
  CheckCircle2, Circle, ListChecks, Wallet, TrendingDown, Star, Phone, Mail, CalendarPlus, Send,
} from 'lucide-react'

export function TripDetailView({ id }: { id: string }) {
  const { goBack } = useNav()
  const qc = useQueryClient()
  const { data, isLoading } = useQuery({ queryKey: ['trip', id], queryFn: () => api<TripDetail>(`/api/trips/${id}`) })
  const [visitOpen, setVisitOpen] = React.useState(false)
  const [editingVisit, setEditingVisit] = React.useState<Visit | null>(null)
  const [roadFor, setRoadFor] = React.useState<{ date: string; half: string } | null>(null)
  const [sendOpen, setSendOpen] = React.useState(false)

  const patchTrip = useMutation({
    mutationFn: (data: Record<string, unknown>) => api(`/api/trips/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['trip', id] }),
  })

  if (isLoading || !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-28 rounded bg-white/5" />
        <Skeleton className="h-28 rounded-xl bg-white/5" />
        <Skeleton className="h-96 rounded-xl bg-white/5" />
      </div>
    )
  }

  const { trip, visits, finance, checklist } = data
  const spent = finance.filter((f) => !f.isPlanned).reduce((s, f) => s + f.amount, 0)
  const balance = trip.received - spent
  const visitList = visits.filter((v) => v.kind === 'visit')
  const doneCount = visitList.filter((v) => v.status === 'done').length

  const days: string[] = []
  for (let d = new Date(trip.dateStart); d <= new Date(trip.dateEnd); d.setDate(d.getDate() + 1)) days.push(toDateInput(d))

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" className="gap-1" onClick={goBack}>
        <ArrowLeft className="h-4 w-4" />Все поездки
      </Button>

      {/* Шапка */}
      <header className="hud-corners rounded-lg glass p-4 md:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-xl font-bold md:text-2xl">
              <Rocket className="h-6 w-6 shrink-0 text-violet-300" />{trip.title}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="font-mono tabular-nums">{fmtDateShort(trip.dateStart)} — {fmtDateShort(trip.dateEnd)}</span>
              {trip.cities && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{trip.cities}</span>}
              <span>{visitList.length} визитов • {doneCount} состоялось</span>
            </div>
            {trip.goal && <p className="mt-2 max-w-2xl text-xs text-muted-foreground"><span className="text-foreground/70">Цель:</span> {trip.goal}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Select value={trip.status} onValueChange={(v) => patchTrip.mutate({ status: v })}>
              <SelectTrigger className="h-9 w-40"><StatusBadge status={trip.status} /></SelectTrigger>
              <SelectContent>
                {TRIP_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => download(`/api/export/trip/${id}/xlsx`)} title="Скачать Excel">
              <FileSpreadsheet className="h-4 w-4 text-zinc-300" />Excel
            </Button>
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => download(`/api/export/trip/${id}/ics`)} title="Импорт в Google Calendar / Apple Calendar">
              <CalendarPlus className="h-4 w-4 text-zinc-300" /><span className="hidden md:inline">В календарь</span>
            </Button>
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => download(`/api/export/trip/${id}/pdf`)} title="Скачать PDF">
              <FileDown className="h-4 w-4 text-zinc-300" />PDF
            </Button>
            <Button size="sm" className="gap-1.5 bg-primary hover:bg-violet-500" onClick={() => setSendOpen(true)}>
              <Mail className="h-4 w-4" />Отправить
            </Button>
          </div>
        </div>
      </header>

      <Tabs defaultValue="plan" className="space-y-4">
        <TabsList className="glass h-auto flex-wrap justify-start gap-1 p-1">
          <TabsTrigger value="plan" className="text-xs md:text-sm">План по дням</TabsTrigger>
          <TabsTrigger value="checklist" className="text-xs md:text-sm">Чек-лист</TabsTrigger>
          <TabsTrigger value="finance" className="text-xs md:text-sm">Финансы</TabsTrigger>
          <TabsTrigger value="report" className="text-xs md:text-sm">Отчёт</TabsTrigger>
        </TabsList>

        {/* ПЛАН ПО ДНЯМ */}
        <TabsContent value="plan">
          <DayPlanner
            trip={trip}
            visits={visits}
            days={days}
            onAddVisit={(date, half) => { setEditingVisit(null); setVisitOpen(true); setRoadFor(null); pendingSlot.current = { date, half } }}
            onAddRoad={(date, half) => setRoadFor({ date, half })}
            onEditVisit={(v) => { setEditingVisit(v); setVisitOpen(true) }}
          />
        </TabsContent>

        {/* ЧЕК-ЛИСТ */}
        <TabsContent value="checklist">
          <ChecklistTab tripId={id} items={checklist} />
        </TabsContent>

        {/* ФИНАНСЫ */}
        <TabsContent value="finance">
          <FinanceTab tripId={id} trip={trip} finance={finance} onPatchTrip={(d) => patchTrip.mutate(d)} />
        </TabsContent>

        {/* ОТЧЁТ */}
        <TabsContent value="report">
          <ReportTab trip={trip} visits={visits} finance={finance} tripId={id} onSend={() => setSendOpen(true)} />
        </TabsContent>
      </Tabs>

      {/* Диалоги */}
      <VisitDialog
        key={editingVisit?.id || 'new'}
        open={visitOpen}
        onOpenChange={(v) => { setVisitOpen(v); if (!v) { setEditingVisit(null); pendingSlot.current = null } }}
        trip={trip}
        days={days}
        visit={editingVisit}
        presetSlot={pendingSlot.current}
      />
      <RoadDialog
        open={!!roadFor}
        onOpenChange={(v) => !v && setRoadFor(null)}
        tripId={id}
        slot={roadFor}
      />
      <SendReportDialog
        open={sendOpen}
        onOpenChange={setSendOpen}
        tripId={id}
        tripTitle={trip.title}
      />
    </div>
  )
}

const pendingSlot = React.createRef<{ date: string | null; half: string } | null>()

/* ================= ПЛАНИРОВЩИК ПО ДНЯМ ================= */
function DayPlanner({
  trip, visits, days, onAddVisit, onAddRoad, onEditVisit,
}: {
  trip: Trip
  visits: Visit[]
  days: string[]
  onAddVisit: (date: string | null, half: string) => void
  onAddRoad: (date: string, half: string) => void
  onEditVisit: (v: Visit) => void
}) {
  const qc = useQueryClient()
  const [drag, setDrag] = React.useState<string | null>(null)
  const [over, setOver] = React.useState<string | null>(null)

  const move = useMutation({
    mutationFn: ({ id, date, half }: { id: string; date: string | null; half: string }) =>
      api(`/api/visits/${id}`, { method: 'PATCH', body: JSON.stringify({ date, half }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['trip', trip.id] }),
  })

  const unscheduled = visits.filter((v) => !v.date)

  const renderCards = (date: string | null, half: string) => {
    const items = visits.filter((v) => (v.date ? toDateInput(v.date) === date && v.half === half : false))
    return items.map((v) => <VisitCard key={v.id} visit={v} onEdit={() => onEditVisit(v)} onDragStart={() => setDrag(v.id)} />)
  }

  const dropHandlers = (key: string, date: string | null, half: string) => ({
    onDragOver: (e: React.DragEvent) => { e.preventDefault(); setOver(key) },
    onDragLeave: () => setOver((o) => (o === key ? null : o)),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault()
      setOver(null)
      const id = e.dataTransfer.getData('text/plain') || drag
      if (id) move.mutate({ id, date, half })
      setDrag(null)
    },
  })

  return (
    <div className="space-y-3">
      {/* Неспланированные */}
      <div
        className={cn('rounded-lg border border-dashed p-3 transition-colors', over === 'backlog' ? 'border-primary/60 bg-primary/[0.06]' : 'border-white/15 bg-white/[0.02]')}
        {...dropHandlers('backlog', null, 'first')}
      >
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Без слота — распределите по дням</span>
          <Button size="sm" variant="outline" className="h-7 gap-1 text-xs" onClick={() => onAddVisit(null, 'first')}>
            <Plus className="h-3.5 w-3.5" />Визит
          </Button>
        </div>
        {unscheduled.length === 0 ? (
          <p className="py-1 text-center text-[11px] text-muted-foreground/50">Всё распределено по дням</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {unscheduled.map((v) => <VisitCard key={v.id} visit={v} onEdit={() => onEditVisit(v)} onDragStart={() => setDrag(v.id)} />)}
          </div>
        )}
      </div>

      {/* Дни */}
      <div className="grid gap-3 lg:grid-cols-3 xl:grid-cols-5">
        {days.map((date) => {
          const d = new Date(date)
          const isToday = toDateInput(new Date()) === date
          return (
            <div key={date} className={cn('rounded-lg border bg-white/[0.02] p-3', isToday ? 'border-violet-500/40' : 'border-white/[0.08]')}>
              <div className="mb-2 flex items-baseline justify-between">
                <div>
                  <div className={cn('text-sm font-bold', isToday && 'text-violet-300')}>{dayName(d)}</div>
                  <div className="text-[11px] text-muted-foreground">{d.getDate()} {['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'][d.getMonth()]}</div>
                </div>
                {isToday && <span className="rounded bg-violet-500/15 px-1.5 py-0.5 font-mono text-[9px] font-bold tracking-wider text-violet-300">СЕГОДНЯ</span>}
              </div>
              {(['first', 'second'] as const).map((half) => {
                const key = `${date}-${half}`
                return (
                  <div
                    key={key}
                    className={cn(
                      'mb-2 min-h-[92px] rounded-lg border p-2 transition-colors last:mb-0',
                      over === key ? 'border-primary/60 bg-primary/[0.08]' : 'border-white/5 bg-black/20'
                    )}
                    {...dropHandlers(key, date, half)}
                  >
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                        {half === 'first' ? '1-я половина' : '2-я половина'}
                      </span>
                      <div className="flex gap-0.5">
                        <button className="rounded p-1 text-muted-foreground hover:bg-white/10 hover:text-foreground" onClick={() => onAddRoad(date, half)} aria-label="Добавить дорогу">
                          <Bus className="h-3 w-3" />
                        </button>
                        <button className="rounded p-1 text-muted-foreground hover:bg-white/10 hover:text-foreground" onClick={() => onAddVisit(date, half)} aria-label="Добавить визит">
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      {renderCards(date, half)}
                    </div>
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}

const VISIT_STATUS_BORDER: Record<string, string> = {
  planned: 'border-l-zinc-500',
  confirmed: 'border-l-violet-400',
  done: 'border-l-zinc-200',
  moved: 'border-l-amber-400',
  cancelled: 'border-l-rose-500',
}

function VisitCard({ visit, onEdit, onDragStart }: { visit: Visit; onEdit: () => void; onDragStart: () => void }) {
  const [contactsCount, setContactsCount] = React.useState(0)
  React.useEffect(() => {
    try { setContactsCount((JSON.parse(visit.contactIds || '[]') as string[]).length) } catch { setContactsCount(0) }
  }, [visit.contactIds])

  if (visit.kind === 'road') {
    return (
      <div
        draggable
        onDragStart={(e) => { e.dataTransfer.setData('text/plain', visit.id); e.dataTransfer.effectAllowed = 'move'; onDragStart() }}
        onClick={onEdit}
        className="cursor-pointer rounded-md border-l-2 border-l-zinc-400 bg-white/[0.05] px-2.5 py-2 transition-colors hover:bg-white/[0.09]"
      >
        <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wide text-zinc-300">
          <Bus className="h-3 w-3" />{visit.roadLabel || 'Дорога'}
        </div>
      </div>
    )
  }

  return (
    <div
      draggable
      onDragStart={(e) => { e.dataTransfer.setData('text/plain', visit.id); e.dataTransfer.effectAllowed = 'move'; onDragStart() }}
      onClick={onEdit}
      className={cn(
        'cursor-pointer rounded-md border-l-2 bg-white/[0.04] px-2.5 py-2 transition-all hover:bg-white/[0.09]',
        VISIT_STATUS_BORDER[visit.status] || 'border-l-zinc-500'
      )}
    >
      <div className="flex items-start justify-between gap-1">
        <span className="text-xs font-semibold leading-snug">{visit.company?.name || '—'}</span>
        {visit.timeLabel && <span className="shrink-0 text-[10px] text-muted-foreground">{visit.timeLabel}</span>}
      </div>
      <div className="mt-1 flex items-center justify-between">
        <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
          {visit.city && <span>{visit.city}</span>}
          {contactsCount > 0 && <span className="inline-flex items-center gap-0.5"><Phone className="h-2.5 w-2.5" />{contactsCount}</span>}
        </span>
        <StatusBadge status={visit.status} className="scale-90" />
      </div>
    </div>
  )
}

/* ================= ДИАЛОГ ВИЗИТА ================= */
function VisitDialog({
  open, onOpenChange, trip, days, visit, presetSlot,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  trip: Trip
  days: string[]
  visit: Visit | null
  presetSlot?: { date: string | null; half: string } | null
}) {
  const qc = useQueryClient()
  const { data: companies } = useQuery({ queryKey: ['companies'], queryFn: () => api<Company[]>('/api/companies') })
  const { data: allContacts } = useQuery({ queryKey: ['contacts'], queryFn: () => api<Contact[]>('/api/contacts') })

  const [form, setForm] = React.useState({
    companyId: '', city: '', date: '', half: 'first', timeLabel: '', agenda: '', status: 'planned', outcome: '', nextStep: '',
  })
  const [chosenContacts, setChosenContacts] = React.useState<string[]>([])

  React.useEffect(() => {
    if (!open) return
    if (visit) {
      let ids: string[] = []
      try { ids = JSON.parse(visit.contactIds || '[]') } catch { /* noop */ }
      setForm({
        companyId: visit.companyId || '', city: visit.city || '',
        date: visit.date ? toDateInput(visit.date) : '', half: visit.half || 'first',
        timeLabel: visit.timeLabel || '', agenda: visit.agenda || '',
        status: visit.status, outcome: visit.outcome || '', nextStep: visit.nextStep || '',
      })
      setChosenContacts(ids)
    } else {
      setForm({
        companyId: '', city: '', date: presetSlot?.date || '', half: presetSlot?.half || 'first',
        timeLabel: '', agenda: '', status: 'planned', outcome: '', nextStep: '',
      })
      setChosenContacts([])
    }
  }, [open, visit, presetSlot])

  const companyContacts = (allContacts || []).filter((c) => c.companyId === form.companyId)
  const tripCities = trip.cities.split(',').map((c) => c.trim()).filter(Boolean)

  const save = useMutation({
    mutationFn: () => {
      const body = JSON.stringify({
        tripId: trip.id, companyId: form.companyId || null, city: form.city || null,
        contactIds: chosenContacts, date: form.date || null, half: form.half,
        timeLabel: form.timeLabel || null, agenda: form.agenda || null,
        status: form.status, outcome: form.outcome || null, nextStep: form.nextStep || null,
      })
      return visit
        ? api(`/api/visits/${visit.id}`, { method: 'PATCH', body })
        : api('/api/visits', { method: 'POST', body })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trip', trip.id] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      if (form.companyId) qc.invalidateQueries({ queryKey: ['company', form.companyId] })
      toast({ title: visit ? 'Визит обновлён' : 'Визит запланирован' })
      onOpenChange(false)
    },
    onError: (e: Error) => toast({ title: 'Ошибка', description: e.message, variant: 'destructive' }),
  })

  const del = useMutation({
    mutationFn: () => api(`/api/visits/${visit!.id}`, { method: 'DELETE' }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trip', trip.id] })
      toast({ title: 'Визит удалён' })
      onOpenChange(false)
    },
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass star-scroll max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">{visit ? 'Визит' : 'Новый визит'}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1.5 block text-xs text-muted-foreground">Компания *</Label>
              <Select value={form.companyId || 'none'} onValueChange={(v) => {
                const c = companies?.find((x) => x.id === v)
                setForm({ ...form, companyId: v === 'none' ? '' : v, city: c?.city || form.city })
                setChosenContacts([])
              }}>
                <SelectTrigger><SelectValue placeholder="Выберите" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">— без компании —</SelectItem>
                  {(companies || [])
                    .slice()
                    .sort((a, b) => {
                      const aCity = tripCities.includes(a.city || '') ? 0 : 1
                      const bCity = tripCities.includes(b.city || '') ? 0 : 1
                      if (aCity !== bCity) return aCity - bCity
                      return new Date(a.lastTouchAt).getTime() - new Date(b.lastTouchAt).getTime()
                    })
                    .map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.city ? `${c.city}: ` : ''}{c.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-1.5 block text-xs text-muted-foreground">Город</Label>
              <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
            </div>
          </div>

          {companyContacts.length > 0 && (
            <div>
              <Label className="mb-1.5 block text-xs text-muted-foreground">С кем встречаемся</Label>
              <div className="flex flex-wrap gap-1.5">
                {companyContacts.map((c) => {
                  const on = chosenContacts.includes(c.id)
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setChosenContacts(on ? chosenContacts.filter((x) => x !== c.id) : [...chosenContacts, c.id])}
                      className={cn(
                        'rounded-full border px-2.5 py-1 text-[11px] transition-colors',
                        on ? 'border-violet-500/60 bg-violet-500/20 text-violet-200' : 'border-white/10 bg-white/[0.03] text-muted-foreground hover:bg-white/[0.07]'
                      )}
                    >
                      {c.name}{c.position ? `, ${c.position}` : ''}
                      {c.role === 'ЛПР' && <Star className="ml-1 inline h-3 w-3 text-violet-300" />}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <Label className="mb-1.5 block text-xs text-muted-foreground">День</Label>
              <Select value={form.date || 'none'} onValueChange={(v) => setForm({ ...form, date: v === 'none' ? '' : v })}>
                <SelectTrigger><SelectValue placeholder="Без слота" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Без слота</SelectItem>
                  {days.map((d) => <SelectItem key={d} value={d}>{dayName(d)}, {fmtDateShort(d)}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-1.5 block text-xs text-muted-foreground">Половина</Label>
              <Select value={form.half} onValueChange={(v) => setForm({ ...form, half: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="first">1-я</SelectItem>
                  <SelectItem value="second">2-я</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1.5 block text-xs text-muted-foreground">Время</Label>
              <Input value={form.timeLabel} onChange={(e) => setForm({ ...form, timeLabel: e.target.value })} placeholder="14:00" />
            </div>
            <div>
              <Label className="mb-1.5 block text-xs text-muted-foreground">Статус</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {VISIT_STATUSES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label className="mb-1.5 block text-xs text-muted-foreground">Повестка</Label>
            <Textarea rows={2} value={form.agenda} onChange={(e) => setForm({ ...form, agenda: e.target.value })} placeholder="Что покажем и обсудим" />
          </div>

          {(form.status === 'done' || form.outcome) && (
            <>
              <div>
                <Label className="mb-1.5 block text-xs text-muted-foreground">Итог встречи</Label>
                <Textarea rows={3} value={form.outcome} onChange={(e) => setForm({ ...form, outcome: e.target.value })} placeholder="Что обсудили, договорённости, инсайты…" />
              </div>
              <div>
                <Label className="mb-1.5 block text-xs text-muted-foreground">Следующий шаг</Label>
                <Input value={form.nextStep} onChange={(e) => setForm({ ...form, nextStep: e.target.value })} placeholder="Отправить КП до 15-го" />
              </div>
            </>
          )}
        </div>
        <div className="flex items-center justify-between gap-2 mt-1">
          {visit ? (
            <Button variant="ghost" size="sm" className="gap-1 text-rose-300" onClick={() => del.mutate()}>
              <Trash2 className="h-4 w-4" />Удалить
            </Button>
          ) : <span />}
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>Отмена</Button>
            <Button disabled={!form.companyId || save.isPending} onClick={() => save.mutate()}>
              {save.isPending ? 'Сохранение…' : visit ? 'Сохранить' : 'Запланировать'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

/* ================= ДИАЛОГ ДОРОГИ ================= */
function RoadDialog({ open, onOpenChange, tripId, slot }: { open: boolean; onOpenChange: (v: boolean) => void; tripId: string; slot: { date: string; half: string } | null }) {
  const qc = useQueryClient()
  const [label, setLabel] = React.useState('')
  React.useEffect(() => { if (open) setLabel('') }, [open])

  const create = useMutation({
    mutationFn: () =>
      api('/api/visits', {
        method: 'POST',
        body: JSON.stringify({ tripId, kind: 'road', roadLabel: label || 'В пути', date: slot?.date, half: slot?.half || 'first', status: 'planned' }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['trip', tripId] })
      toast({ title: 'Дорога добавлена' })
      onOpenChange(false)
    },
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass sm:max-w-sm">
        <DialogHeader><DialogTitle className="flex items-center gap-2"><Bus className="h-4 w-4 text-zinc-400" />Дорога</DialogTitle></DialogHeader>
        <div>
          <Label className="mb-1.5 block text-xs text-muted-foreground">Куда едем</Label>
          <Input autoFocus value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Волгоград → Астрахань" onKeyDown={(e) => e.key === 'Enter' && label.trim() && create.mutate()} />
        </div>
        <div className="flex justify-end gap-2 mt-1">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Отмена</Button>
          <Button onClick={() => create.mutate()}>Добавить</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

/* ================= ЧЕК-ЛИСТ ================= */
function ChecklistTab({ tripId, items }: { tripId: string; items: ChecklistItem[] }) {
  const qc = useQueryClient()
  const [text, setText] = React.useState('')

  const add = useMutation({
    mutationFn: () => api('/api/checklist', { method: 'POST', body: JSON.stringify({ tripId, text }) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['trip', tripId] }); setText('') },
  })
  const toggle = useMutation({
    mutationFn: (item: ChecklistItem) => api(`/api/checklist/${item.id}`, { method: 'PATCH', body: JSON.stringify({ done: !item.done }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['trip', tripId] }),
  })
  const del = useMutation({
    mutationFn: (id: string) => api(`/api/checklist/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['trip', tripId] }),
  })

  const done = items.filter((i) => i.done).length
  const pct = items.length ? Math.round((done / items.length) * 100) : 0

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <div className="rounded-xl glass p-4">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="flex items-center gap-2 font-semibold"><ListChecks className="h-4 w-4 text-violet-300/80" />Подготовка к поездке</span>
          <span className="text-xs text-muted-foreground">{done} из {items.length}</span>
        </div>
        <Progress value={pct} className="h-2" />
      </div>
      <div className="rounded-xl glass p-2">
        {items.map((item) => (
          <div key={item.id} className="group flex items-center gap-2.5 rounded-lg px-2 py-2 hover:bg-white/[0.04]">
            <Checkbox checked={item.done} onCheckedChange={() => toggle.mutate(item)} />
            <span className={cn('flex-1 text-sm', item.done && 'text-muted-foreground line-through')}>{item.text}</span>
            <button className="rounded p-1 text-rose-300 opacity-0 transition-opacity group-hover:opacity-100 touch:opacity-100" onClick={() => del.mutate(item.id)} aria-label="Удалить">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
        <form
          className="flex items-center gap-2.5 px-2 py-2"
          onSubmit={(e) => { e.preventDefault(); if (text.trim()) add.mutate() }}
        >
          <Circle className="h-4 w-4 text-muted-foreground/50" />
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Добавить пункт…" className="h-8 border-none bg-transparent px-0 focus-visible:ring-0" />
        </form>
      </div>
    </div>
  )
}

/* ================= ФИНАНСЫ ================= */
function FinanceTab({ tripId, trip, finance, onPatchTrip }: {
  tripId: string
  trip: Trip
  finance: FinanceItem[]
  onPatchTrip: (d: Record<string, unknown>) => void
}) {
  const qc = useQueryClient()
  const { data: companies } = useQuery({ queryKey: ['companies'], queryFn: () => api<Company[]>('/api/companies') })
  const [received, setReceived] = React.useState(String(trip.received))
  const [newItem, setNewItem] = React.useState({ category: 'Топливо', name: '', amount: '', companyId: '' })

  React.useEffect(() => setReceived(String(trip.received)), [trip.received])

  const planned = finance.filter((f) => f.isPlanned)
  const actual = finance.filter((f) => !f.isPlanned)
  const spent = actual.reduce((s, f) => s + f.amount, 0)
  const balance = trip.received - spent

  const invalidate = () => { qc.invalidateQueries({ queryKey: ['trip', tripId] }); qc.invalidateQueries({ queryKey: ['dashboard'] }) }

  const setPlanned = (category: string, value: number) => {
    const existing = planned.find((p) => p.category === category)
    if (existing) {
      api(`/api/finance/${existing.id}`, { method: 'PATCH', body: JSON.stringify({ amount: value }) }).then(invalidate)
    } else {
      api('/api/finance', { method: 'POST', body: JSON.stringify({ tripId, category, name: `${category} — бюджет`, amount: value, isPlanned: true }) }).then(invalidate)
    }
  }

  const addActual = () => {
    if (!newItem.name.trim()) return
    api('/api/finance', {
      method: 'POST',
      body: JSON.stringify({ tripId, category: newItem.category, name: newItem.name, amount: Number(newItem.amount) || 0, companyId: newItem.companyId || null }),
    }).then(() => { invalidate(); setNewItem({ category: newItem.category, name: '', amount: '', companyId: '' }) })
  }

  const del = (id: string) => api(`/api/finance/${id}`, { method: 'DELETE' }).then(invalidate)

  return (
    <div className="space-y-4">
      {/* Сводка */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-lg glass p-4">
          <div className="hud-label flex items-center gap-1.5"><Wallet className="h-3.5 w-3.5" />Получено</div>
          <div className="mt-1 flex items-baseline gap-2">
            <input
              className="w-28 bg-transparent font-display text-xl font-bold tabular-nums outline-none md:w-36 md:text-2xl"
              value={received}
              onChange={(e) => setReceived(e.target.value.replace(/[^\d.]/g, ''))}
              onBlur={() => { const v = Number(received) || 0; if (v !== trip.received) onPatchTrip({ received: v }) }}
            />
            <span className="text-sm text-muted-foreground">₽</span>
          </div>
        </div>
        <div className="rounded-lg glass p-4">
          <div className="hud-label flex items-center gap-1.5"><TrendingDown className="h-3.5 w-3.5" />Потрачено</div>
          <div className="mt-1 font-display text-xl font-bold tabular-nums text-rose-300 md:text-2xl">{fmtMoney(spent)}</div>
        </div>
        <div className="rounded-lg glass p-4">
          <div className="hud-label flex items-center gap-1.5">
            {balance >= 0 ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
            {balance >= 0 ? 'Остаток' : 'Мне должны'}
          </div>
          <div className={cn('mt-1 font-display text-xl font-bold tabular-nums md:text-2xl', balance >= 0 ? 'text-zinc-100' : 'text-amber-300')}>
            {fmtMoney(Math.abs(balance))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* План */}
        <div className="rounded-xl glass p-4 lg:col-span-2">
          <h3 className="mb-3 text-sm font-semibold">План по категориям</h3>
          <div className="space-y-2">
            {FINANCE_CATEGORIES.map((cat) => {
              const p = planned.find((x) => x.category === cat)
              const fact = actual.filter((x) => x.category === cat).reduce((s, x) => s + x.amount, 0)
              const plan = p?.amount || 0
              return (
                <div key={cat} className="rounded-lg border border-white/5 bg-white/[0.02] p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium">{cat}</span>
                    <input
                      className="w-24 rounded bg-white/5 px-2 py-1 text-right text-xs outline-none focus:ring-1 focus:ring-violet-500"
                      defaultValue={plan || ''}
                      placeholder="0"
                      onBlur={(e) => { const v = Number(e.target.value) || 0; if (v !== plan) setPlanned(cat, v) }}
                    />
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1 flex-1 overflow-hidden rounded-sm bg-white/5">
                      <div
                        className={cn('h-full rounded-sm', fact > plan && plan > 0 ? 'bg-rose-500' : 'bg-violet-500')}
                        style={{ width: plan ? `${Math.min((fact / plan) * 100, 100)}%` : '0%' }}
                      />
                    </div>
                    <span className="font-mono text-[10px] tabular-nums text-muted-foreground">факт {fmtMoney(fact)}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Факт */}
        <div className="rounded-xl glass p-4 lg:col-span-3">
          <h3 className="mb-3 text-sm font-semibold">Фактические расходы</h3>
          <div className="star-scroll max-h-80 space-y-1.5 overflow-y-auto">
            {actual.length === 0 && <p className="py-3 text-center text-xs text-muted-foreground">Расходов пока нет</p>}
            {actual.map((f) => (
              <div key={f.id} className="group flex items-center gap-2 rounded-lg border border-white/5 bg-white/[0.02] px-3 py-2">
                <span className={cn(
                  'w-24 shrink-0 truncate rounded-sm px-1.5 py-0.5 text-center font-mono text-[10px] uppercase tracking-wide',
                  f.category === 'Топливо' ? 'bg-white/[0.06] text-zinc-200' :
                  f.category === 'Гостиница' ? 'bg-violet-500/10 text-violet-300' :
                  f.category === 'Суточные' ? 'bg-white/[0.06] text-zinc-300' :
                  f.category === 'Представительские' ? 'bg-violet-500/[0.07] text-violet-300/90' :
                  'bg-white/5 text-muted-foreground'
                )}>{f.category}</span>
                <span className="min-w-0 flex-1 truncate text-xs">
                  {f.name}
                  {f.company && <span className="text-muted-foreground"> — {f.company.name}</span>}
                </span>
                <span className="shrink-0 text-xs font-semibold">{fmtMoney(f.amount)}</span>
                <button className="shrink-0 rounded p-1 text-rose-300 opacity-0 transition-opacity hover:bg-rose-500/10 group-hover:opacity-100 touch:opacity-100" onClick={() => del(f.id)} aria-label="Удалить">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
          {/* Добавление */}
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/5 pt-3">
            <Select value={newItem.category} onValueChange={(v) => setNewItem({ ...newItem, category: v })}>
              <SelectTrigger className="h-8 w-36 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                {FINANCE_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Input value={newItem.name} onChange={(e) => setNewItem({ ...newItem, name: e.target.value })} placeholder="Статья (Заправка — Ростов…)" className="h-8 min-w-32 flex-1 text-xs" onKeyDown={(e) => e.key === 'Enter' && addActual()} />
            <Input value={newItem.amount} onChange={(e) => setNewItem({ ...newItem, amount: e.target.value.replace(/[^\d.]/g, '') })} placeholder="₽" className="h-8 w-20 text-xs text-right" onKeyDown={(e) => e.key === 'Enter' && addActual()} />
            <Select value={newItem.companyId || 'none'} onValueChange={(v) => setNewItem({ ...newItem, companyId: v === 'none' ? '' : v })}>
              <SelectTrigger className="h-8 w-32 text-xs"><SelectValue placeholder="Фирма" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Без фирмы</SelectItem>
                {(companies || []).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button size="sm" className="h-8 gap-1" onClick={addActual} disabled={!newItem.name.trim()}>
              <Plus className="h-3.5 w-3.5" />Добавить
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ================= ОТЧЁТ (превью + экспорт + отправка) ================= */
function ReportTab({ trip, visits, finance, tripId, onSend }: { trip: Trip; visits: Visit[]; finance: FinanceItem[]; tripId: string; onSend: () => void }) {
  const days: string[] = []
  for (let d = new Date(trip.dateStart); d <= new Date(trip.dateEnd); d.setDate(d.getDate() + 1)) days.push(toDateInput(d))

  const visitList = visits.filter((v) => v.kind === 'visit')
  const uniqueCompanies = new Set(visitList.map((v) => v.companyId).filter(Boolean))
  const doneVisits = visitList.filter((v) => v.status === 'done')
  const spent = finance.filter((f) => !f.isPlanned).reduce((s, f) => s + f.amount, 0)
  const balance = trip.received - spent

  const byCat = new Map<string, { plan: number; fact: number }>()
  for (const f of finance) {
    const cur = byCat.get(f.category) || { plan: 0, fact: 0 }
    if (f.isPlanned) cur.plan += f.amount
    else cur.fact += f.amount
    byCat.set(f.category, cur)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="hud-label">предпросмотр // отправка — в шапке поездки</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => download(`/api/export/trip/${tripId}/xlsx`)}>
            <FileSpreadsheet className="h-4 w-4 text-zinc-300" />Excel
          </Button>
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => download(`/api/export/trip/${tripId}/pdf`)}>
            <FileDown className="h-4 w-4 text-zinc-300" />PDF
          </Button>
          <Button size="sm" className="gap-1.5 bg-primary hover:bg-violet-500" onClick={onSend}>
            <Send className="h-4 w-4" />Отправить на почту
          </Button>
        </div>
      </div>

      {/* Бумага */}
      <div className="mx-auto max-w-3xl overflow-hidden rounded-lg bg-white text-zinc-900 shadow-2xl">
        <div className="px-6 py-6 md:px-10 md:py-8">
          <div className="flex items-center justify-between border-b-2 border-violet-600 pb-3">
            <span className="font-display text-xs font-bold tracking-[0.3em] text-violet-700">АНДРОМЕДА</span>
            <span className="text-[11px] text-zinc-500">Отчёт от {fmtDateShort(new Date())}</span>
          </div>
          <h1 className="mt-5 text-2xl font-bold md:text-3xl">{trip.title}</h1>
          <p className="mt-1 text-sm text-zinc-500">
            {fmtDateShort(trip.dateStart)} — {fmtDateShort(trip.dateEnd)}{trip.cities ? ` • ${trip.cities}` : ''}
          </p>
          <div className="mt-4 rounded-lg bg-violet-50 px-4 py-2.5 text-xs font-bold text-violet-700">
            {uniqueCompanies.size} контрагент(ов) • {visitList.length} встреч • {doneVisits.length} состоялось • Потрачено {fmtMoney(spent)}
          </div>

          {/* План по дням */}
          <h2 className="mt-8 text-lg font-bold">План по дням</h2>
          {days.map((date) => {
            const d = new Date(date)
            return (
              <div key={date} className="mt-4">
                <div className="text-sm font-bold text-violet-700">{dayName(d)}, {d.getDate()} {['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'][d.getMonth()]}</div>
                {(['first', 'second'] as const).map((half) => {
                  const items = visits.filter((v) => (v.date ? toDateInput(v.date) === date && v.half === half : false))
                  return (
                    <div key={half} className="mt-1.5 ml-3 border-l-2 border-zinc-200 pl-3">
                      <div className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
                        {half === 'first' ? 'Первая половина дня' : 'Вторая половина дня'}
                      </div>
                      {items.length === 0 && <div className="text-xs text-zinc-300">— свободно —</div>}
                      {items.map((v) =>
                        v.kind === 'road' ? (
                          <div key={v.id} className="mt-1 text-xs font-bold">🚌 Дорога: {v.roadLabel || 'в пути'}</div>
                        ) : (
                          <div key={v.id} className="mt-1.5">
                            <div className="text-xs font-bold">{v.timeLabel ? `${v.timeLabel} — ` : ''}{v.company?.name}{v.city ? ` (${v.city})` : ''}</div>
                            {v.outcome && <div className="text-[11px] text-zinc-600">{v.outcome}</div>}
                          </div>
                        )
                      )}
                    </div>
                  )
                })}
              </div>
            )
          })}

          {/* Итоги встреч */}
          <h2 className="mt-8 text-lg font-bold">Итоги встреч</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr>
                  {['№', 'Город', 'Компания', 'Контакты', 'Итог / комментарий'].map((h) => (
                    <th key={h} className="border border-zinc-200 bg-violet-600 px-2 py-1.5 font-semibold text-white">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visitList.map((v, i) => (
                  <tr key={v.id} className={i % 2 === 0 ? 'bg-violet-50/50' : ''}>
                    <td className="border border-zinc-200 px-2 py-1.5 text-center text-zinc-400">{i + 1}</td>
                    <td className="border border-zinc-200 px-2 py-1.5">{v.city || v.company?.city || ''}</td>
                    <td className="border border-zinc-200 px-2 py-1.5 font-semibold">{v.company?.name || '—'}</td>
                    <td className="border border-zinc-200 px-2 py-1.5 text-zinc-500">{v.company?.name ? 'см. карточку' : '—'}</td>
                    <td className="border border-zinc-200 px-2 py-1.5">{v.outcome || v.agenda || (v.status !== 'done' ? `[не состоялся: ${v.status}]` : '')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Финансы */}
          <h2 className="mt-8 text-lg font-bold">Финансы</h2>
          <table className="mt-3 w-full border-collapse text-left text-xs">
            <thead>
              <tr>
                {['Категория', 'План', 'Факт', 'Отклонение'].map((h) => (
                  <th key={h} className="border border-zinc-200 bg-violet-600 px-2 py-1.5 text-right font-semibold text-white first:text-left last:text-right">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from(byCat.entries()).map(([cat, v]) => (
                <tr key={cat}>
                  <td className="border border-zinc-200 px-2 py-1.5">{cat}</td>
                  <td className="border border-zinc-200 px-2 py-1.5 text-right">{fmtMoney(v.plan)}</td>
                  <td className="border border-zinc-200 px-2 py-1.5 text-right">{fmtMoney(v.fact)}</td>
                  <td className={cn('border border-zinc-200 px-2 py-1.5 text-right', v.plan - v.fact >= 0 ? 'text-violet-700' : 'text-rose-600')}>
                    {fmtMoney(v.plan - v.fact, true)}
                  </td>
                </tr>
              ))}
              <tr className="bg-violet-50 font-bold">
                <td className="border border-zinc-200 px-2 py-1.5">Итого</td>
                <td className="border border-zinc-200 px-2 py-1.5 text-right">{fmtMoney(Array.from(byCat.values()).reduce((s, x) => s + x.plan, 0))}</td>
                <td className="border border-zinc-200 px-2 py-1.5 text-right">{fmtMoney(spent)}</td>
                <td className="border border-zinc-200 px-2 py-1.5" />
              </tr>
            </tbody>
          </table>
          <div className="mt-3 space-y-0.5 text-xs">
            <div>Получено: <b>{fmtMoney(trip.received)}</b></div>
            <div>Потрачено: <b>{fmtMoney(spent)}</b></div>
            <div className={balance >= 0 ? 'font-bold text-violet-700' : 'font-bold text-rose-600'}>
              {balance >= 0 ? `Остаток: ${fmtMoney(balance)}` : `Мне должны: ${fmtMoney(-balance)}`}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ================= ОТПРАВКА ОТЧЁТА НА ПОЧТУ ================= */
interface MailSettingsPublic {
  smtpHost: string
  smtpPort: number
  smtpSecure: boolean
  smtpUser: string
  hasPassword: boolean
  fromName: string
  defaultTo: string
}

function SendReportDialog({ open, onOpenChange, tripId, tripTitle }: {
  open: boolean
  onOpenChange: (v: boolean) => void
  tripId: string
  tripTitle: string
}) {
  const { data: settingsData } = useQuery({
    queryKey: ['mail-settings'],
    queryFn: () => api<{ settings: MailSettingsPublic }>('/api/settings'),
    enabled: open,
    staleTime: 60000,
  })
  const { data: preview, isLoading: previewLoading } = useQuery({
    queryKey: ['trip-report-html', tripId],
    queryFn: () => api<{ html: string; subject: string }>(`/api/export/trip/${tripId}/html`),
    enabled: open,
  })

  const [to, setTo] = React.useState('')
  const [subject, setSubject] = React.useState('')
  const [note, setNote] = React.useState('')
  const [attachPdf, setAttachPdf] = React.useState(true)
  const [touchedTo, setTouchedTo] = React.useState(false)

  React.useEffect(() => {
    if (open) {
      setNote('')
      setTouchedTo(false)
      setSubject('')
    }
  }, [open])

  React.useEffect(() => {
    if (settingsData?.settings && !touchedTo) setTo(settingsData.settings.defaultTo || '')
  }, [settingsData, touchedTo])

  React.useEffect(() => {
    if (preview?.subject && !subject) setSubject(preview.subject)
  }, [preview, subject])

  const send = useMutation({
    mutationFn: () =>
      api(`/api/export/trip/${tripId}/email`, {
        method: 'POST',
        body: JSON.stringify({ to: to.trim(), subject: subject.trim(), note: note.trim(), attachPdf }),
      }),
    onSuccess: () => {
      toast({ title: 'Отчёт отправлен', description: `Письмо ушло на ${to.trim()}` })
      onOpenChange(false)
    },
    onError: (e: Error) => toast({ title: 'Отправка не удалась', description: e.message, variant: 'destructive' }),
  })

  const mailConfigured = settingsData?.settings?.smtpUser && settingsData.settings.hasPassword

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass star-scroll max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display">
            <Mail className="h-4 w-4 text-violet-300" />Отправка отчёта
          </DialogTitle>
          <p className="hud-label">канал связи // {settingsData?.settings?.smtpHost || 'не настроен'}</p>
        </DialogHeader>

        {!mailConfigured && (
          <div className="rounded-md border border-amber-500/30 bg-amber-500/[0.07] px-3 py-2 text-xs text-amber-200/90">
            Почта не настроена. Укажите логин mail.ru и пароль приложения в Настройках → Связь — и возвращайтесь.
          </div>
        )}

        <div className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label className="mb-1.5 block text-xs text-muted-foreground">Кому *</Label>
              <Input
                value={to}
                onChange={(e) => { setTo(e.target.value); setTouchedTo(true) }}
                placeholder="director@firma.ru"
                type="email"
              />
            </div>
            <div>
              <Label className="mb-1.5 block text-xs text-muted-foreground">Тема письма</Label>
              <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Отчёт по командировке" />
            </div>
          </div>
          <div>
            <Label className="mb-1.5 block text-xs text-muted-foreground">Приписка от пилота (необязательно)</Label>
            <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Иван Иваныч, направляю отчёт по поездке…" />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
            <Checkbox checked={attachPdf} onCheckedChange={(v) => setAttachPdf(v === true)} />
            Приложить PDF-версию отчёта во вложение
          </label>
        </div>

        <div>
          <div className="hud-label mb-1.5">предпросмотр письма // {tripTitle}</div>
          <div className="overflow-hidden rounded-md border border-white/10 bg-white">
            {previewLoading || !preview ? (
              <div className="flex h-[380px] items-center justify-center">
                <span className="font-mono text-[11px] uppercase tracking-widest text-zinc-400">рендеринг отчёта…</span>
              </div>
            ) : (
              <iframe
                title="Предпросмотр отчёта"
                srcDoc={preview.html}
                className="h-[380px] w-full border-0"
                sandbox=""
              />
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="hidden text-[11px] text-muted-foreground sm:inline">
            {mailConfigured ? `Отправится с ${settingsData?.settings?.smtpUser}` : ''}
          </span>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>Отмена</Button>
            <Button
              className="gap-1.5 bg-primary hover:bg-violet-500"
              disabled={!to.trim() || !mailConfigured || send.isPending}
              onClick={() => send.mutate()}
            >
              <Send className="h-4 w-4" />
              {send.isPending ? 'Отправка…' : 'Отправить'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
