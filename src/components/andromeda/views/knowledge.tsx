'use client'

import * as React from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, uploadFile } from '@/lib/api'
import { useNav } from '@/lib/store'
import type { Page, FileMeta } from '@/lib/types'
import { BLOCK_LABELS, makeBlock } from '@/lib/blocks'
import { fmtDateShort, bytes, uid } from '@/lib/format'
import { cn } from '@/lib/utils'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { toast } from '@/hooks/use-toast'
import {
  Plus, ChevronRight, ChevronDown, FileText, Trash2, Type, Heading1, Heading2, Heading3,
  List, CheckSquare, Quote, Lightbulb, Minus, Code2, Paperclip, File as FileIcon, FileSpreadsheet,
  FileImage, Presentation, ExternalLink, Download, BookOpen, MoreVertical,
} from 'lucide-react'

interface Block {
  id: string
  type: string
  content: string
  checked?: boolean
  icon?: string
  fileId?: string
  pageId?: string
  mime?: string
  size?: number
}

const BLOCK_ICONS: Record<string, React.ElementType> = {
  paragraph: Type, heading1: Heading1, heading2: Heading2, heading3: Heading3,
  bullet: List, todo: CheckSquare, quote: Quote, callout: Lightbulb,
  divider: Minus, code: Code2, file: Paperclip, page: FileText,
}

export function KnowledgeView() {
  const qc = useQueryClient()
  const { pageId, openPage } = useNav()
  const { data: pages, isLoading } = useQuery({ queryKey: ['pages'], queryFn: () => api<Page[]>('/api/pages') })

  const tree = React.useMemo(() => buildTree(pages || []), [pages])
  const current = (pages || []).find((p) => p.id === pageId) || (pages || []).find((p) => !p.parentId) || null
  const breadcrumbs = React.useMemo(() => {
    const res: Page[] = []
    let cur = current
    const byId = new Map((pages || []).map((p) => [p.id, p]))
    while (cur) { res.unshift(cur); cur = cur.parentId ? byId.get(cur.parentId) || null : null }
    return res
  }, [current, pages])

  if (isLoading || !pages) {
    return <div className="space-y-4"><Skeleton className="h-96 rounded-xl bg-white/5" /></div>
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
      {/* Дерево страниц */}
      <aside className="rounded-xl glass p-2 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto star-scroll">
        <div className="flex items-center justify-between px-2 py-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <BookOpen className="h-3.5 w-3.5" />Страницы
          </span>
          <button
            className="rounded p-1 text-muted-foreground hover:bg-white/10 hover:text-foreground"
            onClick={() => useNav.getState().openCreate('page')}
            aria-label="Новая страница"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-1 space-y-0.5">
          {tree.map((node) => (
            <TreeNode key={node.page.id} node={node} depth={0} currentId={current?.id} onSelect={openPage} pagesCount={pages.length} />
          ))}
        </div>
      </aside>

      {/* Редактор */}
      {current ? <PageEditor key={current.id} page={current} /> : (
        <div className="flex min-h-64 items-center justify-center rounded-xl glass text-sm text-muted-foreground">
          Создайте первую страницу
        </div>
      )}
    </div>
  )
}

interface TreeNodeT { page: Page; children: TreeNodeT[] }

function buildTree(pages: Page[]): TreeNodeT[] {
  const byId = new Map<string, TreeNodeT>(pages.map((p) => [p.id, { page: p, children: [] }]))
  const roots: TreeNodeT[] = []
  for (const node of byId.values()) {
    if (node.page.parentId && byId.has(node.page.parentId)) {
      byId.get(node.page.parentId)!.children.push(node)
    } else {
      roots.push(node)
    }
  }
  return roots
}

