import { db } from '@/lib/db'

/**
 * Демо-данные Andromeda: компании по стадиям воронки, контакты, задачи,
 * одна поездка с визитами и финансами. Seeding безопасен: заполняет только
 * пустую базу (если не передан force).
 */
export async function seedDemoData(force = false) {
  const companyCount = await db.company.count()
  if (companyCount > 0 && !force) {
    return { seeded: false, reason: `в базе уже есть ${companyCount} компаний` }
  }
  if (force) {
    // Полная очистка демо-контура
    await db.activity.deleteMany({})
    await db.financeItem.deleteMany({})
    await db.checklistItem.deleteMany({})
    await db.visit.deleteMany({})
    await db.task.deleteMany({})
    await db.contact.deleteMany({})
    await db.page.deleteMany({})
    await db.company.deleteMany({})
    await db.trip.deleteMany({})
  }

  const stages = await db.stage.findMany({ orderBy: { order: 'asc' } })
  const stage = (n: number) => stages[n]?.id ?? null

  const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000)
  const daysAhead = (n: number) => new Date(Date.now() + n * 24 * 60 * 60 * 1000)

  const companiesData = [
    { name: 'СибПромАвтоматика', city: 'Новосибирск', industry: 'Промышленная автоматика', priority: 1, tags: 'ОТК,новый,крупный', stageIdx: 1, website: 'https://spa.example.ru', notes: 'Крупный холдинг, ищут замену текущему подрядчику.', touched: 2 },
    { name: 'ТехноГрад', city: 'Екатеринбург', industry: 'ИТ-интеграция', priority: 2, tags: 'тендер', stageIdx: 2, website: 'https://technograd.example.ru', notes: 'Обсудили пилот на одном цехе.', touched: 6 },
    { name: 'Волжский СтальПрокат', city: 'Волгоград', industry: 'Металлургия', priority: 1, tags: 'ключевой,ЛПР-найден', stageIdx: 3, website: 'https://vsp.example.ru', notes: 'Директор по производству заинтересован, ждём КП.', touched: 1 },
    { name: 'АгроТехСервис', city: 'Краснодар', industry: 'Агротехника', priority: 3, tags: 'долгий-цикл', stageIdx: 4, website: 'https://ats.example.ru', notes: 'Бюджет утвердят в следующем квартале.', touched: 12 },
    { name: 'МедТех Волга', city: 'Самара', industry: 'Медоборудование', priority: 2, tags: 'постоянный', stageIdx: 4, website: 'https://mtv.example.ru', notes: '', touched: 4 },
    { name: 'СтройМонтажУрал', city: 'Челябинск', industry: 'Строймонтаж', priority: 2, tags: 'рекомендация', stageIdx: 5, website: 'https://smu.example.ru', notes: 'Партнёр с 2024 года, продление договора.', touched: 3 },
    { name: 'ЛогистикаПлюс', city: 'Казань', industry: 'Логистика', priority: 3, tags: 'спящая', stageIdx: 6, website: 'https://lp.example.ru', notes: 'Заморозили проект до осени.', touched: 45 },
    { name: 'ЭнергоСбытРегион', city: 'Пермь', industry: 'Энергетика', priority: 1, tags: 'отказ,цена', stageIdx: 7, website: 'https://esr.example.ru', notes: 'Выбрали конкурента из-за цены.', touched: 30 },
  ]

  const companies = await Promise.all(
    companiesData.map((c) =>
      db.company.create({
        data: {
          name: c.name,
          city: c.city,
          industry: c.industry,
          website: c.website,
          priority: c.priority,
          tags: c.tags,
          notes: c.notes,
          stageId: stage(c.stageIdx),
          lastTouchAt: daysAgo(c.touched),
        },
      }),
    ),
  )

  const contactsData: Array<{ ci: number; name: string; position: string; role: string; phone: string; email: string; isPrimary: boolean }> = [
    { ci: 0, name: 'Гордеев Игорь Петрович', position: 'Директор по производству', role: 'ЛПР', phone: '+7 383 200-11-22', email: 'gordeev@spa.example.ru', isPrimary: true },
    { ci: 0, name: 'Мишина Ольга', position: 'Руководитель ОТК', role: 'Влиятель', phone: '+7 383 200-11-25', email: 'mishina@spa.example.ru', isPrimary: false },
    { ci: 1, name: 'Сафин Рустам', position: 'CIO', role: 'ЛПР', phone: '+7 343 111-30-40', email: 'safin@technograd.example.ru', isPrimary: true },
    { ci: 2, name: 'Ковалёв Дмитрий Сергеевич', position: 'Генеральный директор', role: 'ЛПР', phone: '+7 844 255-60-70', email: 'kovalev@vsp.example.ru', isPrimary: true },
    { ci: 2, name: 'Тарасова Анна', position: 'Офис-менеджер', role: 'Эксперт', phone: '+7 844 255-60-71', email: 'tarasova@vsp.example.ru', isPrimary: false },
    { ci: 3, name: 'Литвинов Пётр', position: 'Главный инженер', role: 'Влиятель', phone: '+7 861 290-15-15', email: 'litvinov@ats.example.ru', isPrimary: true },
    { ci: 4, name: 'Барсукова Марина', position: 'Зам. по закупкам', role: 'ЛПР', phone: '+7 846 330-77-88', email: 'barsukova@mtv.example.ru', isPrimary: true },
    { ci: 5, name: 'Хайруллин Ильдар', position: 'Коммерческий директор', role: 'ЛПР', phone: '+7 351 700-40-50', email: 'khairullin@smu.example.ru', isPrimary: true },
    { ci: 7, name: 'Пеганов Алексей', position: 'Начальник отдела снабжения', role: 'Влиятель', phone: '+7 342 210-90-01', email: 'peganov@esr.example.ru', isPrimary: true },
  ]
  await Promise.all(
    contactsData.map((ct) =>
      db.contact.create({
        data: {
          companyId: companies[ct.ci].id,
          name: ct.name,
          position: ct.position,
          role: ct.role,
          phone: ct.phone,
          email: ct.email,
          isPrimary: ct.isPrimary,
        },
      }),
    ),
  )

  const tasksData: Array<{ title: string; status: string; priority: number; dueInDays: number; ci?: number; desc: string }> = [
    { title: 'Подготовить КП для Волжский СтальПрокат', status: 'doing', priority: 1, dueInDays: 1, ci: 2, desc: 'Слайды + расчёт окупаемости, отправить Ковалёву' },
    { title: 'Позвонить Гордееву по итогам визита', status: 'todo', priority: 1, dueInDays: -1, ci: 0, desc: 'Уточнить сроки тендера' },
    { title: 'Согласовать пилотный проект с ТехноГрад', status: 'todo', priority: 2, dueInDays: 3, ci: 1, desc: 'Чертёж цеха №3 у Сафина' },
    { title: 'Продлить договор со СтройМонтажУрал', status: 'doing', priority: 2, dueInDays: 7, ci: 5, desc: 'Юристы готовы, нужен подписант' },
    { title: 'Напомнить АгроТехСервис про бюджет', status: 'todo', priority: 3, dueInDays: 14, ci: 3, desc: 'Аккуратно, без давления' },
    { title: 'Разобрать отказ ЭнергоСбытРегион', status: 'done', priority: 3, dueInDays: -5, ci: 7, desc: 'Зафиксировать причины в базе знаний' },
  ]
  await Promise.all(
    tasksData.map((t) =>
      db.task.create({
        data: {
          title: t.title,
          description: t.desc,
          status: t.status,
          priority: t.priority,
          dueAt: daysAhead(t.dueInDays),
          done: t.status === 'done',
          doneAt: t.status === 'done' ? daysAgo(1) : null,
          companyId: t.ci !== undefined ? companies[t.ci].id : null,
          relatedType: t.ci !== undefined ? 'company' : null,
          relatedId: t.ci !== undefined ? companies[t.ci].id : null,
        },
      }),
    ),
  )

  // Демо-поездка: Волгоград → Астрахань
  const trip = await db.trip.create({
    data: {
      title: 'Командировка: Поволжье (сталь + агро)',
      cities: 'Волгоград, Астрахань',
      dateStart: daysAhead(5),
      dateEnd: daysAhead(8),
      goal: 'Финализация КП со СтальПрокатом, визит к агрохолдингу',
      status: 'approved',
      received: 45000,
    },
  })
  await db.visit.createMany({
    data: [
      { tripId: trip.id, companyId: companies[2].id, city: 'Волгоград', date: daysAhead(5), half: 'first', timeLabel: '10:00', kind: 'visit', agenda: 'Презентация КП дирекции', status: 'confirmed', order: 1 },
      { tripId: trip.id, city: 'Волгоград', date: daysAhead(5), half: 'second', kind: 'road', roadLabel: 'Дорога: Волгоград → Астрахань', order: 2 },
      { tripId: trip.id, companyId: companies[3].id, city: 'Астрахань', date: daysAhead(6), half: 'first', timeLabel: '12:00', kind: 'visit', agenda: 'Осмотр площадки, разговор о бюджете', status: 'planned', order: 3 },
    ],
  })
  await db.financeItem.createMany({
    data: [
      { tripId: trip.id, category: 'Топливо', name: 'Бензин АИ-95, ~900 км', amount: 6000, isPlanned: true },
      { tripId: trip.id, category: 'Гостиница', name: 'Отель в Астрахани, 2 ночи', amount: 8000, isPlanned: true },
      { tripId: trip.id, category: 'Суточные', name: '3 дня × 1500 ₽', amount: 4500, isPlanned: true },
      { tripId: trip.id, category: 'Представительские', name: 'Ужин с Ковалёвым', amount: 2500, isPlanned: true },
    ],
  })
  await db.checklistItem.createMany({
    data: [
      { tripId: trip.id, text: 'Распечатать КП в 3 экземплярах', order: 1 },
      { tripId: trip.id, text: 'Взять паспорт, доверенность', order: 2 },
      { tripId: trip.id, text: 'Зарядить видеорегистратор', order: 3 },
    ],
  })

  return {
    seeded: true,
    companies: companies.length,
    contacts: contactsData.length,
    tasks: tasksData.length,
    trip: trip.title,
  }
}
