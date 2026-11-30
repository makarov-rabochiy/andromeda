'use client'

import * as React from 'react'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useNav, type View } from '@/lib/store'
import type { DashboardData } from '@/lib/types'
import { Starfield } from './starfield'
import { CreateDialogs } from './create-dialogs'
import { SearchDialog } from './search-dialog'
import { cn } from '@/lib/utils'

import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { Badge } from '@/components/ui/badge'
import {
  LayoutDashboard, Building2, Rocket, SquareCheck, BookOpen, CalendarDays, BarChart3, Settings2,
  Search, Bell, Plus, Orbit, AlertTriangle, Clock, Snowflake, ChevronRight, Menu, User,
} from 'lucide-react'

import { DashboardView } from './views/dashboard'
import { CompaniesView } from './views/companies'
import { CompanyDetailView } from './views/company-detail'
import { TripsView } from './views/trips'
import { TripDetailView } from './views/trip-detail'
import { TasksView } from './views/tasks'
import { KnowledgeView } from './views/knowledge'
import { CalendarView } from './views/calendar-view'
import { AnalyticsView } from './views/analytics'
import { SettingsView } from './views/settings'

const NAV_MAIN: { view: View; label: string; icon: React.ElementType }[] = [
  { view: 'dashboard', label: 'Дашборд', icon: LayoutDashboard },
  { view: 'companies', label: 'Компании', icon: Building2 },
  { view: 'trips', label: 'Поездки', icon: Rocket },
  { view: 'tasks', label: 'Задачи', icon: SquareCheck },
]
const NAV_SPACE: { view: View; label: string; icon: React.ElementType }[] = [
  { view: 'knowledge', label: 'База знаний', icon: BookOpen },
  { view: 'calendar', label: 'Календарь', icon: CalendarDays },
  { view: 'analytics', label: 'Аналитика', icon: BarChart3 },
]

const VIEW_TITLES: Record<View, string> = {
  dashboard: 'Дашборд',
  companies: 'Компании',
  trips: 'Поездки',
  tasks: 'Задачи',
  knowledge: 'База знаний',
  calendar: 'Календарь',
  analytics: 'Аналитика',
  settings: 'Настройки',
}

function NavItem({ v, label, icon: Icon, active, onClick }: { v: View; label: string; icon: React.ElementType; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-all min-h-[44px]',
        active
          ? 'bg-primary/15 text-white shadow-[inset_0_0_0_1px_rgba(139,92,246,0.25)]'
          : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'
      )}
    >
      <Icon className={cn('h-4 w-4 shrink-0 transition-colors', active ? 'text-violet-300' : 'text-muted-foreground group-hover:text-foreground')} />
      <span className="flex-1 text-left font-medium">{label}</span>
      {active && <span className="h-1.5 w-1.5 rounded-full bg-violet-400 shadow-[0_0_8px_#8b5cf6]" />}
    </button>
  )
}

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const { view, setView } = useNav()
  return (
    <nav className="flex flex-col gap-1 px-3" aria-label="Основная навигация">
      {NAV_MAIN.map((n) => <NavItem key={n.view} {...n} active={view === n.view} onClick={() => { setView(n.view); onNavigate?.() }} />)}
      <div className="px-3 pb-1 pt-4 text-[10px] uppercase tracking-[0.18em] text-muted-foreground/60">Пространство</div>
      {NAV_SPACE.map((n) => <NavItem key={n.view} {...n} active={view === n.view} onClick={() => { setView(n.view); onNavigate?.() }} />)}
      <div className="px-3 pb-1 pt-4 text-[10px] uppercase tracking-[0.18em] text-muted-foreground/60">Система</div>
      <NavItem v="settings" label="Настройки" icon={Settings2} active={view === 'settings'} onClick={() => { setView('settings'); onNavigate?.() }} />
    </nav>
  )
}

function Logo() {
  return (
    <div className="flex items-center gap-3 px-5 pt-6 pb-5">
      <img src="/andromeda.svg" alt="Андромеда" className="h-10 w-10 rounded-xl shadow-[0_0_24px_rgba(139,92,246,0.35)]" />
      <div>
        <div className="font-display text-[15px] font-bold tracking-[0.14em] text-glow">АНДРОМЕДА</div>
        <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">CRM командировок</div>
      </div>
    </div>
  )
}