function TreeNode({ node, depth, currentId, onSelect, pagesCount }: { node: TreeNodeT; depth: number; currentId?: string; onSelect: (id: string) => void; pagesCount: number }) {
  const [open, setOpen] = React.useState(depth < 1)
  const qc = useQueryClient()
  const hasChildren = node.children.length > 0
  const active = currentId === node.page.id
  return (
    <div>
      <div
        className={cn(
          'group flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm transition-colors',
          active ? 'bg-primary/15 text-white' : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'
        )}
        style={{ paddingLeft: depth * 14 + 8 }}
      >
        <button
          className={cn('rounded p-0.5 hover:bg-white/10', !hasChildren && 'invisible')}
          onClick={(e) => { e.stopPropagation(); setOpen(!open) }}
          aria-label={open ? 'Свернуть' : 'Развернуть'}
        >
          {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
        </button>
        <button className="flex min-w-0 flex-1 items-center gap-2 text-left" onClick={() => onSelect(node.page.id)}>
          <span className="shrink-0 text-base leading-none">{node.page.icon}</span>
          <span className="truncate">{node.page.title}</span>
        </button>
        <button
          className="rounded p-1 text-muted-foreground opacity-0 hover:bg-rose-500/10 hover:text-rose-400 group-hover:opacity-100 touch:opacity-100"
          aria-label="Удалить страницу"
          onClick={async (e) => {
            e.stopPropagation()
            if (!confirm(`Удалить «${node.page.title}» вместе с подстраницами?`)) return
            await api(`/api/pages/${node.page.id}`, { method: 'DELETE' })
            qc.invalidateQueries({ queryKey: ['pages'] })
            if (currentId === node.page.id) useNav.getState().setView('knowledge')
            toast({ title: 'Страница удалена' })
          }}
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
      {open && hasChildren && (
        <div>
          {node.children.map((ch) => (
            <TreeNode key={ch.page.id} node={ch} depth={depth + 1} currentId={currentId} onSelect={onSelect} pagesCount={pagesCount} />
          ))}
        </div>
      )}
    </div>
  )
}

/* ================= РЕДАКТОР СТРАНИЦЫ ================= */
function PageEditor({ page }: { page: Page }) {
  const qc = useQueryClient()
  const { openPage } = useNav()
  const [title, setTitle] = React.useState(page.title)
  const [blocks, setBlocks] = React.useState<Block[]>(() => {
    try { return JSON.parse(page.blocks) as Block[] } catch { return [] }
  })
  const [slashFor, setSlashFor] = React.useState<string | null>(null)
  const dirty = React.useRef(false)

  React.useEffect(() => { setTitle(page.title) }, [page.id])
  React.useEffect(() => {
    try { setBlocks(JSON.parse(page.blocks) as Block[]) } catch { setBlocks([]) }
    dirty.current = false
  }, [page.id])

  // Автосохранение
  React.useEffect(() => {
    if (!dirty.current) return
    const t = setTimeout(() => {
      api(`/api/pages/${page.id}`, { method: 'PATCH', body: JSON.stringify({ title, blocks }) })
        .then(() => { dirty.current = false; qc.invalidateQueries({ queryKey: ['pages'] }) })
        .catch(() => {})
    }, 800)
    return () => clearTimeout(t)
  }, [title, blocks, page.id, qc])

  const touch = () => { dirty.current = true }

  const updateBlock = (id: string, patch: Partial<Block>) => {
    setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, ...patch } : b)))
    touch()
  }

  const addBlockAfter = (id: string | null, type = 'paragraph') => {
    const nb = makeBlock(type) as Block
    setBlocks((bs) => {
      if (!id) return [...bs, nb]
      const idx = bs.findIndex((b) => b.id === id)
      const copy = [...bs]
      copy.splice(idx + 1, 0, nb)
      return copy
    })
    touch()
    return nb.id
  }

  const removeBlock = (id: string) => {
    setBlocks((bs) => (bs.length > 1 ? bs.filter((b) => b.id !== id) : bs))
    touch()
  }

  const moveBlock = (id: string, dir: -1 | 1) => {
    setBlocks((bs) => {
      const idx = bs.findIndex((b) => b.id === id)
      const target = idx + dir
      if (idx < 0 || target < 0 || target >= bs.length) return bs
      const copy = [...bs]
      ;[copy[idx], copy[target]] = [copy[target], copy[idx]]
      return copy
    })
    touch()
  }

  return (
    <div className="rounded-xl glass">
      {/* Шапка */}
      <div className="flex flex-wrap items-center gap-2 border-b border-white/5 px-4 py-3 md:px-6">
        <div className="mr-auto flex min-w-0 items-center gap-1 text-[11px] text-muted-foreground">
          {breadcrumbsOf(page).map((bc, i) => (
            <React.Fragment key={bc.id ?? i}>
              {i > 0 && <ChevronRight className="h-3 w-3 opacity-40" />}
              <span className="truncate">{bc.icon} {bc.title}</span>
            </React.Fragment>
          ))}
        </div>
        <span className="text-[11px] text-muted-foreground">обновлено {fmtDateShort(page.updatedAt)}</span>
      </div>

      <div className="px-4 py-6 md:px-10 md:py-8">
        {/* Заголовок */}
        <div className="mb-6 flex items-start gap-3">
          <span className="mt-1 text-3xl">{page.icon}</span>
          <input
            className="min-w-0 flex-1 bg-transparent font-display text-2xl font-bold outline-none placeholder:text-muted-foreground/40"
            value={title}
            onChange={(e) => { setTitle(e.target.value); touch() }}
            placeholder="Без названия"
          />
        </div>

        {/* Блоки */}
        <div className="space-y-0.5">
          {blocks.map((b, i) => (
            <BlockRow
              key={b.id}
              block={b}
              isFirst={i === 0}
              isLast={i === blocks.length - 1}
              onChange={(patch) => updateBlock(b.id, patch)}
              onEnter={() => addBlockAfter(b.id)}
              onBackspaceEmpty={() => removeBlock(b.id)}
              onDelete={() => removeBlock(b.id)}
              onMove={(d) => moveBlock(b.id, d)}
              onSlash={() => setSlashFor(b.id)}
              onAddAfter={(type) => addBlockAfter(b.id, type)}
              onOpenPage={openPage}
              pageId={page.id}
            />
          ))}
        </div>

        {/* Добавить блок */}
        <Popover>
          <PopoverTrigger asChild>
            <button className="mt-4 flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-white/5 hover:text-foreground">
              <Plus className="h-4 w-4" />Добавить блок — или нажмите «/» в пустой строке
            </button>
          </PopoverTrigger>
          <PopoverContent className="glass w-56 p-1" align="start">
            <BlockMenu onPick={(type) => { addBlockAfter(null, type) }} />
          </PopoverContent>
        </Popover>
      </div>

      {/* Слэш-меню */}
      {slashFor && (
        <Popover open onOpenChange={(v) => !v && setSlashFor(null)}>
          <PopoverTrigger asChild>
            <span className="absolute" style={{ bottom: -9999 }} />
          </PopoverTrigger>
          <PopoverContent className="glass w-56 p-1" align="start">
            <BlockMenu
              onPick={(type) => {
                setBlocks((bs) => bs.map((b) => (b.id === slashFor ? { ...b, type, content: '' } : b)))
                touch()
                setSlashFor(null)
              }}
            />
          </PopoverContent>
        </Popover>
      )}
    </div>
  )

  function breadcrumbsOf(p: Page): Array<{ id: string | null; icon?: string; title: string }> {
    // Простые хлебные крошки: родитель если есть
    if (p.parentId) {
      const parent = (qc.getQueryData(['pages']) as Page[] | undefined)?.find((x) => x.id === p.parentId)
      if (parent) return [{ id: parent.id, icon: parent.icon, title: parent.title }, { id: p.id, icon: p.icon, title: p.title }]
    }
    return [{ id: p.id, icon: p.icon, title: p.title }]
  }
}

