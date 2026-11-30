'use client'

import * as React from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, uploadFile } from '@/lib/api'
import { useNav } from '@/lib/store'
import type { CompanyDetail, Contact, Page, Activity, FileMeta } from '@/lib/types'
import { useStages, StageBadge, PriorityStars, EmptyState } from '../ui-bits'
import { daysSince, fmtDateShort, bytes, relativeDays } from '@/lib/format'
import { TaskCreateDialog } from '../create-dialogs'
import { cn } from '@/lib/utils'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { toast } from '@/hooks/use-toast'
import {
  ArrowLeft, MapPin, Globe, Plus, Pencil, Phone, Mail, Send, Star, Trash2,
  FileText, FileSpreadsheet, FileImage, File as FileIcon, Presentation, Upload, Download, ExternalLink,
  Users, History, FolderOpen, StickyNote, LayoutGrid, Handshake, Clock3, SquareCheck, PhoneCall,
} from 'lucide-react'

export function CompanyDetailView({ id }: { id: string }) {
  const { goBack, openCreate } = useNav()
  const qc = useQueryClient()
  const [taskOpen, setTaskOpen] = React.useState(false)
  const [editOpen, setEditOpen] = React.useState(false)
  const [contactOpen, setContactOpen] = React.useState(false)
  const [editingContact, setEditingContact] = React.useState<Contact | null>(null)

  const { data: company, isLoading } = useQuery({
    queryKey: ['company', id],
    queryFn: () => api<CompanyDetail>(`/api/companies/${id}`),
  })

  const patch = useMutation({
    mutationFn: (data: Record<string, unknown>) => api(`/api/companies/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['company', id] })
      qc.invalidateQueries({ queryKey: ['companies'] })
    },
  })

  if (isLoading || !company) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-24 rounded bg-white/5" />
        <Skeleton className="h-24 rounded-xl bg-white/5" />
        <Skeleton className="h-96 rounded-xl bg-white/5" />
      </div>
    )
  }

  const ins = company.insights

  return (
    <div className="space-y-4">
      {/* Шапка */}
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" className="gap-1" onClick={goBack}>
          <ArrowLeft className="h-4 w-4" />Все компании
        </Button>
      </div>

      <header className="rounded-xl glass p-4 md:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-bold leading-tight md:text-2xl">{company.name}</h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              {company.city && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{company.city}</span>}
              {company.industry && <span>{company.industry}</span>}
              {company.website && (
                <a href={company.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-violet-300 hover:underline">
                  <Globe className="h-3 w-3" />{company.website.replace(/^https?:\/\//, '')}
                </a>
              )}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StageBadge stage={company.stage} />
              <PriorityStars p={company.priority} />
              {company.tags.split(',').filter(Boolean).map((t) => (
                <span key={t} className="rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-muted-foreground">{t.trim()}</span>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setEditOpen(true)}>
              <Pencil className="h-3.5 w-3.5" />Изменить
            </Button>
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setTaskOpen(true)}>
              <SquareCheck className="h-3.5 w-3.5" />Задача
            </Button>
          </div>
        </div>
      </header>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="glass h-auto flex-wrap justify-start gap-1 p-1">
          <TabsTrigger value="overview" className="gap-1.5 text-xs md:text-sm">Обзор</TabsTrigger>
          <TabsTrigger value="contacts" className="gap-1.5 text-xs md:text-sm">Контакты {company.contacts.length}</TabsTrigger>
          <TabsTrigger value="history" className="gap-1.5 text-xs md:text-sm">История</TabsTrigger>
          <TabsTrigger value="docs" className="gap-1.5 text-xs md:text-sm">Документы</TabsTrigger>
          <TabsTrigger value="notes" className="gap-1.5 text-xs md:text-sm">Заметки</TabsTrigger>
        </TabsList>

        {/* ОБЗОР */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              { label: 'Визитов всего', value: ins.visitsCount, icon: Handshake, tone: 'text-violet-300' },
              { label: 'Состоялось', value: ins.doneVisits, icon: SquareCheck, tone: 'text-emerald-300' },
              { label: 'Последнее касание', value: `${daysSince(company.lastTouchAt)} дн.`, icon: Clock3, tone: daysSince(company.lastTouchAt) >= 60 ? 'text-rose-300' : 'text-amber-300' },
              { label: 'ЛПР найден', value: ins.hasDecisionMaker ? 'Да' : 'Нет', icon: Star, tone: ins.hasDecisionMaker ? 'text-amber-300' : 'text-rose-300' },
            ].map((s) => (
              <div key={s.label} className="rounded-xl glass p-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wider text-muted-foreground">{s.label}</span>
                  <s.icon className={cn('h-4 w-4', s.tone)} />
                </div>
                <div className="mt-1.5 font-display text-2xl font-bold">{s.value}</div>
              </div>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* Динамика визитов */}
            <div className="rounded-xl glass p-4 md:p-5">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold"><LayoutGrid className="h-4 w-4 text-violet-400" />Визиты по месяцам</h3>
              <div className="flex h-28 items-end gap-2">
                {ins.trend.map((m) => {
                  const max = Math.max(...ins.trend.map((x) => x.count), 1)
                  return (
                    <div key={m.month} className="flex flex-1 flex-col items-center gap-1">
                      <span className="text-[10px] text-muted-foreground">{m.count || ''}</span>
                      <div
                        className="w-full rounded-t bg-gradient-to-t from-violet-600/70 to-fuchsia-500/70"
                        style={{ height: `${(m.count / max) * 80}px`, minHeight: m.count ? '6px' : '2px', opacity: m.count ? 1 : 0.25 }}
                      />
                      <span className="text-[9px] text-muted-foreground">{m.month.slice(5)}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Заметки */}
            <div className="rounded-xl glass p-4 md:p-5">
              <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold"><StickyNote className="h-4 w-4 text-amber-400" />Заметки о фирме</h3>
              <Textarea
                defaultValue={company.notes || ''}
                placeholder="Что важно помнить об этой фирме…"
                className="min-h-28 bg-white/[0.03]"
                onBlur={(e) => {
                  if (e.target.value !== (company.notes || '')) {
                    patch.mutate({ notes: e.target.value })
                    toast({ title: 'Заметки сохранены' })
                  }
                }}
              />
            </div>
          </div>
        </TabsContent>

        {/* КОНТАКТЫ */}
        <TabsContent value="contacts">
          <div className="mb-3 flex justify-end">
            <Button size="sm" className="gap-1.5" onClick={() => { setEditingContact(null); setContactOpen(true) }}>
              <Plus className="h-4 w-4" />Контакт
            </Button>
          </div>
          {company.contacts.length === 0 ? (
            <EmptyState icon={<Users className="h-10 w-10" />} title="Контактов пока нет" hint="Добавьте людей — с кем созваниваться и к кому заходить" />
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {company.contacts.map((c) => (
                <div key={c.id} className="group rounded-xl glass p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-semibold">{c.name}</span>
                        {c.role === 'ЛПР' && <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">ЛПР</span>}
                        {c.role === 'Влиятель' && <span className="rounded bg-violet-500/15 px-1.5 py-0.5 text-[10px] text-violet-300">влиятель</span>}
                        {c.role === 'Эксперт' && <span className="rounded bg-cyan-500/15 px-1.5 py-0.5 text-[10px] text-cyan-300">эксперт</span>}
                      </div>
                      {c.position && <div className="text-xs text-muted-foreground">{c.position}</div>}
                    </div>
                    <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 touch:opacity-100">
                      <button className="rounded p-1.5 hover:bg-white/10" onClick={() => { setEditingContact(c); setContactOpen(true) }} aria-label="Изменить"><Pencil className="h-3.5 w-3.5" /></button>
                      <button
                        className="rounded p-1.5 text-rose-400 hover:bg-rose-500/10"
                        aria-label="Удалить"
                        onClick={async () => {
                          await api(`/api/contacts/${c.id}`, { method: 'DELETE' })
                          qc.invalidateQueries({ queryKey: ['company', id] })
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                    {c.phone && <a href={`tel:${c.phone.replace(/[^+\d]/g, '')}`} className="inline-flex items-center gap-1 text-violet-300 hover:underline"><Phone className="h-3 w-3" />{c.phone}</a>}
                    {c.email && <a href={`mailto:${c.email}`} className="inline-flex items-center gap-1 text-violet-300 hover:underline"><Mail className="h-3 w-3" />{c.email}</a>}
                    {c.telegram && <span className="inline-flex items-center gap-1 text-muted-foreground"><Send className="h-3 w-3" />{c.telegram}</span>}
                  </div>
                  {c.notes && <p className="mt-2 border-t border-white/5 pt-2 text-xs text-muted-foreground">{c.notes}</p>}
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ИСТОРИЯ */}
        <TabsContent value="history">
          {company.activities.length === 0 ? (
            <EmptyState icon={<History className="h-10 w-10" />} title="История пуста" hint="События появятся после встреч, задач и смен стадий" />
          ) : (
            <div className="relative pl-6">
              <div className="absolute bottom-2 left-[9px] top-2 w-px bg-gradient-to-b from-violet-500/50 via-white/10 to-transparent" />
              <ul className="space-y-3">
                {company.activities.map((a: Activity) => (
                  <li key={a.id} className="relative">
                    <span className={cn(
                      'absolute -left-6 top-1 h-3 w-3 rounded-full border-2',
                      a.type === 'visit' ? 'border-fuchsia-400 bg-fuchsia-400/30' :
                      a.type === 'stage' ? 'border-violet-400 bg-violet-400/30' :
                      a.type === 'task' ? 'border-emerald-400 bg-emerald-400/30' :
                      a.type === 'contact' ? 'border-cyan-400 bg-cyan-400/30' :
                      'border-white/40 bg-white/10'
                    )} />
                    <div className="rounded-lg glass px-4 py-2.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="text-sm font-medium">{a.title}</span>
                        <span className="text-[11px] text-muted-foreground">{fmtDateShort(a.at)} • {relativeDays(a.at).text}</span>
                      </div>
                      {a.detail && <p className="mt-1 text-xs text-muted-foreground">{a.detail}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </TabsContent>

        {/* ДОКУМЕНТЫ */}
        <TabsContent value="docs">
          <DocsTab companyId={id} files={company.files} />
        </TabsContent>

        {/* ЗАМЕТКИ (Notion-страницы фирмы) */}
        <TabsContent value="notes">
          <CompanyPages companyId={id} pages={company.pages} />
        </TabsContent>
      </Tabs>

      <EditCompanyDialog open={editOpen} onOpenChange={setEditOpen} company={company} />
      <ContactDialog open={contactOpen} onOpenChange={setContactOpen} companyId={id} contact={editingContact} />
      <TaskCreateDialog open={taskOpen} onOpenChange={setTaskOpen} presetCompanyId={id} />
    </div>
  )
}

/* ===== Документы ===== */
function DocsTab({ companyId, files }: { companyId: string; files: FileMeta[] }) {
  const qc = useQueryClient()
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = React.useState(false)

  const onUpload = async (fl: FileList | null) => {
    if (!fl?.length) return
    setUploading(true)
    try {
      for (const f of Array.from(fl)) await uploadFile(f, 'company', companyId)
      qc.invalidateQueries({ queryKey: ['company', companyId] })
      toast({ title: 'Файлы загружены' })
    } catch (e) {
      toast({ title: 'Ошибка загрузки', description: (e as Error).message, variant: 'destructive' })
    } finally {
      setUploading(false)
    }
  }

  const icon = (mime: string) => {
    if (mime.startsWith('image/')) return <FileImage className="h-8 w-8 text-fuchsia-400" />
    if (mime.includes('pdf')) return <FileText className="h-8 w-8 text-rose-400" />
    if (mime.includes('spreadsheet') || mime.includes('excel')) return <FileSpreadsheet className="h-8 w-8 text-emerald-400" />
    if (mime.includes('presentation')) return <Presentation className="h-8 w-8 text-amber-400" />
    return <FileIcon className="h-8 w-8 text-zinc-400" />
  }

  return (
    <div className="space-y-3">
      <input ref={inputRef} type="file" multiple hidden onChange={(e) => onUpload(e.target.files)} />
      <button
        onClick={() => inputRef.current?.click()}
        disabled={uploading}
        className="flex w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 bg-white/[0.02] px-4 py-8 text-sm text-muted-foreground transition-colors hover:border-violet-500/40 hover:bg-violet-500/5"
      >
        <Upload className="h-6 w-6 text-violet-400" />
        {uploading ? 'Загрузка…' : 'Перетащите или выберите файлы: PDF, DOCX, XLSX, PPTX'}
        <span className="text-[11px] text-muted-foreground/60">до 25 МБ</span>
      </button>
      {files.length > 0 && (
        <div className="grid gap-2 md:grid-cols-2">
          {files.map((f) => (
            <div key={f.id} className="group flex items-center gap-3 rounded-lg glass p-3">
              {icon(f.mime)}
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{f.name}</div>
                <div className="text-[11px] text-muted-foreground">{bytes(f.size)} • {fmtDateShort(f.createdAt)}</div>
              </div>
              <div className="flex gap-1">
                <a href={`/api/files/${f.id}`} target="_blank" rel="noreferrer" className="rounded p-1.5 hover:bg-white/10" aria-label="Открыть"><ExternalLink className="h-4 w-4" /></a>
                <a href={`/api/files/${f.id}?download=1`} className="rounded p-1.5 hover:bg-white/10" aria-label="Скачать"><Download className="h-4 w-4" /></a>
                <button
                  className="rounded p-1.5 text-rose-400 opacity-0 transition-opacity hover:bg-rose-500/10 group-hover:opacity-100 touch:opacity-100"
                  aria-label="Удалить"
                  onClick={async () => {
                    await api(`/api/files/${f.id}`, { method: 'DELETE' })
                    qc.invalidateQueries({ queryKey: ['company', companyId] })
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/* ===== Заметки (страницы) ===== */
function CompanyPages({ companyId, pages }: { companyId: string; pages: Page[] }) {
  const { openPage } = useNav()
  const qc = useQueryClient()
  const create = useMutation({
    mutationFn: () =>
      api<Page>('/api/pages', {
        method: 'POST',
        body: JSON.stringify({ title: 'Новая заметка', icon: '📝', companyId, blocks: [{ id: 'b1', type: 'paragraph', content: '' }] }),
      }),
    onSuccess: (p) => {
      qc.invalidateQueries({ queryKey: ['pages'] })
      qc.invalidateQueries({ queryKey: ['company', companyId] })
      openPage(p.id)
    },
  })
  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button size="sm" className="gap-1.5" onClick={() => create.mutate()}><Plus className="h-4 w-4" />Заметка</Button>
      </div>
      {pages.length === 0 ? (
        <EmptyState icon={<FolderOpen className="h-10 w-10" />} title="Заметок нет" hint="Как в Notion: подстраницы, файлы, блоки — для этой фирмы" />
      ) : (
        <div className="grid gap-2 md:grid-cols-2">
          {pages.map((p) => (
            <button key={p.id} onClick={() => openPage(p.id)} className="flex items-center gap-3 rounded-lg glass p-3 text-left transition-colors hover:bg-white/[0.06]">
              <span className="text-xl">{p.icon}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{p.title}</div>
                <div className="text-[11px] text-muted-foreground">обновлено {fmtDateShort(p.updatedAt)}</div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/* ===== Диалог редактирования компании ===== */
function EditCompanyDialog({ open, onOpenChange, company }: { open: boolean; onOpenChange: (v: boolean) => void; company: CompanyDetail }) {
  const qc = useQueryClient()
  const { data: stages } = useStages()
  const [form, setForm] = React.useState({
    name: company.name, city: company.city || '', industry: company.industry || '',
    website: company.website || '', address: company.address || '', priority: String(company.priority),
    stageId: company.stageId || '', tags: company.tags,
  })

  React.useEffect(() => {
    if (open) setForm({
      name: company.name, city: company.city || '', industry: company.industry || '',
      website: company.website || '', address: company.address || '', priority: String(company.priority),
      stageId: company.stageId || '', tags: company.tags,
    })
  }, [open, company])

  const save = useMutation({
    mutationFn: () => api(`/api/companies/${company.id}`, { method: 'PATCH', body: JSON.stringify({ ...form, priority: Number(form.priority) }) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['company', company.id] })
      qc.invalidateQueries({ queryKey: ['companies'] })
      toast({ title: 'Сохранено' })
      onOpenChange(false)
    },
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass sm:max-w-lg">
        <DialogHeader><DialogTitle>Изменить компанию</DialogTitle></DialogHeader>
        <div className="grid gap-3">
          <div><Label className="mb-1.5 block text-xs text-muted-foreground">Название</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="mb-1.5 block text-xs text-muted-foreground">Город</Label><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
            <div><Label className="mb-1.5 block text-xs text-muted-foreground">Отрасль</Label><Input value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="mb-1.5 block text-xs text-muted-foreground">Сайт</Label><Input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} /></div>
            <div><Label className="mb-1.5 block text-xs text-muted-foreground">Теги</Label><Input value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1.5 block text-xs text-muted-foreground">Стадия</Label>
              <Select value={form.stageId || 'none'} onValueChange={(v) => setForm({ ...form, stageId: v === 'none' ? '' : v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Без стадии</SelectItem>
                  {stages?.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-1.5 block text-xs text-muted-foreground">Приоритет</Label>
              <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">Высокий</SelectItem>
                  <SelectItem value="2">Средний</SelectItem>
                  <SelectItem value="3">Низкий</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-1">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Отмена</Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending}>Сохранить</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

/* ===== Диалог контакта ===== */
export function ContactDialog({ open, onOpenChange, companyId, contact }: { open: boolean; onOpenChange: (v: boolean) => void; companyId: string; contact: Contact | null }) {
  const qc = useQueryClient()
  const [form, setForm] = React.useState({ name: '', position: '', role: '', phone: '', email: '', telegram: '', notes: '' })

  React.useEffect(() => {
    if (open) {
      setForm({
        name: contact?.name || '', position: contact?.position || '', role: contact?.role || '',
        phone: contact?.phone || '', email: contact?.email || '', telegram: contact?.telegram || '', notes: contact?.notes || '',
      })
    }
  }, [open, contact])

  const save = useMutation({
    mutationFn: () => {
      const body = JSON.stringify(form)
      return contact
        ? api(`/api/contacts/${contact.id}`, { method: 'PATCH', body })
        : api('/api/contacts', { method: 'POST', body: JSON.stringify({ ...form, companyId }) })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['company', companyId] })
      toast({ title: contact ? 'Контакт обновлён' : 'Контакт добавлен' })
      onOpenChange(false)
    },
    onError: (e: Error) => toast({ title: 'Ошибка', description: e.message, variant: 'destructive' }),
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass sm:max-w-md">
        <DialogHeader><DialogTitle>{contact ? 'Изменить контакт' : 'Новый контакт'}</DialogTitle></DialogHeader>
        <div className="grid gap-3">
          <div><Label className="mb-1.5 block text-xs text-muted-foreground">Имя *</Label><Input autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Гнусин Дмитрий Геннадьевич" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="mb-1.5 block text-xs text-muted-foreground">Должность</Label><Input value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} placeholder="Директор по снабжению" /></div>
            <div>
              <Label className="mb-1.5 block text-xs text-muted-foreground">Роль</Label>
              <Select value={form.role || 'none'} onValueChange={(v) => setForm({ ...form, role: v === 'none' ? '' : v })}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">—</SelectItem>
                  <SelectItem value="ЛПР">ЛПР</SelectItem>
                  <SelectItem value="Влиятель">Влиятель</SelectItem>
                  <SelectItem value="Эксперт">Эксперт</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label className="mb-1.5 block text-xs text-muted-foreground">Телефон</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+7 960 000-00-00" /></div>
            <div><Label className="mb-1.5 block text-xs text-muted-foreground">Email</Label><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          </div>
          <div><Label className="mb-1.5 block text-xs text-muted-foreground">Telegram</Label><Input value={form.telegram} onChange={(e) => setForm({ ...form, telegram: e.target.value })} placeholder="@nickname" /></div>
          <div><Label className="mb-1.5 block text-xs text-muted-foreground">Заметки</Label><Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
        </div>
        <div className="flex justify-end gap-2 mt-1">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Отмена</Button>
          <Button disabled={!form.name.trim() || save.isPending} onClick={() => save.mutate()}>Сохранить</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