function NotificationsBell() {
  const { data } = useQuery({ queryKey: ['dashboard'], queryFn: () => api<DashboardData>('/api/dashboard'), staleTime: 20000 })
  const { openCompany, openTrip, setView } = useNav()
  const notifs = data?.notifications || []
  const [permAsked, setPermAsked] = React.useState(false)
  const [canNotify, setCanNotify] = React.useState(false)

  React.useEffect(() => {
    setCanNotify(typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default')
  }, [])

  const enableBrowser = async () => {
    if ('Notification' in window) {
      await Notification.requestPermission()
      setPermAsked(true)
    }
  }

  const icons: Record<string, React.ElementType> = {
    overdue_task: AlertTriangle,
    due_task: Clock,
    trip_soon: Rocket,
    visit_unconfirmed: Bell,
    company_cooling: Snowflake,
  }
  const tones: Record<string, string> = {
    overdue_task: 'text-rose-400',
    due_task: 'text-amber-400',
    trip_soon: 'text-violet-300',
    visit_unconfirmed: 'text-fuchsia-400',
    company_cooling: 'text-cyan-300',
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative min-h-[44px] min-w-[44px]" aria-label="Уведомления">
          <Bell className="h-5 w-5" />
          {notifs.length > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
              {notifs.length > 9 ? '9+' : notifs.length}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="glass w-80 p-0">
        <div className="border-b border-border px-4 py-3 text-sm font-semibold">Сигналы космоса</div>
        <div className="star-scroll max-h-80 overflow-y-auto">
          {notifs.length === 0 && <div className="px-4 py-6 text-center text-xs text-muted-foreground">Тишина. Всё под контролем.</div>}
          {notifs.map((n) => {
            const Icon = icons[n.kind] || Bell
            return (
              <button
                key={n.id}
                className="flex w-full items-start gap-2.5 border-b border-border/50 px-4 py-2.5 text-left hover:bg-white/5"
                onClick={() => {
                  if (n.kind === 'company_cooling' && n.refId) openCompany(n.refId)
                  else if ((n.kind === 'trip_soon' || n.kind === 'visit_unconfirmed') && n.refId) openTrip(n.refId)
                  else setView('tasks')
                }}
              >
                <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', tones[n.kind])} />
                <span className="min-w-0">
                  <span className="block text-xs font-medium leading-snug">{n.title}</span>
                  {n.detail && <span className="block text-[11px] text-muted-foreground">{n.detail}</span>}
                </span>
              </button>
            )
          })}
        </div>
        {canNotify && !permAsked && (
          <button onClick={enableBrowser} className="w-full px-4 py-2.5 text-left text-[11px] text-violet-300 hover:bg-white/5">
            Включить уведомления браузера
          </button>
        )}
      </PopoverContent>
    </Popover>
  )
}

function QuickAdd() {
  const { openCreate } = useNav()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" className="gap-1.5 bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 shadow-[0_0_20px_rgba(139,92,246,0.35)]">
          <Plus className="h-4 w-4" />
          <span className="hidden sm:inline">Создать</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="glass">
        <DropdownMenuItem onClick={() => openCreate('company')}><Building2 className="h-4 w-4 text-violet-400" />Компания</DropdownMenuItem>
        <DropdownMenuItem onClick={() => openCreate('trip')}><Rocket className="h-4 w-4 text-amber-400" />Поездка</DropdownMenuItem>
        <DropdownMenuItem onClick={() => openCreate('task')}><SquareCheck className="h-4 w-4 text-emerald-400" />Задача</DropdownMenuItem>
        <DropdownMenuItem onClick={() => openCreate('page')}><BookOpen className="h-4 w-4 text-fuchsia-400" />Страница</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function MobileMoreSheet() {
  const [open, setOpen] = React.useState(false)
  const { view } = useNav()
  const all = [...NAV_MAIN, ...NAV_SPACE, { view: 'settings' as View, label: 'Настройки', icon: Settings2 }]
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <button
        className={cn('flex min-h-[44px] flex-col items-center justify-center gap-0.5 px-3', view === 'more' ? 'text-violet-300' : 'text-muted-foreground')}
        onClick={() => setOpen(true)}
        aria-label="Ещё"
      >
        <Menu className="h-5 w-5" />
        <span className="text-[9px]">Ещё</span>
      </button>
      <SheetContent side="bottom" className="glass pb-8 pt-3 rounded-t-2xl">
        <SheetTitle className="mb-3 text-center text-sm text-muted-foreground">Все разделы</SheetTitle>
        <div className="grid grid-cols-4 gap-3">
          {all.map((n) => {
            const Icon = n.icon
            return (
              <button
                key={n.view}
                onClick={() => { useNav.getState().setView(n.view); setOpen(false) }}
                className="flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-white/[0.03] px-1 py-2 text-muted-foreground hover:bg-white/[0.07] hover:text-foreground"
              >
                <Icon className="h-5 w-5" />
                <span className="text-[10px] leading-tight text-center">{n.label}</span>
              </button>
            )
          })}
        </div>
      </SheetContent>
    </Sheet>
  )
}

function Shell() {
  const { view, setSearchOpen, companyId, tripId, pageId } = useNav()

  React.useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen(true)
      }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [setSearchOpen])

  // Одно браузерное уведомление за сессию о просроченных задачах
  const { data: dash } = useQuery({ queryKey: ['dashboard'], queryFn: () => api<DashboardData>('/api/dashboard'), staleTime: 60000 })
  React.useEffect(() => {
    if (
      typeof Notification !== 'undefined' &&
      Notification.permission === 'granted' &&
      dash && dash.kpi.overdueTasks > 0 &&
      !sessionStorage.getItem('andromeda-notified')
    ) {
      new Notification('АНДРОМЕДА', { body: `Просрочено задач: ${dash.kpi.overdueTasks}. Пора действовать.` })
      sessionStorage.setItem('andromeda-notified', '1')
    }
  }, [dash])

  const renderView = () => {
    switch (view) {
      case 'dashboard': return <DashboardView />
      case 'companies': return companyId ? <CompanyDetailView id={companyId} /> : <CompaniesView />
      case 'trips': return tripId ? <TripDetailView id={tripId} /> : <TripsView />
      case 'tasks': return <TasksView />
      case 'knowledge': return <KnowledgeView key={pageId || 'root'} />
      case 'calendar': return <CalendarView />
      case 'analytics': return <AnalyticsView />
      case 'settings': return <SettingsView />
      default: return <DashboardView />
    }
  }

  return (
    <div className="relative min-h-screen">
      <Starfield />
      <div className="flex min-h-screen">
        {/* Сайдбар */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-white/5 bg-sidebar/80 backdrop-blur-xl lg:flex">
          <Logo />
          <div className="flex-1 overflow-y-auto star-scroll pb-4">
            <SidebarNav />
          </div>
          <div className="border-t border-white/5 p-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-600 text-sm font-bold text-white">М</div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">Макаров А.А.</div>
                <div className="flex items-center gap-1 text-[10px] text-muted-foreground"><User className="h-3 w-3" />Личный кабинет</div>
              </div>
            </div>
            <div className="mt-3 text-center text-[10px] text-muted-foreground/50">Andromeda v1.0</div>
          </div>
        </aside>

        {/* Контент */}
        <div className="flex min-w-0 flex-1 flex-col lg:pl-60">
          {/* Топбар */}
          <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-white/5 bg-background/70 px-3 backdrop-blur-xl md:px-5">
            <div className="lg:hidden flex items-center gap-2 pr-1">
              <img src="/andromeda.svg" alt="" className="h-7 w-7 rounded-md" />
              <span className="font-display text-[11px] font-bold tracking-[0.12em]">АНДРОМЕДА</span>
            </div>
            <div className="hidden items-center gap-1.5 text-sm text-muted-foreground lg:flex">
              <Orbit className="h-4 w-4 text-violet-400/70" />
              <span>{VIEW_TITLES[view]}</span>
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/40" />
              {companyId || tripId || pageId ? <span className="text-foreground">детали</span> : null}
            </div>
            <div className="flex-1" />
            <button
              onClick={() => setSearchOpen(true)}
              className="flex h-9 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 text-xs text-muted-foreground transition-colors hover:bg-white/[0.06] min-w-0 sm:w-56"
            >
              <Search className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline flex-1 text-left">Поиск…</span>
              <kbd className="hidden sm:inline rounded border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px]">Ctrl K</kbd>
            </button>
            <NotificationsBell />
            <QuickAdd />
          </header>

          <main className="view-enter mx-auto w-full max-w-[1440px] flex-1 px-3 pb-24 pt-4 md:px-6 md:pb-10 md:pt-6" key={view + (companyId || '') + (tripId || '') + (pageId || '')}>
            {renderView()}
          </main>
        </div>
      </div>

      {/* Мобильная навигация */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-stretch justify-around border-t border-white/10 bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden" aria-label="Мобильная навигация">
        {NAV_MAIN.map((n) => {
          const Icon = n.icon
          const active = view === n.view && !companyId && !tripId
          return (
            <button
              key={n.view}
              onClick={() => useNav.getState().setView(n.view)}
              className={cn('flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5', active ? 'text-violet-300' : 'text-muted-foreground')}
              aria-label={n.label}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[9px]">{n.label}</span>
            </button>
          )
        })}
        <MobileMoreSheet />
      </nav>

      <CreateDialogs />
      <SearchDialog />
    </div>
  )
}

export function AndromedaApp() {
  const [client] = React.useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 15000, retry: 1, refetchOnWindowFocus: false } } })
  )
  return (
    <QueryClientProvider client={client}>
      <Shell />
    </QueryClientProvider>
  )
}
