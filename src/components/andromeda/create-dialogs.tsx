'use client'

import * as React from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useNav } from '@/lib/store'
import { PAGE_TEMPLATES } from '@/lib/blocks'
import { useStages } from './ui-bits'
import type { Company, Page, Task, Trip } from '@/lib/types'
import { toDateInput, uid } from '@/lib/format'

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/hooks/use-toast'

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <Label className="mb-1.5 block text-xs text-muted-foreground">{label}</Label>
      {children}
    </div>
  )
}

/* ============ КОМПАНИЯ ============ */
export function CompanyCreateDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const qc = useQueryClient()
  const { openCompany } = useNav()
  const { data: stages } = useStages()
  const [form, setForm] = React.useState({ name: '', city: '', industry: '', stageId: '', priority: '2', tags: '', notes: '' })

  React.useEffect(() => {
    if (open) setForm({ name: '', city: '', industry: '', stageId: stages?.[0]?.id || '', priority: '2', tags: '', notes: '' })
  }, [open, stages])

  const create = useMutation({
    mutationFn: () =>
      api<Company>('/api/companies', {
        method: 'POST',
        body: JSON.stringify({ ...form, priority: Number(form.priority), stageId: form.stageId || null }),
      }),
    onSuccess: (c) => {
      qc.invalidateQueries({ queryKey: ['companies'] })
      qc.invalidateQueries({ queryKey: ['stages'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast({ title: 'Компания создана', description: c.name })
      onOpenChange(false)
      openCompany(c.id)
    },
    onError: (e: Error) => toast({ title: 'Ошибка', description: e.message, variant: 'destructive' }),
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">Новая компания</DialogTitle>
          <DialogDescription>Добавьте фирму в воронку — детали можно заполнить позже</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <Field label="Название *">
            <Input autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="ООО «Пересвет-ЮГ»" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Город">
              <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Волгоград" />
            </Field>
            <Field label="Отрасль">
              <Input value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} placeholder="Подрядчик" />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Стадия">
              <Select value={form.stageId} onValueChange={(v) => setForm({ ...form, stageId: v })}>
                <SelectTrigger><SelectValue placeholder="Выберите" /></SelectTrigger>
                <SelectContent>
                  {stages?.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Приоритет">
              <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">★ Высокий</SelectItem>
                  <SelectItem value="2">★★ Средний</SelectItem>
                  <SelectItem value="3">★★★ Низкий</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Field label="Теги (через запятую)">
            <Input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="ЖК, монолит, ГК" />
          </Field>
          <Field label="Заметки">
            <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
        </div>
        <div className="flex justify-end gap-2 mt-1">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Отмена</Button>
          <Button disabled={!form.name.trim() || create.isPending} onClick={() => create.mutate()}>
            {create.isPending ? 'Создание…' : 'Создать'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

/* ============ ПОЕЗДКА ============ */
export function TripCreateDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const qc = useQueryClient()
  const { openTrip } = useNav()
  const [form, setForm] = React.useState({ title: '', cities: '', dateStart: '', dateEnd: '', goal: '', received: '' })

  React.useEffect(() => {
    if (open) setForm({ title: '', cities: '', dateStart: toDateInput(new Date()), dateEnd: toDateInput(new Date(Date.now() + 3 * 86400000)), goal: '', received: '' })
  }, [open])

  const create = useMutation({
    mutationFn: () =>
      api<Trip>('/api/trips', {
        method: 'POST',
        body: JSON.stringify({ ...form, received: Number(form.received) || 0 }),
      }),
    onSuccess: (t) => {
      qc.invalidateQueries({ queryKey: ['trips'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      toast({ title: 'Поездка создана', description: t.title })
      onOpenChange(false)
      openTrip(t.id)
    },
    onError: (e: Error) => toast({ title: 'Ошибка', description: e.message, variant: 'destructive' }),
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">Новая поездка</DialogTitle>
          <DialogDescription>Города, даты и цель — план по дням построим дальше</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <Field label="Название *">
            <Input autoFocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Волгоград — декабрь" />
          </Field>
          <Field label="Города (через запятую)">
            <Input value={form.cities} onChange={(e) => setForm({ ...form, cities: e.target.value })} placeholder="Астрахань, Волгоград" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Начало *">
              <Input type="date" value={form.dateStart} onChange={(e) => setForm({ ...form, dateStart: e.target.value })} />
            </Field>
            <Field label="Конец *">
              <Input type="date" value={form.dateEnd} onChange={(e) => setForm({ ...form, dateEnd: e.target.value })} />
            </Field>
          </div>
          <Field label="Цель поездки">
            <Textarea rows={2} value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} placeholder="Визиты к действующим клиентам, 2 холодных захода" />
          </Field>
          <Field label="Получено денег, ₽">
            <Input type="number" value={form.received} onChange={(e) => setForm({ ...form, received: e.target.value })} placeholder="37591" />
          </Field>
        </div>
        <div className="flex justify-end gap-2 mt-1">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Отмена</Button>
          <Button disabled={!form.title.trim() || !form.dateStart || !form.dateEnd || create.isPending} onClick={() => create.mutate()}>
            {create.isPending ? 'Создание…' : 'Создать'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

/* ============ ЗАДАЧА ============ */
export function TaskCreateDialog({ open, onOpenChange, presetCompanyId }: { open: boolean; onOpenChange: (v: boolean) => void; presetCompanyId?: string }) {
  const qc = useQueryClient()
  const { data: companies } = useQuery({ queryKey: ['companies'], queryFn: () => api<Company[]>('/api/companies') })
  const [form, setForm] = React.useState({ title: '', description: '', companyId: presetCompanyId || '', dueAt: '', priority: '2' })

  React.useEffect(() => {
    if (open) setForm({ title: '', description: '', companyId: presetCompanyId || '', dueAt: '', priority: '2' })
  }, [open, presetCompanyId])

  const create = useMutation({
    mutationFn: () =>
      api<Task>('/api/tasks', {
        method: 'POST',
        body: JSON.stringify({ ...form, priority: Number(form.priority), dueAt: form.dueAt || null, companyId: form.companyId || null }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      if (form.companyId) qc.invalidateQueries({ queryKey: ['company', form.companyId] })
      toast({ title: 'Задача создана' })
      onOpenChange(false)
    },
    onError: (e: Error) => toast({ title: 'Ошибка', description: e.message, variant: 'destructive' }),
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display">Новая задача</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3">
          <Field label="Что сделать *">
            <Input autoFocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Позвонить Гнусину Д.Г." />
          </Field>
          <Field label="Компания">
            <Select value={form.companyId || 'none'} onValueChange={(v) => setForm({ ...form, companyId: v === 'none' ? '' : v })}>
              <SelectTrigger><SelectValue placeholder="Без привязки" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Без привязки</SelectItem>
                {companies?.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Срок">
              <Input type="datetime-local" value={form.dueAt} onChange={(e) => setForm({ ...form, dueAt: e.target.value })} />
            </Field>
            <Field label="Приоритет">
              <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Высокий</SelectItem>
                  <SelectItem value="2">Средний</SelectItem>
                  <SelectItem value="3">Низкий</SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Field label="Детали">
            <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
        </div>
        <div className="flex justify-end gap-2 mt-1">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Отмена</Button>
          <Button disabled={!form.title.trim() || create.isPending} onClick={() => create.mutate()}>
            {create.isPending ? 'Создание…' : 'Создать'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

/* ============ СТРАНИЦА ============ */
export function PageCreateDialog({ open, onOpenChange, presetParentId, presetCompanyId }: {
  open: boolean
  onOpenChange: (v: boolean) => void
  presetParentId?: string | null
  presetCompanyId?: string | null
}) {
  const qc = useQueryClient()
  const { openPage } = useNav()
  const [template, setTemplate] = React.useState('empty')
  const [title, setTitle] = React.useState('')

  React.useEffect(() => {
    if (open) { setTemplate('empty'); setTitle('') }
  }, [open])

  const create = useMutation({
    mutationFn: () => {
      const tpl = PAGE_TEMPLATES.find((t) => t.id === template)!
      return api<Page>('/api/pages', {
        method: 'POST',
        body: JSON.stringify({ title: title.trim() || tpl.title, icon: tpl.icon, template: tpl.id, blocks: tpl.blocks.map((b) => ({ ...b, id: uid() })), parentId: presetParentId || null, companyId: presetCompanyId || null }),
      })
    },
    onSuccess: (p) => {
      qc.invalidateQueries({ queryKey: ['pages'] })
      onOpenChange(false)
      openPage(p.id)
    },
    onError: (e: Error) => toast({ title: 'Ошибка', description: e.message, variant: 'destructive' }),
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-display">Новая страница</DialogTitle>
          <DialogDescription>Выберите шаблон — блоки можно менять как в Notion</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <Field label="Название">
            <Input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Отчёт, протокол, паспорт клиента…" />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            {PAGE_TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTemplate(t.id)}
                className={`rounded-lg border p-3 text-left transition-colors ${template === t.id ? 'border-violet-500/30 bg-violet-500/10' : 'border-border hover:bg-white/5'}`}
              >
                <div className="text-lg">{t.icon}</div>
                <div className="mt-1 text-sm font-medium">{t.title}</div>
                <div className="text-[11px] text-muted-foreground">{t.desc}</div>
              </button>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-1">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Отмена</Button>
          <Button disabled={create.isPending} onClick={() => create.mutate()}>
            {create.isPending ? 'Создание…' : 'Создать страницу'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

/* Роутер глобальных диалогов создания */
export function CreateDialogs() {
  const { createOpen, openCreate } = useNav()
  return (
    <>
      <CompanyCreateDialog open={createOpen === 'company'} onOpenChange={(v) => !v && openCreate(null)} />
      <TripCreateDialog open={createOpen === 'trip'} onOpenChange={(v) => !v && openCreate(null)} />
      <TaskCreateDialog open={createOpen === 'task'} onOpenChange={(v) => !v && openCreate(null)} />
      <PageCreateDialog open={createOpen === 'page'} onOpenChange={(v) => !v && openCreate(null)} />
    </>
  )
}