function BlockMenu({ onPick }: { onPick: (type: string) => void }) {
  return (
    <div className="star-scroll max-h-72 overflow-y-auto">
      {Object.entries(BLOCK_LABELS).map(([type, meta]) => {
        const Icon = BLOCK_ICONS[type] || Type
        return (
          <button
            key={type}
            className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs hover:bg-white/8"
            onClick={() => onPick(type)}
          >
            <Icon className="h-4 w-4 shrink-0 text-violet-400" />
            <span className="flex-1">
              <span className="block font-medium">{meta.label}</span>
              <span className="text-[10px] text-muted-foreground">{meta.hint}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

function BlockRow({
  block, isFirst, isLast, onChange, onEnter, onBackspaceEmpty, onDelete, onMove, onSlash, onAddAfter, onOpenPage, pageId,
}: {
  block: Block
  isFirst: boolean
  isLast: boolean
  onChange: (patch: Partial<Block>) => void
  onEnter: () => void
  onBackspaceEmpty: () => void
  onDelete: () => void
  onMove: (dir: -1 | 1) => void
  onSlash: () => void
  onAddAfter: (type: string) => void
  onOpenPage: (id: string) => void
  pageId: string
}) {
  const ref = React.useRef<HTMLTextAreaElement>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    const el = ref.current
    if (el) { el.style.height = 'auto'; el.style.height = `${el.scrollHeight}px` }
  }, [block.content])

  const keyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !['code'].includes(block.type)) {
      e.preventDefault()
      onEnter()
    }
    if (e.key === 'Backspace' && !block.content) {
      e.preventDefault()
      onBackspaceEmpty()
    }
    if (e.key === '/' && !block.content) {
      setTimeout(onSlash, 0)
    }
  }

  const cls = 'w-full resize-none bg-transparent outline-none placeholder:text-muted-foreground/40 leading-relaxed'

  let body: React.ReactNode
  switch (block.type) {
    case 'heading1':
      body = <textarea ref={ref} rows={1} className={cn(cls, 'font-display text-2xl font-bold')} value={block.content} placeholder="Заголовок 1" onChange={(e) => onChange({ content: e.target.value })} onKeyDown={keyDown} />
      break
    case 'heading2':
      body = <textarea ref={ref} rows={1} className={cn(cls, 'text-xl font-bold')} value={block.content} placeholder="Заголовок 2" onChange={(e) => onChange({ content: e.target.value })} onKeyDown={keyDown} />
      break
    case 'heading3':
      body = <textarea ref={ref} rows={1} className={cn(cls, 'text-lg font-semibold')} value={block.content} placeholder="Заголовок 3" onChange={(e) => onChange({ content: e.target.value })} onKeyDown={keyDown} />
      break
    case 'bullet':
      body = (
        <div className="flex items-start gap-2">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-violet-400" />
          <textarea ref={ref} rows={1} className={cls} value={block.content} placeholder="Пункт списка" onChange={(e) => onChange({ content: e.target.value })} onKeyDown={keyDown} />
        </div>
      )
      break
    case 'todo':
      body = (
        <label className="flex items-start gap-2.5">
          <input
            type="checkbox"
            className="mt-1.5 h-4 w-4 shrink-0 accent-violet-500"
            checked={!!block.checked}
            onChange={(e) => onChange({ checked: e.target.checked })}
          />
          <textarea ref={ref} rows={1} className={cn(cls, block.checked && 'text-muted-foreground line-through')} value={block.content} placeholder="Что сделать" onChange={(e) => onChange({ content: e.target.value })} onKeyDown={keyDown} />
        </label>
      )
      break
    case 'quote':
      body = (
        <blockquote className="border-l-2 border-violet-500/60 pl-3 italic text-muted-foreground">
          <textarea ref={ref} rows={1} className={cls} value={block.content} placeholder="Цитата…" onChange={(e) => onChange({ content: e.target.value })} onKeyDown={keyDown} />
        </blockquote>
      )
      break
    case 'callout':
      body = (
        <div className="flex items-start gap-2.5 rounded-lg bg-violet-500/10 border border-violet-500/20 px-3 py-2.5">
          <span className="text-lg leading-none">{block.icon || '💡'}</span>
          <textarea ref={ref} rows={1} className={cn(cls, 'min-h-6')} value={block.content} placeholder="Важная мысль…" onChange={(e) => onChange({ content: e.target.value })} onKeyDown={keyDown} />
        </div>
      )
      break
    case 'divider':
      body = <hr className="my-3 border-white/10" />
      break
    case 'code':
      body = (
        <textarea
          rows={3}
          className="w-full resize-y rounded-lg bg-black/40 p-3 font-mono text-xs text-emerald-200/90 outline-none"
          value={block.content}
          placeholder="код…"
          onChange={(e) => onChange({ content: e.target.value })}
        />
      )
      break
    case 'file':
      body = <FileBlock block={block} pageId={pageId} onChange={onChange} />
      break
    case 'page':
      body = block.pageId ? (
        <button
          className="flex w-full items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5 text-left text-sm transition-colors hover:border-violet-500/40 hover:bg-violet-500/10"
          onClick={() => onOpenPage(block.pageId!)}
        >
          <FileText className="h-4 w-4 text-violet-400" />
          <span className="flex-1 truncate">{block.content || 'Подстраница'}</span>
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </button>
      ) : null
      break
    default:
      body = <textarea ref={ref} rows={1} className={cls} value={block.content} placeholder="Пишите… «/» для команд" onChange={(e) => onChange({ content: e.target.value })} onKeyDown={keyDown} />
  }

  const Icon = BLOCK_ICONS[block.type] || Type

  return (
    <div className="group relative flex items-start gap-1 rounded-md px-1 py-0.5 transition-colors hover:bg-white/[0.03]">
      {/* Левая ручка: меню блока */}
      <div className="flex w-14 shrink-0 justify-end gap-0.5 pt-1.5 opacity-0 transition-opacity group-hover:opacity-100 touch:hidden">
        <Popover>
          <PopoverTrigger asChild>
            <button className="rounded p-1 text-muted-foreground hover:bg-white/10" aria-label="Тип блока">
              <Icon className="h-3.5 w-3.5" />
            </button>
          </PopoverTrigger>
          <PopoverContent className="glass w-56 p-1" align="start">
            <BlockMenu onPick={(type) => onChange({ type, content: type === 'divider' ? '' : block.content })} />
            <div className="my-1 border-t border-white/10" />
            <div className="flex gap-1 px-1">
              <button className="flex-1 rounded px-2 py-1.5 text-[11px] hover:bg-white/10" onClick={() => onMove(-1)} disabled={isFirst}>↑ Выше</button>
              <button className="flex-1 rounded px-2 py-1.5 text-[11px] hover:bg-white/10" onClick={() => onMove(1)} disabled={isLast}>↓ Ниже</button>
            </div>
            <button className="mt-1 flex w-full items-center gap-2 rounded px-2.5 py-2 text-xs text-rose-400 hover:bg-rose-500/10" onClick={onDelete}>
              <Trash2 className="h-3.5 w-3.5" />Удалить блок
            </button>
          </PopoverContent>
        </Popover>
        <button className="rounded p-1 text-muted-foreground hover:bg-white/10" aria-label="Добавить блок ниже" onClick={() => onAddAfter('paragraph')}>
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="min-w-0 flex-1">{body}</div>

      {/* Скрытый input для файлов */}
      <input ref={inputRef} type="file" hidden onChange={async (e) => {
        const f = e.target.files?.[0]
        if (!f) return
        try {
          const meta: FileMeta = await uploadFile(f, 'page', pageId)
          onChange({ fileId: meta.id, content: meta.name, mime: meta.mime, size: meta.size })
        } catch (err) {
          toast({ title: 'Ошибка загрузки', description: (err as Error).message, variant: 'destructive' })
        }
      }} />
    </div>
  )
}

function FileBlock({ block, pageId, onChange }: { block: Block; pageId: string; onChange: (patch: Partial<Block>) => void }) {
  const [busy, setBusy] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)

  if (!block.fileId) {
    return (
      <>
        <input ref={inputRef} type="file" hidden onChange={async (e) => {
          const f = e.target.files?.[0]
          if (!f) return
          setBusy(true)
          try {
            const meta: FileMeta = await uploadFile(f, 'page', pageId)
            onChange({ fileId: meta.id, content: meta.name, mime: meta.mime, size: meta.size })
            toast({ title: 'Файл прикреплён', description: meta.name })
          } catch (err) {
            toast({ title: 'Ошибка загрузки', description: (err as Error).message, variant: 'destructive' })
          } finally {
            setBusy(false)
          }
        }} />
        <button
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="flex w-full items-center gap-2 rounded-lg border border-dashed border-white/15 bg-white/[0.02] px-3 py-3 text-xs text-muted-foreground transition-colors hover:border-violet-500/40 hover:bg-violet-500/5"
        >
          <Paperclip className="h-4 w-4 text-violet-400" />
          {busy ? 'Загрузка…' : 'Прикрепить файл: PDF, PPTX, DOCX, XLSX, картинка'}
        </button>
      </>
    )
  }

  const isImage = (block.mime || '').startsWith('image/')
  const icon = () => {
    if (isImage) return <FileImage className="h-7 w-7 text-fuchsia-400" />
    if ((block.mime || '').includes('pdf')) return <FileIcon className="h-7 w-7 text-rose-400" />
    if ((block.mime || '').includes('spreadsheet') || (block.mime || '').includes('excel')) return <FileSpreadsheet className="h-7 w-7 text-emerald-400" />
    if ((block.mime || '').includes('presentation')) return <Presentation className="h-7 w-7 text-amber-400" />
    return <FileIcon className="h-7 w-7 text-zinc-400" />
  }

  return (
    <div className="group/file rounded-lg border border-white/10 bg-white/[0.03] p-3">
      {isImage ? (
        <a href={`/api/files/${block.fileId}`} target="_blank" rel="noreferrer">
          <img src={`/api/files/${block.fileId}`} alt={block.content} className="max-h-72 rounded-md" />
        </a>
      ) : (
        <div className="flex items-center gap-3">
          {icon()}
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium">{block.content}</div>
            <div className="text-[11px] text-muted-foreground">{block.size ? bytes(block.size) : 'файл'}</div>
          </div>
        </div>
      )}
      <div className="mt-2 flex items-center justify-end gap-1">
        <a href={`/api/files/${block.fileId}`} target="_blank" rel="noreferrer" className="rounded p-1.5 text-muted-foreground hover:bg-white/10 hover:text-foreground" aria-label="Открыть">
          <ExternalLink className="h-4 w-4" />
        </a>
        <a href={`/api/files/${block.fileId}?download=1`} className="rounded p-1.5 text-muted-foreground hover:bg-white/10 hover:text-foreground" aria-label="Скачать">
          <Download className="h-4 w-4" />
        </a>
        <button
          className="rounded p-1.5 text-rose-400 opacity-0 transition-opacity hover:bg-rose-500/10 group-hover/file:opacity-100 touch:opacity-100"
          aria-label="Убрать файл"
          onClick={() => onChange({ fileId: undefined, content: '', mime: undefined, size: undefined })}
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
