import { PrismaClient } from '@prisma/client'

const db = new PrismaClient()

async function main() {
  console.log('Очистка...')
  await db.activity.deleteMany()
  await db.fileItem.deleteMany()
  await db.page.deleteMany()
  await db.task.deleteMany()
  await db.checklistItem.deleteMany()
  await db.financeItem.deleteMany()
  await db.visit.deleteMany()
  await db.trip.deleteMany()
  await db.contact.deleteMany()
  await db.company.deleteMany()
  await db.stage.deleteMany()

  console.log('Стадии...')
  const stageDefs = [
    { name: 'Потенциальная', color: 'zinc', order: 1 },
    { name: 'Первый контакт', color: 'violet', order: 2 },
    { name: 'Встреча', color: 'fuchsia', order: 3 },
    { name: 'Переговоры', color: 'amber', order: 4 },
    { name: 'Клиент', color: 'emerald', order: 5, isWon: true },
    { name: 'Постоянный партнёр', color: 'emerald', order: 6, isWon: true },
    { name: 'Спящая', color: 'slate', order: 7 },
    { name: 'Отказ', color: 'rose', order: 8, isLost: true },
  ]
  const stages: Record<string, { id: string }> = {}
  for (const s of stageDefs) {
    const st = await db.stage.create({ data: s })
    stages[s.name] = st
  }

  console.log('Компании и контакты...')
  const now = new Date()
  const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000)

  const companies: Record<string, string> = {}
  const mk = async (
    key: string, name: string, city: string, stage: string, industry: string,
    priority: number, tags: string, lastTouchDays: number, notes: string,
    contacts: Array<[string, string, string, string, string | null]>
  ) => {
    const c = await db.company.create({
      data: {
        name, city, industry, priority, tags, notes,
        stageId: stages[stage].id,
        lastTouchAt: daysAgo(lastTouchDays),
      },
    })
    companies[key] = c.id
    for (const [nm, pos, role, phone, tg] of contacts) {
      await db.contact.create({
        data: { companyId: c.id, name: nm, position: pos, role, phone, telegram: tg, isPrimary: true },
      })
    }
    return c
  }

  await mk('aura', 'СЗ «АУРА»', 'Астрахань', 'Встреча', 'Девелопер', 1, 'ЖК,монолит', 13,
    'Встретились на Набережной реки Царева. Интерес к опалубке под новый ЖК.',
    [['Андрей', 'Начальник участка', 'Влиятель', '+7 960 000-00-01', null]])

  await mk('imeny', 'СЗ «КОМПЛЕКС» (ГК «Имена»)', 'Волгоград', 'Переговоры', 'ГК, застройщик', 1, 'ЖК,ГК', 13,
    'У «Имен» большое количество строек на этом году. Директру по снабжению подарил тортик, тёплый контакт.',
    [['Гнусин Дмитрий Геннадьевич', 'Директор по снабжению', 'ЛПР', '+7 960 000-00-02', '@gnusin_dg']])

  await mk('peresvet', '«Пересвет-ЮГ»', 'Волгоград', 'Переговоры', 'Подрядчик', 1, 'монолит', 13,
    'Евгений Александрович — руководитель федпроекта «Производственные мощности». Угощал инженеров эклерами с кофе.',
    [
      ['Евгений Александрович', 'Зам. директора', 'ЛПР', '+7 989 708-40-32', null],
      ['Ильяз', 'Монолитчик', 'Влиятель', null, null],
    ])

  await mk('laptev', 'ИП Лаптев И.Н.', 'Волгоград', 'Клиент', 'Подрядчик', 2, 'монолит,ИП', 13,
    'Проект «Виноград 2» (Новороссийская 47). Ранее покупали опалубку. Передал чертежи через Ивана.',
    [
      ['Лаптев Игорь Николаевич', 'Монолитчик, ИП', 'ЛПР', '+7 960 000-00-03', null],
      ['Иван', 'Инженер', 'Эксперт', null, null],
    ])

  await mk('stroyf', 'Стройф (ГК «АА»)', 'Волгоград', 'Клиент', 'ГК, подрядчик', 1, 'ГК,монолит', 13,
    'До сих пор используют нашу старую опалубку. Появилась конкретика по дозакупке на новом объекте.',
    [['Асхат', 'Снабжение', 'ЛПР', '+7 927 500-87-44', null]])

  await mk('stepanov', 'ИП Степанов', 'Волгоград', 'Переговоры', 'Подрядчик', 2, 'ИП,монолит', 13,
    'Район Жилпосёлка. Посмотрели практически всех поставщиков. Подписали все документы на месте.',
    [['Степанов Юрий', 'Монолитчик, ИП', 'ЛПР', null, null]])

  await mk('domus', 'ДОМУС ООО (ЕвроБилд)', 'Волгоград', 'Встреча', 'Подрядчик', 2, 'ЖК', 45,
    'Встреча на стройке ЖК Рубин. Опалубка в целом есть, но интересуется дозакупкой.',
    [['Наталья', 'Снабжение', 'Влиятель', null, null]])

  await mk('art', 'Арт-Холдинг', 'Волгоград', 'Первый контакт', 'Подрядчик', 3, '', 90,
    'Пока проектов мало, но следить. Любовь — снабжение.',
    [['Любовь', 'Снабжение', 'Влиятель', null, null]])

  await mk('res', 'RES DEVELOPMENT', 'Астрахань', 'Потенциальная', 'Девелопер', 2, 'ЖК', 95,
    'Холодный заход. Дмитрий из снабжения.',
    [['Дмитрий', 'Снабжение', 'Влиятель', null, null]])

  await mk('liana', 'СК «Лиана»', 'Астрахань', 'Первый контакт', 'Подрядчик', 3, '', 13,
    'Перехватил Юрия Юрьевича у офиса. Коротко.',
    [['Юрий Юрьевич', 'Директор', 'ЛПР', null, null]])

  await mk('levchenko', 'ИП Левченко А.В.', 'Астрахань', 'Потенциальная', 'Подрядчик', 3, 'ИП', 13,
    'Встретились поздно на стройке на Аэропортовской.',
    [['Левченко Алексей Владимирович', 'ИП', 'ЛПР', null, null]])

  await mk('astron', 'ГК «Астрон»', 'Волгоград', 'Потенциальная', 'ГК', 2, 'ГК', 120,
    'Нанимают монолитчиков, опалубка всегда снабжением. Есть выход на снабжение.',
    [['Михаил', 'Монолитчик', 'Влиятель', null, null]])

  console.log('Поездка 1: Астрахань — Волгоград (завершена)...')
  const trip1 = await db.trip.create({
    data: {
      title: 'Астрахань — Волгоград',
      cities: 'Астрахань, Волгоград',
      dateStart: new Date(2026, 10, 16),
      dateEnd: new Date(2026, 10, 20),
      goal: 'Визиты к действующим и потенциальным клиентам, сбор потребностей по опалубке, презентация новых решений',
      status: 'reported',
      received: 37591,
    },
  })

  const V = async (data: any) => db.visit.create({ data: { tripId: trip1.id, ...data } })

  await V({ kind: 'road', roadLabel: 'Дорога в Астрахань', date: new Date(2026, 10, 16), half: 'first', status: 'done', order: 0 })
  await V({ companyId: companies.aura, city: 'Астрахань', contactIds: '[]', date: new Date(2026, 10, 16), half: 'second', timeLabel: '15:00', status: 'done', agenda: 'Презентация опалубки, осмотр площадки на Набережной', outcome: 'Интерес к опалубке под новый ЖК. Готовят ТЗ.', nextStep: 'Ждём ТЗ, отправить КП', order: 1 })
  await V({ companyId: companies.res, city: 'Астрахань', contactIds: '[]', date: new Date(2026, 10, 17), half: 'first', timeLabel: '10:00', status: 'done', outcome: 'Холодный заход, встретился со снабжением. Проектов пока мало.', order: 2 })
  await V({ companyId: companies.liana, city: 'Астрахань', contactIds: '[]', date: new Date(2026, 10, 17), half: 'second', timeLabel: '14:00', status: 'done', outcome: 'Перехватил директора у офиса. Разговор короткий, но контакт установлен.', nextStep: 'Позвонить через 2 недели', order: 3 })
  await V({ companyId: companies.levchenko, city: 'Астрахань', contactIds: '[]', date: new Date(2026, 10, 18), half: 'first', timeLabel: '11:00', status: 'done', outcome: 'Встретились поздно на стройке на Аэропортовской. Смотрел нашу опалубку.', order: 4 })
  await V({ kind: 'road', roadLabel: 'Дорога Астрахань → Волгоград', date: new Date(2026, 10, 18), half: 'second', status: 'done', order: 5 })
  await V({ companyId: companies.stroyf, city: 'Волгоград', contactIds: '[]', date: new Date(2026, 10, 19), half: 'first', timeLabel: '10:00', status: 'done', agenda: '2 встречи: снабжение + главный инженер', outcome: 'Конкретика по дозакупке на новом объекте. Используют нашу старую опалубку.', nextStep: 'Подготовить доп. спецификацию', order: 6 })
  await V({ companyId: companies.peresvet, city: 'Волгоград', contactIds: '[]', date: new Date(2026, 10, 19), half: 'second', timeLabel: '15:00', status: 'done', agenda: 'Совместная встреча с ГК «Имена»', outcome: 'Обсудили федпроект «Производственные мощности». Тёплая встреча, угощения приняты хорошо.', order: 7 })
  await V({ companyId: companies.imeny, city: 'Волгоград', contactIds: '[]', date: new Date(2026, 10, 20), half: 'first', timeLabel: '10:00', status: 'done', outcome: 'Много строек в этом году. Подарил тортик. Готовы к расчёту по двум объектам.', nextStep: 'Отправить КП до конца недели', order: 8 })
  await V({ companyId: companies.laptev, city: 'Волгоград', contactIds: '[]', date: new Date(2026, 10, 20), half: 'second', timeLabel: '14:00', status: 'done', outcome: 'Подписали все документы на месте. Проект «Виноград 2» растёт — будет дозакупка.', order: 9 })

  console.log('Финансы поездки 1...')
  const F = (category: string, name: string, amount: number, extra: any = {}) =>
    db.financeItem.create({ data: { tripId: trip1.id, category, name, amount, ...extra } })

  await F('Топливо', 'Топливо — бюджет', 14091, { isPlanned: true })
  await F('Гостиница', 'Гостиница — бюджет', 14000, { isPlanned: true })
  await F('Суточные', 'Суточные — бюджет', 3500, { isPlanned: true })
  await F('Представительские', 'Представительские — бюджет', 6000, { isPlanned: true })
  await F('Топливо', 'Заправка — Ростов', 2500)
  await F('Топливо', 'Заправка — Трасса', 1720)
  await F('Топливо', 'Заправка — Астрахань', 3000)
  await F('Топливо', 'Заправка — Волгоград', 2996)
  await F('Гостиница', 'Астрахань — 2 ночи', 5568)
  await F('Гостиница', 'Волгоград — 2 ночи', 5202)
  await F('Суточные', '700 ₽ в день × 5 дней', 3500)
  await F('Представительские', 'Торт — ГК «Имена»', 2700, { companyId: companies.imeny })
  await F('Представительские', 'Пончики — Пересвет-ЮГ', 650, { companyId: companies.peresvet })
  await F('Представительские', 'Пончики — ИП Лаптев', 659, { companyId: companies.laptev })

  console.log('Поездка 2: Волгоград (планируется)...')
  const trip2 = await db.trip.create({
    data: {
      title: 'Волгоград — декабрь',
      cities: 'Волгоград',
      dateStart: new Date(2026, 11, 15),
      dateEnd: new Date(2026, 11, 17),
      goal: 'Дозакупки у действующих клиентов, 2 холодных захода',
      status: 'planning',
      received: 0,
    },
  })

  await db.visit.create({ data: { tripId: trip2.id, kind: 'road', roadLabel: 'Дорога в Волгоград', date: new Date(2026, 11, 15), half: 'first', status: 'planned', order: 0 } })
  await db.visit.create({ data: { tripId: trip2.id, companyId: companies.domus, city: 'Волгоград', date: new Date(2026, 11, 15), half: 'second', timeLabel: '14:00', status: 'planned', agenda: 'Стройка ЖК Рубин — дозакупка', order: 1 } })
  await db.visit.create({ data: { tripId: trip2.id, companyId: companies.stroyf, city: 'Волгоград', date: new Date(2026, 11, 16), half: 'first', timeLabel: '10:00', status: 'confirmed', agenda: 'Доп. спецификация по опалубке', order: 2 } })
  await db.visit.create({ data: { tripId: trip2.id, companyId: companies.astron, city: 'Волгоград', date: new Date(2026, 11, 16), half: 'second', status: 'planned', agenda: 'Первый заход к снабжению', order: 3 } })
  await db.visit.create({ data: { tripId: trip2.id, companyId: companies.art, city: 'Волгоград', date: new Date(2026, 11, 17), half: 'first', status: 'planned', agenda: 'Узнать статус проектов', order: 4 } })
  await db.visit.create({ data: { tripId: trip2.id, kind: 'road', roadLabel: 'Дорога домой', date: new Date(2026, 11, 17), half: 'second', status: 'planned', order: 5 } })

  await db.financeItem.create({ data: { tripId: trip2.id, category: 'Топливо', name: 'Топливо — бюджет', amount: 12000, isPlanned: true } })
  await db.financeItem.create({ data: { tripId: trip2.id, category: 'Гостиница', name: 'Гостиница — бюджет', amount: 8000, isPlanned: true } })
  await db.financeItem.create({ data: { tripId: trip2.id, category: 'Суточные', name: 'Суточные — бюджет', amount: 2100, isPlanned: true } })

  console.log('Чек-листы...')
  for (const [t, done] of [['Билеты/маршрут утверждён', true], ['Гостиница забронирована', false], ['Печатные материалы и каталог', false], ['Подарки (пончики/кофе)', false], ['Заряженный ноутбук + презентация', true]] as Array<[string, boolean]>) {
    await db.checklistItem.create({ data: { tripId: trip2.id, text: t, done } })
  }

  console.log('Задачи...')
  const T = (title: string, extra: any = {}) => db.task.create({ data: { title, ...extra } })
  await T('Отправить КП по опалубке — СЗ «КОМПЛЕКС» (ГК «Имена»)', { companyId: companies.imeny, priority: 1, dueAt: daysAgo(-3), status: 'todo', description: 'По итогам встречи 20.11. Расчёт по двум объектам.' })
  await T('Позвонить Гнусину Д.Г. — узнать про расчёт', { companyId: companies.imeny, priority: 2, dueAt: daysAgo(-1), status: 'todo' })
  await T('Забронировать гостиницу в Волгограде (15-17.12)', { relatedType: 'trip', relatedId: trip2.id, priority: 2, dueAt: daysAgo(-5), status: 'todo' })
  await T('Подготовить доп. спецификацию для Стройф', { companyId: companies.stroyf, priority: 1, dueAt: daysAgo(-7), status: 'doing' })
  await T('Купить тортик для визита к «Именам»', { relatedType: 'trip', relatedId: trip2.id, priority: 3, status: 'todo' })
  await T('Передать чертежи Ивану (Лаптев)', { companyId: companies.laptev, priority: 2, status: 'done', done: true, doneAt: daysAgo(10) })
  await T('Написать итоги встречи с АУРА в базу', { companyId: companies.aura, priority: 3, status: 'done', done: true, doneAt: daysAgo(12) })

  console.log('Страницы базы знаний...')
  await db.page.create({
    data: {
      title: 'Андромеда — рабочее пространство',
      icon: '🚀',
      blocks: JSON.stringify([
        { id: 'b1', type: 'callout', content: 'Это ваша база знаний в стиле Notion. Создавайте подстраницы, прикрепляйте файлы (PDF, PPTX, DOCX, XLSX), делайте заметки.', icon: '💡' },
        { id: 'b2', type: 'heading2', content: 'Как пользоваться' },
        { id: 'b3', type: 'todo', content: 'Добавить компании и контакты', checked: true },
        { id: 'b4', type: 'todo', content: 'Спланировать поездку в разделе «Поездки»', checked: true },
        { id: 'b5', type: 'todo', content: 'Прикрепить презентацию и КП к карточкам фирм' },
        { id: 'b6', type: 'divider', content: '' },
        { id: 'b7', type: 'paragraph', content: 'Подсказка: нажимайте «/» в пустом блоке, чтобы выбрать тип блока.' },
      ]),
    },
  })
  await db.page.create({
    data: {
      title: 'Отчёт — Астрахань/Волгоград 16-20.11',
      icon: '📋',
      template: 'trip-report',
      blocks: JSON.stringify([
        { id: 'r1', type: 'callout', content: '17 контрагентов • 20 личных встреч • Опалубочное оборудование', icon: '📌' },
        { id: 'r2', type: 'heading2', content: 'Главные выводы' },
        { id: 'r3', type: 'bullet', content: 'ГК «Имена» — больше всего строек, готовы к расчёту по 2 объектам' },
        { id: 'r4', type: 'bullet', content: 'Стройф — конкретика по дозакупке, используют нашу старую опалубку' },
        { id: 'r5', type: 'bullet', content: 'Пересвет-ЮГ — тёплый контакт, федпроект «Производственные мощности»' },
        { id: 'r6', type: 'heading2', content: 'Финансы' },
        { id: 'r7', type: 'paragraph', content: 'Получено 37 591 ₽, потрачено 28 495 ₽, остаток 9 096 ₽.' },
        { id: 'r8', type: 'quote', content: 'Лучший ROI у представительских расходов: тортик открыл дверь к директору по снабжению.' },
      ]),
    },
  })
  await db.page.create({
    data: {
      title: 'Пересвет-ЮГ — паспорт клиента',
      icon: '📄',
      companyId: companies.peresvet,
      blocks: JSON.stringify([
        { id: 'p1', type: 'heading2', content: 'Профиль' },
        { id: 'p2', type: 'bullet', content: 'Отрасль: подрядчик, монолит' },
        { id: 'p3', type: 'bullet', content: 'ЛПР: Евгений Александрович (зам. директора)' },
        { id: 'p4', type: 'heading2', content: 'История работы' },
        { id: 'p5', type: 'paragraph', content: 'Совместная встреча с ГК «Имена» 20.11.2026. Обсуждали федпроект. Угощения — эклеры с кофе.' },
      ]),
    },
  })

  console.log('Активности...')
  const A = (type: string, title: string, companyId: string | null, at: Date, detail?: string) =>
    db.activity.create({ data: { type, title, companyId, detail, at } })
  await A('stage', 'Стадия → Переговоры', companies.imeny, daysAgo(13), 'После встречи в Волгограде')
  await A('visit', 'Встреча — визит в офис', companies.imeny, daysAgo(10), 'Подарил тортик, готовы к расчёту')
  await A('visit', 'Встреча на стройке ЖК Рубин', companies.domus, daysAgo(45), 'Опалубка есть, интерес к дозакупке')
  await A('stage', 'Стадия → Клиент', companies.stroyf, daysAgo(13))
  await A('visit', '2 встречи: снабжение + гл. инженер', companies.stroyf, daysAgo(11), 'Конкретика по дозакупке')
  await A('task', 'Подписаны документы', companies.laptev, daysAgo(10))
  await A('visit', 'Осмотр площадки', companies.aura, daysAgo(14), 'Набережная реки Царева')

  console.log('Seed завершён ✔')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
