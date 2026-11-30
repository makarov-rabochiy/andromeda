// Общие типы Андромеды (используются на клиенте)

export interface Stage {
  id: string
  name: string
  order: number
  color: string
  isWon: boolean
  isLost: boolean
  _count?: { companies: number }
}

export type Priority = 1 | 2 | 3

export interface Company {
  id: string
  name: string
  city: string | null
  industry: string | null
  website: string | null
  address: string | null
  priority: number
  tags: string
  notes: string | null
  stageId: string | null
  ownerId: string
  lastTouchAt: string
  createdAt: string
  updatedAt: string
  stage?: Stage | null
  _count?: { contacts: number; visits: number }
}

export interface Contact {
  id: string
  companyId: string
  name: string
  position: string | null
  role: string | null
  phone: string | null
  email: string | null
  telegram: string | null
  isPrimary: boolean
  notes: string | null
  createdAt: string
}

export type TripStatus = 'draft' | 'planning' | 'approved' | 'active' | 'done' | 'reported'

export interface Trip {
  id: string
  title: string
  cities: string
  dateStart: string
  dateEnd: string
  goal: string | null
  status: TripStatus
  received: number
  createdAt: string
  updatedAt: string
  _count?: { visits: number }
}

export type VisitStatus = 'planned' | 'confirmed' | 'done' | 'moved' | 'cancelled'

export interface Visit {
  id: string
  tripId: string | null
  companyId: string | null
  city: string | null
  contactIds: string
  date: string | null
  half: 'first' | 'second'
  timeLabel: string | null
  kind: 'visit' | 'road'
  roadLabel: string | null
  agenda: string | null
  outcome: string | null
  status: VisitStatus
  nextStep: string | null
  order: number
  company?: { id: string; name: string; city: string | null } | null
}

export interface FinanceItem {
  id: string
  tripId: string
  category: string
  name: string
  amount: number
  isPlanned: boolean
  companyId: string | null
  comment: string | null
  company?: { id: string; name: string } | null
}

export interface ChecklistItem {
  id: string
  tripId: string
  text: string
  done: boolean
  order: number
}

export type TaskStatus = 'todo' | 'doing' | 'done'

export interface Task {
  id: string
  title: string
  description: string | null
  status: TaskStatus
  priority: number
  dueAt: string | null
  remindAt: string | null
  done: boolean
  doneAt: string | null
  relatedType: string | null
  relatedId: string | null
  companyId: string | null
  createdAt: string
  updatedAt: string
  company?: { id: string; name: string } | null
}

export type BlockType =
  | 'paragraph' | 'heading1' | 'heading2' | 'heading3'
  | 'bullet' | 'todo' | 'quote' | 'callout'
  | 'divider' | 'code' | 'file' | 'page'

export interface PageBlock {
  id: string
  type: BlockType
  content: string
  checked?: boolean
  icon?: string
  fileId?: string
  pageId?: string
}

export interface Page {
  id: string
  parentId: string | null
  title: string
  icon: string
  companyId: string | null
  blocks: string
  template: string | null
  createdAt: string
  updatedAt: string
  company?: { id: string; name: string } | null
}

export interface FileMeta {
  id: string
  name: string
  mime: string
  size: number
  relatedType: string | null
  relatedId: string | null
  createdAt: string
}

export interface Activity {
  id: string
  type: string
  title: string
  detail: string | null
  companyId: string | null
  tripId: string | null
  at: string
}

export interface Insights {
  visitsCount: number
  doneVisits: number
  lastVisitAt: string | null
  daysSinceTouch: number
  contactsCount: number
  hasDecisionMaker: boolean
  openTasks: number
  trend: { month: string; count: number }[]
}

export interface CompanyDetail extends Company {
  contacts: Contact[]
  activities: Activity[]
  pages: Page[]
  files: FileMeta[]
  tasks: Task[]
  insights: Insights
}

export interface TripDetail {
  trip: Trip
  visits: Visit[]
  finance: FinanceItem[]
  checklist: ChecklistItem[]
}

export interface Notification {
  id: string
  kind: 'overdue_task' | 'due_task' | 'trip_soon' | 'visit_unconfirmed' | 'company_cooling'
  title: string
  detail?: string
  refId?: string
}

export interface DashboardData {
  kpi: {
    companies: number
    activeTrips: number
    weekVisits: number
    overdueTasks: number
    doneVisitsTotal: number
    successRate: number
  }
  nextTrip: (Trip & { visitCount: number; confirmed: number; daysLeft: number }) | null
  weekVisits: (Visit & { daysLeft: number })[]
  overdueTasks: Task[]
  coolingCompanies: Company[]
  funnel: { stage: Stage; count: number }[]
  notifications: Notification[]
}

export interface AnalyticsData {
  funnel: { name: string; count: number; isWon: boolean; isLost: boolean; color: string }[]
  visitsByMonth: { month: string; total: number; done: number }[]
  cities: { city: string; total: number; done: number }[]
  topCompanies: { name: string; count: number }[]
  successRate: { planned: number; done: number; rate: number }
  trips: { id: string; title: string; visits: number; done: number; rate: number }[]
  weekday: { day: string; count: number }[]
}

export const TRIP_STATUSES: { value: TripStatus; label: string; color: string }[] = [
  { value: 'draft', label: 'Черновик', color: 'zinc' },
  { value: 'planning', label: 'Планируется', color: 'violet' },
  { value: 'approved', label: 'Утверждена', color: 'ice' },
  { value: 'active', label: 'Идёт', color: 'fuchsia' },
  { value: 'done', label: 'Завершена', color: 'zinc' },
  { value: 'reported', label: 'Отчёт сдан', color: 'violet' },
]

export const VISIT_STATUSES: { value: VisitStatus; label: string }[] = [
  { value: 'planned', label: 'Запланирован' },
  { value: 'confirmed', label: 'Подтверждён' },
  { value: 'done', label: 'Состоялся' },
  { value: 'moved', label: 'Перенесён' },
  { value: 'cancelled', label: 'Отменён' },
]

// Кокпит-палитра стадий: монохром стали/льда + розово-фиолетовый акцент + красный для отказа
export const STAGE_COLORS: Record<string, string> = {
  violet: '#a78bfa',   // акцент
  fuchsia: '#d3bfff',   // светлая сирень
  ice: '#a3aec4',      // ледяной
  zinc: '#8b90a0',     // алюминий
  graphite: '#5d6170', // графит
  rose: '#fb7185',     // тревога (отказ)
}

export const FINANCE_CATEGORIES = ['Топливо', 'Гостиница', 'Суточные', 'Представительские', 'Другое']
