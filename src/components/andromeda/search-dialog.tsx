'use client'

import * as React from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useNav } from '@/lib/store'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Building2, CalendarRange, FileText, Phone, Rocket, SquareCheck } from 'lucide-react'

interface SearchResults {
  companies: { id: string; name: string; city: string | null; stage?: string }[]
  contacts: { id: string; name: string; position: string | null; companyName: string; companyId: string }[]
  trips: { id: string; title: string; cities: string }[]
  pages: { id: string; title: string; icon: string }[]
  tasks: { id: string; title: string; done: boolean }[]
}

export function SearchDialog() {
  const { searchOpen, setSearchOpen, openCompany, openTrip, openPage, setView } = useNav()
  const [q, setQ] = React.useState('')
  const [debounced, setDebounced] = React.useState('')

  React.useEffect(() => {
    const t = setTimeout(() => setDebounced(q), 250)
    return () => clearTimeout(t)
  }, [q])

  const { data, isFetching } = useQuery({
    queryKey: ['search', debounced],
    queryFn: () => api<SearchResults>(`/api/search?q=${encodeURIComponent(debounced)}`),
    enabled: searchOpen && debounced.trim().length > 0,
  })

  const close = () => { setSearchOpen(false); setQ('') }
  const has = data && (data.companies.length || data.contacts.length || data.trips.length || data.pages.length || data.tasks.length)

  return (
    <Dialog open={searchOpen} onOpenChange={(v) => { if (!v) close() }}>
      <DialogContent className="glass top-[15%] translate-y-0 p-0 overflow-hidden sm:max-w-xl">
        <DialogTitle className="sr-only">Поиск по Андромеде</DialogTitle>
        <Command shouldFilter={false}>
          <CommandInput
            value={q}
            onValueChange={setQ}
            placeholder="Компании, контакты, поездки, страницы, задачи…"
          />
          <CommandList className="star-scroll max-h-[50vh]">
            {!debounced && <div className="px-4 py-8 text-center text-sm text-muted-foreground">Начните вводить запрос…</div>}
            {debounced && !has && !isFetching && <CommandEmpty>Ничего не найдено</CommandEmpty>}
            {data?.companies.length ? (
              <CommandGroup heading="Компании">
                {data.companies.map((c) => (
                  <CommandItem key={c.id} value={c.id} onSelect={() => { close(); openCompany(c.id) }}>
                    <Building2 className="h-4 w-4 text-violet-400" />
                    <span className="flex-1">{c.name}</span>
                    <span className="text-xs text-muted-foreground">{c.city}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {data?.contacts.length ? (
              <CommandGroup heading="Контакты">
                {data.contacts.map((c) => (
                  <CommandItem key={c.id} value={c.id} onSelect={() => { close(); openCompany(c.companyId) }}>
                    <Phone className="h-4 w-4 text-fuchsia-400" />
                    <span className="flex-1">{c.name}{c.position ? `, ${c.position}` : ''}</span>
                    <span className="text-xs text-muted-foreground">{c.companyName}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {data?.trips.length ? (
              <CommandGroup heading="Поездки">
                {data.trips.map((t) => (
                  <CommandItem key={t.id} value={t.id} onSelect={() => { close(); openTrip(t.id) }}>
                    <Rocket className="h-4 w-4 text-amber-400" />
                    <span className="flex-1">{t.title}</span>
                    <span className="text-xs text-muted-foreground">{t.cities}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {data?.pages.length ? (
              <CommandGroup heading="Страницы">
                {data.pages.map((p) => (
                  <CommandItem key={p.id} value={p.id} onSelect={() => { close(); openPage(p.id) }}>
                    <span className="text-base leading-none">{p.icon}</span>
                    <span className="flex-1">{p.title}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {data?.tasks.length ? (
              <CommandGroup heading="Задачи">
                {data.tasks.map((t) => (
                  <CommandItem key={t.id} value={t.id} onSelect={() => { close(); setView('tasks') }}>
                    <SquareCheck className={`h-4 w-4 ${t.done ? 'text-emerald-400' : 'text-zinc-400'}`} />
                    <span className="flex-1">{t.title}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {isFetching && <div className="px-4 py-3 text-xs text-muted-foreground">Ищем среди звёзд…</div>}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
